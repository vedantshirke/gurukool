/** How a calendar item reads in G23's lists: title, meta lines and chip. */
import type { Batch, CalendarEvent, Student } from '@gurukool/shared';
import type { TFunction } from 'i18next';

import { formatDay } from '@/lib/dates';
import { formatTimeRange } from '@/lib/schedule';
import { formatClock } from '@/lib/time';

export type EventChip = 'holiday' | 'leave' | 'change';
export type EventView = { title: string; meta: string[]; chip: EventChip };

export function describeEvent(e: CalendarEvent, ctx: { batches: Batch[]; students: Student[]; year: string }, t: TFunction): EventView {
  const day = (d: string) => formatDay(d, t, ctx.year);
  const batchName = (id: string) => ctx.batches.find((b) => b.id === id)?.name ?? '';
  if (e.kind === 'holiday') {
    const active = ctx.batches.filter((b) => b.active);
    const all = active.length > 0 && active.every((b) => e.batchIds.includes(b.id));
    const names = e.batchIds.map(batchName).filter(Boolean).join(', ');
    return {
      title: all ? t('calendar.noClasses') : t('calendar.noBatchesNamed', { batches: names }),
      meta: [
        [e.from !== e.to ? `${day(e.from)} – ${day(e.to)}` : null, e.note ?? (all ? t('calendar.yourLeaveAll') : t('calendar.yourLeave'))].filter(Boolean).join(' · '),
        e.notifyParents ? t('calendar.shared') : '',
      ].filter(Boolean),
      chip: 'holiday',
    };
  }
  if (e.kind === 'studentLeave') {
    const s = ctx.students.find((x) => x.id === e.studentId);
    return {
      title: s?.name ?? '',
      meta: [[t('calendar.leaveTill', { date: day(e.to) }), e.reason].filter(Boolean).join(' · ')],
      chip: 'leave',
    };
  }
  const b = ctx.batches.find((x) => x.id === e.batchId);
  const name = b?.name ?? '';
  if (e.change === 'cancel') return { title: t('calendar.changeCancelled', { batch: name }), meta: [t('calendar.thisDayOnly')], chip: 'change' };
  if (e.change === 'extra') {
    return { title: t('calendar.changeExtra', { batch: name }), meta: [formatTimeRange(e.startsAt ?? b?.startsAt ?? '00:00', e.endsAt ?? b?.endsAt ?? '00:00', t)], chip: 'change' };
  }
  return {
    title: t('calendar.changeMoved', { batch: name, time: formatClock(e.startsAt ?? b?.startsAt ?? '00:00', t) }),
    meta: [t('calendar.movedFrom', { time: formatClock(b?.startsAt ?? '00:00', t) })],
    chip: 'change',
  };
}
