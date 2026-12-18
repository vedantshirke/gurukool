/** Amounts, months and dates for the parent pages, from the app's shared rules (same words as the WhatsApp messages). */
// Deep imports: only these zod-free rule files reach the bundle.
import { monthList, monthName } from '@gurukool/shared/src/rules/messages';
import { formatRupees } from '@gurukool/shared/src/rules/upi';

import type { Locale } from './api';

export { formatRupees };

/** "November 2026"; several months of one year "October and November 2026"; across years each with its year. */
export function monthsLabel(periods: string[], locale: Locale): string {
  const years = new Set(periods.map((p) => p.slice(0, 4)));
  if (years.size === 1) return `${monthList(periods, locale)} ${[...years][0]}`;
  return monthListWithYears(periods, locale);
}

function monthListWithYears(periods: string[], locale: Locale): string {
  const parts = periods.map((p) => `${monthName(p, locale)} ${p.slice(0, 4)}`);
  const and = { en: 'and', mr: 'आणि', hi: 'और' }[locale];
  return parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} ${and} ${parts[parts.length - 1]}`;
}

/** "4 November 2026". */
export const dayLabel = (iso: string, locale: Locale) => `${Number(iso.slice(8, 10))} ${monthName(iso.slice(0, 7), locale)} ${iso.slice(0, 4)}`;

/** Initials for the class badge: "Sunita's Classes" → "SC". */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
