import type { CardFinish, ProviderIdentifier } from '../../domain/models';
import { collectorParts, languageKey } from '../../features/search/services/local-search';
import { CatalogImportError, type CatalogPackage } from './contracts';

const fail = (): never => { throw new CatalogImportError('Pacote de catálogo inválido. Os dados locais foram preservados.'); };
function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v)) return fail(); return v as Record<string, unknown>; }
function text(v: unknown, max = 100): string { if (typeof v !== 'string' || v.length > max || !v.trim() || Array.from(v).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)) return fail(); return v; }
function optional(v: unknown, max = 100): string | undefined { return v === undefined ? undefined : text(v, max); }
function nullable(v: unknown): string | null { return v === null ? null : text(v); }
function timestamp(v: unknown): string | null { if (v === null) return null; const s = text(v); if (!/^\d{4}-\d\d-\d\dT/.test(s) || !Number.isFinite(Date.parse(s))) return fail(); return s; }
function id(v: unknown, namespace?: string): string { const s = text(v); if (!/^[a-zA-Z0-9._:-]+$/.test(s) || (namespace && (!s.startsWith(namespace) || s.length === namespace.length || s !== s.toLowerCase()))) return fail(); return s; }
function array(v: unknown, max: number): unknown[] { if (!Array.isArray(v) || v.length > max) return fail(); return v; }
function identifiers(v: unknown): ProviderIdentifier[] { return array(v, 20).map(item => { const p = object(item); return { sourceId: id(p.sourceId), providerId: text(p.providerId, 200), verifiedAt: timestamp(p.verifiedAt) }; }); }
export function printingKey(finish: CardFinish): string { return typeof finish === 'string' ? finish : `other:${finish.other}`; }
function finish(v: unknown): CardFinish {
  if (typeof v === 'string' && ['normal', 'holo', 'reverse_holo', 'etched'].includes(v)) return v as CardFinish;
  if (v && typeof v === 'object' && !Array.isArray(v)) return { other: text(object(v).other, 80) };
  return fail(); // Unknown or missing printing must be resolved before a production import.
}
export function parseCatalogPackage(value: unknown): CatalogPackage {
  const p = object(value), version = object(p.version);
  if (p.kind !== 'production' || !Number.isSafeInteger(p.revision) || (p.revision as number) < 1 || version.schemaVersion !== 1 || version.installedAt !== null) return fail();
  const checksum = text(version.checksum);
  if (!/^[a-f0-9]{64}$/.test(checksum)) return fail();
  const sets = array(p.sets, 10000).map(item => { const s = object(item); return { id: id(s.id, 'brick:set:'), name: text(s.name), series: optional(s.series), providerIdentifiers: identifiers(s.providerIdentifiers) }; });
  const bySet = new Map(sets.map(s => [s.id, s]));
  if (!sets.length || bySet.size !== sets.length) return fail();
  const ids = new Set<string>(), identities = new Set<string>(), bases = new Map<string, string>();
  const records = array(p.records, 100000).map(item => {
    const entry = object(item), c = object(entry.card), v = object(entry.variant);
    const variant = { id: id(v.id, 'brick:variant:'), cardId: id(v.cardId, 'brick:card:'), language: text(v.language, 35), finish: finish(v.finish), printingReference: nullable(v.printingReference), providerIdentifiers: identifiers(v.providerIdentifiers) };
    const setId = id(c.setId, 'brick:set:'), set = bySet.get(setId), number = text(c.number), parts = collectorParts(number);
    if (!set || !parts || !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(variant.language) || c.id !== variant.id || c.language !== variant.language || c.set !== set.name || c.image !== '') return fail();
    const card = { id: variant.id, canonicalCardId: variant.cardId, variantId: variant.id, printing: printingKey(variant.finish), setId,
      name: text(c.name, 200), number, set: set.name, rarity: text(c.rarity), language: variant.language, image: '', description: text(c.description, 2000),
      series: optional(c.series), category: optional(c.category), elementType: optional(c.elementType) };
    if ((c.canonicalCardId !== undefined && c.canonicalCardId !== card.canonicalCardId) || (c.variantId !== undefined && c.variantId !== card.variantId) || (c.printing !== undefined && c.printing !== card.printing)) return fail();
    const base = JSON.stringify([setId, parts.number, parts.total ?? null]);
    if (bases.has(variant.cardId) && bases.get(variant.cardId) !== base) return fail();
    bases.set(variant.cardId, base);
    const identity = JSON.stringify([variant.cardId, languageKey(variant.language), card.printing, variant.printingReference]);
    if (ids.has(variant.id) || identities.has(identity)) return fail();
    ids.add(variant.id); identities.add(identity);
    return { card, variant };
  });
  if (!records.length) return fail();
  return { kind: 'production', revision: p.revision as number, version: { id: id(version.id), sourceId: id(version.sourceId), schemaVersion: 1, checksum, publishedAt: timestamp(version.publishedAt), installedAt: null }, sets, records };
}
export function variantIdentity(record: CatalogPackage['records'][number]): string {
  const { card, variant } = record, n = collectorParts(card.number)!;
  return JSON.stringify([variant.cardId, card.setId, n.number, n.total ?? null, languageKey(variant.language), card.printing, variant.printingReference]);
}
export function baseIdentity(record: CatalogPackage['records'][number]): string {
  const n = collectorParts(record.card.number)!;
  return JSON.stringify([record.card.setId, n.number, n.total ?? null]);
}
