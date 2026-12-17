/** Fee reads and writes for G08–G11. Joins dues to students/batches here so screens stay presentational. */
import { canMessage, feeSummary, homeBuckets, isOverdue, reminderQueue, stillDue, type Batch, type Due, type Payment, type Student } from '@gurukool/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ChipStatus } from '@/components/ui';
import { useBatches, useStudents, useReminderSettings, useTutor } from '@/features/shared/hooks/useCore';
import { FEE_KEYS, qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';
import { clock } from '@/services/clock';

export type FeeRowData = {
  due: Due;
  student: Student;
  batch?: Batch;
  /** What the row shows: still due for open dues, the full amount once paid. */
  amount: number;
  chip: ChipStatus;
  /** Days past the due date (0 when not late). */
  late: number;
  earlierMonth: boolean;
  latestPaymentId?: string;
};

export function chipFor(due: Due, today: string): ChipStatus {
  if (due.status === 'claimed') return 'claimed';
  if (due.status === 'paid') return 'paid';
  if (due.status === 'waived') return 'waived';
  if (isOverdue(due, today)) return 'overdue';
  return due.status === 'partial' ? 'partial' : 'due';
}

export function useMonthDues(period: string) {
  const { fees } = useRepositories();
  return useQuery({ queryKey: qk.dues(period), queryFn: () => fees.dues(period) });
}

export function useOutstanding() {
  const { fees } = useRepositories();
  return useQuery({ queryKey: qk.outstanding, queryFn: () => fees.outstanding() });
}

export function useMonthPayments(period: string) {
  const { fees } = useRepositories();
  return useQuery({ queryKey: qk.payments(period), queryFn: () => fees.payments(period) });
}

export function useRemindedToday(today: string) {
  const { reminders } = useRepositories();
  return useQuery({ queryKey: qk.reminders(today), queryFn: () => reminders.sentOn(today) });
}

export function useNotificationsList() {
  const { notifications } = useRepositories();
  return useQuery({ queryKey: qk.notifications, queryFn: () => notifications.list() });
}

function toRows(dues: Due[], students: Student[], batches: Batch[], payments: Payment[], today: string): FeeRowData[] {
  const sById = new Map(students.map((s) => [s.id, s]));
  const bById = new Map(batches.map((b) => [b.id, b]));
  const latest = new Map<string, Payment>();
  for (const p of payments) if (!latest.has(p.dueId) || latest.get(p.dueId)!.receivedOn <= p.receivedOn) latest.set(p.dueId, p);
  const period = today.slice(0, 7);
  return dues.flatMap((due) => {
    const student = sById.get(due.studentId);
    if (!student) return [];
    const late = isOverdue(due, today) ? Math.round((Date.parse(today) - Date.parse(due.dueDate)) / 86_400_000) : 0;
    return [
      {
        due,
        student,
        batch: bById.get(student.batchId),
        amount: due.status === 'paid' ? due.amount : stillDue(due),
        chip: chipFor(due, today),
        late,
        earlierMonth: due.period !== period,
        latestPaymentId: latest.get(due.id)?.id,
      },
    ];
  });
}

/** Everything Home (G08 / G15) needs. */
export function useHome() {
  const today = clock.todayIST();
  const period = today.slice(0, 7);
  const tutor = useTutor();
  const settings = useReminderSettings();
  const students = useStudents();
  const batches = useBatches();
  const month = useMonthDues(period);
  const outstanding = useOutstanding();
  const payments = useMonthPayments(period);
  const reminded = useRemindedToday(today);
  const notifications = useNotificationsList();
  const all = [tutor, students, batches, month, outstanding, payments, reminded, notifications];

  const isPending = all.some((q) => q.isPending);
  const isError = all.some((q) => q.isError);
  const refetch = () => Promise.all(all.map((q) => q.refetch()));
  const isRefetching = all.some((q) => q.isRefetching);

  if (isPending) return { state: 'loading' as const, refetch, isRefetching, today, period };
  if (isError) return { state: 'error' as const, refetch, isRefetching, today, period };

  const ss = students.data ?? [];
  const bs = batches.data ?? [];
  if (ss.length === 0) return { state: 'firstDay' as const, tutor: tutor.data ?? null, batches: bs, refetch, isRefetching, today, period };

  const monthDues = month.data ?? [];
  const buckets = homeBuckets([...monthDues, ...(outstanding.data ?? [])], today);
  const rows = (ds: Due[]) => toRows(ds, ss, bs, payments.data ?? [], today);
  const remindedIds = new Set((reminded.data ?? []).map((r) => r.dueId));
  const queue = reminderQueue(outstanding.data ?? [], today, remindedIds, settings.data);

  return {
    state: 'ready' as const,
    tutor: tutor.data ?? null,
    today,
    period,
    summary: feeSummary(monthDues),
    hasMonthDues: monthDues.length > 0,
    sections: {
      needsOk: rows(buckets.needsOk),
      overdue: rows(buckets.overdue),
      upcoming: rows(buckets.upcoming),
      paid: rows(buckets.paid),
    },
    /** Parents (not dues) left to remind today — one combined message each. */
    toRemind: queue.filter((q) => !q.sentToday && canMessage(ss.find((s) => s.id === q.studentId) ?? {})).length,
    /** Unread notifications (bell dot + its spoken count). */
    unread: (notifications.data ?? []).filter((n) => !n.readAt).length,
    refetch,
    isRefetching,
  };
}

/** One due with its student (sheets G09 / G11). */
export function useDueDetail(dueId: string) {
  const students = useStudents();
  const batches = useBatches();
  const outstanding = useOutstanding();
  // A due may be from any month: look in outstanding first, then this month's list.
  const period = clock.todayIST().slice(0, 7);
  const month = useMonthDues(period);
  const due = outstanding.data?.find((d) => d.id === dueId) ?? month.data?.find((d) => d.id === dueId);
  const student = students.data?.find((s) => s.id === due?.studentId);
  const batch = batches.data?.find((b) => b.id === student?.batchId);
  return {
    isPending: students.isPending || outstanding.isPending || month.isPending,
    due,
    student,
    batch,
  };
}

function useFeeMutation<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(FEE_KEYS.map((queryKey) => qc.invalidateQueries({ queryKey: [...queryKey] }))),
  });
}

export function useConfirmClaim() {
  const { fees } = useRepositories();
  return useFeeMutation((dueId: string) => fees.confirmClaim(dueId));
}

export function useRejectClaim() {
  const { fees } = useRepositories();
  return useFeeMutation((dueId: string) => fees.rejectClaim(dueId));
}

export function useRecordPayment() {
  const { fees } = useRepositories();
  return useFeeMutation(({ dueId, ...input }: { dueId: string } & Pick<Payment, 'amount' | 'method' | 'receivedOn'>) =>
    fees.recordPayment(dueId, input),
  );
}
