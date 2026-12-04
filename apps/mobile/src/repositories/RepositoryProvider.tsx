import { createContext, useContext, useMemo } from 'react';

import { config } from '@/lib/config';

import { createMockRepositories } from './mock';
import type { Repositories } from './types';

const Ctx = createContext<Repositories | null>(null);

/** Picks the adapter set from EXPO_PUBLIC_DATA_SOURCE. Only `mock` exists until spec 100. */
export function RepositoryProvider({ children, repos: injected }: { children: React.ReactNode; /** Tests only. */ repos?: Repositories }) {
  const repos = useMemo(() => {
    if (injected) return injected;
    if (config.dataSource !== 'mock') console.warn(`Data source "${config.dataSource}" isn't built yet — using mock.`);
    return createMockRepositories();
  }, [injected]);
  return <Ctx.Provider value={repos}>{children}</Ctx.Provider>;
}

export function useRepositories(): Repositories {
  const r = useContext(Ctx);
  if (!r) throw new Error('useRepositories() outside <RepositoryProvider>');
  return r;
}
