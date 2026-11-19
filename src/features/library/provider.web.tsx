import { operationMessage } from '../../shared/errors';
import { demoCatalog } from '../official/mocks/catalog';
import { parseWebCache } from './web-cache';
import { validateCards, validateEntries, validateSession } from '../club/integrity';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LibraryContext } from './context';
import type { DemoSnapshot, InterfacePreferences } from '../official/types';
import type { Card, Entry, Session } from '../club/service';
export { useLibrary } from './context';

const blank: DemoSnapshot = { cards: [], collection: [], favorites: [], recent: [], preferences: { compact: false, notifications: false, collectionUpdates: false } };
type Pending = { id: string; cardId: string; delta: 1 | -1 };
/** Development web renderer uses the same real API. Native continues to use SQLite + SecureStore. */
export function LibraryProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session>();
  const [snapshot, setSnapshot] = useState<DemoSnapshot>(blank);
  const current = useRef(snapshot); current.current = snapshot;
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const pending = useRef<Pending[]>([]);
  function persist(next: DemoSnapshot, active: Session | null = session ?? null, list = watchlist) {
    localStorage.setItem(`brick.web.${active?.user.id ?? '__brick_local_guest_v1__'}`, JSON.stringify({ snapshot: next, watchlist: list, pending: pending.current }));
    current.current = next; setSnapshot(next);
  }
  function restoreGuest() {
    const saved = localStorage.getItem('brick.web.__brick_local_guest_v1__');
    const data = saved ? parseWebCache(saved) : { snapshot: { ...blank, cards: demoCatalog }, watchlist: [], pending: [] };
    pending.current = []; setWatchlist(data.watchlist); persist(data.snapshot, null, data.watchlist);
  }
  useEffect(() => { try { restoreGuest(); } catch { setError('Não foi possível abrir a coleção local. Nenhum dado foi apagado.'); } finally { setLoading(false); } }, []);
  async function api<T>(path: string, active: Session | undefined, body?: unknown): Promise<T> {
    const response = await fetch(`/_brick_api${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json', ...(active ? { Authorization: `Bearer ${active.token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(12000) });
    const data = await response.json(); if (!response.ok) throw new Error(data.message || 'Não foi possível conectar.'); return data as T;
  }
  async function run(action: () => Promise<void>) {
    if (lock.current) return; lock.current = true; setBusy(true); setError(''); setMessage('');
    try { await action(); } catch (e) { setError(operationMessage(e)); }
    finally { lock.current = false; setBusy(false); }
  }
  async function sync(active: Session) {
    for (const operation of [...pending.current]) { await api('/collection/operations', active, operation); pending.current = pending.current.filter(item => item.id !== operation.id); persist(current.current, active); }
    const [cards, collection] = await Promise.all([api<Card[]>('/cards', active), api<Entry[]>('/collection', active)]);
    validateCards(cards); validateEntries(collection, cards);
    persist({ ...current.current, cards: cards.map(card => ({ id: card.id, name: card.name, number: card.number, set: card.expansion, setId: card.setId, series: card.series, elementType: card.elementType, rarity: card.rarity, language: card.language ?? 'Não informado', image: card.image, description: 'Catálogo conectado.', category: card.category === 'Trainers' ? 'Treinador' : card.category ?? (card.id.startsWith('base1-') ? 'Pokémon' : 'Outras') })), collection }, active);
    setMessage('Coleção sincronizada.');
  }
  return <LibraryContext.Provider value={{ snapshot, loading, canSaveLocally: !loading && snapshot.cards.length > 0, catalogDemonstration: !session, busy, error, message, account: session?.user, displayName: 'Colecionador', watchlist,
    login: (email, password, register) => run(async () => {
      const active = validateSession(await api<Session>(register ? '/auth/register' : '/auth/login', undefined, { email, password }));
      setSession(active);
      const saved = localStorage.getItem(`brick.web.${active.user.id}`);
      if (saved) { const data = parseWebCache(saved); pending.current = data.pending; setWatchlist(data.watchlist); persist(data.snapshot, active, data.watchlist); }
      else { pending.current = []; setWatchlist([]); persist(blank, active, []); }
      await sync(active);
    }),
    logout: () => run(async () => { try { if (session) await api('/auth/logout', session, {}); } finally { setSession(undefined); current.current = blank; setSnapshot(blank); setWatchlist([]); pending.current = []; restoreGuest(); setMessage('Coleção local do aparelho.'); } }),
    reload: () => { void run(async () => { if (session) await sync(session); else restoreGuest(); }); },
    changeQuantity: (cardId, delta) => { void run(async () => {
      const active = session; const quantity = Math.max(0, Math.min(999, (current.current.collection.find(item => item.cardId === cardId)?.quantity ?? 0) + delta));
      const previous = pending.current;
      if (!current.current.cards.some(card => card.id === cardId)) throw new Error('Carta não encontrada.');
      if (quantity === (current.current.collection.find(item => item.cardId === cardId)?.quantity ?? 0)) return;
      pending.current = active ? [...previous, { id: crypto.randomUUID(), cardId, delta }] : [];
      try { persist({ ...current.current, collection: [...current.current.collection.filter(item => item.cardId !== cardId), ...(quantity ? [{ cardId, quantity }] : [])] }, active); } catch (failure) { pending.current = previous; throw failure; }
      if (active) { try { await sync(active); } catch { setMessage('Salvo neste navegador · sincronização pendente.'); } } else setMessage('Salvo neste navegador.');
    }); },
    toggleFavorite: id => { void run(async () => { persist({ ...current.current, favorites: current.current.favorites.includes(id) ? current.current.favorites.filter(item => item !== id) : [...current.current.favorites, id] }); }); },
    toggleWatchlist: id => { void run(async () => { const next = watchlist.includes(id) ? watchlist.filter(item => item !== id) : [...watchlist, id]; persist(current.current, session, next); setWatchlist(next); }); },
    recordView: id => { try { persist({ ...current.current, recent: [id, ...current.current.recent.filter(item => item !== id)].slice(0, 10) }); } catch { setError('Histórico local indisponível.'); } },
    setPreferences: (patch: Partial<InterfacePreferences>) => { void run(async () => { persist({ ...current.current, preferences: { ...current.current.preferences, ...patch } }); }); },
  }}>{children}</LibraryContext.Provider>;
}
