import { describe, expect, it } from 'vitest';

import type { Batch, CalendarEvent, Student } from '../contracts';
import {
  addDays,
  attendanceCounts,
  classOn,
  currentBatch,
  defaultMarks,
  eventsOn,
  leaveOn,
  nextClasses,
  overlappingHoliday,
  parentsInBatches,
  resumesOn,
  rosterFor,
  studentMonthAttendance,
  upcomingEvents,
  weekdayOf,
} from './calendar';
import { messageDates, messageTime, messageTimeRange, messageBatches, renderMessage } from './messages';

const maths: Batch = { id: 'b1', name: 'Evening Maths', days: ['mon', 'tue', 'wed', 'thu', 'fri'], startsAt: '17:00', endsAt: '18:30', monthlyFee: 1200_00, dueDay: 5, active: true };
const science: Batch = { id: 'b2', name: 'Morning Science', days: ['mon', 'wed', 'fri'], startsAt: '07:00', endsAt: '08:30', monthlyFee: 1500_00, dueDay: 5, active: true };
const english: Batch = { id: 'b3', name: 'English', days: ['sat', 'sun'], startsAt: '10:00', endsAt: '11:30', monthlyFee: 650_00, dueDay: 5, active: true };

const st = (id: string, batchId: string, extra: Partial<Student> = {}): Student => ({
  id, batchId, name: id, parentName: 'P', parentPhone: `+9198500000${id.slice(1).padStart(2, '0')}`, monthlyFee: 1200_00, dueDay: 5,
  joinedOn: '2026-06-01', active: true, ...extra,
});

// Design's November: holiday Sat 22 (all batches), Aarav on leave 24–26, Evening Maths moved on Fri 28.
const events: CalendarEvent[] = [
  { id: 'e1', kind: 'holiday', from: '2026-11-22', to: '2026-11-22', batchIds: ['b1', 'b2', 'b3'], notifyParents: true },
  { id: 'e2', kind: 'studentLeave', studentId: 's6', from: '2026-11-24', to: '2026-11-26', reason: 'Family function' },
  { id: 'e3', kind: 'classChange', batchId: 'b1', date: '2026-11-28', change: 'newTime', startsAt: '16:00', endsAt: '17:30', notifyParents: true },
];

