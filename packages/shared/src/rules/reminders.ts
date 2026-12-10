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
 * G10 queue, one entry per student: every due or part-paid due whose due date has come (any month) — never a
 * claimed, paid or waived one — grouped by student so a parent with two unpaid months gets one message. Most late
 * first (by the oldest due), then by student id. Entries whose dues were all reminded today are flagged, not removed.
 */
export function reminderQueue(outstanding: Due[], today: string, remindedToday: ReadonlySet<string>): QueueItem[] {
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
        kind: manualReminderKind(dues[0]!, today),
        total: dues.reduce((s, d) => s + Math.max(0, d.amount - d.amountPaid), 0),
        sentToday: dues.every((d) => remindedToday.has(d.id)),
      };
    })
    .sort((a, b) => a.dues[0]!.dueDate.localeCompare(b.dues[0]!.dueDate) || a.studentId.localeCompare(b.studentId));
}
