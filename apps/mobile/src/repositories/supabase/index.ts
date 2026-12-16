/**
 * The `supabase` data source (spec 100). RepositoryProvider requires this file only in that mode, so mock builds,
 * Expo Go in mock mode and the mock tests never load supabase-js or expo-sqlite.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { mockStore, type MockStore } from '../mock';
import type { Repositories } from '../types';
import { createSupabaseSettings, createSupabaseTutor } from './account';
import { createSupabaseAuth } from './auth';
import { createSupabaseBatches, createSupabaseStudents } from './classes';
import { createSupabase } from './client';
import { createHybridRepositories } from './hybrid';

export function createSupabaseRepositories(client: SupabaseClient = createSupabase(), store: MockStore = mockStore): Repositories & { ready(): Promise<void> } {
  const tutor = createSupabaseTutor(client);
  return createHybridRepositories(
    {
      auth: createSupabaseAuth(client, { onSignedOut: () => store.reset('fresh') }),
      tutor,
      settings: createSupabaseSettings(client, tutor),
      batches: createSupabaseBatches(client),
      students: createSupabaseStudents(client),
    },
    store,
  );
}
