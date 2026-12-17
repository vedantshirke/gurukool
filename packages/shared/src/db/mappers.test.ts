import { describe, expect, it } from 'vitest';

import { DEFAULT_REMINDER_SETTINGS } from '../rules/reminders';
import { designedSeed } from '../seed/designed';
import { batchToRow, rowToBatch, rowToDue, rowToNotification, rowToPayment, rowToReminderSettings, rowToStudent, rowToTutor, studentToRow, tutorPatchToRow } from './mappers';
import type { BatchRow, DueRow, NotificationRow, PaymentRow, StudentRow, TutorRow } from './rows';

const { tutor, batches, students } = designedSeed();
const TS = '2026-06-01T04:30:00+00:00';

const tutorRow: TutorRow = {
  id: 't1', user_id: 'u1', name: tutor.name, class_name: tutor.className, town: 'Baramati', phone: tutor.phone,
  upi_vpa: 'sunita.k@okaxis', locale: 'en', message_locale: null, receipt_address: null, templates: {},
  teaches: ['school'], reminder_settings: { ...DEFAULT_REMINDER_SETTINGS }, plan: 'free', plan_renews_at: null,
  plan_period: null, plan_cancelled: false, plan_switch_to: null, onboarded_at: TS, created_at: TS, updated_at: TS,
};

describe('tutor rows', () => {
  it('maps a row to the contract, nulls to undefined and empty templates to none', () => {
    const t = rowToTutor(tutorRow);
    expect(t).toEqual({ ...tutor, onboardedAt: TS });
    expect('messageLocale' in t && t.messageLocale !== undefined).toBe(false);
  });

  it('keeps Pro fields and templates', () => {
    const t = rowToTutor({ ...tutorRow, plan: 'pro', plan_period: 'yearly', plan_renews_at: '2027-06-01T04:30:00+00:00', plan_cancelled: true, templates: { en: { feeDue: 'Hi {parent}' } } });
    expect(t).toMatchObject({ plan: 'pro', planPeriod: 'yearly', planCancelled: true, templates: { en: { feeDue: 'Hi {parent}' } } });
  });

  it('rejects a row the contract rejects', () => {
    expect(() => rowToTutor({ ...tutorRow, phone: '9822041410' })).toThrow();
  });

  it('writes only the keys in the patch; undefined clears', () => {
    expect(tutorPatchToRow({ className: 'New name', town: undefined })).toEqual({ class_name: 'New name', town: null });
    expect(tutorPatchToRow({ templates: undefined })).toEqual({ templates: {} });
    expect(tutorPatchToRow({})).toEqual({});
  });

  it('refuses plan, phone and id changes', () => {
    expect(() => tutorPatchToRow({ plan: 'pro' } as never)).toThrow(/plan/);
    expect(() => tutorPatchToRow({ phone: '+919000000001' })).toThrow(/phone/);
  });

  it('parses reminder settings', () => {
    expect(rowToReminderSettings(tutorRow.reminder_settings)).toEqual(DEFAULT_REMINDER_SETTINGS);
    expect(() => rowToReminderSettings({ sendTime: '25:00' })).toThrow();
  });
});

describe('batch and student rows', () => {
  const b = batches[0]!;
  const s = students[0]!;
  const batchRow: BatchRow = { id: b.id, tutor_id: 't1', name: b.name, subject: null, days: b.days, starts_at: b.startsAt, ends_at: b.endsAt, monthly_fee: b.monthlyFee, due_day: b.dueDay, active: true, created_at: TS, updated_at: TS };
  const studentRow: StudentRow = { id: s.id, tutor_id: 't1', batch_id: s.batchId, name: s.name, class_name: null, roll_no: s.rollNo ?? null, parent_name: s.parentName, parent_phone: s.parentPhone, parent_locale: null, monthly_fee: s.monthlyFee, due_day: s.dueDay, joined_on: s.joinedOn, active: true, pay_token: s.payToken!, parent_opted_out_at: null, deletion_requested_at: null, created_at: TS, updated_at: TS };

  it('round-trips a batch', () => {
    expect(rowToBatch(batchRow)).toEqual(b);
    const { id: _id, ...rest } = b;
    expect(batchToRow(rest)).toMatchObject({ name: b.name, days: b.days, starts_at: b.startsAt, monthly_fee: b.monthlyFee });
  });

  it('round-trips a student; a bigint fee as a string still maps', () => {
    expect(rowToStudent(studentRow)).toEqual(s);
    expect(rowToStudent({ ...studentRow, monthly_fee: '120000' as unknown as number }).monthlyFee).toBe(120000);
    expect(studentToRow({ active: false, className: undefined })).toEqual({ active: false, class_name: null });
    expect(rowToStudent({ ...studentRow, parent_opted_out_at: TS })).toMatchObject({ parentOptedOutAt: TS });
  });

  it('rejects an invalid student row', () => {
    expect(() => rowToStudent({ ...studentRow, due_day: 31 })).toThrow();
  });
});

describe('fee rows (spec 101)', () => {
  const due: DueRow = { id: 'd1', tutor_id: 't1', student_id: 's1', period: '2026-11', amount: 120000, amount_paid: 20000, due_date: '2026-11-05', status: 'claimed', claimed_at: '2026-11-17T15:12:00+00:00', claim_utr_last4: '4821', paid_at: null, created_at: TS, updated_at: TS };

  it('maps a due, nulls to undefined, string bigints to numbers', () => {
    expect(rowToDue(due)).toEqual({ id: 'd1', studentId: 's1', period: '2026-11', amount: 120000, amountPaid: 20000, dueDate: '2026-11-05', status: 'claimed', claimedAt: '2026-11-17T15:12:00+00:00', claimUtrLast4: '4821' });
    expect(rowToDue({ ...due, amount: '120000' as unknown as number, status: 'due', claimed_at: null, claim_utr_last4: null }).amount).toBe(120000);
    expect(() => rowToDue({ ...due, status: 'lost' })).toThrow();
  });

  it('maps a payment and a notification', () => {
    const p: PaymentRow = { id: 'p1', tutor_id: 't1', due_id: 'd1', amount: 100000, method: 'upi', received_on: '2026-11-20', receipt_no: 'GK-2026-1001', utr_last4: '4821', receipt_token: 'Zx9yW8vU7tS6', created_at: TS };
    expect(rowToPayment(p)).toEqual({ id: 'p1', dueId: 'd1', amount: 100000, method: 'upi', receivedOn: '2026-11-20', receiptNo: 'GK-2026-1001', utrLast4: '4821', receiptToken: 'Zx9yW8vU7tS6' });
    expect(rowToPayment({ ...p, utr_last4: null }).utrLast4).toBeUndefined();
    const n: NotificationRow = { id: 'n1', tutor_id: 't1', kind: 'payment', due_id: 'd1', payment_id: 'p1', student_id: null, created_at: TS, read_at: null };
    expect(rowToNotification(n)).toEqual({ id: 'n1', kind: 'payment', createdAt: TS, dueId: 'd1', paymentId: 'p1' });
    // Spec 102: a parent's action carries the student, no due.
    expect(rowToNotification({ ...n, kind: 'opt_out', due_id: null, payment_id: null, student_id: 's1' })).toEqual({ id: 'n1', kind: 'opt_out', createdAt: TS, studentId: 's1' });
    expect(() => rowToNotification({ ...n, kind: 'opt_out', due_id: null, payment_id: null })).toThrow();
  });
});
