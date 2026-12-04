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
