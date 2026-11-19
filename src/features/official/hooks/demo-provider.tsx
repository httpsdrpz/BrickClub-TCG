import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { createDemoRepository } from '../services/demo-repository';
import type { DemoRepository, DemoSnapshot, InterfacePreferences } from '../types';

interface DemoContext {
  snapshot: DemoSnapshot | null;
  loading: boolean;
  error: string;
  message: string;
  reload: () => void;
  changeQuantity: (id: string, delta: 1 | -1) => void;
  toggleFavorite: (id: string) => void;
  recordView: (id: string) => void;
  setPreferences: (patch: Partial<InterfacePreferences>) => void;
}
const Context = createContext<DemoContext | null>(null);

export function DemoProvider({ children, repository }: { children: ReactNode; repository?: DemoRepository }) {
  const [repo] = useState(() => repository ?? createDemoRepository());
  const [snapshot, setSnapshot] = useState<DemoSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    void repo.read().then(data => { if (active) setSnapshot(data); }).catch(() => { if (active) setError('Não foi possível carregar a demonstração. Tente novamente.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [repo, revision]);
  function update(action: () => DemoSnapshot, feedback?: string) {
    try { setSnapshot(action()); setError(''); if (feedback) setMessage(feedback); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível concluir.'); }
  }
  return <Context.Provider value={{ snapshot, loading, error, message,
    reload: () => setRevision(value => value + 1),
    changeQuantity: (id, delta) => update(() => repo.changeQuantity(id, delta), delta === 1 ? 'Carta adicionada à coleção de demonstração.' : 'Uma cópia removida.'),
    toggleFavorite: id => update(() => repo.toggleFavorite(id), 'Favoritos atualizados.'),
    recordView: id => update(() => repo.recordView(id)),
    setPreferences: patch => update(() => repo.setPreferences(patch), 'Preferência alterada nesta demonstração.'),
  }}>{children}</Context.Provider>;
}
export function useDemo() {
  const value = useContext(Context);
  if (!value) throw new Error('DemoProvider ausente.');
  return value;
}
