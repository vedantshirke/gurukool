import { createContext, useContext, useMemo } from 'react';

import { config } from '@/lib/config';

import { createMockRepositories } from './mock';
import type { Repositories } from './types';

const Ctx = createContext<Repositories | null>(null);

/**
 * Picks the adapter set from EXPO_PUBLIC_DATA_SOURCE: `mock` (default) or `supabase` (spec 100, hybrid). The Supabase
 * set is required lazily so mock builds never load supabase-js or expo-sqlite.
 */
export function RepositoryProvider({ children, repos: injected }: { children: React.ReactNode; /** Tests only. */ repos?: Repositories }) {
  const repos = useMemo(() => {
    if (injected) return injected;
    if (config.dataSource === 'supabase') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy: keep Supabase out of mock builds
      const { createSupabaseRepositories } = require('./supabase') as typeof import('./supabase');
      return createSupabaseRepositories();
    }
    return createMockRepositories();
  }, [injected]);
  return <Ctx.Provider value={repos}>{children}</Ctx.Provider>;
}

export function useRepositories(): Repositories {
  const r = useContext(Ctx);
  if (!r) throw new Error('useRepositories() outside <RepositoryProvider>');
  return r;
}
