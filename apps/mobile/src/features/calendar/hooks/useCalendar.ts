/** G23–G26: calendar events by month or range, and the add / remove / restore mutations. */
import { addDays, type CalendarEvent } from '@gurukool/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/lib/queryKeys';
import { useRepositories } from '@/repositories/RepositoryProvider';
import type { NewCalendarEvent } from '@/repositories/types';
import { clock } from '@/services/clock';

/** How far ahead "Coming up" looks. */
export const UPCOMING_DAYS = 60;

export function useMonthEvents(period: string) {
  const { calendar } = useRepositories();
  return useQuery({ queryKey: qk.calendarMonth(period), queryFn: () => calendar.month(period) });
}

export function useUpcomingEvents() {
  const { calendar } = useRepositories();
  const today = clock.todayIST();
  const to = addDays(today, UPCOMING_DAYS);
  return useQuery({ queryKey: qk.calendarRange(today, to), queryFn: () => calendar.range(today, to) });
}

export function useRangeEvents(from: string, to: string, enabled = true) {
  const { calendar } = useRepositories();
  return useQuery({ queryKey: qk.calendarRange(from, to), queryFn: () => calendar.range(from, to), enabled });
}

/** Calendar changes also change attendance (holidays, leaves rewrite marks, class days). */
function useInvalidateCalendar() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: ['calendar'] }), qc.invalidateQueries({ queryKey: ['attendance'] })]);
}

export function useAddEvent() {
  const { calendar } = useRepositories();
  const invalidate = useInvalidateCalendar();
  return useMutation({ mutationFn: (e: NewCalendarEvent) => calendar.add(e), onSuccess: invalidate });
}

export function useRemoveEvent() {
  const { calendar } = useRepositories();
  const invalidate = useInvalidateCalendar();
  return useMutation({ mutationFn: (id: string) => calendar.remove(id), onSuccess: invalidate });
}

export function useRestoreEvent() {
  const { calendar } = useRepositories();
  const invalidate = useInvalidateCalendar();
  return useMutation({ mutationFn: (e: CalendarEvent) => calendar.restore(e), onSuccess: invalidate });
}
