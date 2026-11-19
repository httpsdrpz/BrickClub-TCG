import type { Card, Entry, Session } from './service';

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, max = 500): value is string => typeof value === 'string' && value.length > 0 && value.length <= max && !Array.from(value).some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127);
export function validId(value: unknown): asserts value is string {
  if (!text(value, 200)) throw new Error('Identificador inválido.');
}
export function validateCards(value: unknown): Card[] {
  if (!Array.isArray(value)) throw new Error('Catálogo inválido. Os dados existentes foram preservados.');
  const ids = new Set<string>();
  for (const card of value) {
    if (!record(card) || !text(card.id, 200) || ids.has(card.id) || !['name', 'number', 'expansion', 'rarity'].every(key => text(card[key])) || typeof card.image !== 'string' || card.image.length > 4096
      || ['language', 'setId', 'series', 'elementType', 'category'].some(key => card[key] !== undefined && !text(card[key], 200))) throw new Error('Catálogo inválido. Os dados existentes foram preservados.');
    ids.add(card.id);
  }
  return value as Card[];
}
export function validateEntries(value: unknown, cards: readonly Card[]): Entry[] {
  const ids = new Set<string>(); const known = new Set(cards.map(card => card.id));
  if (!Array.isArray(value)) throw new Error('Coleção inválida. Os dados existentes foram preservados.');
  for (const entry of value) {
    if (!record(entry) || !text(entry.cardId, 200) || ids.has(entry.cardId) || !known.has(entry.cardId) || !Number.isInteger(entry.quantity) || (entry.quantity as number) < 1 || (entry.quantity as number) > 999) throw new Error('Coleção inválida. Os dados existentes foram preservados.');
    ids.add(entry.cardId);
  }
  return value as Entry[];
}
export function parseLocal(cardsJson: string, entriesJson: string) {
  try { const cards = validateCards(JSON.parse(cardsJson)); return { cards, entries: validateEntries(JSON.parse(entriesJson), cards) }; }
  catch { throw new Error('O cache local está inválido. Nenhum dado foi apagado.'); }
}
export function validateSession(value: unknown): Session {
  if (!record(value) || !text(value.token, 4096) || !record(value.user) || !text(value.user.id, 200) || !text(value.user.email, 320)) throw new Error('Sessão inválida. Entre novamente.');
  return value as Session;
}
export function parseSavedSession(value: string): Session {
  try { return validateSession(JSON.parse(value)); }
  catch { throw new Error('Sessão local inválida. Entre novamente. Nenhum dado da coleção foi apagado.'); }
}
export function parsePreferences(value: string) {
  try { return validatePreferences(JSON.parse(value)); }
  catch { throw new Error('Preferências locais inválidas. Nenhum dado foi apagado.'); }
}
export function validatePreferences(value: unknown): { name: string; compact: boolean; favorites?: string[]; watchlist?: string[]; notifications?: boolean; collectionUpdates?: boolean } {
  if (!record(value) || !text(value.name, 100) || typeof value.compact !== 'boolean'
    || ['notifications', 'collectionUpdates'].some(key => value[key] !== undefined && typeof value[key] !== 'boolean')
    || ['favorites', 'watchlist'].some(key => value[key] !== undefined && (!Array.isArray(value[key]) || (value[key] as unknown[]).some(id => !text(id, 200)) || new Set(value[key] as unknown[]).size !== (value[key] as unknown[]).length))) throw new Error('Preferências locais inválidas. Nenhum dado foi apagado.');
  return value as ReturnType<typeof validatePreferences>;
}
