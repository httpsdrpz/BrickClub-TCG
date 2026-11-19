import type { SQLiteDatabase } from 'expo-sqlite';
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import type { CatalogVersion, PokemonCard } from '../../domain/models';
import { migrateClubSchema } from '../local/club-schema';
import { parseLocal } from '../../features/club/integrity';
import { approvedCatalogSources, CatalogImportError, type CatalogImportApproval, type CatalogSourceGrant } from './contracts';
import { baseIdentity, parseCatalogPackage, variantIdentity } from './validation';

type VersionRow = { id: string; source_id: string; revision: number; schema_version: number; payload_checksum: string; artifact_checksum: string; published_at: string | null; installed_at: string };
export type InstalledCatalogVersion = CatalogVersion & { revision: number; artifactChecksum: string };
const ready = new WeakMap<SQLiteDatabase, Promise<void>>();
const hash = (value: string) => digestStringAsync(CryptoDigestAlgorithm.SHA256, value);
const error = (message: string): never => { throw new CatalogImportError(message); };
function version(row: VersionRow): InstalledCatalogVersion { return { id: row.id, sourceId: row.source_id, revision: row.revision, schemaVersion: row.schema_version, checksum: row.payload_checksum, artifactChecksum: row.artifact_checksum, publishedAt: row.published_at, installedAt: row.installed_at }; }

/** Additive component migration. Does not change club_cache, entries, preferences or queues. */
async function migrate(db: SQLiteDatabase) {
  await migrateClubSchema(db);
  let task = ready.get(db);
  if (!task) {
    task = db.withExclusiveTransactionAsync(async tx => {
      const saved = await tx.getFirstAsync<{ version: number }>('SELECT version FROM brick_schema WHERE component=?', 'offline_catalog');
      if (saved && saved.version !== 1) error('Versão do catálogo local incompatível. Nenhum dado foi apagado.');
      await tx.execAsync(`CREATE TABLE IF NOT EXISTS brick_catalog_versions(
        id TEXT PRIMARY KEY,source_id TEXT NOT NULL,revision INTEGER NOT NULL CHECK(revision>0),schema_version INTEGER NOT NULL,
        payload_checksum TEXT NOT NULL,artifact_checksum TEXT NOT NULL,published_at TEXT,installed_at TEXT NOT NULL,grant_reference TEXT NOT NULL,UNIQUE(source_id,revision));
        CREATE TABLE IF NOT EXISTS brick_catalog_sets(version_id TEXT NOT NULL,id TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(version_id,id),FOREIGN KEY(version_id) REFERENCES brick_catalog_versions(id));
        CREATE TABLE IF NOT EXISTS brick_catalog_cards(version_id TEXT NOT NULL,variant_id TEXT NOT NULL,canonical_card_id TEXT NOT NULL,set_id TEXT NOT NULL,
        identity TEXT NOT NULL,base_identity TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(version_id,variant_id),FOREIGN KEY(version_id,set_id) REFERENCES brick_catalog_sets(version_id,id));
        CREATE TABLE IF NOT EXISTS brick_catalog_state(singleton INTEGER PRIMARY KEY CHECK(singleton=1),active_version_id TEXT NOT NULL REFERENCES brick_catalog_versions(id));`);
      const keys = { brick_catalog_versions: ['id'], brick_catalog_sets: ['version_id', 'id'], brick_catalog_cards: ['version_id', 'variant_id'], brick_catalog_state: ['singleton'] };
      for (const [table, required] of Object.entries(keys)) {
        const actual = await tx.getAllAsync<{ name: string; pk: number }>(`PRAGMA table_info(${table})`);
        if (JSON.stringify(actual.filter(c => c.pk > 0).sort((a,b) => a.pk-b.pk).map(c => c.name)) !== JSON.stringify(required)) error('Schema do catálogo local incompatível. Nenhum dado foi apagado.');
      }
      await tx.execAsync('CREATE INDEX IF NOT EXISTS brick_catalog_variant_history ON brick_catalog_cards(variant_id,version_id)');
      await tx.runAsync('INSERT OR IGNORE INTO brick_schema(component,version) VALUES(?,?)', 'offline_catalog', 1);
    }).catch(failure => { ready.delete(db); throw failure; });
    ready.set(db, task);
  }
  await task;
}

export class SqliteCatalogStore {
  private readonly grants: readonly CatalogSourceGrant[];
  constructor(private readonly db: SQLiteDatabase, grants: readonly CatalogSourceGrant[] = approvedCatalogSources) { this.grants = grants.map(g => Object.freeze({ ...g })); }

