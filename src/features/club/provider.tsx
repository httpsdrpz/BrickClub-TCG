import { operationMessage } from '../../shared/errors';
import { demoCatalog } from '../official/mocks/catalog';
import { parseSavedSession, parsePreferences, validateSession, validatePreferences } from './integrity';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { openLocalDatabase } from '../../data/local/database';
import { changeLocal, initializeLocalCatalog, LOCAL_GUEST_SCOPE, loadLocal, pendingCount, request, synchronize, type Card, type Entry, type Session } from './service';
type Preferences = { name: string; compact: boolean; favorites?: string[]; watchlist?: string[]; notifications?: boolean; collectionUpdates?: boolean };
type Club = { session?: Session; cards: Card[]; entries: Entry[]; pending: number; busy: boolean; loading: boolean; message: string; error: string; preferences: Preferences; login: (email: string, password: string, register: boolean) => Promise<void>; logout: () => Promise<void>; sync: () => Promise<void>; change: (card: Card, delta: number) => Promise<void>; savePreferences: (value: Preferences) => Promise<void> };
const Context = createContext<Club | null>(null);
export function ClubProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(); const [cards, setCards] = useState<Card[]>([]); const [entries, setEntries] = useState<Entry[]>([]); const [pending, setPending] = useState(0); const [busy, setBusy] = useState(false); const [loading, setLoading] = useState(true); const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [preferences, setPreferences] = useState<Preferences>({ name: 'Colecionador', compact: false });
  const lock = useRef(false);
  async function run(task: () => Promise<void>) { if (lock.current) return; lock.current = true; setBusy(true); setError(''); setMessage(''); try { await task(); } catch (e) { setError(operationMessage(e)); } finally { lock.current = false; setBusy(false); } }
  async function local(active: {user:{id:string}}) { const data = await loadLocal(active.user.id); setCards(data.cards); setEntries(data.entries); setPending(await pendingCount(active.user.id)); const db = await openLocalDatabase(); await db.execAsync('CREATE TABLE IF NOT EXISTS club_preferences(user_id TEXT PRIMARY KEY,value TEXT NOT NULL)'); const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM club_preferences WHERE user_id=?', active.user.id); setPreferences(row ? parsePreferences(row.value) : { name: 'Colecionador', compact: false }); }
  async function localGuest() {
    await initializeLocalCatalog(LOCAL_GUEST_SCOPE, demoCatalog.map(card => ({ id: card.id, name: card.name, number: card.number, expansion: card.set, rarity: card.rarity, language: card.language, image: card.image, category: 'Pokémon' })));
    await local({user:{id:LOCAL_GUEST_SCOPE}});
  }
  async function syncActive(active: Session) { try { const data = await synchronize(active); setCards(data.cards); setEntries(data.entries); setMessage('Coleção sincronizada.'); } finally { setPending(await pendingCount(active.user.id)); } }
  useEffect(() => { void run(async () => { const saved = await SecureStore.getItemAsync('brickclub.session'); if (saved) { const active = parseSavedSession(saved); await local(active); setSession(active); setLoading(false); try { await syncActive(active); } catch { setMessage('Modo offline · dados locais disponíveis. Entre novamente se a sessão expirou.'); } } else { await localGuest(); } }).finally(() => setLoading(false)); }, []);
  useEffect(() => {
    if (!session) return;
    const active = session;
    let foreground = AppState.currentState === 'active';
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = () => { if (foreground) void run(() => syncActive(active)); };
    const stop = () => { if (timer !== undefined) clearInterval(timer); timer = undefined; };
    const start = () => { if (timer === undefined) timer = setInterval(sync, 30000); };
    if (foreground) start();
    const sub = AppState.addEventListener('change', state => {
      const next = state === 'active';
      if (next === foreground) return;
      foreground = next;
      if (next) { sync(); start(); } else stop();
    });
    return () => { foreground = false; sub.remove(); stop(); };
  }, [session]);
  return <Context.Provider value={{ session, cards, entries, pending, busy, loading, message, error, preferences,
    login: (email, password, register) => run(async () => { const active = validateSession(await request<Session>(register ? '/auth/register' : '/auth/login', undefined, { email: email.trim(), password })); await SecureStore.setItemAsync('brickclub.session', JSON.stringify(active)); await local(active); setSession(active); try { await syncActive(active); } catch { setMessage('Conta conectada. Não foi possível sincronizar; tente novamente no perfil.'); } }),
    logout: () => run(async () => { if (!session) return; try { await request('/auth/logout', session.token, {}); } catch { /* Local sign-out stays available offline. */ } await SecureStore.deleteItemAsync('brickclub.session'); setSession(undefined); setCards([]); setEntries([]); setPending(0); setPreferences({ name: 'Colecionador', compact: false }); await localGuest(); setMessage('Coleção local do aparelho. Pendências da conta foram preservadas.'); }),
    sync: () => run(async () => { if (session) await syncActive(session); else { const saved = await SecureStore.getItemAsync('brickclub.session'); if (saved) { const active = parseSavedSession(saved); await local(active); setSession(active); } else { await localGuest(); } } }),
    change: (card, delta) => run(async () => { const scope = session?.user.id ?? LOCAL_GUEST_SCOPE; setEntries(await changeLocal(scope, card.id, delta)); setPending(await pendingCount(scope)); setMessage('Salvo neste aparelho.'); if (session) { try { await syncActive(session); } catch { setMessage('Salvo neste aparelho · sincronização pendente.'); } } }),
    savePreferences: value => run(async () => { const scope = session?.user.id ?? LOCAL_GUEST_SCOPE; const db = await openLocalDatabase(); await db.runAsync('INSERT OR REPLACE INTO club_preferences VALUES(?,?)', scope, JSON.stringify(validatePreferences(value))); setPreferences(value); setMessage('Preferências salvas neste aparelho.'); }),
  }}>{children}</Context.Provider>;
}
export function useClub() { const club = useContext(Context); if (!club) throw new Error('ClubProvider ausente'); return club; }
