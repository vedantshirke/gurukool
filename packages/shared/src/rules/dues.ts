/**
 * Monthly fee rules. Pure functions: the mock adapters call them now, Edge Functions call the same code later
 * (CLAUDE.md rule 4). Dates are plain YYYY-MM-DD strings in IST; no Date arithmetic on time zones here.
 */
import type { Due, DueStatus, Student } from '../contracts';

export function daysInMonth(period: string): number {
  const [y, m] = period.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function periodOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function dueDateFor(period: string, dueDay: number): string {
  return `${period}-${String(dueDay).padStart(2, '0')}`;
}

/**
 * First month is prorated by days left, counting the joining day, rounded to the nearest ₹10.
 * Joining on the 1st pays the full fee. Example: ₹1,200, joins 18 Nov (13 of 30 days) → ₹520.
 */
export function proratedFirstFee(monthlyFee: number, joinedOn: string): number {
  const period = periodOf(joinedOn);
  const total = daysInMonth(period);
  const day = Number(joinedOn.slice(8, 10));
  if (day <= 1) return monthlyFee;
  const daysLeft = total - day + 1;
  const raw = (monthlyFee * daysLeft) / total;
  return Math.round(raw / 1000) * 1000;
}

/**
 * The due a student should have for a period, or null if they hadn't joined yet. The first due falls on the due
 * day, or on the joining day when they joined after it — never before they joined, so it isn't overdue on day one.
 */
export function dueFor(student: Student, period: string, makeId: () => string): Due | null {
  if (!student.active) return null;
  const joinedPeriod = periodOf(student.joinedOn);
  if (period < joinedPeriod) return null;
  const first = period === joinedPeriod;
  const amount = first ? proratedFirstFee(student.monthlyFee, student.joinedOn) : student.monthlyFee;
  const onDueDay = dueDateFor(period, student.dueDay);
  return {
    id: makeId(),
    studentId: student.id,
    period,
    amount,
    amountPaid: 0,
    dueDate: first && student.joinedOn > onDueDay ? student.joinedOn : onDueDay,
    status: 'due',
  };
}

/** Status after recording a payment of `paid` paise against a due. */
export function statusAfterPayment(due: Pick<Due, 'amount' | 'amountPaid'>, paid: number): DueStatus {
  const total = due.amountPaid + paid;
  if (total <= 0) return 'due';
  return total >= due.amount ? 'paid' : 'partial';
}

export function isOverdue(due: Pick<Due, 'status' | 'dueDate'>, today: string): boolean {
  return (due.status === 'due' || due.status === 'partial') && due.dueDate < today;
}

export function daysLate(due: Pick<Due, 'dueDate'>, today: string): number {
  const a = Date.parse(`${due.dueDate}T00:00:00Z`);
  const b = Date.parse(`${today}T00:00:00Z`);
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

/** The IST calendar day of an ISO timestamp: "2026-11-17T20:42:00Z" → "2026-11-18" (02:12 IST). */
export function istDateOf(isoDateTime: string): string {
  const ms = Date.parse(isoDateTime) + 330 * 60_000;
  return new Date(ms).toISOString().slice(0, 10);
}
