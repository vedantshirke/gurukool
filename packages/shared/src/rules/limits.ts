import type { Tutor } from '../contracts';

/**
 * Plan limits and prices (spec doc "Pricing and unit economics"). Amounts are in paise.
 * Everything that decides "can a free tutor do X" reads from here — never re-implement in a screen.
 */
export const FREE_STUDENT_LIMIT = 15;

export const PRICES = {
  proMonthly: 149_00,
  proYearly: 1_199_00,
} as const;

/** Pro-only features. Free tutors send reminders themselves from their own WhatsApp. */
export const PRO_FEATURES = ['autoReminders', 'absentMessages', 'unlimitedStudents', 'monthlyReport', 'unbrandedReceipts'] as const;
export type ProFeature = (typeof PRO_FEATURES)[number];

export type Plan = 'free' | 'pro';

export function canAddStudent(plan: Plan, activeStudents: number): boolean {
  return canAddStudents(plan, activeStudents, 1);
}

/** Room for `n` more active students (G18 adds several at once). */
export function canAddStudents(plan: Plan, activeStudents: number, n = 1): boolean {
  return plan === 'pro' || activeStudents + n <= FREE_STUDENT_LIMIT;
}

/** How many more active students fit; Infinity on Pro, never below zero (a tutor can be over after Pro ends). */
export function slotsLeft(plan: Plan, activeStudents: number): number {
  return plan === 'pro' ? Infinity : Math.max(0, FREE_STUDENT_LIMIT - activeStudents);
}

/**
 * The plan in force now: Pro until a cancelled subscription reaches its end date. Every gate reads this, never
 * `tutor.plan` directly.
 */
export function effectivePlan(tutor: Pick<Tutor, 'plan' | 'planRenewsAt' | 'planCancelled'>, nowIso: string): Plan {
  if (tutor.plan !== 'pro') return 'free';
  if (tutor.planCancelled && tutor.planRenewsAt && tutor.planRenewsAt <= nowIso) return 'free';
  return 'pro';
}

/** The next renewal: one calendar month later (clamped to the month's last day) or one year later. ISO datetimes in UTC. */
export function renewalDate(fromIso: string, period: 'monthly' | 'yearly'): string {
  const d = new Date(fromIso);
  const y = d.getUTCFullYear() + (period === 'yearly' ? 1 : 0);
  const m = d.getUTCMonth() + (period === 'monthly' ? 1 : 0);
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds())).toISOString();
}

export function hasFeature(plan: Plan, _feature: ProFeature): boolean {
  return plan === 'pro';
}

/** Saving of yearly over 12 months of monthly, in paise (₹1,788 − ₹1,199 = ₹589). */
export function yearlySaving(): number {
  return PRICES.proMonthly * 12 - PRICES.proYearly;
}
