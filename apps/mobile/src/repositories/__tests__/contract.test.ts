import { createMockRepositories, createMockStore, MOCK_OTP_CODE, SEED_PHONE, simulateParentClaim } from '../mock';
import { runRepositoryContract } from '../testing/contract';

runRepositoryContract('mock', () => {
  const store = createMockStore();
  return {
    repos: createMockRepositories(store),
    knownPhone: SEED_PHONE,
    otpCode: MOCK_OTP_CODE,
    markClaimed: async (dueId) => simulateParentClaim(store, dueId, '2026-11-17T20:42:00+05:30', '4821'),
    nextPurchase: (outcome) => {
      store.state.billing.next = outcome;
    },
  };
});
