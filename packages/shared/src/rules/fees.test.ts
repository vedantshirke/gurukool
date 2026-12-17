import { describe, expect, it } from 'vitest';

import { AppNotification, Batch, Due, Payment, ReminderLog, Student } from '../contracts';
import { istDateOf } from './dues';
import { feeSummary, homeBuckets, stillDue } from './home';
import { payLink, receiptLink, waLink } from './links';
import { monthList, monthName, renderMessage, renderTemplate } from './messages';
import { manualReminderKind, reminderQueue } from './reminders';
import { monthlyReport } from './report';

const due = (p: Partial<Due> & Pick<Due, 'id'>): Due =>
  Due.parse({ studentId: 's1', period: '2026-11', amount: 1200_00, amountPaid: 0, dueDate: '2026-11-05', status: 'due', ...p });

const TODAY = '2026-11-18';

describe('homeBuckets (AC-002.1)', () => {
  const dues = [
    due({ id: 'claimed-nov', status: 'claimed', claimedAt: '2026-11-17T20:42:00+05:30' }),
    due({ id: 'late-oct', period: '2026-10', dueDate: '2026-10-05' }),
    due({ id: 'late-nov', dueDate: '2026-11-05' }),
    due({ id: 'part-nov', status: 'partial', amountPaid: 500_00, dueDate: '2026-11-10' }),
    due({ id: 'upcoming', dueDate: '2026-11-20' }),
    due({ id: 'paid-1', status: 'paid', amountPaid: 1200_00, paidAt: '2026-11-04T09:00:00+05:30' }),
    due({ id: 'paid-2', status: 'paid', amountPaid: 1200_00, paidAt: '2026-11-12T09:00:00+05:30' }),
    due({ id: 'paid-oct', period: '2026-10', dueDate: '2026-10-05', status: 'paid', amountPaid: 1200_00 }),
    due({ id: 'waived', status: 'waived' }),
  ];
  const b = homeBuckets([...dues, dues[1]!], TODAY);

  it('puts claims first, any month', () => expect(b.needsOk.map((d) => d.id)).toEqual(['claimed-nov']));
  it('overdue = late due/partial, any month, most late first', () => expect(b.overdue.map((d) => d.id)).toEqual(['late-oct', 'late-nov', 'part-nov']));
  it('upcoming = this month, not late', () => expect(b.upcoming.map((d) => d.id)).toEqual(['upcoming']));
  it('paid = this month only, latest first', () => expect(b.paid.map((d) => d.id)).toEqual(['paid-2', 'paid-1']));
  it('due on the due day is not overdue yet', () => expect(homeBuckets([due({ id: 'x' })], '2026-11-05').upcoming).toHaveLength(1));
  it('stillDue counts part payments', () => expect(stillDue({ amount: 1200_00, amountPaid: 500_00 })).toBe(700_00));
});

describe('feeSummary', () => {
  it('₹18,500 of ₹26,000 → 71%, waived left out, part payments counted', () => {
    const s = feeSummary([
      due({ id: 'a', status: 'paid', amount: 18_000_00, amountPaid: 18_000_00 }),
      due({ id: 'b', status: 'partial', amount: 1_000_00, amountPaid: 500_00 }),
      due({ id: 'c', status: 'claimed', amount: 7_000_00 }),
      due({ id: 'w', status: 'waived', amount: 5_000_00 }),
    ]);
    expect(s).toMatchObject({ expected: 26_000_00, collected: 18_500_00, unpaidCount: 2 });
    expect(Math.round(s.progress * 100)).toBe(71);
  });
  it('no dues → zero progress', () => expect(feeSummary([]).progress).toBe(0));
});

