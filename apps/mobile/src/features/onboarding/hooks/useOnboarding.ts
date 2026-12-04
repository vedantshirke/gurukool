import type { Batch, Tutor } from '@gurukool/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';
import type { NewTutor } from '@/repositories/types';
import { clock } from '@/services/clock';

import { nextOnboardingStep } from '../lib/nextStep';
import { useSession } from './useAuth';

export function useTutor(enabled = true) {
  const { tutor } = useRepositories();
  return useQuery({ queryKey: qk.tutor, queryFn: () => tutor.me(), enabled });
}

export function useBatches(enabled = true) {
  const { batches } = useRepositories();
  return useQuery({ queryKey: qk.batches, queryFn: () => batches.list(), enabled });
}

/** G00: the route to open, or undefined while loading. Any error counts as signed out. */
export function useLaunchRoute() {
  const session = useSession();
  const signedIn = !!session.data;
  const tutor = useTutor(signedIn);
  const batches = useBatches(signedIn);
  if (session.isPending) return undefined;
  if (session.isError || !signedIn) return nextOnboardingStep({ session: null, tutor: null, batchCount: 0 });
  if (tutor.isPending || batches.isPending) return undefined;
  if (tutor.isError || batches.isError) return nextOnboardingStep({ session: null, tutor: null, batchCount: 0 });
  return nextOnboardingStep({ session: session.data, tutor: tutor.data, batchCount: batches.data.length });
}

/** G04/G05: creates the tutor the first time, updates it after. */
export function useSaveTutor() {
  const repos = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<NewTutor>): Promise<Tutor> => {
      const existing = await repos.tutor.me();
      return existing ? repos.tutor.update(input) : repos.tutor.create(input as NewTutor);
    },
    onSuccess: (t) => qc.setQueryData(qk.tutor, t),
  });
}

/** G06: creates the first batch — or returns the existing one, so Back + Create never duplicates. */
export function useCreateFirstBatch() {
  const repos = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Omit<Batch, 'id' | 'active'>): Promise<Batch> => {
      const [first] = await repos.batches.list();
      return first ?? repos.batches.create(input);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.batches }),
  });
}

/** G07: marks onboarding done. */
export function useCompleteOnboarding() {
  const repos = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repos.tutor.update({ onboardedAt: clock.now().toISOString() }),
    onSuccess: (t) => qc.setQueryData(qk.tutor, t),
  });
}
