/** How a batch's schedule reads: "Mon–Fri · 5:00–6:30 pm", "Mon, Wed, Fri · 7:00–8:30 am". */
import type { Batch } from '@gurukool/shared';
import type { TFunction } from 'i18next';

import { formatClock } from './time';

const ORDER: Batch['days'] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** Runs of 3+ consecutive weekdays become "Mon–Fri"; shorter runs are listed ("Sat, Sun"). */
export function formatDays(days: Batch['days'], t: TFunction): string {
  const idx = [...new Set(days)].map((d) => ORDER.indexOf(d)).sort((a, b) => a - b);
  const runs: number[][] = [];
  for (const i of idx) {
    const last = runs[runs.length - 1];
    if (last && i === last[last.length - 1]! + 1) last.push(i);
    else runs.push([i]);
  }
  const name = (i: number) => t(`common.weekdays.${ORDER[i]}`);
  return runs
    .flatMap((r) => (r.length >= 3 ? [t('common.weekdayRange', { from: name(r[0]!), to: name(r[r.length - 1]!) })] : r.map(name)))
    .join(', ');
}

/** "5:00 pm" + "6:30 pm" → "5:00–6:30 pm" when both are the same half of the day. */
export function formatTimeRange(startsAt: string, endsAt: string, t: TFunction): string {
  const a = formatClock(startsAt, t);
  const b = formatClock(endsAt, t);
  const sameHalf = Number(startsAt.slice(0, 2)) < 12 === Number(endsAt.slice(0, 2)) < 12;
  const bare = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number) as [number, number];
    return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}`;
  };
  return sameHalf ? b.replace(bare(endsAt), t('common.timeRange', { from: bare(startsAt), to: bare(endsAt) })) : t('common.timeRange', { from: a, to: b });
}

export const formatSchedule = (b: Pick<Batch, 'days' | 'startsAt' | 'endsAt'>, t: TFunction) =>
  `${formatDays(b.days, t)} · ${formatTimeRange(b.startsAt, b.endsAt, t)}`;
