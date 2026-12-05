import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';

import { nextOnboardingStep } from '../lib/nextStep';

export function useSession() {
  const { auth } = useRepositories();
  return useQuery({ queryKey: qk.session, queryFn: () => auth.session() });
}

export function useRequestOtp() {
  const { auth } = useRepositories();
  return useMutation({ mutationFn: (phone: string) => auth.requestOtp(phone) });
}

/** Verifies the code, loads the account it signed into, and returns where to go next (G04 … Home). */
export function useVerifyOtp() {
  const repos = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ phone, code }: { phone: string; code: string }) => {
      const { isNewAccount } = await repos.auth.verifyOtp(phone, code);
      const [session, tutor, batches] = await Promise.all([repos.auth.session(), repos.tutor.me(), repos.batches.list()]);
      // Another account may have been on this phone before: drop everything cached, then seed the essentials.
      qc.clear();
      qc.setQueryData(qk.session, session);
      qc.setQueryData(qk.tutor, tutor);
      qc.setQueryData(qk.batches, batches);
      return { isNewAccount, next: nextOnboardingStep({ session, tutor, batchCount: batches.length }) };
    },
  });
}
