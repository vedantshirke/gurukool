/**
 * Attendance and the calendar (spec 004): which class a batch has on a day, who is on leave, default marks, and the
 * lists the calendar shows. Every date is an IST calendar date string (YYYY-MM-DD); nothing here reads the clock.
 */
import type { Attendance, Batch, CalendarEvent, Student } from '../contracts';

type Weekday = Batch['days'][number];
type AttendanceMark = Attendance['mark'];

type Holiday = Extract<CalendarEvent, { kind: 'holiday' }>;
type StudentLeave = Extract<CalendarEvent, { kind: 'studentLeave' }>;
type ClassChange = Extract<CalendarEvent, { kind: 'classChange' }>;

const WEEKDAYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const ms = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** The weekday of a calendar date. */
export function weekdayOf(date: string): Weekday {
  return WEEKDAYS[new Date(ms(date)).getUTCDay()]!;
}

/** `date` plus `n` days (n may be negative). */
export function addDays(date: string, n: number): string {
  return new Date(ms(date) + n * 86_400_000).toISOString().slice(0, 10);
}

/** First date of an event (a class change is one day). */
export const eventFrom = (e: CalendarEvent) => (e.kind === 'classChange' ? e.date : e.from);
/** Last date of an event. */
export const eventTo = (e: CalendarEvent) => (e.kind === 'classChange' ? e.date : e.to);

/** Events whose dates include `date`. */
export function eventsOn(events: CalendarEvent[], date: string): CalendarEvent[] {
  return events.filter((e) => eventFrom(e) <= date && eventTo(e) >= date);
}

export type ClassStatus = 'none' | 'scheduled' | 'moved' | 'extra' | 'holiday' | 'cancelled';
export type ClassOn = { status: ClassStatus; startsAt: string; endsAt: string; event?: CalendarEvent };

/**
 * What a batch has on a date. The tutor's holiday wins over everything, then a class change for that batch and date,
 * then the batch's weekly days.
 */
export function classOn(batch: Batch, date: string, events: CalendarEvent[]): ClassOn {
  const base = { startsAt: batch.startsAt, endsAt: batch.endsAt };
  const on = eventsOn(events, date);
  const holiday = on.find((e): e is Holiday => e.kind === 'holiday' && e.batchIds.includes(batch.id));
  if (holiday) return { ...base, status: 'holiday', event: holiday };
  const change = on.find((e): e is ClassChange => e.kind === 'classChange' && e.batchId === batch.id);
  if (change) {
    if (change.change === 'cancel') return { ...base, status: 'cancelled', event: change };
    const times = { startsAt: change.startsAt ?? batch.startsAt, endsAt: change.endsAt ?? batch.endsAt };
    return { ...times, status: change.change === 'extra' ? 'extra' : 'moved', event: change };
  }
  return { ...base, status: batch.days.includes(weekdayOf(date)) ? 'scheduled' : 'none' };
}

/** True when the batch meets on that date (scheduled, moved or extra). */
export const hasClass = (c: ClassOn) => c.status === 'scheduled' || c.status === 'moved' || c.status === 'extra';

/** The leave covering a student on a date, if any. */
export function leaveOn(studentId: string, date: string, events: CalendarEvent[]): StudentLeave | undefined {
  return events.find((e): e is StudentLeave => e.kind === 'studentLeave' && e.studentId === studentId && e.from <= date && e.to >= date);
}

/** Students who belong on a batch's roster for a date: active, in the batch, joined by then. */
export function rosterFor(students: Student[], batchId: string, date: string): Student[] {
  return students
    .filter((s) => s.active && s.batchId === batchId && s.joinedOn <= date)
    .sort((a, b) => (a.rollNo ?? Infinity) - (b.rollNo ?? Infinity) || a.name.localeCompare(b.name));
}

