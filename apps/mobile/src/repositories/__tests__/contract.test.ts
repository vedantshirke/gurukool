import { createMockRepositories, createMockStore, MOCK_OTP_CODE, SEED_PHONE } from '../mock';
import { runRepositoryContract } from '../testing/contract';

runRepositoryContract('mock', () => {
  const store = createMockStore();
  return {
    repos: createMockRepositories(store),
    knownPhone: SEED_PHONE,
    otpCode: MOCK_OTP_CODE,
    markClaimed: async (dueId) => {
      const d = store.state.dues.get(dueId);
      if (!d) throw new Error(`No due ${dueId}`);
      store.state.dues.set(dueId, { ...d, status: 'claimed', claimedAt: '2026-11-17T20:42:00+05:30', claimUtrLast4: '4821' });
    },
  };
});
