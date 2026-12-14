import { describe, expect, it } from 'vitest';

import { canAddStudent, canAddStudents, effectivePlan, FREE_STUDENT_LIMIT, renewalDate, slotsLeft } from './limits';
import { reportRows, toCsv } from './report';

describe('plans (spec 006)', () => {
  it('free tutors stop at 15 active students; Pro never does', () => {
    expect(FREE_STUDENT_LIMIT).toBe(15);
    expect(canAddStudent('free', 14)).toBe(true);
    expect(canAddStudent('free', 15)).toBe(false);
    expect(canAddStudents('free', 12, 3)).toBe(true);
    expect(canAddStudents('free', 12, 4)).toBe(false);
    expect(canAddStudents('pro', 200, 50)).toBe(true);
    expect(slotsLeft('free', 12)).toBe(3);
    expect(slotsLeft('free', 26)).toBe(0);
    expect(slotsLeft('pro', 26)).toBe(Infinity);
  });

  it('effectivePlan: a cancelled Pro lasts until its end date', () => {
    const now = '2026-12-14T06:00:00.000Z';
    expect(effectivePlan({ plan: 'free' }, now)).toBe('free');
    expect(effectivePlan({ plan: 'pro', planRenewsAt: '2026-12-01T00:00:00.000Z' }, now)).toBe('pro'); // renews (billing's job)
    expect(effectivePlan({ plan: 'pro', planRenewsAt: '2026-12-18T00:00:00.000Z', planCancelled: true }, now)).toBe('pro');
    expect(effectivePlan({ plan: 'pro', planRenewsAt: '2026-12-14T06:00:00.000Z', planCancelled: true }, now)).toBe('free');
  });

  it('renewalDate: next month (clamped) or next year', () => {
    expect(renewalDate('2026-11-18T05:00:00.000Z', 'monthly')).toBe('2026-12-18T05:00:00.000Z');
    expect(renewalDate('2026-12-31T05:00:00.000Z', 'monthly')).toBe('2027-01-31T05:00:00.000Z');
    expect(renewalDate('2027-01-31T05:00:00.000Z', 'monthly')).toBe('2027-02-28T05:00:00.000Z');
    expect(renewalDate('2028-01-31T05:00:00.000Z', 'monthly')).toBe('2028-02-29T05:00:00.000Z');
    expect(renewalDate('2028-02-29T05:00:00.000Z', 'yearly')).toBe('2029-02-28T05:00:00.000Z');
  });
});

describe('report download (spec 006)', () => {
  const batches = [
    { id: 'b1', name: 'Evening Maths', days: ['mon' as const], startsAt: '17:00', endsAt: '18:30', monthlyFee: 1200_00, dueDay: 5, active: true },
    { id: 'b2', name: 'English', days: ['sat' as const], startsAt: '10:00', endsAt: '11:30', monthlyFee: 650_00, dueDay: 5, active: true },
  ];
  const st = (id: string, name: string, batchId: string) => ({ id, name, batchId, parentName: `P ${name}`, parentPhone: '+919850000001', monthlyFee: 1200_00, dueDay: 5, joinedOn: '2026-06-01', active: true });
  const students = [st('s1', 'Riya Patil', 'b1'), st('s2', 'Om Pawar', 'b1'), st('s3', 'Kabir Shah', 'b2')];
  const due = (id: string, studentId: string, extra = {}) => ({ id, studentId, period: '2026-11', amount: 1200_00, amountPaid: 0, dueDate: '2026-11-05', status: 'due' as const, ...extra });

  it('rows by batch then name, with the last payment', () => {
    const rows = reportRows({
      dues: [due('d1', 's1', { status: 'paid', amountPaid: 1200_00 }), due('d2', 's2'), due('d3', 's3', { amount: 650_00 })],
      payments: [
        { id: 'p1', dueId: 'd1', amount: 600_00, method: 'cash' as const, receivedOn: '2026-11-03', receiptNo: 'R1' },
        { id: 'p2', dueId: 'd1', amount: 600_00, method: 'upi' as const, receivedOn: '2026-11-09', receiptNo: 'R2' },
      ],
      students,
      batches,
    });
    expect(rows.map((r) => r.student)).toEqual(['Kabir Shah', 'Om Pawar', 'Riya Patil']);
    expect(rows[2]).toMatchObject({ batch: 'Evening Maths', fee: 1200_00, paid: 1200_00, status: 'paid', paidOn: '2026-11-09', method: 'upi' });
    expect(rows[1]).toMatchObject({ paid: 0, paidOn: undefined });
  });

  it('CSV quotes fields, keeps Devanagari, starts with a BOM', () => {
    const csv = toCsv(['विद्यार्थी', 'Fee (₹)'], [['Riya "R" Patil', 1200], ['ओम', 1000]]);
    expect(csv.startsWith('﻿"विद्यार्थी","Fee (₹)"\r\n')).toBe(true);
    expect(csv).toContain('"Riya ""R"" Patil","1200"');
    expect(csv.endsWith('"ओम","1000"\r\n')).toBe(true);
  });
});
