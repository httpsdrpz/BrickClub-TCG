import { migrateClubSchema } from '../../data/local/club-schema';
import { parseLocal, parsePreferences, validId, validateCards, validateEntries } from './integrity';
import { openLocalDatabase } from '../../data/local/database';
import { randomUUID } from 'expo-crypto';
import { readPublicConfig } from '../../data/network/public-config';

export type Card = { id: string; name: string; number: string; expansion: string; rarity: string; image: string; language?: string; category?: 'Pokémon' | 'Trainers' | 'Energia'; setId?: string; series?: string; elementType?: string };
export type Entry = { cardId: string; quantity: number };
export type Session = { token: string; user: { id: string; email: string } };
const database = async () => {
  const db = await openLocalDatabase();
  await migrateClubSchema(db);
  return db;
};
export async function request<T>(path: string, token?: string, body?: unknown): Promise<T> {
  const base = readPublicConfig().apiBaseUrl;
  if (!base) throw new Error('Configure EXPO_PUBLIC_API_BASE_URL para conectar sua conta.');
  const response = await fetch(`${base.replace(/\/$/, '')}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Não foi possível conectar.');
  return result as T;
}
export async function loadLocal(userId: string) {
  validId(userId);
  const db = await database();
  const row = await db.getFirstAsync<{ cards: string; entries: string }>('SELECT cards,entries FROM club_cache WHERE user_id=?', userId);
  return row ? parseLocal(row.cards, row.entries) : { cards: [], entries: [] };
}
export async function pendingCount(userId: string) {
  const db = await database();
  const row = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM club_queue WHERE user_id=?', userId);
  return row?.count || 0;
}
/** Coherent snapshot for the repository boundary; does not start synchronization. */
export async function readLocalCollectionSnapshot(scopeId: string) {
  validId(scopeId);
  const db = await database();
  let result: {entries: Entry[]; favorites: readonly string[]} = {entries: [], favorites: []};
  await db.withExclusiveTransactionAsync(async tx => {
    const row = await tx.getFirstAsync<{cards:string;entries:string}>('SELECT cards,entries FROM club_cache WHERE user_id=?',scopeId);
    const preferences = await tx.getFirstAsync<{value:string}>('SELECT value FROM club_preferences WHERE user_id=?',scopeId);
    result = {entries: row ? parseLocal(row.cards,row.entries).entries : [], favorites: preferences ? parsePreferences(preferences.value).favorites ?? [] : []};
  });
  return result;
}
export async function setLocalFavorite(scopeId:string,cardId:string,favorite:boolean) {
  validId(scopeId);validId(cardId);
  if(typeof favorite !== 'boolean') throw new Error('Favorito inválido.');
  return serialize(scopeId,async()=>{
    const db=await database();
    await db.withExclusiveTransactionAsync(async tx=>{
      const row=await tx.getFirstAsync<{cards:string;entries:string}>('SELECT cards,entries FROM club_cache WHERE user_id=?',scopeId);
      if(!row||!parseLocal(row.cards,row.entries).cards.some(card=>card.id===cardId))throw new Error('Carta não encontrada no catálogo local.');
      const saved=await tx.getFirstAsync<{value:string}>('SELECT value FROM club_preferences WHERE user_id=?',scopeId);
      const preferences=saved?parsePreferences(saved.value):{name:'Colecionador',compact:false};
      const favorites=preferences.favorites??[];
      const next=favorite?[...new Set([...favorites,cardId])]:favorites.filter(id=>id!==cardId);
      await tx.runAsync('INSERT OR REPLACE INTO club_preferences(user_id,value) VALUES(?,?)',scopeId,JSON.stringify({...preferences,favorites:next}));
    });
  });
}
const operations = new Map<string, Promise<unknown>>();
function serialize<T>(userId: string, task: () => Promise<T>): Promise<T> {
  const prior = operations.get(userId) ?? Promise.resolve();
  const next = prior.catch(() => {}).then(task);
  operations.set(userId, next);
  void next.finally(() => { if (operations.get(userId) === next) operations.delete(userId); }).catch(() => {});
  return next;
}
export const LOCAL_GUEST_SCOPE = '__brick_local_guest_v1__';
export async function initializeLocalCatalog(userId: string, cards: Card[]) {
  validId(userId); validateCards(cards);
  const db = await database();
  await db.withExclusiveTransactionAsync(async tx => {
    await tx.runAsync('INSERT OR IGNORE INTO club_cache(user_id,cards,entries) VALUES(?,?,?)', userId, JSON.stringify(cards), '[]');
    if (userId !== LOCAL_GUEST_SCOPE) return;
    const corrected = cards.find(card => card.id === 'sv2-199' && card.name === 'Magikarp' && card.number === '203/193');
    if (!corrected) return;
    const row = await tx.getFirstAsync<{cards:string;entries:string}>('SELECT cards,entries FROM club_cache WHERE user_id=?', userId);
    if (!row) return;
    const local = parseLocal(row.cards, row.entries);
    const legacy = local.cards.find(card => card.id === corrected.id && card.name === 'Magikarp' && card.number === '199/193' && card.image === 'https://images.pokemontcg.io/sv2/199.png');
    // Correct only the known bundled typo. Stable ID, entries, favorites and account caches stay intact.
    if (legacy) await tx.runAsync('UPDATE club_cache SET cards=? WHERE user_id=?', JSON.stringify(local.cards.map(card => card === legacy ? {...card,number:corrected.number,image:corrected.image} : card)), userId);
  });
}
export async function changeLocal(userId: string, cardId: string, delta: number) {
  validId(userId); validId(cardId);
  if (delta !== 1 && delta !== -1) throw new Error('Alteração de quantidade inválida.');
  return serialize(userId, async () => {
    const db = await database(); let entries: Entry[] = [];
    await db.withExclusiveTransactionAsync(async tx => {
      const row = await tx.getFirstAsync<{ cards: string; entries: string }>('SELECT cards,entries FROM club_cache WHERE user_id=?', userId);
      if (!row) throw new Error('Catálogo local indisponível.');
      const local = parseLocal(row.cards, row.entries);
      if (!local.cards.some(card => card.id === cardId)) throw new Error('Carta não encontrada no catálogo local.');
      const previous = local.entries.find(entry => entry.cardId === cardId)?.quantity ?? 0;
      const quantity = Math.max(0, Math.min(999, previous + delta));
      entries = local.entries;
      if (quantity === previous) return;
      entries = [...local.entries.filter(entry => entry.cardId !== cardId), ...(quantity ? [{cardId, quantity}] : [])];
      if (userId !== LOCAL_GUEST_SCOPE) await tx.runAsync('INSERT INTO club_queue VALUES(?,?,?,?)', randomUUID(), userId, cardId, quantity - previous);
      await tx.runAsync('INSERT OR REPLACE INTO club_cache VALUES(?,?,?)', userId, JSON.stringify(local.cards), JSON.stringify(entries));
    });
    return entries;
  });
}

export async function synchronize(session: Session) {
  validId(session.user.id);
  if (session.user.id === LOCAL_GUEST_SCOPE) throw new Error('A coleção local deste aparelho não é sincronizada.');
  return serialize(session.user.id, () => synchronizeLocal(session));
}
async function synchronizeLocal(session: Session) {
  const db = await database();
  const userId = session.user.id;
  const queue = await db.getAllAsync<{ id: string; card_id: string; delta: number }>('SELECT id,card_id,delta FROM club_queue WHERE user_id=? ORDER BY rowid', userId);
  for (const op of queue) {
    validId(op.id); validId(op.card_id);
    if (op.delta !== 1 && op.delta !== -1) throw new Error('Operação pendente inválida. Os dados foram preservados.');
    await request('/collection/operations', session.token, { id: op.id, cardId: op.card_id, delta: op.delta });
    await db.runAsync('DELETE FROM club_queue WHERE id=? AND user_id=?', op.id, userId);
  }
  const [cards, entries] = await Promise.all([request<Card[]>('/cards', session.token), request<Entry[]>('/collection', session.token)]);
  validateCards(cards); validateEntries(entries, cards);
  await db.runAsync('INSERT OR REPLACE INTO club_cache VALUES(?,?,?)', userId, JSON.stringify(cards), JSON.stringify(entries));
  return { cards, entries };
}

// The bundled catalog contains these six Pokémon; unknown records retain source metadata.
export function cardCategory(card: Card) {
  return card.category ?? (['base1-4', 'base1-2', 'base1-15', 'base1-58', 'base1-1', 'base1-10'].includes(card.id) ? 'Pokémon' : undefined);
}
export async function rememberCard(userId: string, cardId: string) {
  validId(userId);validId(cardId);
  const db = await database();
  await db.runAsync('INSERT OR REPLACE INTO club_recent VALUES(?,?,?)', userId, cardId, Date.now());
}
export async function recentCards(userId: string) {
  validId(userId);
  const db = await database();
  return db.getAllAsync<{ card_id: string }>('SELECT card_id FROM club_recent WHERE user_id=? ORDER BY viewed_at DESC,card_id ASC LIMIT 10', userId);
}
