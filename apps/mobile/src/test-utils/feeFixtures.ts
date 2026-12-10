import { QueryClient } from '@tanstack/react-query';

import { debugActions } from '@/debug/actions';
import { createMockStore } from '@/repositories/mock';

/** 18 Nov 2026, 10:00 IST — the designs' "today". Pin it with clock.setNow(DESIGN_NOW). */
export const DESIGN_NOW = '2026-11-18T04:30:00Z';

/** Sunita's seed after the debug menu's "Seed overdue fees": 1 claim, 1 paid, October unpaid. */
export function seededStore() {
  const store = createMockStore();
  debugActions.seedOverdue({ queryClient: new QueryClient(), store });
  return store;
}
