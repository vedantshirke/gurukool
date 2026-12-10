/**
 * Which fee reminder (if any) a due gets on a given day. Free tutors are shown the list to send from their own
 * WhatsApp; Pro sends automatically (limits.ts). Parents who claimed "I've paid" are never chased.
 */
import type { Due, ReminderKind, ReminderSettings } from '../contracts';
import { daysLate } from './dues';

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  feeOnDueDay: true,
  feeAfter5Days: true,
  feeAfter10Days: false,
  beforeEachClass: false,
  onClassChange: true,
  onHoliday: true,
  holidayEve: true,
  sendTime: '10:00',
};

export function feeReminderFor(due: Pick<Due, 'status' | 'dueDate'>, today: string, s: ReminderSettings): ReminderKind | null {
  if (due.status !== 'due' && due.status !== 'partial') return null;
  if (today < due.dueDate) return null;
  const late = daysLate(due, today);
  if (late === 0 && s.feeOnDueDay) return 'feeDue';
  if (late === 5 && s.feeAfter5Days) return 'feeFollowUp';
  if (late === 10 && s.feeAfter10Days) return 'feeFinal';
  return null;
}

/** Which template a reminder the tutor sends by hand uses: due day → feeDue, 10+ days late → feeFinal, else follow-up. */
export type FeeReminderKind = Extract<ReminderKind, 'feeDue' | 'feeFollowUp' | 'feeFinal'>;

export function manualReminderKind(due: Pick<Due, 'dueDate'>, today: string): FeeReminderKind {
  const late = daysLate(due, today);
  if (late === 0) return 'feeDue';
  return late >= 10 ? 'feeFinal' : 'feeFollowUp';
}

export type QueueItem = { due: Due; kind: FeeReminderKind; sentToday: boolean };

/**
 * G10 queue: every due or part-paid due whose due date has come (any month), never a claimed, paid or waived one.
 * Most late first, then by due id for a stable order. Dues reminded today are flagged, not removed.
 */
export function reminderQueue(outstanding: Due[], today: string, remindedToday: ReadonlySet<string>): QueueItem[] {
  return outstanding
    .filter((d) => (d.status === 'due' || d.status === 'partial') && d.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id))
    .map((due) => ({ due, kind: manualReminderKind(due, today), sentToday: remindedToday.has(due.id) }));
}
