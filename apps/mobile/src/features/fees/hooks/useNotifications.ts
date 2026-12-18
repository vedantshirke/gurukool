/** G14: the feed joined to dues, payments and students. Unread items show as new; leaving the screen marks all read. */
import { istDateOf } from '@gurukool/shared';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useStudents } from '@/features/shared/hooks/useCore';
import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';

import { useNotificationsList } from './useFees';

export function useNotificationFeed() {
  const { fees, notifications } = useRepositories();
  const qc = useQueryClient();
  const list = useNotificationsList();
  const students = useStudents();
  const items = list.data ?? [];
  const dueIds = [...new Set(items.flatMap((n) => (n.dueId ? [n.dueId] : [])))];
  const dues = useQueries({ queries: dueIds.map((id) => ({ queryKey: qk.due(id), queryFn: () => fees.due(id) })) });
  const payments = useQueries({
    queries: items.flatMap((n) => (n.paymentId ? [n.paymentId] : [])).map((id) => ({ queryKey: qk.payment(id), queryFn: () => fees.payment(id) })),
  });

  const markRead = useMutation({ mutationFn: () => notifications.markAllRead(), onSuccess: () => qc.invalidateQueries({ queryKey: qk.notifications }) });
  const { mutate } = markRead;
  // Mark read on leaving, so the tutor still sees which ones are new while the screen is open.
  useEffect(() => () => mutate(), [mutate]);

  const dueById = new Map(dues.flatMap((q) => (q.data ? [[q.data.id, q.data] as const] : [])));
  const payById = new Map(payments.flatMap((q) => (q.data ? [[q.data.id, q.data] as const] : [])));
  const studentById = new Map((students.data ?? []).map((s) => [s.id, s]));
  const rows = items.flatMap((n) => {
    // Spec 102: a parent's page action (stop / restart messages, delete request) is about the student, not a due.
    const due = n.dueId ? dueById.get(n.dueId) : undefined;
    const student = n.studentId ? studentById.get(n.studentId) : due ? studentById.get(due.studentId) : undefined;
    if (!student || (n.dueId && !due)) return [];
    return [{ n, due, student, payment: n.paymentId ? payById.get(n.paymentId) : undefined, day: istDateOf(n.createdAt), isNew: !n.readAt }];
  });
  const isPending = list.isPending || students.isPending || dues.some((q) => q.isPending) || payments.some((q) => q.isPending);
  return { isPending, isError: list.isError, rows };
}
