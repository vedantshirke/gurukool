/** Build-time config from EXPO_PUBLIC_* variables (README → First-time setup). */
export const config = {
  dataSource: (process.env.EXPO_PUBLIC_DATA_SOURCE ?? 'mock') as 'mock' | 'supabase',
  debugMenu: process.env.EXPO_PUBLIC_DEBUG_MENU === 'true',
} as const;
