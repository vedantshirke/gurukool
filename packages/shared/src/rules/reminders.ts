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

/**
 * Which template a reminder the tutor sends by hand uses: due day → feeDue; 10+ days late → feeFinal when the final
 * reminder is switched on (G29), else follow-up; otherwise follow-up.
 */
export type FeeReminderKind = Extract<ReminderKind, 'feeDue' | 'feeFollowUp' | 'feeFinal'>;

export function manualReminderKind(due: Pick<Due, 'dueDate'>, today: string, s: Pick<ReminderSettings, 'feeAfter10Days'> = DEFAULT_REMINDER_SETTINGS): FeeReminderKind {
  const late = daysLate(due, today);
  if (late === 0) return 'feeDue';
  return late >= 10 && s.feeAfter10Days ? 'feeFinal' : 'feeFollowUp';
}

/** One parent in the G10 queue: all of their child's unpaid months go in one message. */
export type QueueItem = {
  studentId: string;
  /** Oldest first. */
  dues: Due[];
  /** Template for the oldest (most late) due. */
  kind: FeeReminderKind;
  /** Still due across those months, in paise. */
  total: number;
  /** Every one of these dues was already reminded today. */
  sentToday: boolean;
};

/**
 * A parent who stopped Gurukool messages on the pay page (spec 102) is never messaged: no reminder, welcome or class
 * update, by hand (G10, G17, G19) or automatically (spec 104).
 */
export const canMessage = (student: { parentOptedOutAt?: string }) => !student.parentOptedOutAt;

/**
 * G10 queue, one entry per student: every due or part-paid due whose due date has come (any month) — never a
 * claimed, paid or waived one — grouped by student so a parent with two unpaid months gets one message. Most late
 * first (by the oldest due), then by student id. Entries whose dues were all reminded today are flagged, not removed.
 */
export function reminderQueue(
  outstanding: Due[],
  today: string,
  remindedToday: ReadonlySet<string>,
  settings: Pick<ReminderSettings, 'feeAfter10Days'> = DEFAULT_REMINDER_SETTINGS,
): QueueItem[] {
  const byStudent = new Map<string, Due[]>();
  for (const d of outstanding) {
    if ((d.status !== 'due' && d.status !== 'partial') || d.dueDate > today) continue;
    byStudent.set(d.studentId, [...(byStudent.get(d.studentId) ?? []), d]);
  }
  return [...byStudent.entries()]
    .map(([studentId, ds]) => {
      const dues = [...ds].sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id));
      return {
        studentId,
        dues,
        kind: manualReminderKind(dues[0]!, today, settings),
        total: dues.reduce((s, d) => s + Math.max(0, d.amount - d.amountPaid), 0),
        sentToday: dues.every((d) => remindedToday.has(d.id)),
      };
    })
    .sort((a, b) => a.dues[0]!.dueDate.localeCompare(b.dues[0]!.dueDate) || a.studentId.localeCompare(b.studentId));
}

/**
 * The welcome message and the student's first fee. It names the first month's amount when that is prorated, and when
 * the first fee is already due (joined on or after the due day) it carries the pay link and counts as that fee's
 * due-day reminder — so the parent doesn't get a welcome and a reminder on the same day.
 */
export function welcomeFirstFee(firstDue: Due | undefined, monthlyFee: number, today: string): { mention: boolean; withLink: boolean } {
  if (!firstDue || firstDue.status !== 'due') return { mention: false, withLink: false };
  const withLink = firstDue.dueDate <= today;
  return { mention: withLink || firstDue.amount !== monthlyFee, withLink };
}
