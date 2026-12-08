/** Display helpers for the IST calendar strings used in data (YYYY-MM, YYYY-MM-DD, ISO timestamps). */
import { istDateOf } from '@gurukool/shared';
import type { TFunction } from 'i18next';

import { formatClock } from './time';

/** "2026-11" → "November" (adds the year when it isn't `thisYear`). */
export function formatPeriod(period: string, t: TFunction, thisYear?: string): string {
  const name = t(`common.months.m${period.slice(5, 7)}`);
  return thisYear && period.slice(0, 4) !== thisYear ? `${name} ${period.slice(0, 4)}` : name;
}

/** "2026-11-05" → "5 November" (adds the year when it isn't `thisYear`). */
export function formatDay(date: string, t: TFunction, thisYear?: string): string {
  const base = `${Number(date.slice(8, 10))} ${t(`common.months.m${date.slice(5, 7)}`)}`;
  return thisYear && date.slice(0, 4) !== thisYear ? `${base} ${date.slice(0, 4)}` : base;
}

/** Today / Yesterday / "5 November" for an IST date, relative to `today`. */
export function dayLabel(date: string, today: string, t: TFunction): string {
  if (date === today) return t('common.today');
  const y = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  if (date === y) return t('common.yesterday');
  return formatDay(date, t, today.slice(0, 4));
}

/** Wall-clock IST "HH:MM" of an ISO timestamp. */
export function istClockOf(isoDateTime: string): string {
  return new Date(Date.parse(isoDateTime) + 330 * 60_000).toISOString().slice(11, 16);
}

/** "5 November, 8:42 pm" (IST) for an ISO timestamp. */
export function formatDateTime(isoDateTime: string, t: TFunction, thisYear?: string): string {
  return `${formatDay(istDateOf(isoDateTime), t, thisYear)}, ${formatClock(istClockOf(isoDateTime), t)}`;
}

/** For native date pickers, which work in local Date: "2026-11-18" ↔ a Date on that calendar day. */
export const isoToPickerDate = (iso: string): Date => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)), 12);
export const pickerDateToIso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
