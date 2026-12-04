/** Class times are stored as "HH:MM" (24-hour, IST wall clock). These helpers convert for display and pickers. */
import type { TFunction } from 'i18next';

/** "17:00" → "5:00 pm" (en) / "सायं. 5:00" (mr) / "शाम 5:00" (hi); "00:30" → "12:30 am". */
export function formatClock(hhmm: string, t: TFunction): string {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  const time = `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}`;
  return t(h < 12 ? 'common.am' : 'common.pm', { time });
}

/** "HH:MM" → minutes after midnight, for ordering (end must be after start). */
export const clockMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return h * 60 + m;
};

/** For native time pickers, which work in Date: a fixed day with that wall-clock time. */
export const clockToPickerDate = (hhmm: string): Date => {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return new Date(2000, 0, 1, h, m);
};

export const pickerDateToClock = (d: Date): string =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
