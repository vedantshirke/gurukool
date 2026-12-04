/**
 * In-memory mock adapter. State lives in ./store (seeded to match the designs); business rules come from
 * @gurukool/shared. Every method reads store.state at call time, so a debug reset takes effect immediately.
 */
import { Batch, Student, dueFor, statusAfterPayment, type CalendarEvent, type Due, type Payment } from '@gurukool/shared';

import { clock } from '@/services/clock';

import type { Repositories } from '../types';
import { mockStore, type MockStore } from './store';

export { createMockStore, mockStore, seedState, emptyState, type MockState, type MockStore } from './store';

export function createMockRepositories(store: MockStore = mockStore): Repositories {
  const st = () => store.state;

  function ensureDues(period: string): Due[] {
    const { students, dues } = st();
    for (const s of students) {
      const has = [...dues.values()].some((d) => d.studentId === s.id && d.period === period);
      if (!has) {
        const d = dueFor(s, period, () => store.nextId('d'));
        if (d) dues.set(d.id, d);
      }
    }
    return [...dues.values()].filter((d) => d.period === period);
  }

  function mustDue(id: string): Due {
    const d = st().dues.get(id);
    if (!d) throw new Error(`No due ${id}`);
    return d;
  }

  function pay(due: Due, amount: number, method: Payment['method'], receivedOn: string): Payment {
    const { payments, dues } = st();
    const p: Payment = {
      id: store.nextId('p'),
      dueId: due.id,
      amount,
      method,
      receivedOn,
      receiptNo: `GK-${receivedOn.slice(0, 4)}-${1000 + payments.length + 1}`,
    };
    payments.push(p);
    const status = statusAfterPayment(due, amount);
    dues.set(due.id, { ...due, amountPaid: due.amountPaid + amount, status, paidAt: status === 'paid' ? clock.now().toISOString() : due.paidAt });
    return p;
  }

  return {
    tutor: {
      me: async () => st().tutor,
      update: async (patch) => (st().tutor = { ...st().tutor, ...patch }),
    },
    batches: {
      list: async () => st().batches.filter((b) => b.active),
      create: async (input) => {
        const b = Batch.parse({ ...input, id: store.nextId('b'), active: true });
        st().batches.push(b);
        return b;
      },
    },
    students: {
      list: async (f) => st().students.filter((s) => !f?.batchId || s.batchId === f.batchId),
      get: async (id) => st().students.find((s) => s.id === id) ?? null,
      create: async (input) => {
        const s = Student.parse({ ...input, id: store.nextId('s'), active: true });
        st().students.push(s);
        return s;
      },
      update: async (id, patch) => {
        const list = st().students;
        const i = list.findIndex((s) => s.id === id);
        if (i < 0) throw new Error(`No student ${id}`);
        list[i] = Student.parse({ ...list[i], ...patch, id });
        return list[i]!;
      },
    },
    fees: {
      dues: async (period) => ensureDues(period),
      dueHistory: async (studentId) => [...st().dues.values()].filter((d) => d.studentId === studentId).sort((a, b) => b.period.localeCompare(a.period)),
      confirmClaim: async (dueId) => {
        const d = mustDue(dueId);
        return pay(d, d.amount - d.amountPaid, 'upi', clock.todayIST());
      },
      rejectClaim: async (dueId) => {
        const d: Due = { ...mustDue(dueId), status: 'due', claimedAt: undefined, claimUtrLast4: undefined };
        st().dues.set(dueId, d);
        return d;
      },
      recordPayment: async (dueId, input) => pay(mustDue(dueId), input.amount, input.method, input.receivedOn),
      waive: async (dueId) => {
        const d: Due = { ...mustDue(dueId), status: 'waived' };
        st().dues.set(dueId, d);
        return d;
      },
    },
    attendance: {
      forDay: async (batchId, date) => st().attendance.filter((a) => a.batchId === batchId && a.date === date),
      save: async (batchId, date, marks) => {
        const s = st();
        s.attendance = [...s.attendance.filter((a) => !(a.batchId === batchId && a.date === date)), ...marks];
      },
    },
    calendar: {
      month: async (period) =>
        st().events.filter((e) =>
          e.kind === 'classChange' ? e.date.startsWith(period) : e.from.slice(0, 7) <= period && e.to.slice(0, 7) >= period,
        ),
      add: async (event) => {
        const e = { ...event, id: store.nextId('e') } as CalendarEvent;
        st().events.push(e);
        return e;
      },
    },
    settings: {
      reminders: async () => st().reminderSettings,
      setReminders: async (s) => (st().reminderSettings = s),
    },
  };
}
