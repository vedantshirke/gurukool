/** Group messages for the tutor's class group or broadcast list, in the tutor's language (G24, G26). */
import {
  messageBatches,
  messageDate,
  messageDates,
  messageDay,
  messageLocaleOf,
  messageTime,
  messageTimeRange,
  messageWeekday,
  renderMessage,
  resumesOn,
  type Batch,
  type CalendarEvent,
  type Tutor,
} from '@gurukool/shared';

/** "No tuition on Saturday, 22 November (all batches). Classes continue as usual from Monday, 24 November." */
export function holidayMessage(input: { from: string; to: string; batchIds: string[] }, batches: Batch[], events: CalendarEvent[], tutor: Tutor): string {
  const locale = messageLocaleOf(tutor);
  const active = batches.filter((b) => b.active);
  const chosen = active.filter((b) => input.batchIds.includes(b.id));
  const all = chosen.length === active.length;
  // The new holiday itself isn't saved yet; count it so "continue from" skips it.
  const withThis: CalendarEvent[] = [...events, { id: 'new', kind: 'holiday', from: input.from, to: input.to, batchIds: input.batchIds, notifyParents: false }];
  const resume = resumesOn(chosen, input.to, withThis);
  return renderMessage('holiday', locale, {
    class: tutor.className,
    dates: messageDates(input.from, input.to, locale),
    batches: messageBatches(chosen.map((b) => b.name), all, locale),
    resume: resume ? messageDay(resume, locale) : undefined,
  }, tutor.templates);
}

/** Moved / cancelled / extra class for one date. */
export function classChangeMessage(input: { batch: Batch; date: string; change: 'newTime' | 'cancel' | 'extra'; startsAt: string; endsAt: string; usualStart: string }, tutor: Tutor): string {
  const locale = messageLocaleOf(tutor);
  const vars = {
    class: tutor.className,
    batch: input.batch.name,
    day: messageWeekday(input.date, locale),
    date: messageDate(input.date, locale),
    time: messageTimeRange(input.startsAt, input.endsAt, locale),
    oldTime: messageTime(input.usualStart, locale),
  };
  return renderMessage(input.change === 'newTime' ? 'classMoved' : input.change === 'cancel' ? 'classCancelled' : 'classExtra', locale, vars);
}