describe('dates', () => {
  it('weekdayOf and addDays across month and year ends, leap day', () => {
    expect(weekdayOf('2026-11-18')).toBe('wed');
    expect(weekdayOf('2026-11-22')).toBe('sun');
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('classOn', () => {
  it('holiday wins, then a class change, then the weekly days', () => {
    expect(classOn(english, '2026-11-22', events).status).toBe('holiday');
    expect(classOn(maths, '2026-11-18', events)).toMatchObject({ status: 'scheduled', startsAt: '17:00' });
    expect(classOn(maths, '2026-11-21', events).status).toBe('none'); // Saturday: Maths doesn't meet
    expect(classOn(maths, '2026-11-28', events)).toMatchObject({ status: 'moved', startsAt: '16:00', endsAt: '17:30' });
  });
  it('moved, cancelled and extra', () => {
    const fri = '2026-11-27';
    const moved: CalendarEvent = { id: 'm', kind: 'classChange', batchId: 'b1', date: fri, change: 'newTime', startsAt: '16:00', endsAt: '17:30', notifyParents: false };
    expect(classOn(maths, fri, [moved])).toMatchObject({ status: 'moved', startsAt: '16:00', endsAt: '17:30' });
    expect(classOn(maths, fri, [{ ...moved, change: 'cancel' }]).status).toBe('cancelled');
    expect(classOn(english, fri, [{ ...moved, batchId: 'b3', change: 'extra' }])).toMatchObject({ status: 'extra', startsAt: '16:00' });
    // A holiday still wins over a change.
    expect(classOn(maths, fri, [moved, { id: 'h', kind: 'holiday', from: fri, to: fri, batchIds: ['b1'], notifyParents: false }]).status).toBe('holiday');
    // A holiday for another batch doesn't touch this one.
    expect(classOn(maths, fri, [{ id: 'h', kind: 'holiday', from: fri, to: fri, batchIds: ['b2'], notifyParents: false }]).status).toBe('scheduled');
  });
});

describe('leave and marks', () => {
  const students = [st('s1', 'b1', { rollNo: 12 }), st('s5', 'b1', { rollNo: 3 }), st('s6', 'b2'), st('s9', 'b1', { joinedOn: '2026-11-20' }), st('s8', 'b1', { active: false })];
  it('leaveOn covers its range inclusive', () => {
    expect(leaveOn('s6', '2026-11-24', events)?.id).toBe('e2');
    expect(leaveOn('s6', '2026-11-26', events)?.id).toBe('e2');
    expect(leaveOn('s6', '2026-11-27', events)).toBeUndefined();
    expect(leaveOn('s1', '2026-11-24', events)).toBeUndefined();
  });
  it('roster: active, in the batch, joined by the date, by roll number', () => {
    expect(rosterFor(students, 'b1', '2026-11-18').map((s) => s.id)).toEqual(['s5', 's1']);
    expect(rosterFor(students, 'b1', '2026-11-20').map((s) => s.id)).toEqual(['s5', 's1', 's9']);
  });
  it('defaultMarks: present, except leave', () => {
    expect(defaultMarks(students, 'b2', '2026-11-25', events)).toEqual([{ batchId: 'b2', studentId: 's6', date: '2026-11-25', mark: 'leave' }]);
    expect(defaultMarks(students, 'b1', '2026-11-18', events).map((m) => m.mark)).toEqual(['present', 'present']);
  });
  it('counts', () => {
    expect(attendanceCounts([{ mark: 'present' }, { mark: 'absent' }, { mark: 'present' }, { mark: 'leave' }])).toEqual({ present: 2, absent: 1, leave: 1 });
    const marks = [
      { batchId: 'b1', studentId: 's1', date: '2026-11-03', mark: 'present' as const },
      { batchId: 'b1', studentId: 's1', date: '2026-11-04', mark: 'absent' as const },
      { batchId: 'b1', studentId: 's1', date: '2026-10-30', mark: 'present' as const },
    ];
    expect(studentMonthAttendance(marks, '2026-11')).toEqual({ present: 1, absent: 1, leave: 0 });
  });
});

describe('calendar lists', () => {
  it('eventsOn and upcomingEvents', () => {
    expect(eventsOn(events, '2026-11-25').map((e) => e.id)).toEqual(['e2']);
    expect(upcomingEvents(events, '2026-11-18', 60).map((e) => e.id)).toEqual(['e1', 'e2', 'e3']);
    expect(upcomingEvents(events, '2026-11-25', 60).map((e) => e.id)).toEqual(['e2', 'e3']); // a leave in progress stays
    expect(upcomingEvents(events, '2026-11-18', 3)).toEqual([]);
  });
  it('nextClasses skips holidays and cancellations, includes moved', () => {
    const cancel: CalendarEvent = { id: 'c', kind: 'classChange', batchId: 'b1', date: '2026-11-19', change: 'cancel', notifyParents: false };
    const moved: CalendarEvent = { id: 'm', kind: 'classChange', batchId: 'b1', date: '2026-11-20', change: 'newTime', startsAt: '16:00', endsAt: '17:30', notifyParents: false };
    expect(nextClasses(maths, '2026-11-18', 4, [...events, cancel, moved])).toEqual([
      { date: '2026-11-18', startsAt: '17:00', endsAt: '18:30' },
      { date: '2026-11-20', startsAt: '16:00', endsAt: '17:30' },
      { date: '2026-11-23', startsAt: '17:00', endsAt: '18:30' },
      { date: '2026-11-24', startsAt: '17:00', endsAt: '18:30' },
    ]);
    expect(nextClasses(english, '2026-11-21', 2, events).map((c) => c.date)).toEqual(['2026-11-21', '2026-11-28']);
  });
  it('parentsInBatches counts distinct phones of active students', () => {
    const s = [st('s1', 'b1'), st('s2', 'b1', { parentPhone: '+919850000001' }), st('s3', 'b2'), st('s4', 'b1', { active: false })];
    expect(parentsInBatches(s, ['b1'])).toBe(1);
    expect(parentsInBatches(s, ['b1', 'b2'])).toBe(2);
  });
  it('resumesOn: the first class day after the holiday', () => {
    expect(resumesOn([maths, science, english], '2026-11-22', events)).toBe('2026-11-23');
    expect(resumesOn([english], '2026-11-22', events)).toBe('2026-11-28');
  });
  it('currentBatch: on now, next today, last ended today, else first', () => {
    const all = [maths, science, english];
    expect(currentBatch(all, '2026-11-18', '17:30', events)?.id).toBe('b1'); // Wed, Maths on now
    expect(currentBatch(all, '2026-11-18', '06:00', events)?.id).toBe('b2'); // Science next
    expect(currentBatch(all, '2026-11-18', '10:00', events)?.id).toBe('b1'); // Science ended, Maths next
    expect(currentBatch(all, '2026-11-18', '21:00', events)?.id).toBe('b1'); // last ended
    expect(currentBatch(all, '2026-11-22', '10:30', events)?.id).toBe('b1'); // holiday Sunday → first active
  });
  it('overlappingHoliday', () => {
    expect(overlappingHoliday(events, '2026-11-21', '2026-11-23', ['b3'])?.id).toBe('e1');
    expect(overlappingHoliday(events, '2026-11-23', '2026-11-23', ['b1'])).toBeUndefined();
  });
});

describe('spec 004 messages', () => {
  it('dates, times and batches read naturally', () => {
    expect(messageDates('2026-11-22', '2026-11-22', 'en')).toBe('on Sunday, 22 November');
    expect(messageDates('2026-11-22', '2026-11-24', 'mr')).toBe('रविवार, 22 नोव्हेंबर ते मंगळवार, 24 नोव्हेंबर');
    expect(messageDates('2026-11-22', '2026-11-22', 'hi')).toBe('रविवार, 22 नवंबर को');
    expect(messageTime('17:00', 'en')).toBe('5:00 pm');
    expect(messageTime('07:00', 'mr')).toBe('सकाळी 7:00');
    expect(messageTime('12:30', 'hi')).toBe('दोपहर 12:30');
    expect(messageTimeRange('16:00', '17:30', 'en')).toBe('4:00–5:30 pm');
    expect(messageTimeRange('11:30', '13:00', 'en')).toBe('11:30 am–1:00 pm');
    expect(messageTimeRange('16:00', '17:30', 'mr')).toBe('दुपारी 4:00–सायं. 5:30');
    expect(messageTimeRange('17:00', '18:30', 'mr')).toBe('सायं. 5:00–6:30');
    expect(messageBatches(['A', 'B'], true, 'en')).toBe('all batches');
    expect(messageBatches(['Evening Maths', 'English'], false, 'mr')).toBe('Evening Maths आणि English');
  });
  it('holiday, class change and absence messages', () => {
    const base = { class: "Sunita's Classes" };
    expect(renderMessage('holiday', 'en', { ...base, dates: 'on Saturday, 22 November', batches: 'all batches', resume: 'Monday, 24 November' })).toBe(
      "Namaste! No tuition on Saturday, 22 November (all batches).\nClasses continue as usual from Monday, 24 November.\n— Sunita's Classes",
    );
    // No class within the horizon → the resume line goes.
    expect(renderMessage('holiday', 'hi', { ...base, dates: 'x', batches: 'y' })).not.toContain('{resume}');
    expect(renderMessage('classMoved', 'en', { ...base, day: 'Friday', batch: 'Evening Maths', date: '28 November', time: '4:00–5:30 pm', oldTime: '5:00 pm' })).toBe(
      "Namaste! Friday's Evening Maths class (28 November) will be at 4:00–5:30 pm instead of 5:00 pm.\n— Sunita's Classes",
    );
    expect(renderMessage('classCancelled', 'mr', { ...base, day: 'शुक्रवार', batch: 'Evening Maths', date: '28 नोव्हेंबर' })).toContain('Evening Maths चा तास रद्द झाला आहे');
    expect(renderMessage('classExtra', 'hi', { ...base, day: 'शनिवार', batch: 'Evening Maths', date: '29 नवंबर', time: 'शाम 5:00–6:30' })).toContain('शाम 5:00–6:30 बजे Evening Maths की अतिरिक्त क्लास');
    expect(renderMessage('absent', 'en', { ...base, student: 'Om Pawar', batch: 'Evening Maths', day: 'Wednesday', date: '18 November' })).toBe(
      "Namaste, Om Pawar was absent from Evening Maths on Wednesday, 18 November. Hope all is well.\n— Sunita's Classes",
    );
  });
});
