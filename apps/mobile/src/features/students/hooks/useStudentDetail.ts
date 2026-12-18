/** G19: one student with batch, tutor, every due (newest first), payments per due, reminders for this month. */
import { canMessage, leaveOn, reminderQueue, stillDue, studentMonthAttendance, type Due, type Payment } from '@gurukool/shared';
import { useQueries, useQuery } from '@tanstack/react-query';

import { useBatches, useStudents, useReminderSettings, useTutor } from '@/features/shared/hooks/useCore';
import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';
import { clock } from '@/services/clock';

export function useStudentDetail(id: string) {
  const { fees, reminders, attendance, calendar } = useRepositories();
  const today = clock.todayIST();
  const period = today.slice(0, 7);
  const students = useStudents();
  const batches = useBatches();
  const tutor = useTutor();
  const settings = useReminderSettings();
  // Make sure this month's dues exist before reading the history (they're created on demand).
  const month = useQuery({ queryKey: qk.dues(period), queryFn: () => fees.dues(period) });
  const history = useQuery({ queryKey: qk.dueHistory(id), queryFn: () => fees.dueHistory(id), enabled: month.isSuccess });
  const dues = history.data ?? [];
  const payments = useQueries({ queries: dues.map((d) => ({ queryKey: qk.paymentsForDue(d.id), queryFn: () => fees.paymentsForDue(d.id) })) });
  const current = dues.find((d) => d.period === period);
  const remindersQ = useQuery({ queryKey: qk.remindersForDue(current?.id ?? ''), queryFn: () => reminders.forDue(current!.id), enabled: !!current });

  const marks = useQuery({ queryKey: qk.attendanceStudent(id, period), queryFn: () => attendance.forStudent(id, period) });
  const todayEvents = useQuery({ queryKey: qk.calendarRange(today, today), queryFn: () => calendar.range(today, today) });

  const student = students.data?.find((s) => s.id === id);
  const isPending = students.isPending || batches.isPending || tutor.isPending || month.isPending || (month.isSuccess && history.isPending);
  const paymentsByDue = new Map<string, Payment[]>(dues.map((d, i) => [d.id, payments[i]?.data ?? []]));
  const earlierOpen = dues.filter((d) => d.period < period && (d.status === 'due' || d.status === 'partial' || d.status === 'claimed'));
  // Remind only when something is actually due by today (one combined message, like G10).
  // Spec 102: never for a parent who stopped Gurukool messages.
  const remind = student && canMessage(student) ? reminderQueue(dues, today, new Set(), settings.data)[0] : undefined;
  // "Record payment" settles the oldest open due first.
  const oldestOpen: Due | undefined = [...dues].reverse().find((d) => (d.status === 'due' || d.status === 'partial') && stillDue(d) > 0);

  return {
    isPending,
    student,
    batch: batches.data?.find((b) => b.id === student?.batchId),
    tutor: tutor.data ?? null,
    dues,
    current,
    earlierOpen,
    paymentsByDue,
    remindersSent: remindersQ.data?.length ?? 0,
    remind,
    oldestOpen,
    /** This month's marks, counted (spec 004). */
    attendance: studentMonthAttendance(marks.data ?? [], period),
    /** The leave covering today, if any. */
    leaveToday: leaveOn(id, today, todayEvents.data ?? []),
    today,
  };
}