  async install(json: string, approval: CatalogImportApproval): Promise<{ status: 'installed' | 'already_installed'; versionId: string }> {
    approval = Object.freeze({ ...approval });
    if (typeof json !== 'string' || json.length > 32 * 1024 * 1024 || !approval || !/^[a-f0-9]{64}$/.test(approval.artifactSha256) || !['internal_prototype', 'commercial'].includes(approval.usage)) error('Aprovação ou tamanho do pacote inválido.');
    const grants = this.grants.filter(g => g.sourceId === approval.sourceId && g.reference === approval.grantReference);
    const grant = grants[0];
    if (grants.length !== 1 || !grant || !grant.evidence.trim() || !grant.reviewedBy.trim() || !Number.isFinite(Date.parse(grant.reviewedAt)) || grant.metadataRedistribution !== true || grant.offlineStorage !== true || grant.historicalRetention !== true || (approval.usage === 'commercial' && grant.commercialUse !== true)) error('Fonte sem autorização revisada para este uso. Nenhum catálogo foi importado.');
    if (await hash(json) !== approval.artifactSha256) error('Checksum do arquivo divergente. Nenhum catálogo foi importado.');
    let raw: unknown;
    try { raw = JSON.parse(json); } catch { error('JSON de catálogo inválido.'); }
    const pack = parseCatalogPackage(raw);
    if (pack.version.sourceId !== approval.sourceId) error('A fonte do pacote não corresponde à aprovação.');
    const payload = raw as { sets: unknown; records: unknown };
    if (await hash(JSON.stringify({ sets: payload.sets, records: payload.records })) !== pack.version.checksum) error('Checksum do conteúdo divergente.');
    await migrate(this.db);
    let status: 'installed' | 'already_installed' = 'installed';
    await this.db.withExclusiveTransactionAsync(async tx => {
      const existing = await tx.getFirstAsync<VersionRow>('SELECT * FROM brick_catalog_versions WHERE id=?', pack.version.id);
      if (existing) {
        if (existing.artifact_checksum !== approval.artifactSha256) error('Uma versão instalada não pode ter seu conteúdo substituído.');
        status = 'already_installed'; return; // Never reactivate/downgrade an old version implicitly.
      }
      const latest = await tx.getFirstAsync<{ revision: number }>('SELECT MAX(revision) AS revision FROM brick_catalog_versions WHERE source_id=?', pack.version.sourceId);
      if (latest?.revision !== null && latest?.revision !== undefined && pack.revision <= latest.revision) error('Revisão antiga ou duplicada. A versão ativa foi preservada.');
      const active = await tx.getFirstAsync<{ source_id: string }>('SELECT v.source_id FROM brick_catalog_state s JOIN brick_catalog_versions v ON v.id=s.active_version_id WHERE s.singleton=1');
      if (active && active.source_id !== pack.version.sourceId) error('Troca de fonte exige reconciliação explícita de identidades.');
      // One history read, not one lookup per imported card.
      const history = await tx.getAllAsync<{ variant_id: string; canonical_card_id: string; identity: string; base_identity: string }>('SELECT DISTINCT variant_id,canonical_card_id,identity,base_identity FROM brick_catalog_cards');
      const variants = new Map<string,string>(), bases = new Map<string,string>();
      for (const row of history) {
        if ((variants.has(row.variant_id) && variants.get(row.variant_id) !== row.identity) || (bases.has(row.canonical_card_id) && bases.get(row.canonical_card_id) !== row.base_identity)) error('Histórico de identidade inconsistente. Nenhum dado foi alterado.');
        variants.set(row.variant_id, row.identity); bases.set(row.canonical_card_id, row.base_identity);
      }
      for (const record of pack.records) {
        if ((variants.has(record.variant.id) && variants.get(record.variant.id) !== variantIdentity(record)) || (bases.has(record.variant.cardId) && bases.get(record.variant.cardId) !== baseIdentity(record))) error('Reutilização de identificador com identidade diferente. Importação cancelada.');
      }
      const newIds = new Set(pack.records.filter(r => !variants.has(r.variant.id)).map(r => r.variant.id));
      const caches = await tx.getAllAsync<{ cards: string; entries: string }>('SELECT cards,entries FROM club_cache');
      for (const cache of caches) {
        if (parseLocal(cache.cards, cache.entries).cards.some(card => newIds.has(card.id))) error('Identificador já usado pelo catálogo legado. É necessária reconciliação explícita.');
      }
      await tx.runAsync('INSERT INTO brick_catalog_versions VALUES(?,?,?,?,?,?,?,?,?)', pack.version.id, pack.version.sourceId, pack.revision, 1, pack.version.checksum, approval.artifactSha256, pack.version.publishedAt, new Date().toISOString(), approval.grantReference);
      for (const set of pack.sets) await tx.runAsync('INSERT INTO brick_catalog_sets VALUES(?,?,?)', pack.version.id, set.id, JSON.stringify(set));
      for (const record of pack.records) await tx.runAsync('INSERT INTO brick_catalog_cards VALUES(?,?,?,?,?,?,?)', pack.version.id, record.variant.id, record.variant.cardId, record.card.setId!, variantIdentity(record), baseIdentity(record), JSON.stringify(record));
      const broken = await tx.getAllAsync('PRAGMA foreign_key_check');
      if (broken.length) error('Referências locais inconsistentes. A versão anterior foi preservada.');
      await tx.runAsync('INSERT INTO brick_catalog_state(singleton,active_version_id) VALUES(1,?) ON CONFLICT(singleton) DO UPDATE SET active_version_id=excluded.active_version_id', pack.version.id);
    });
    return { status, versionId: pack.version.id };
  }