/** Everyone present, except students on leave. */
export function defaultMarks(students: Student[], batchId: string, date: string, events: CalendarEvent[]): Attendance[] {
  return rosterFor(students, batchId, date).map((s) => ({
    batchId,
    studentId: s.id,
    date,
    mark: leaveOn(s.id, date, events) ? 'leave' : 'present',
  }));
}

export function attendanceCounts(marks: Pick<Attendance, 'mark'>[]): Record<AttendanceMark, number> {
  const out = { present: 0, absent: 0, leave: 0 };
  for (const m of marks) out[m.mark] += 1;
  return out;
}

/** One student's marks in a month, counted. */
export function studentMonthAttendance(marks: Attendance[], period: string): Record<AttendanceMark, number> {
  return attendanceCounts(marks.filter((m) => m.date.startsWith(period)));
}

/** Events touching [today, today + days], by first date (then kind: holidays first). */
export function upcomingEvents(events: CalendarEvent[], today: string, days: number): CalendarEvent[] {
  const end = addDays(today, days);
  const order = { holiday: 0, classChange: 1, studentLeave: 2 } as const;
  return events
    .filter((e) => eventTo(e) >= today && eventFrom(e) <= end)
    .sort((a, b) => eventFrom(a).localeCompare(eventFrom(b)) || order[a.kind] - order[b.kind] || a.id.localeCompare(b.id));
}

/** The next `count` dates (from `from`, inclusive) the batch meets — on its days or moved, never holidays or cancelled. */
export function nextClasses(batch: Batch, from: string, count: number, events: CalendarEvent[], horizonDays = 90): { date: string; startsAt: string; endsAt: string }[] {
  const out: { date: string; startsAt: string; endsAt: string }[] = [];
  for (let i = 0; i < horizonDays && out.length < count; i++) {
    const date = addDays(from, i);
    const c = classOn(batch, date, events);
    if (c.status === 'scheduled' || c.status === 'moved') out.push({ date, startsAt: c.startsAt, endsAt: c.endsAt });
  }
  return out;
}

/** Distinct parent phones among active students in the batches (one message reaches a parent of two children once). */
export function parentsInBatches(students: Student[], batchIds: string[]): number {
  return new Set(students.filter((s) => s.active && batchIds.includes(s.batchId)).map((s) => s.parentPhone)).size;
}

/** The first day after `to` on which any of the batches meets again (for "classes continue from …"). */
export function resumesOn(batches: Batch[], to: string, events: CalendarEvent[], horizonDays = 60): string | undefined {
  for (let i = 1; i <= horizonDays; i++) {
    const date = addDays(to, i);
    if (batches.some((b) => hasClass(classOn(b, date, events)))) return date;
  }
  return undefined;
}

/**
 * Which batch G22 opens on: the class on now, else the next one today, else the last one that ended today, else the
 * first active batch. `time` is the IST clock time "HH:MM".
 */
export function currentBatch(batches: Batch[], date: string, time: string, events: CalendarEvent[]): Batch | undefined {
  const active = batches.filter((b) => b.active);
  const today = active.map((b) => ({ b, c: classOn(b, date, events) })).filter((x) => hasClass(x.c));
  const now = today.find((x) => x.c.startsAt <= time && x.c.endsAt > time);
  const next = today.filter((x) => x.c.startsAt > time).sort((a, b) => a.c.startsAt.localeCompare(b.c.startsAt))[0];
  const ended = today.filter((x) => x.c.endsAt <= time).sort((a, b) => b.c.endsAt.localeCompare(a.c.endsAt))[0];
  return (now ?? next ?? ended)?.b ?? active[0];
}

/** Holidays for any of the batches overlapping [from, to] (G24's overlap note). */
export function overlappingHoliday(events: CalendarEvent[], from: string, to: string, batchIds: string[]): Holiday | undefined {
  return events.find((e): e is Holiday => e.kind === 'holiday' && e.from <= to && e.to >= from && e.batchIds.some((id) => batchIds.includes(id)));
}
