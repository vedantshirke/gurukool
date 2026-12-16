/**
 * Supabase client for the `supabase` data source (spec 100). Loaded only by RepositoryProvider when
 * EXPO_PUBLIC_DATA_SOURCE=supabase, so mock builds and their tests never evaluate it.
 * The session is kept in expo-sqlite's localStorage (Expo's recommended setup; in Expo Go) and refreshed while the
 * app is in the foreground.
 */
import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { config } from '@/lib/config';

export function createSupabase(url = config.supabaseUrl, key = config.supabasePublishableKey): SupabaseClient {
  if (!url || !key) {
    throw new Error('EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set for the supabase data source (README → Backend).');
  }
  const client = createClient(url, key, {
    auth: { storage: globalThis.localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  if (Platform.OS !== 'web') {
    AppState.addEventListener('change', (state) => {
      if (state === 'active') void client.auth.startAutoRefresh();
      else void client.auth.stopAutoRefresh();
    });
  }
  return client;
}