  async activeVersion(): Promise<InstalledCatalogVersion | null> {
    await migrate(this.db);
    const row = await this.db.getFirstAsync<VersionRow>('SELECT v.* FROM brick_catalog_state s JOIN brick_catalog_versions v ON v.id=s.active_version_id WHERE s.singleton=1');
    return row ? version(row) : null;
  }
  /** One coherent version snapshot; publication never mixes rows across an update. */
  async readActive(): Promise<{ version: InstalledCatalogVersion | null; cards: PokemonCard[] }> {
    await migrate(this.db);
    let result: { version: InstalledCatalogVersion | null; cards: PokemonCard[] } = { version: null, cards: [] };
    await this.db.withExclusiveTransactionAsync(async tx => {
      const row = await tx.getFirstAsync<VersionRow>('SELECT v.* FROM brick_catalog_state s JOIN brick_catalog_versions v ON v.id=s.active_version_id WHERE s.singleton=1');
      if (!row) return;
      const sets = await tx.getAllAsync<{ payload: string }>('SELECT payload FROM brick_catalog_sets WHERE version_id=?', row.id);
      const cards = await tx.getAllAsync<{ payload: string }>('SELECT payload FROM brick_catalog_cards WHERE version_id=? ORDER BY variant_id', row.id);
      try {
        const pack = parseCatalogPackage({ kind: 'production', revision: row.revision, version: { ...version(row), installedAt: null }, sets: sets.map(s => JSON.parse(s.payload)), records: cards.map(c => JSON.parse(c.payload)) });
        result = { version: version(row), cards: pack.records.map(r => r.card) };
      } catch { error('Catálogo instalado inválido. Nenhum dado foi apagado.'); }
    });
    return result;
  }
  /** Deleted-from-new-version cards remain resolvable for saved collections. */
  async getById(id: string): Promise<PokemonCard | null> {
    await migrate(this.db);
    const row = await this.db.getFirstAsync<{ payload: string; set_payload: string }>(`SELECT c.payload,s.payload AS set_payload FROM brick_catalog_cards c
      JOIN brick_catalog_sets s ON s.version_id=c.version_id AND s.id=c.set_id JOIN brick_catalog_versions v ON v.id=c.version_id
      LEFT JOIN brick_catalog_state a ON a.active_version_id=c.version_id WHERE c.variant_id=?
      ORDER BY CASE WHEN a.singleton=1 THEN 0 ELSE 1 END,v.revision DESC LIMIT 1`, id);
    if (!row) return null;
    try {
      const pack = parseCatalogPackage({ kind: 'production', revision: 1, version: { id: 'stored', sourceId: 'stored', schemaVersion: 1, checksum: '0'.repeat(64), publishedAt: null, installedAt: null }, sets: [JSON.parse(row.set_payload)], records: [JSON.parse(row.payload)] });
      if (pack.records[0]!.card.id !== id) return error('Identidade armazenada inconsistente.');
      return pack.records[0]!.card;
    } catch { return error('Carta instalada inválida. Nenhum dado foi apagado.'); }
  }
}
