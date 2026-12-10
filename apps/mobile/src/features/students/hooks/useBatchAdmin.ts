/** G20/G21: batches with student counts and this month's collection; create and update. */
import { feeSummary, type Batch } from '@gurukool/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useMonthDues } from '@/features/fees/hooks/useFees';
import { useBatches, useStudents } from '@/features/shared/hooks/useCore';
import type { BatchInput } from '@/features/shared/components/BatchForm';
import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';
import { clock } from '@/services/clock';

export type BatchOverview = { batch: Batch; students: number; paidShare: number | null };

export function useBatchOverview() {
  const batches = useBatches();
  const students = useStudents();
  const dues = useMonthDues(clock.todayIST().slice(0, 7));
  const isPending = batches.isPending || students.isPending || dues.isPending;
  const active = (students.data ?? []).filter((s) => s.active);
  const items: BatchOverview[] = (batches.data ?? []).map((batch) => {
    const ids = new Set(active.filter((s) => s.batchId === batch.id).map((s) => s.id));
    const sum = feeSummary((dues.data ?? []).filter((d) => ids.has(d.studentId)));
    return { batch, students: ids.size, paidShare: sum.expected ? sum.progress : null };
  });
  return { isPending, isError: batches.isError || students.isError, items, refetch: () => Promise.all([batches.refetch(), students.refetch(), dues.refetch()]) };
}

export function useSaveBatch(id?: string) {
  const { batches } = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: BatchInput) => (id ? batches.update(id, input) : batches.create(input)),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.batches }),
  });
}
