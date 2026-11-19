import { createContext, useContext } from 'react';
import type { DemoSnapshot, InterfacePreferences } from '../official/types';
export interface Library {
  snapshot: DemoSnapshot | null; loading: boolean; busy: boolean; error: string; message: string;
  canSaveLocally?: boolean; catalogDemonstration?: boolean;
  account?: { id: string; email: string }; displayName: string; watchlist: readonly string[];
  reload: () => void; changeQuantity: (id: string, delta: 1 | -1) => void;
  toggleFavorite: (id: string) => void; toggleWatchlist: (id: string) => void;
  recordView: (id: string) => void; setPreferences: (patch: Partial<InterfacePreferences>) => void;
  login: (email: string, password: string, register: boolean) => Promise<void>; logout: () => Promise<void>;
}
export const LibraryContext = createContext<Library | null>(null);
export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error('LibraryProvider ausente.');
  return value;
}
