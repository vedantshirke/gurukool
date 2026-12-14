/**
 * Debug-menu UI state (G99 only). Mirrors what the debug actions changed so the menu re-renders; the data itself
 * lives in the mock store and reaches screens through repositories + TanStack Query, never through this store.
 */
import type { Plan } from '@gurukool/shared';
import { create } from 'zustand';

import { clock } from '@/services/clock';

export type AccountKind = 'seeded' | 'empty' | 'onboarding' | 'signedOut';

type DevState = {
  today: string;
  dayOffset: number;
  plan: Plan;
  nextPurchase: 'succeed' | 'cancel' | 'fail';
  account: AccountKind;
  set: (patch: Partial<Omit<DevState, 'set'>>) => void;
};

export const useDevState = create<DevState>((set) => ({
  today: clock.todayIST(),
  dayOffset: 0,
  plan: 'free',
  nextPurchase: 'succeed',
  account: 'signedOut',
  set: (patch) => set(patch),
}));
