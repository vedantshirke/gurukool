import { describe, expect, it } from 'vitest';
import { Student } from '../contracts';
import { canAddStudent, FREE_STUDENT_LIMIT, yearlySaving } from './limits';
import { daysInMonth, daysLate, dueFor, isOverdue, proratedFirstFee, statusAfterPayment } from './dues';
import { DEFAULT_REMINDER_SETTINGS, feeReminderFor } from './reminders';
import { formatRupees, upiIntent } from './upi';

const student = Student.parse({
  id: 's1', batchId: 'b1', name: 'Ishaan Joshi', parentName: 'Rekha Joshi', parentPhone: '+919890122654',
  monthlyFee: 1200_00, dueDay: 5, joinedOn: '2026-11-18', active: true,
});

describe('limits', () => {
  it('free tutors stop at 15 students, Pro never does', () => {
    expect(canAddStudent('free', FREE_STUDENT_LIMIT - 1)).toBe(true);
    expect(canAddStudent('free', FREE_STUDENT_LIMIT)).toBe(false);
    expect(canAddStudent('pro', 500)).toBe(true);
  });
  it('yearly saves ₹589', () => expect(yearlySaving()).toBe(589_00));
});

describe('dues', () => {
  it('knows month lengths, including leap February', () => {
    expect(daysInMonth('2026-11')).toBe(30);
    expect(daysInMonth('2028-02')).toBe(29);
  });
  it('prorates the first month: ₹1,200 from 18 Nov → ₹520', () => {
    expect(proratedFirstFee(1200_00, '2026-11-18')).toBe(520_00);
    expect(proratedFirstFee(1200_00, '2026-11-01')).toBe(1200_00);
  });
  it('creates no due before joining, prorated in the joining month, full after', () => {
    let n = 0;
    const id = () => `d${++n}`;
    expect(dueFor(student, '2026-10', id)).toBeNull();
    expect(dueFor(student, '2026-11', id)).toMatchObject({ amount: 520_00, dueDate: '2026-11-18', status: 'due' });
    expect(dueFor(student, '2026-12', id)).toMatchObject({ amount: 1200_00, dueDate: '2026-12-05' });
  });
  it('dates the first due on the due day, or on the joining day once the due day has passed', () => {
    const id = () => 'd';
    // Joined after the 5th: due the day they joined, so it isn't overdue (or chased) on day one.
    const late = dueFor(student, '2026-11', id)!;
    expect(late.dueDate).toBe('2026-11-18');
    expect(isOverdue(late, '2026-11-18')).toBe(false);
    // Joined on or before the due day: the usual due day.
    expect(dueFor({ ...student, joinedOn: '2026-11-03' }, '2026-11', id)!.dueDate).toBe('2026-11-05');
    expect(dueFor({ ...student, joinedOn: '2026-11-05' }, '2026-11', id)!.dueDate).toBe('2026-11-05');
  });
  it('handles part and full payments', () => {
    expect(statusAfterPayment({ amount: 1000_00, amountPaid: 0 }, 400_00)).toBe('partial');
    expect(statusAfterPayment({ amount: 1000_00, amountPaid: 400_00 }, 600_00)).toBe('paid');
  });
  it('counts overdue days from the due date', () => {
    const due = { status: 'due' as const, dueDate: '2026-11-05' };
    expect(isOverdue(due, '2026-11-05')).toBe(false);
    expect(isOverdue(due, '2026-11-18')).toBe(true);
    expect(daysLate(due, '2026-11-18')).toBe(13);
  });
});

describe('fee reminders', () => {
  const due = { status: 'due' as const, dueDate: '2026-11-05' };
  it('sends on the due day and 5 days later by default, final reminder off', () => {
    expect(feeReminderFor(due, '2026-11-04', DEFAULT_REMINDER_SETTINGS)).toBeNull();
    expect(feeReminderFor(due, '2026-11-05', DEFAULT_REMINDER_SETTINGS)).toBe('feeDue');
    expect(feeReminderFor(due, '2026-11-10', DEFAULT_REMINDER_SETTINGS)).toBe('feeFollowUp');
    expect(feeReminderFor(due, '2026-11-15', DEFAULT_REMINDER_SETTINGS)).toBeNull();
  });
  it('never chases a parent who said they paid', () => {
    expect(feeReminderFor({ ...due, status: 'claimed' }, '2026-11-05', DEFAULT_REMINDER_SETTINGS)).toBeNull();
  });
});

describe('upi', () => {
  it('builds an intent link in rupees', () => {
    const link = upiIntent({ vpa: 'sunita.k@okaxis', payeeName: 'Sunita Kulkarni', amountPaise: 1500_00, note: 'Aarav Nov fee' });
    expect(link).toBe('upi://pay?pa=sunita.k%40okaxis&pn=Sunita+Kulkarni&am=1500.00&cu=INR&tn=Aarav+Nov+fee');
  });
  it('formats rupees with Indian grouping', () => {
    expect(formatRupees(150000_00)).toBe('₹1,50,000');
    expect(formatRupees(1200_50)).toBe('₹1,200.50');
  });
});
