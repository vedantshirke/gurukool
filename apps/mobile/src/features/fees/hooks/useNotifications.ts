/** G14: the feed joined to dues, payments and students; opening the screen marks everything read. */
import { istDateOf } from '@gurukool/shared';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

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
  const dues = useQueries({ queries: [...new Set(items.map((n) => n.dueId))].map((id) => ({ queryKey: qk.due(id), queryFn: () => fees.due(id) })) });
  const payments = useQueries({
    queries: items.flatMap((n) => (n.paymentId ? [n.paymentId] : [])).map((id) => ({ queryKey: qk.payment(id), queryFn: () => fees.payment(id) })),
  });

  // What was unread when the screen opened stays marked as new for this visit.
  const unreadAtOpen = useRef<Set<string> | null>(null);
  if (unreadAtOpen.current === null && list.data) unreadAtOpen.current = new Set(list.data.filter((n) => !n.readAt).map((n) => n.id));

  const markRead = useMutation({ mutationFn: () => notifications.markAllRead(), onSuccess: () => qc.invalidateQueries({ queryKey: qk.notifications }) });
  const hasUnread = items.some((n) => !n.readAt);
  const { mutate } = markRead;
  useEffect(() => {
    if (hasUnread) mutate();
  }, [hasUnread, mutate]);

  const dueById = new Map(dues.flatMap((q) => (q.data ? [[q.data.id, q.data] as const] : [])));
  const payById = new Map(payments.flatMap((q) => (q.data ? [[q.data.id, q.data] as const] : [])));
  const studentById = new Map((students.data ?? []).map((s) => [s.id, s]));
  const rows = items.flatMap((n) => {
    const due = dueById.get(n.dueId);
    const student = due ? studentById.get(due.studentId) : undefined;
    if (!due || !student) return [];
    return [{ n, due, student, payment: n.paymentId ? payById.get(n.paymentId) : undefined, day: istDateOf(n.createdAt), isNew: unreadAtOpen.current?.has(n.id) ?? false }];
  });
  const isPending = list.isPending || students.isPending || dues.some((q) => q.isPending) || payments.some((q) => q.isPending);
  return { isPending, isError: list.isError, rows };
}
