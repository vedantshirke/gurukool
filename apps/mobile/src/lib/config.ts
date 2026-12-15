/** Build-time config from EXPO_PUBLIC_* variables (README → First-time setup, Backend). */
export const config = {
  dataSource: (process.env.EXPO_PUBLIC_DATA_SOURCE ?? 'mock') as 'mock' | 'supabase',
  debugMenu: process.env.EXPO_PUBLIC_DEBUG_MENU === 'true',
  /** Spec 100. Only the publishable key ever goes in the app; RLS guards every table. */
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
} as const;
