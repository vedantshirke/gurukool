/** G33 / G37: buy, restore, cancel, resume, switch. Every result puts the new tutor in the cache, so gates flip at once. */
import type { BillingProduct, Tutor } from '@gurukool/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';

export function useProducts() {
  const { billing } = useRepositories();
  return useQuery({ queryKey: ['billing', 'products'], queryFn: () => billing.products(), staleTime: Infinity });
}

function useSetTutor() {
  const qc = useQueryClient();
  return (t: Tutor) => qc.setQueryData(qk.tutor, t);
}

export function usePurchase() {
  const { billing } = useRepositories();
  const setTutor = useSetTutor();
  return useMutation({
    mutationFn: (id: BillingProduct['id']) => billing.purchase(id),
    onSuccess: (r) => {
      if (r.status === 'purchased') setTutor(r.tutor);
    },
  });
}

export function useRestore() {
  const { billing } = useRepositories();
  const setTutor = useSetTutor();
  return useMutation({
    mutationFn: () => billing.restore(),
    onSuccess: (r) => {
      if (r.status === 'restored') setTutor(r.tutor);
    },
  });
}

/** cancel / resume / switchToYearly. */
export function usePlanChange(action: 'cancel' | 'resume' | 'switchToYearly') {
  const { billing } = useRepositories();
  const setTutor = useSetTutor();
  return useMutation({ mutationFn: () => billing[action](), onSuccess: setTutor });
}
