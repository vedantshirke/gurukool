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
  return plan === 'pro' || activeStudents < FREE_STUDENT_LIMIT;
}

export function hasFeature(plan: Plan, _feature: ProFeature): boolean {
  return plan === 'pro';
}

/** Saving of yearly over 12 months of monthly, in paise (₹1,788 − ₹1,199 = ₹589). */
export function yearlySaving(): number {
  return PRICES.proMonthly * 12 - PRICES.proYearly;
}
