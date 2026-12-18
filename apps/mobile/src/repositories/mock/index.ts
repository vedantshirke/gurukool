/**
 * In-memory mock adapter. State lives in ./store (seeded to match the designs); business rules come from
 * @gurukool/shared. Every method reads store.state at call time, so a debug reset takes effect immediately.
 */
import { Attendance, Batch, BillingProduct, CalendarEvent, PRICES, renewalDate, dueFor, eventFrom, eventTo, istDateOf, Payment, Phone, ReminderLog, Student, Tutor, statusAfterPayment, type Due } from '@gurukool/shared';

import { clock } from '@/services/clock';

import { AuthError } from '../errors';
import type { Repositories } from '../types';
import { MOCK_OTP_CODE, mockStore, mockToken, newAccountState, OTP_MAX_ATTEMPTS, OTP_RESEND_AFTER_SEC, seedState, SEED_PHONE, type MockStore } from './store';

export {
  createMockStore,
  emptyState,
  freshState,
  MOCK_OTP_CODE,
  mockStore,
  mockToken,
  newAccountState,
  SEED_PHONE,
  seedState,
  simulateDeletionRequest,
  simulateParentClaim,
  simulateParentMessages,
  type MockState,
  type MockStore,
  type ResetKind,
} from './store';

/** How long the mock Play sheet takes before answering. */
const PURCHASE_DELAY_MS = 300;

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

  function pay(due: Due, amount: number, method: Payment['method'], receivedOn: string, utrLast4?: string): Payment {
    const { payments, dues } = st();
    const p: Payment = Payment.parse({
      id: store.nextId('p'),
      dueId: due.id,
      amount,
      method,
      receivedOn,
      receiptNo: `GK-${receivedOn.slice(0, 4)}-${1000 + payments.length + 1}`,
      utrLast4,
    });
    p.receiptToken = mockToken(p.id);
    payments.push(p);
    st().notifications.push({ id: store.nextId('n'), kind: 'payment', createdAt: clock.now().toISOString(), dueId: due.id, paymentId: p.id });
    const status = statusAfterPayment(due, amount);
    dues.set(due.id, { ...due, amountPaid: due.amountPaid + amount, status, paidAt: status === 'paid' ? clock.now().toISOString() : due.paidAt });
    return p;
  }

  /** Pro from now, renewing a month or a year later; a cancel or a pending switch is cleared. */
  function startPro(period: 'monthly' | 'yearly'): Tutor {
    const now = clock.now().toISOString();
    return (st().tutor = Tutor.parse({
      ...signedInTutor(),
      plan: 'pro',
      planPeriod: period,
      planRenewsAt: renewalDate(now, period),
      planCancelled: undefined,
      planSwitchTo: undefined,
    }));
  }
  function signedInPro(): Tutor {
    const t = signedInTutor();
    if (t.plan !== 'pro') throw new Error('not_pro');
    return t;
  }

  function signedInTutor(): Tutor {
    const t = st().tutor;
    if (!t) throw new AuthError('not_signed_in');
    return t;
  }

  return {
    auth: {
      session: async () => st().session,
      requestOtp: async (phone) => {
        Phone.parse(phone);
        st().otp = { phone, attempts: 0 };
        return { resendAfterSec: OTP_RESEND_AFTER_SEC };
      },
      verifyOtp: async (phone, code) => {
        const otp = st().otp;
        if (!otp || otp.phone !== phone) throw new AuthError('no_request');
        if (otp.attempts >= OTP_MAX_ATTEMPTS) throw new AuthError('too_many');
        if (code !== MOCK_OTP_CODE) {
          otp.attempts += 1;
          throw new AuthError(otp.attempts >= OTP_MAX_ATTEMPTS ? 'too_many' : 'wrong_code');
        }
        const current = st();
        if (current.tutor?.phone === phone || current.session?.phone === phone) {
          // Same account (e.g. signed back in mid-onboarding): keep its data.
          store.replace({ ...current, session: { phone }, otp: null });
          return { isNewAccount: !current.tutor };
        }
        store.replace(phone === SEED_PHONE ? seedState() : newAccountState(phone));
        return { isNewAccount: phone !== SEED_PHONE };
      },
      signOut: async () => {
        st().session = null;
      },
    },
    tutor: {
      me: async () => (st().session ? st().tutor : null),
      create: async (input) => {
        const session = st().session;
        if (!session) throw new AuthError('not_signed_in');
        const t = Tutor.parse({ ...input, id: store.nextId('t'), phone: session.phone, plan: 'free' });
        st().tutor = t;
        return t;
      },
      update: async (patch) => (st().tutor = Tutor.parse({ ...signedInTutor(), ...patch })),
    },
    batches: {
      list: async () => st().batches.filter((b) => b.active),
      create: async (input) => {
        const b = Batch.parse({ ...input, id: store.nextId('b'), active: true });
        st().batches.push(b);
        return b;
      },
      update: async (id, patch) => {
        const list = st().batches;
        const i = list.findIndex((x) => x.id === id);
        if (i < 0) throw new Error(`No batch ${id}`);
        list[i] = Batch.parse({ ...list[i], ...patch, id });
        return list[i]!;
      },
    },
    students: {
      list: async (f) => st().students.filter((s) => !f?.batchId || s.batchId === f.batchId),
      get: async (id) => st().students.find((s) => s.id === id) ?? null,
      create: async (input) => {
        const id = store.nextId('s');
        const s = Student.parse({ ...input, id, active: true, payToken: mockToken(id) });
        st().students.push(s);
        return s;
      },
      update: async (id, patch) => {
        const list = st().students;
        const i = list.findIndex((s) => s.id === id);
        if (i < 0) throw new Error(`No student ${id}`);
        const cur = list[i]!;
        // The parent-page fields never come from the app.
        list[i] = Student.parse({ ...cur, ...patch, id, payToken: cur.payToken, parentOptedOutAt: cur.parentOptedOutAt, deletionRequestedAt: cur.deletionRequestedAt });
        return list[i]!;
      },
      delete: async (id) => {
        const s = st();
        if (!s.students.some((x) => x.id === id)) throw new Error(`No student ${id}`);
        const dueIds = new Set([...s.dues.values()].filter((d) => d.studentId === id).map((d) => d.id));
        s.notifications = s.notifications.filter((n) => n.studentId !== id && !(n.dueId && dueIds.has(n.dueId)));
        s.payments = s.payments.filter((p) => !dueIds.has(p.dueId));
        for (const d of dueIds) s.dues.delete(d);
        s.students = s.students.filter((x) => x.id !== id);
      },
    },
    fees: {
      dues: async (period) => ensureDues(period),
      dueHistory: async (studentId) => [...st().dues.values()].filter((d) => d.studentId === studentId).sort((a, b) => b.period.localeCompare(a.period)),
      outstanding: async () => {
        const current = clock.todayIST().slice(0, 7);
        ensureDues(current);
        return [...st().dues.values()]
          .filter((d) => d.period <= current && (d.status === 'due' || d.status === 'partial' || d.status === 'claimed'))
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      },
      confirmClaim: async (dueId) => {
        const d = mustDue(dueId);
        if (d.status !== 'claimed') throw new Error(`Due ${dueId} is not claimed`);
        return pay(d, d.amount - d.amountPaid, 'upi', clock.todayIST(), d.claimUtrLast4);
      },
      rejectClaim: async (dueId) => {
        const cur = mustDue(dueId);
        if (cur.status !== 'claimed') throw new Error(`Due ${dueId} is not claimed`);
        const d: Due = { ...cur, status: cur.amountPaid > 0 ? 'partial' : 'due', claimedAt: undefined, claimUtrLast4: undefined };
        st().dues.set(dueId, d);
        return d;
      },
      recordPayment: async (dueId, input) => {
        const d = mustDue(dueId);
        if (input.amount > d.amount - d.amountPaid) throw new Error('More than is due');
        return pay(d, input.amount, input.method, input.receivedOn);
      },
      due: async (id) => st().dues.get(id) ?? null,
      payment: async (id) => st().payments.find((p) => p.id === id) ?? null,
      payments: async (period) => {
        const ids = new Set([...st().dues.values()].filter((d) => d.period === period).map((d) => d.id));
        return st().payments.filter((p) => ids.has(p.dueId));
      },
      paymentsForDue: async (dueId) => st().payments.filter((p) => p.dueId === dueId),
      waive: async (dueId) => {
        const d: Due = { ...mustDue(dueId), status: 'waived' };
        st().dues.set(dueId, d);
        return d;
      },
    },
    reminders: {
      log: async (input) => {
        const r = ReminderLog.parse({ ...input, id: store.nextId('r'), sentAt: clock.now().toISOString() });
        st().reminderLogs.push(r);
        return r;
      },
      sentOn: async (date) => st().reminderLogs.filter((r) => istDateOf(r.sentAt) === date),
      forDue: async (dueId) => st().reminderLogs.filter((r) => r.dueId === dueId),
    },
    notifications: {
      list: async () => [...st().notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      markAllRead: async () => {
        const at = clock.now().toISOString();
        st().notifications = st().notifications.map((n) => (n.readAt ? n : { ...n, readAt: at }));
      },
    },
    attendance: {
      forDay: async (batchId, date) => st().attendance.filter((a) => a.batchId === batchId && a.date === date),
      save: async (batchId, date, marks) => {
        const s = st();
        s.attendance = [...s.attendance.filter((a) => !(a.batchId === batchId && a.date === date)), ...marks.map((m) => Attendance.parse(m))];
      },
      forStudent: async (studentId, period) =>
        st()
          .attendance.filter((a) => a.studentId === studentId && a.date.startsWith(period))
          .sort((a, b) => a.date.localeCompare(b.date)),
    },
    calendar: {
      month: async (period) => st().events.filter((e) => eventFrom(e).slice(0, 7) <= period && eventTo(e).slice(0, 7) >= period),
      range: async (from, to) => st().events.filter((e) => eventFrom(e) <= to && eventTo(e) >= from),
      add: async (event) => {
        const s = st();
        const e = CalendarEvent.parse({ ...event, id: store.nextId('e') });
        if (e.kind === 'classChange') s.events = s.events.filter((x) => !(x.kind === 'classChange' && x.batchId === e.batchId && x.date === e.date));
        if (e.kind === 'studentLeave') {
          s.attendance = s.attendance.map((a) => (a.studentId === e.studentId && a.date >= e.from && a.date <= e.to ? { ...a, mark: 'leave' } : a));
        }
        s.events.push(e);
        return e;
      },
      remove: async (id) => {
        const s = st();
        const e = s.events.find((x) => x.id === id);
        s.events = s.events.filter((x) => x.id !== id);
        return e;
      },
      restore: async (event) => {
        const s = st();
        if (!s.events.some((x) => x.id === event.id)) s.events.push(CalendarEvent.parse(event));
      },
    },
    settings: {
      reminders: async () => st().reminderSettings,
      setReminders: async (s) => (st().reminderSettings = s),
    },    billing: {
      products: async () =>
        [
          { id: 'pro_monthly', period: 'monthly', price: PRICES.proMonthly },
          { id: 'pro_yearly', period: 'yearly', price: PRICES.proYearly },
        ].map((p) => BillingProduct.parse(p)),
      purchase: async (productId) => {
        const s = st();
        signedInTutor();
        await new Promise((r) => setTimeout(r, PURCHASE_DELAY_MS));
        if (s.billing.next === 'cancel') return { status: 'cancelled' };
        if (s.billing.next === 'fail') throw new Error('billing_unavailable');
        const period = productId === 'pro_yearly' ? 'yearly' : 'monthly';
        s.billing.owned = period;
        return { status: 'purchased', tutor: startPro(period) };
      },
      restore: async () => {
        const owned = st().billing.owned;
        signedInTutor();
        return owned ? { status: 'restored', tutor: startPro(owned) } : { status: 'none' };
      },
      cancel: async () => (st().tutor = Tutor.parse({ ...signedInPro(), planCancelled: true, planSwitchTo: undefined })),
      resume: async () => (st().tutor = Tutor.parse({ ...signedInPro(), planCancelled: undefined })),
      switchToYearly: async () => {
        const t = signedInPro();
        if (t.planPeriod === 'yearly') return t;
        st().billing.owned = 'yearly';
        return (st().tutor = Tutor.parse({ ...t, planSwitchTo: 'yearly', planCancelled: undefined }));
      },
    },

  };
}