describe('reminder queue (AC-002.4)', () => {
  it('kinds: due day, follow-up, final from 10 days', () => {
    expect(manualReminderKind({ dueDate: '2026-11-05' }, '2026-11-05')).toBe('feeDue');
    expect(manualReminderKind({ dueDate: '2026-11-05' }, '2026-11-09')).toBe('feeFollowUp');
    // 10+ days late: the final wording only when the final reminder is switched on (G29; off by default).
    expect(manualReminderKind({ dueDate: '2026-11-05' }, '2026-11-15')).toBe('feeFollowUp');
    expect(manualReminderKind({ dueDate: '2026-11-05' }, '2026-11-15', { feeAfter10Days: true })).toBe('feeFinal');
  });
  it('one entry per student; never chases claimed, paid, waived or not-yet-due; most late first; flags today', () => {
    const q = reminderQueue(
      [
        due({ id: 'nov', studentId: 's1', dueDate: '2026-11-05' }),
        due({ id: 'oct', studentId: 's1', period: '2026-10', dueDate: '2026-10-05' }),
        due({ id: 'part', studentId: 's2', status: 'partial', amountPaid: 200_00 }),
        due({ id: 'claimed', studentId: 's3', status: 'claimed' }),
        due({ id: 'paid', studentId: 's3', status: 'paid', amountPaid: 1200_00 }),
        due({ id: 'waived', studentId: 's4', status: 'waived' }),
        due({ id: 'future', studentId: 's5', dueDate: '2026-11-20' }),
      ],
      TODAY,
      new Set(['nov']),
    );
    expect(q.map((i) => i.studentId)).toEqual(['s1', 's2']);
    expect(q[0]!.dues.map((d) => d.id)).toEqual(['oct', 'nov']);
    // Oct is 10+ days late: follow-up wording by default, final when the final reminder is on (G29).
    expect(q[0]).toMatchObject({ kind: 'feeFollowUp', total: 2400_00, sentToday: false });
    expect(reminderQueue([due({ id: 'oct', period: '2026-10', dueDate: '2026-10-05' })], TODAY, new Set(), { feeAfter10Days: true })[0]!.kind).toBe('feeFinal');
    expect(q[1]).toMatchObject({ total: 1000_00, sentToday: false });
    expect(reminderQueue([due({ id: 'nov' })], TODAY, new Set(['nov']))[0]!.sentToday).toBe(true);
  });
});

describe('messages and links', () => {
  const vars = { class: "Sunita's Classes", student: 'Aarav', amount: '₹1,500', month: 'November', link: payLink('Ab3dE6gH9jK1') };
  it('renders in the parent language with the pay link', () => {
    expect(renderMessage('feeDue', 'en', vars)).toBe(
      "Namaste! A gentle reminder from Sunita's Classes: Aarav's tuition fee of ₹1,500 for November is due today.\nPay here: https://pay.anveshlabs.com/f/Ab3dE6gH9jK1",
    );
    expect(renderMessage('feeFollowUp', 'mr', { ...vars, month: monthName('2026-11', 'mr') })).toContain('नोव्हेंबर महिन्याची ₹1,500 फी');
    expect(renderMessage('receipt', 'hi', { ...vars, link: receiptLink('Zx9yW8vU7tS6') })).toContain('रसीद: https://pay.anveshlabs.com/r/Zx9yW8vU7tS6');
  });
  it('drops the link line when there is no link', () => {
    const m = renderMessage('feeFollowUp', 'en', { ...vars, link: undefined });
    expect(m).not.toContain('Pay here');
    expect(m).toContain('Thank you! — ');
    expect(renderTemplate('{student} {unknown}', vars)).toBe('Aarav {unknown}');
  });
  it('wa.me link with digits only and an encoded message', () => {
    expect(waLink('+919822041410', 'Hi & bye\nok')).toBe('https://wa.me/919822041410?text=Hi%20%26%20bye%0Aok');
  });
  it('month names and lists', () => {
    expect([monthName('2026-01', 'en'), monthName('2026-12', 'hi')]).toEqual(['January', 'दिसंबर']);
    expect(monthList(['2026-10', '2026-11'], 'en')).toBe('October and November');
    expect(monthList(['2026-08', '2026-10', '2026-11'], 'en')).toBe('August, October and November');
    expect(monthList(['2026-10', '2026-11'], 'mr')).toBe('ऑक्टोबर आणि नोव्हेंबर');
    expect(monthList(['2026-10', '2026-11'], 'hi')).toBe('अक्टूबर और नवंबर');
    expect(monthList(['2026-11'], 'en')).toBe('November');
  });
  it('pay and receipt links carry tokens only (spec 102)', () => {
    expect(payLink('Ab3dE6gH9jK1')).toBe('https://pay.anveshlabs.com/f/Ab3dE6gH9jK1');
    expect(receiptLink('Zx9yW8vU7tS6')).toBe('https://pay.anveshlabs.com/r/Zx9yW8vU7tS6');
    expect(payLink(undefined)).toBeUndefined();
    expect(receiptLink(undefined)).toBeUndefined();
  });
});

