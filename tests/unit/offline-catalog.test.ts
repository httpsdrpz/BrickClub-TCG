import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { SqliteCatalogStore } from '../../src/data/catalog/sqlite-catalog';
import { InstalledCardCatalogRepository } from '../../src/data/catalog/installed-repository';
import type { CatalogPackage, CatalogSourceGrant } from '../../src/data/catalog/contracts';
import { initializeLocalCatalog, changeLocal, loadLocal, setLocalFavorite, readLocalCollectionSnapshot, LOCAL_GUEST_SCOPE } from '../../src/features/club/service';

let mockDb: SQLiteDatabase;
jest.mock('../../src/data/local/database', () => ({ openLocalDatabase: async () => mockDb }));
jest.mock('expo-crypto', () => ({ CryptoDigestAlgorithm: { SHA256: 'SHA-256' }, digestStringAsync: async (_: string, value: string) => jest.requireActual<typeof import('node:crypto')>('node:crypto').createHash('sha256').update(value).digest('hex'), randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID() }));
const sha = (value: string) => createHash('sha256').update(value).digest('hex');
// Only test fixtures: these assertions do not claim actual provider licensing.
const grant: CatalogSourceGrant = { sourceId: 'synthetic-fixture', reference: 'TEST-ONLY-NOT-A-REAL-LICENSE', evidence: 'Synthetic local unit-test fixture', reviewedBy: 'Automated fixture test', reviewedAt: '2026-11-17T00:00:00Z', metadataRedistribution: true, offlineStorage: true, historicalRetention: true, commercialUse: false };
function fixture(revision = 1): CatalogPackage {
  const sets = ['a', 'b'].map(id => ({ id: `brick:set:fixture-${id}`, name: `Synthetic Set ${id}`, providerIdentifiers: [] }));
  const records = [ ['a', 'EN', 'normal'], ['b', 'EN', 'normal'], ['a', 'PT', 'normal'], ['a', 'EN', 'holo'] ].map(([set, language, finish], i) => {
    const id = `brick:variant:fixture-${i}`;
    return { card: { id, name: 'Synthetic Alpha', number: '025/198', setId: `brick:set:fixture-${set}`, set: `Synthetic Set ${set}`, language: language!, image: '', rarity: 'Synthetic', description: 'TEST FIXTURE — not a real card' }, variant: { id, cardId: `brick:card:fixture-${set}`, language: language!, finish: finish as 'normal' | 'holo', printingReference: null, providerIdentifiers: [] } };
  });
  return { kind: 'production', revision, version: { id: `fixture-version-${revision}`, sourceId: grant.sourceId, schemaVersion: 1, checksum: '0'.repeat(64), publishedAt: null, installedAt: null }, sets, records };
}
function approved(pack: CatalogPackage) {
  pack.version.checksum = sha(JSON.stringify({ sets: pack.sets, records: pack.records }));
  const json = JSON.stringify(pack);
  return { json, approval: { sourceId: grant.sourceId, grantReference: grant.reference, artifactSha256: sha(json), usage: 'internal_prototype' as const } };
}
let native: DatabaseSync;
function removeFixtureDirectory(dir: string) { if (!resolve(dir).startsWith(resolve(process.cwd(), 'dist') + sep)) throw new Error('Unsafe cleanup'); rmSync(dir, { recursive: true, force: true }); }
function connect(path = ':memory:') {
  native = new DatabaseSync(path);
  mockDb = {
    execAsync: async (sql: string) => { native.exec(sql); },
    runAsync: async (sql: string, ...params: SQLInputValue[]) => native.prepare(sql).run(...params),
    getFirstAsync: async (sql: string, ...params: SQLInputValue[]) => native.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, ...params: SQLInputValue[]) => native.prepare(sql).all(...params),
    withExclusiveTransactionAsync: async (task: (tx: SQLiteDatabase) => Promise<void>) => { native.exec('BEGIN IMMEDIATE'); try { await task(mockDb); native.exec('COMMIT'); } catch (error) { native.exec('ROLLBACK'); throw error; } },
  } as unknown as SQLiteDatabase;
}
const store = () => new SqliteCatalogStore(mockDb, [grant]);
async function install(pack = fixture(), target = store()) { const input = approved(pack); return target.install(input.json, input.approval); }
beforeEach(() => connect());
afterEach(() => { native.close(); jest.restoreAllMocks(); });

