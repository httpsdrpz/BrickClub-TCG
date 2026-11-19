import type { ReactNode } from 'react';
import { DemoProvider, useDemo } from '../../src/features/official/hooks/demo-provider';
import type { Library } from '../../src/features/library/context';
export function LibraryProvider({ children }: { children: ReactNode }) { return <DemoProvider>{children}</DemoProvider>; }
export function useLibrary(): Library {
  return { ...useDemo(), busy: false, account: { id: 'test-only', email: 'test@example.test' }, displayName: 'Teste', watchlist: [], toggleWatchlist: () => {}, login: async () => {}, logout: async () => {} };
}