describe('monthlyReport (AC-002.7)', () => {
  const batches = [
    Batch.parse({ id: 'b1', name: 'Evening Maths', days: ['mon'], startsAt: '17:00', endsAt: '18:00', monthlyFee: 1200_00, dueDay: 5, active: true }),
    Batch.parse({ id: 'b2', name: 'English', days: ['sat'], startsAt: '10:00', endsAt: '11:00', monthlyFee: 650_00, dueDay: 5, active: true }),
    Batch.parse({ id: 'b3', name: 'Empty', days: ['sun'], startsAt: '10:00', endsAt: '11:00', monthlyFee: 650_00, dueDay: 5, active: true }),
  ];
  const st = (id: string, batchId: string) =>
    Student.parse({ id, batchId, name: id, parentName: 'P', parentPhone: '+919822041410', monthlyFee: 1200_00, dueDay: 5, joinedOn: '2026-06-01', active: true });
  const students = [st('s1', 'b1'), st('s2', 'b1'), st('s3', 'b2'), st('s4', 'b2')];
  const dues = [
    due({ id: 'd1', studentId: 's1', status: 'paid', amountPaid: 1200_00 }),
    due({ id: 'd2', studentId: 's2', status: 'paid', amountPaid: 1200_00 }),
    due({ id: 'd3', studentId: 's3', amount: 650_00, status: 'partial', amountPaid: 300_00 }),
    due({ id: 'd4', studentId: 's4', amount: 650_00, status: 'waived' }),
  ];
  const pay = (id: string, dueId: string, amount: number, method: Payment['method'], receivedOn: string) =>
    Payment.parse({ id, dueId, amount, method, receivedOn, receiptNo: id });
  const payments = [
    pay('p1', 'd1', 1200_00, 'upi', '2026-11-04'),
    pay('p2', 'd2', 600_00, 'cash', '2026-11-06'),
    pay('p3', 'd2', 600_00, 'upi', '2026-11-12'),
    pay('p4', 'd3', 300_00, 'upi', '2026-11-08'),
    pay('px', 'other', 999_00, 'bank', '2026-11-08'),
  ];
  const r = monthlyReport({ dues, payments, students, batches });

  it('totals exclude waived', () => expect(r).toMatchObject({ expected: 3050_00, collected: 2700_00, pending: 350_00, pendingCount: 1 }));
  it('on time = paid in full by the due date; delay averages late full payments (last payment counts)', () => {
    expect(r.paidOnTime).toBe(1);
    expect(r.avgDelayDays).toBe(7);
  });
  it('by batch (empty batches left out) and by method (other months ignored)', () => {
    expect(r.byBatch).toEqual([
      { batchId: 'b1', name: 'Evening Maths', expected: 2400_00, collected: 2400_00 },
      { batchId: 'b2', name: 'English', expected: 650_00, collected: 300_00 },
    ]);
    expect(r.byMethod).toEqual([
      { method: 'upi', count: 3 },
      { method: 'cash', count: 1 },
    ]);
  });
  it('no late payers → null delay', () => expect(monthlyReport({ dues: [], payments: [], students, batches }).avgDelayDays).toBeNull());
});

describe('contracts', () => {
  it('ReminderLog and AppNotification parse', () => {
    expect(ReminderLog.safeParse({ id: 'r1', dueId: 'd1', kind: 'feeDue', channel: 'whatsapp_manual', sentAt: '2026-11-18T10:00:00+05:30' }).success).toBe(true);
    expect(AppNotification.safeParse({ id: 'n1', kind: 'claim', createdAt: '2026-11-17T20:42:00Z', dueId: 'd1' }).success).toBe(true);
    expect(Payment.safeParse({ id: 'p', dueId: 'd', amount: 1, method: 'upi', receivedOn: '2026-11-01', receiptNo: 'x', utrLast4: '482' }).success).toBe(false);
  });
});

describe('istDateOf', () => {
  it('uses the IST day', () => {
    expect(istDateOf('2026-11-17T20:42:00Z')).toBe('2026-11-18');
    expect(istDateOf('2026-11-17T18:29:59Z')).toBe('2026-11-17');
    expect(istDateOf('2026-11-17T23:59:00+05:30')).toBe('2026-11-17');
  });
});

describe('canMessage (spec 102)', () => {
  it('a parent who stopped messages is never messaged', async () => {
    const { canMessage } = await import('./reminders');
    expect(canMessage({})).toBe(true);
    expect(canMessage({ parentOptedOutAt: '2026-12-17T10:00:00+05:30' })).toBe(false);
  });
});
