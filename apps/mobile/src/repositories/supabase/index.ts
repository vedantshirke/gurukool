/**
 * The `supabase` data source (specs 100–101). RepositoryProvider requires this file only in that mode, so mock builds,
 * Expo Go in mock mode and the mock tests never load supabase-js or expo-sqlite.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { mockStore, type MockStore } from '../mock';
import type { Repositories } from '../types';
import { createSupabaseSettings, createSupabaseTutor } from './account';
import { createSupabaseAuth } from './auth';
import { createSupabaseBatches, createSupabaseStudents } from './classes';
import { createSupabaseFees } from './fees';
import { createSupabase } from './client';
import { createHybridRepositories } from './hybrid';
import { createSupabaseNotifications } from './notifications';

export function createSupabaseRepositories(client: SupabaseClient = createSupabase(), store: MockStore = mockStore): Repositories & { ready(): Promise<void> } {
  const tutor = createSupabaseTutor(client);
  const repos = createHybridRepositories(
    {
      auth: createSupabaseAuth(client, { onSignedOut: () => store.reset('fresh') }),
      tutor,
      settings: createSupabaseSettings(client, tutor),
      batches: createSupabaseBatches(client),
      students: createSupabaseStudents(client),
      fees: createSupabaseFees(client),
      notifications: createSupabaseNotifications(client),
    },
    store,
  );
  repos.devTools = {
    async claimDue(dueId, utrLast4) {
      const { error } = await client.rpc('claim_due', { p_due_id: dueId, p_utr_last4: utrLast4 ?? null });
      if (error) throw new Error(error.message.includes('not_allowed') ? 'Debug claims are off on this backend (no debug_claims row in dev_flags).' : error.message);
    },
    // The same functions the pay site calls (anon); a signed-in tutor may call them too.
    async parentMessages(payToken, on) {
      const { error } = await client.rpc('set_messages', { p_token: payToken, p_on: on });
      if (error) throw new Error(error.message);
    },
    async parentRequestsDeletion(payToken) {
      const { error } = await client.rpc('request_deletion', { p_token: payToken });
      if (error) throw new Error(error.message);
    },
  };
  return repos;
}
