/**
 * In-memory mock adapter with seed data matching the designs (Sunita's Classes, November). Seed rows are parsed
 * with the shared zod contracts, so a contract change breaks here first. Business rules come from @gurukool/shared.
 */
import {
  Batch,
  DEFAULT_REMINDER_SETTINGS,
  Student,
  Tutor,
  dueFor,
  statusAfterPayment,
  type Attendance,
  type CalendarEvent,
  type Due,
  type Payment,
  type ReminderSettings,
} from '@gurukool/shared';

import { clock } from '@/services/clock';

import type { Repositories } from '../types';

let seq = 0;
const nextId = (p: string) => `${p}${++seq}`;

const tutor = Tutor.parse({
  id: 't1', name: 'Sunita Kulkarni', className: "Sunita's Classes", town: 'Baramati', phone: '+919822041410',
  upiVpa: 'sunita.k@okaxis', locale: 'en', plan: 'free',
});

const batches = [
  { id: 'b1', name: 'Evening Maths', days: ['mon', 'tue', 'wed', 'thu', 'fri'], startsAt: '17:00', endsAt: '18:30', monthlyFee: 1200_00, dueDay: 5, active: true },
  { id: 'b2', name: 'Morning Science', days: ['mon', 'wed', 'fri'], startsAt: '07:00', endsAt: '08:30', monthlyFee: 1500_00, dueDay: 5, active: true },
  { id: 'b3', name: 'English', days: ['sat', 'sun'], startsAt: '10:00', endsAt: '11:30', monthlyFee: 650_00, dueDay: 5, active: true },
].map((b) => Batch.parse(b));

const S = (id: string, batchId: string, name: string, parentName: string, phone: string, fee: number, roll: number) =>
  Student.parse({ id, batchId, name, parentName, parentPhone: phone, monthlyFee: fee, dueDay: 5, joinedOn: '2026-06-01', rollNo: roll, active: true });

const students = [
  S('s1', 'b1', 'Riya Patil', 'Mrs. Patil', '+919850012345', 1200_00, 12),
  S('s2', 'b1', 'Om Pawar', 'Mrs. Anita Pawar', '+919850011273', 1000_00, 7),
  S('s3', 'b1', 'Tanvi Shinde', 'Mrs. Deepa Shinde', '+919011048291', 1200_00, 15),
  S('s4', 'b1', 'Sanika More', 'Mr. Sunil More', '+919922061034', 1200_00, 14),
  S('s5', 'b1', 'Arjun Kale', 'Mr. Kale', '+919850044556', 1000_00, 3),
  S('s6', 'b2', 'Aarav Deshmukh', 'Mrs. Kavita Deshmukh', '+919822041411', 1500_00, 1),
  S('s7', 'b3', 'Meera Jadhav', 'Mr. Prakash Jadhav', '+919730055812', 1200_00, 2),
];

const dues = new Map<string, Due>();
const payments: Payment[] = [];
const attendance: Attendance[] = [];
const events: CalendarEvent[] = [];
let reminderSettings: ReminderSettings = DEFAULT_REMINDER_SETTINGS;

function ensureDues(period: string): Due[] {
  for (const s of students) {
    const has = [...dues.values()].some((d) => d.studentId === s.id && d.period === period);
    if (!has) {
      const d = dueFor(s, period, () => nextId('d'));
      if (d) dues.set(d.id, d);
    }
  }
  return [...dues.values()].filter((d) => d.period === period);
}

function mustDue(id: string): Due {
  const d = dues.get(id);
  if (!d) throw new Error(`No due ${id}`);
  return d;
}

function pay(due: Due, amount: number, method: Payment['method'], receivedOn: string): Payment {
  const p: Payment = { id: nextId('p'), dueId: due.id, amount, method, receivedOn, receiptNo: `GK-${receivedOn.slice(0, 4)}-${1000 + payments.length + 1}` };
  payments.push(p);
  const status = statusAfterPayment(due, amount);
  dues.set(due.id, { ...due, amountPaid: due.amountPaid + amount, status, paidAt: status === 'paid' ? clock.now().toISOString() : due.paidAt });
  return p;
}

export function createMockRepositories(): Repositories {
  return {
    tutor: {
      me: async () => tutor,
      update: async (patch) => Object.assign(tutor, patch),
    },
    batches: {
      list: async () => batches,
      create: async (input) => {
        const b = Batch.parse({ ...input, id: nextId('b'), active: true });
        batches.push(b);
        return b;
      },
    },
    students: {
      list: async (f) => students.filter((s) => !f?.batchId || s.batchId === f.batchId),
      get: async (id) => students.find((s) => s.id === id) ?? null,
      create: async (input) => {
        const s = Student.parse({ ...input, id: nextId('s'), active: true });
        students.push(s);
        return s;
      },
      update: async (id, patch) => {
        const i = students.findIndex((s) => s.id === id);
        students[i] = Student.parse({ ...students[i], ...patch });
        return students[i]!;
      },
    },
    fees: {
      dues: async (period) => ensureDues(period),
      dueHistory: async (studentId) => [...dues.values()].filter((d) => d.studentId === studentId),
      confirmClaim: async (dueId) => {
        const d = mustDue(dueId);
        return pay(d, d.amount - d.amountPaid, 'upi', clock.todayIST());
      },
      rejectClaim: async (dueId) => {
        const d = { ...mustDue(dueId), status: 'due' as const, claimedAt: undefined, claimUtrLast4: undefined };
        dues.set(dueId, d);
        return d;
      },
      recordPayment: async (dueId, input) => pay(mustDue(dueId), input.amount, input.method, input.receivedOn),
      waive: async (dueId) => {
        const d = { ...mustDue(dueId), status: 'waived' as const };
        dues.set(dueId, d);
        return d;
      },
    },
    attendance: {
      forDay: async (batchId, date) => attendance.filter((a) => a.batchId === batchId && a.date === date),
      save: async (batchId, date, marks) => {
        for (let i = attendance.length - 1; i >= 0; i--) if (attendance[i]!.batchId === batchId && attendance[i]!.date === date) attendance.splice(i, 1);
        attendance.push(...marks);
      },
    },
    calendar: {
      month: async (period) =>
        events.filter((e) => (e.kind === 'classChange' ? e.date : e.from).startsWith(period) || ('to' in e && e.to.startsWith(period))),
      add: async (event) => {
        const e = { ...event, id: nextId('e') } as CalendarEvent;
        events.push(e);
        return e;
      },
    },
    settings: {
      reminders: async () => reminderSettings,
      setReminders: async (s) => (reminderSettings = s),
    },
  };
}
