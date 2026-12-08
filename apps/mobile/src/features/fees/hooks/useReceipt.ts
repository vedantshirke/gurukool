/** G12: a payment with its due, student, batch and tutor. */
import { useQuery } from '@tanstack/react-query';

import { useBatches, useStudents, useTutor } from '@/features/shared/hooks/useCore';
import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';

export function useReceipt(paymentId: string) {
  const { fees } = useRepositories();
  const payment = useQuery({ queryKey: qk.payment(paymentId), queryFn: () => fees.payment(paymentId) });
  const dueId = payment.data?.dueId;
  const due = useQuery({ queryKey: qk.due(dueId ?? ''), queryFn: () => fees.due(dueId!), enabled: !!dueId });
  const tutor = useTutor();
  const students = useStudents();
  const batches = useBatches();
  const student = students.data?.find((s) => s.id === due.data?.studentId);
  const batch = batches.data?.find((b) => b.id === student?.batchId);
  const isPending = payment.isPending || (!!dueId && due.isPending) || tutor.isPending || students.isPending || batches.isPending;
  return { isPending, payment: payment.data ?? null, due: due.data ?? null, student, batch, tutor: tutor.data ?? null };
}
