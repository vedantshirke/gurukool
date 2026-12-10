/** G22: one batch on one day — the class state, the roster with leave, saved marks and the save mutation. */
import { classOn, currentBatch, defaultMarks, leaveOn, rosterFor, type Attendance, type Batch } from '@gurukool/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useBatches, useStudents, useTutor } from '@/features/shared/hooks/useCore';
import { istClockOf } from '@/lib/dates';
import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';
import { clock } from '@/services/clock';

/** Events touching one day (holidays, leaves, class changes). */
export function useDayEvents(date: string) {
  const { calendar } = useRepositories();
  return useQuery({ queryKey: qk.calendarRange(date, date), queryFn: () => calendar.range(date, date) });
}

/** The batch G22 opens on: the class on now, else next today, else the last one today, else the first. */
export function useDefaultBatch(): { isPending: boolean; batch?: Batch } {
  const batches = useBatches();
  const today = clock.todayIST();
  const events = useDayEvents(today);
  if (batches.isPending || events.isPending) return { isPending: true };
  return { isPending: false, batch: currentBatch(batches.data ?? [], today, istClockOf(clock.now().toISOString()), events.data ?? []) };
}

export function useAttendanceDay(batchId: string | undefined, date: string) {
  const { attendance } = useRepositories();
  const batches = useBatches();
  const students = useStudents();
  const tutor = useTutor();
  const events = useDayEvents(date);
  const saved = useQuery({ queryKey: qk.attendanceDay(batchId ?? '', date), queryFn: () => attendance.forDay(batchId!, date), enabled: !!batchId });

  const batch = batches.data?.find((b) => b.id === batchId);
  const ev = events.data ?? [];
  const roster = batch ? rosterFor(students.data ?? [], batch.id, date) : [];
  const defaults = batch ? defaultMarks(students.data ?? [], batch.id, date, ev) : [];
  const savedMarks = saved.data ?? [];
  // Saved marks win; students added since (or never saved) get the default; leave always wins (spec 004 rule).
  const base: Record<string, Attendance['mark']> = {};
  for (const d of defaults) base[d.studentId] = savedMarks.find((m) => m.studentId === d.studentId)?.mark ?? d.mark;
  for (const s of roster) if (leaveOn(s.id, date, ev)) base[s.id] = 'leave';

  return {
    isPending: batches.isPending || students.isPending || tutor.isPending || events.isPending || (!!batchId && saved.isPending),
    batches: (batches.data ?? []).filter((b) => b.active),
    batch,
    tutor: tutor.data ?? null,
    classOn: batch ? classOn(batch, date, ev) : undefined,
    roster,
    events: ev,
    base,
    isSaved: savedMarks.length > 0,
    savedMarks,
  };
}

export function useSaveAttendance() {
  const { attendance } = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ batchId, date, marks }: { batchId: string; date: string; marks: Attendance[] }) => attendance.save(batchId, date, marks),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attendance'] }),
  });
}