test('default source registry denies import before touching the database', async () => {
  const input = approved(fixture());
  await expect(new SqliteCatalogStore(mockDb).install(input.json, input.approval)).rejects.toThrow('sem autorização');
  expect(native.prepare("SELECT name FROM sqlite_master WHERE name='brick_catalog_versions'").get()).toBeUndefined();
});
test('real SQLite repository preserves set collisions, zeros, languages, printing and pagination', async () => {
  const target = store(); await install(fixture(), target); const repository = new InstalledCardCatalogRepository(target);
  expect((await repository.search({ text: '25/198' })).total).toBe(4);
  expect((await repository.search({ number: '025', total: '198', setId: 'brick:set:fixture-a', language: 'PT' })).cards.map(c => c.variantId)).toEqual(['brick:variant:fixture-2']);
  expect((await repository.search({ canonicalCardId: 'brick:card:fixture-a', printing: 'holo' })).cards.map(c => c.id)).toEqual(['brick:variant:fixture-3']);
  expect((await repository.search({ variantId: 'brick:variant:fixture-0' })).total).toBe(1);
  const first = await repository.search({ text: 'synthetic', limit: 2 }); const next = await repository.search({ text: 'synthetic', limit: 2, offset: 2 });
  expect(first.hasMore).toBe(true); expect(new Set([...first.cards, ...next.cards].map(c => c.id)).size).toBe(4);
  expect((await repository.getBySet('brick:set:fixture-b'))[0]!.number).toBe('025/198');
});
test.each(['missing_variant', 'unknown_finish', 'duplicate_variant', 'duplicate_identity', 'missing_set', 'remote_artwork', 'wrong_language', 'unsupported_schema', 'noncanonical_id_case'])(`invalid import %s is rejected before mutation`, async mode => {
  const p = fixture();
  if (mode === 'missing_variant') delete (p.records[0] as unknown as Record<string, unknown>).variant;
  if (mode === 'unknown_finish') p.records[0]!.variant.finish = 'unknown';
  if (mode === 'duplicate_variant') p.records.push(p.records[0]!);
  if (mode === 'duplicate_identity') { const copy = JSON.parse(JSON.stringify(p.records[0])) as CatalogPackage['records'][number]; copy.variant.id = copy.card.id = 'brick:variant:duplicate'; p.records.push(copy); }
  if (mode === 'missing_set') p.records[0]!.card.setId = 'brick:set:missing';
  if (mode === 'remote_artwork') p.records[0]!.card.image = 'https://invalid.test/not-downloaded.png';
  if (mode === 'wrong_language') p.records[0]!.variant.language = 'PT';
  if (mode === 'unsupported_schema') p.version.schemaVersion = 2;
  if (mode === 'noncanonical_id_case') p.records[0]!.card.id = p.records[0]!.variant.id = 'brick:variant:UPPER';
  await expect(install(p)).rejects.toThrow('inválido'); expect(native.prepare('SELECT name FROM sqlite_master').all()).toEqual([]);
});
test('checksums and usage rights cannot be self-authorized by JSON', async () => {
  const input = approved(fixture());
  await expect(store().install(input.json + ' ', input.approval)).rejects.toThrow('Checksum do arquivo');
  const p = fixture(); p.version.checksum = 'a'.repeat(64); const json = JSON.stringify(p);
  await expect(store().install(json, { ...input.approval, artifactSha256: sha(json) })).rejects.toThrow('Checksum do conteúdo');
  await expect(store().install(input.json, { ...input.approval, usage: 'commercial' })).rejects.toThrow('sem autorização');
  await expect(new SqliteCatalogStore(mockDb, [{ ...grant, historicalRetention: false }]).install(input.json, input.approval)).rejects.toThrow('sem autorização');
  const invalid = '{bad'; await expect(store().install(invalid, { ...input.approval, artifactSha256: sha(invalid) })).rejects.toThrow('JSON');
});
test('version changes refresh the search cache but retain old IDs for saved entries', async () => {
  const target = store(); const repository = new InstalledCardCatalogRepository(target); await install(fixture(), target);
  expect((await repository.search({})).total).toBe(4);
  const second = fixture(2); second.records = second.records.slice(1); await install(second, target);
  expect((await repository.search({})).total).toBe(3);
  expect((await repository.getById('brick:variant:fixture-0'))!.number).toBe('025/198');
  expect((await repository.search({ variantId: 'brick:variant:fixture-0' })).total).toBe(0);
  expect(await install(fixture(), target)).toMatchObject({ status: 'already_installed' }); expect((await target.activeVersion())!.revision).toBe(2);
  const changed = fixture(); changed.records[0]!.card.name = 'Changed fixture'; await expect(install(changed, target)).rejects.toThrow('não pode');
  const duplicateRevision = fixture(2); duplicateRevision.version.id = 'new-id-same-revision'; await expect(install(duplicateRevision, target)).rejects.toThrow('Revisão antiga');
});
test('stable IDs cannot be reassigned to a different set or language in another version', async () => {
  const target = store(); await install(fixture(), target);
  const p = fixture(2); p.records = [p.records[0]!]; p.records[0]!.card.language = p.records[0]!.variant.language = 'JA';
  await expect(install(p, target)).rejects.toThrow('identificador'); expect((await target.activeVersion())!.revision).toBe(1);
});
test('interrupted import rolls back pointer and staged rows', async () => {
  const target = store(); await install(fixture(), target);
  native.exec("CREATE TRIGGER fixture_disk_failure BEFORE INSERT ON brick_catalog_cards WHEN NEW.version_id='fixture-version-2' BEGIN SELECT RAISE(ABORT,'synthetic disk failure'); END");
  await expect(install(fixture(2), target)).rejects.toThrow('disk failure');
  expect((await target.activeVersion())!.revision).toBe(1); expect(native.prepare('SELECT count(*) AS n FROM brick_catalog_versions').get()!.n).toBe(1);
  expect(native.prepare("SELECT count(*) AS n FROM brick_catalog_sets WHERE version_id='fixture-version-2'").get()!.n).toBe(0);
});
test('catalog updates never modify real collection quantity favorites queue or legacy card snapshots', async () => {
  const p = fixture(); const first = p.records[0]!.card;
  await initializeLocalCatalog('legacy-fixture-scope', [{ id: 'legacy-synthetic', name: 'Legacy synthetic', number: '025/198', expansion: 'Legacy synthetic set', rarity: 'Synthetic', image: '' }]);
  await changeLocal('legacy-fixture-scope', 'legacy-synthetic', 1); await setLocalFavorite('legacy-fixture-scope', 'legacy-synthetic', true);
  const target = store(); await install(p, target);
  await initializeLocalCatalog(LOCAL_GUEST_SCOPE, [{ id: first.id, name: first.name, number: first.number, expansion: first.set, rarity: first.rarity, image: '' }]);
  await changeLocal(LOCAL_GUEST_SCOPE, first.id, 1); await setLocalFavorite(LOCAL_GUEST_SCOPE, first.id, true);
  const before = ['club_cache','club_preferences','club_queue'].map(table => native.prepare(`SELECT * FROM ${table}`).all());
  const second = fixture(2); second.records = second.records.slice(1); await install(second, target);
  expect(['club_cache','club_preferences','club_queue'].map(table => native.prepare(`SELECT * FROM ${table}`).all())).toEqual(before);
  expect(await readLocalCollectionSnapshot(LOCAL_GUEST_SCOPE)).toMatchObject({ entries: [{ cardId: first.id, quantity: 1 }], favorites: [first.id] });
  await changeLocal(LOCAL_GUEST_SCOPE, first.id, 1); expect((await loadLocal(LOCAL_GUEST_SCOPE)).entries[0]!.quantity).toBe(2);
});
test('first import cannot silently claim an ID already used by a legacy card', async () => {
  const p = fixture(), id = p.records[0]!.card.id;
  await initializeLocalCatalog(LOCAL_GUEST_SCOPE, [{ id, name: 'Different synthetic legacy record', number: '099/100', expansion: 'Another synthetic set', rarity: 'Synthetic', image: '' }]);
  await changeLocal(LOCAL_GUEST_SCOPE, id, 1);
  await expect(install(p)).rejects.toThrow('catálogo legado');
  expect((await loadLocal(LOCAL_GUEST_SCOPE)).entries).toEqual([{ cardId: id, quantity: 1 }]);
  expect(await store().activeVersion()).toBeNull();
});
test('installed catalog survives SQLite restart and search needs no network', async () => {
  native.close(); const dir = mkdtempSync(join(process.cwd(), 'dist', 'catalog-fixture-')); const network = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  try {
    const path = join(dir, 'fixture.db'); connect(path); await install(); native.close(); connect(path);
    const repository = new InstalledCardCatalogRepository(new SqliteCatalogStore(mockDb));
    expect((await repository.search({ number: '025' })).total).toBe(4); expect((await repository.getById('brick:variant:fixture-0'))!.language).toBe('EN'); expect(network).not.toHaveBeenCalled();
  } finally { native.close(); removeFixtureDirectory(dir); connect(); }
});
test('empty installed repository has no implicit demonstration fallback', async () => { const repository = new InstalledCardCatalogRepository(store()); expect((await repository.search({})).cards).toEqual([]); expect(await repository.getById('legacy-id')).toBeNull(); });
