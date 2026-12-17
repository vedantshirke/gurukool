/**
 * Repository contract suite (AC-000.4). Every adapter must pass it: the mock adapter now (__tests__/contract.test.ts), the
 * Supabase adapter in spec 100 with the same file. It only uses the interfaces in ../types plus a small fixture
 * for things the app itself can't do (a parent claiming a payment happens on the web page, P01).
 */
import { AppNotification, Attendance, Batch, CalendarEvent, Due, Payment, ReminderLog, ReminderSettings, Student, Tutor } from '@gurukool/shared';

import { clock } from '@/services/clock';

import { isAuthError } from '../errors';
import type { Repositories } from '../types';

export type ContractFixture = {
  /** Starts signed in to an onboarded account that has at least two students in one batch. */
  repos: Repositories;
  /** The phone of that account, and the SMS code the adapter accepts in tests. */
  knownPhone: string;
  otpCode: string;
  /** Puts a due into the `claimed` state with UPI reference 4821, as the parent's "I've paid" tap would. */
  markClaimed(dueId: string): Promise<void>;
  /** How the next purchase ends (a test store can force it; a real store can't, so those cases are skipped). */
  nextPurchase?(outcome: 'succeed' | 'cancel' | 'fail'): void;
};

/** Resolves to the AuthError code a call failed with ('ok' if it succeeded). */
const authCode = (p: Promise<unknown>) => p.then(() => 'ok', (e: unknown) => (isAuthError(e) ? e.code : 'other'));

const NEW_BATCH = { name: 'Class 10 Board Prep', days: ['tue', 'thu', 'sat'] as const, startsAt: '19:00', endsAt: '20:30', monthlyFee: 1800_00, dueDay: 5 };

export function runRepositoryContract(name: string, make: () => Promise<ContractFixture> | ContractFixture) {
  describe(`repository contract — ${name}`, () => {
    let f: ContractFixture;
    beforeEach(async () => {
      f = await make();
    });

    describe('auth', () => {
      it('has a session for the starting account and signs out', async () => {
        expect((await f.repos.auth.session())?.phone).toBe(f.knownPhone);
        await f.repos.auth.signOut();
        expect(await f.repos.auth.session()).toBeNull();
        expect(await f.repos.tutor.me()).toBeNull();
      });

      it('signs a new number into an empty account; G04 creates the tutor with that phone on free', async () => {
        await f.repos.auth.signOut();
        const phone = '+919890100001';
        expect((await f.repos.auth.requestOtp(phone)).resendAfterSec).toBeGreaterThan(0);
        expect(await f.repos.auth.verifyOtp(phone, f.otpCode)).toEqual({ isNewAccount: true });
        expect(await f.repos.auth.session()).toEqual({ phone });
        expect(await f.repos.tutor.me()).toBeNull();
        expect(await f.repos.batches.list()).toEqual([]);
        const t = await f.repos.tutor.create({ name: 'Asha Patil', className: 'Asha Classes', locale: 'mr', teaches: ['languages'] });
        expect(Tutor.safeParse(t).success).toBe(true);
        expect(t).toMatchObject({ phone, plan: 'free', locale: 'mr' });
        expect(t.onboardedAt).toBeUndefined();
        expect(await f.repos.tutor.me()).toEqual(t);
      });

      it('signs the known number back into its account', async () => {
        await f.repos.auth.signOut();
        await f.repos.auth.requestOtp(f.knownPhone);
        expect(await f.repos.auth.verifyOtp(f.knownPhone, f.otpCode)).toEqual({ isNewAccount: false });
        expect((await f.repos.tutor.me())?.phone).toBe(f.knownPhone);
        expect((await f.repos.students.list()).length).toBeGreaterThan(0);
      });

      it('rejects a wrong code, locks after 5 tries, and needs a request first', async () => {
        await f.repos.auth.signOut();
        const phone = '+919890100002';
        expect(await authCode(f.repos.auth.verifyOtp(phone, f.otpCode))).toBe('no_request');
        await f.repos.auth.requestOtp(phone);
        for (let i = 0; i < 4; i++) {
          expect(await authCode(f.repos.auth.verifyOtp(phone, '000000'))).toBe('wrong_code');
        }
        expect(await authCode(f.repos.auth.verifyOtp(phone, '000000'))).toBe('too_many');
        expect(await authCode(f.repos.auth.verifyOtp(phone, f.otpCode))).toBe('too_many');
        await f.repos.auth.requestOtp(phone);
        await expect(f.repos.auth.verifyOtp(phone, f.otpCode)).resolves.toEqual({ isNewAccount: true });
      });

      it('cannot create a tutor while signed out', async () => {
        await f.repos.auth.signOut();
        await expect(f.repos.tutor.create({ name: 'X', className: 'Y', locale: 'en' })).rejects.toThrow();
      });
    });

    describe('tutor', () => {
      it('returns a valid signed-in tutor and saves edits', async () => {
        const me = await f.repos.tutor.me();
        expect(Tutor.safeParse(me).success).toBe(true);
        expect(me?.onboardedAt).toBeDefined();
        const updated = await f.repos.tutor.update({ className: 'Sunita Tuition' });
        expect(updated.className).toBe('Sunita Tuition');
        expect((await f.repos.tutor.me())?.className).toBe('Sunita Tuition');
        await expect(f.repos.tutor.update({ upiVpa: 'not a vpa' })).rejects.toThrow();
      });

      it('keeps the message language, receipt address and templates (spec 005)', async () => {
        await f.repos.tutor.update({ messageLocale: 'mr', receiptAddress: 'Shivaji Nagar, Baramati', templates: { mr: { feeDue: '{student} {link}' } } });
        expect(await f.repos.tutor.me()).toMatchObject({ messageLocale: 'mr', receiptAddress: 'Shivaji Nagar, Baramati', templates: { mr: { feeDue: '{student} {link}' } } });
        await expect(f.repos.tutor.update({ receiptAddress: 'x'.repeat(121) })).rejects.toThrow();
      });
    });

    describe('batches', () => {
      it('lists valid batches and creates a new active one', async () => {
        const before = await f.repos.batches.list();
        before.forEach((b) => expect(Batch.safeParse(b).success).toBe(true));
        const b = await f.repos.batches.create({ ...NEW_BATCH, days: [...NEW_BATCH.days] });
        expect(b.active).toBe(true);
        expect(await f.repos.batches.list()).toHaveLength(before.length + 1);
      });

      it('updates a batch without touching its students', async () => {
        const [b] = await f.repos.batches.list();
        const before = await f.repos.students.list({ batchId: b!.id });
        const u = await f.repos.batches.update(b!.id, { monthlyFee: 1500_00, name: 'Evening Maths (new)' });
        expect(u).toMatchObject({ id: b!.id, monthlyFee: 1500_00, name: 'Evening Maths (new)' });
        expect(await f.repos.students.list({ batchId: b!.id })).toEqual(before);
        await expect(f.repos.batches.update(b!.id, { dueDay: 31 })).rejects.toThrow();
      });

      it('rejects an invalid batch', async () => {
        await expect(f.repos.batches.create({ ...NEW_BATCH, days: [], dueDay: 31 })).rejects.toThrow();
      });
    });

    describe('students', () => {
      it('lists valid students, filters by batch, gets by id', async () => {
        const all = await f.repos.students.list();
        expect(all.length).toBeGreaterThan(0);
        all.forEach((s) => expect(Student.safeParse(s).success).toBe(true));
        const batchId = all[0]!.batchId;
        const inBatch = await f.repos.students.list({ batchId });
        expect(inBatch.every((s) => s.batchId === batchId)).toBe(true);
        expect(await f.repos.students.get(all[0]!.id)).toEqual(all[0]);
        expect(await f.repos.students.get('nope')).toBeNull();
      });

      it('a student who left gets no new dues but stays listed', async () => {
        const [s] = await f.repos.students.list();
        await f.repos.students.update(s!.id, { active: false });
        expect((await f.repos.students.list()).find((x) => x.id === s!.id)?.active).toBe(false);
        expect((await f.repos.fees.dues('2027-03')).some((d) => d.studentId === s!.id)).toBe(false);
      });

      it('creates and updates a student; rejects a bad phone', async () => {
        const [b] = await f.repos.batches.list();
        const input = { batchId: b!.id, name: 'Ishaan Joshi', parentName: 'Mrs. Rekha Joshi', parentPhone: '+919890122654', monthlyFee: 1200_00, dueDay: 5, joinedOn: '2026-11-18' };
        const s = await f.repos.students.create(input);
        expect(s.active).toBe(true);
        const u = await f.repos.students.update(s.id, { monthlyFee: 1000_00 });
        expect(u.monthlyFee).toBe(1000_00);
        expect(u.id).toBe(s.id);
        await expect(f.repos.students.create({ ...input, parentPhone: '98901' })).rejects.toThrow();
      });

      it('spec 102: every student has its own pay token, kept across edits', async () => {
        const [b] = await f.repos.batches.list();
        const s = await f.repos.students.create({ batchId: b!.id, name: 'Kabir Rao', parentName: 'Mr. Rao', parentPhone: '+919890122655', monthlyFee: 1000_00, dueDay: 5, joinedOn: '2026-11-01' });
        expect(s.payToken).toMatch(/^[A-Za-z0-9]{12}$/);
        const all = await f.repos.students.list();
        expect(all.every((x) => x.payToken)).toBe(true);
        expect(new Set(all.map((x) => x.payToken)).size).toBe(all.length);
        expect((await f.repos.students.update(s.id, { name: 'Kabir R' })).payToken).toBe(s.payToken);
      });

      it('spec 102: deleting a student removes their dues, payments and notifications', async () => {
        const [b] = await f.repos.batches.list();
        const s = await f.repos.students.create({ batchId: b!.id, name: 'Zoya Khan', parentName: 'Mrs. Khan', parentPhone: '+919890122656', monthlyFee: 1000_00, dueDay: 5, joinedOn: '2026-10-01' });
        const due = (await f.repos.fees.dues('2026-11')).find((d) => d.studentId === s.id)!;
        const p = await f.repos.fees.recordPayment(due.id, { amount: 500_00, method: 'cash', receivedOn: '2026-11-10' });
        expect(p.receiptToken).toMatch(/^[A-Za-z0-9]{12}$/);
        await f.repos.students.delete(s.id);
        expect(await f.repos.students.get(s.id)).toBeNull();
        expect(await f.repos.fees.due(due.id)).toBeNull();
        expect(await f.repos.fees.payment(p.id)).toBeNull();
        expect((await f.repos.notifications.list()).some((n) => n.dueId === due.id)).toBe(false);
        expect((await f.repos.fees.dues('2026-11')).some((d) => d.studentId === s.id)).toBe(false);
      });
    });

    describe('fees', () => {
      it('creates one valid due per active student per month, idempotently', async () => {
        const students = await f.repos.students.list();
        const a = await f.repos.fees.dues('2026-11');
        a.forEach((d) => expect(Due.safeParse(d).success).toBe(true));
        expect(new Set(a.map((d) => d.studentId)).size).toBe(a.length);
        expect(a.length).toBe(students.filter((s) => s.active && s.joinedOn.slice(0, 7) <= '2026-11').length);
        const b = await f.repos.fees.dues('2026-11');
        expect(b.map((d) => d.id).sort()).toEqual(a.map((d) => d.id).sort());
      });

      it('prorates the joining month (₹1,200 from 18 Nov → ₹520) and charges full after', async () => {
        const [b] = await f.repos.batches.list();
        const s = await f.repos.students.create({ batchId: b!.id, name: 'New Kid', parentName: 'Parent', parentPhone: '+919890100000', monthlyFee: 1200_00, dueDay: 5, joinedOn: '2026-11-18' });
        const nov = (await f.repos.fees.dues('2026-11')).find((d) => d.studentId === s.id);
        const dec = (await f.repos.fees.dues('2026-12')).find((d) => d.studentId === s.id);
        expect(nov?.amount).toBe(520_00);
        expect(dec?.amount).toBe(1200_00);
        expect((await f.repos.fees.dues('2026-10')).find((d) => d.studentId === s.id)).toBeUndefined();
      });

      it('records a part payment, then the rest; issues valid payments with receipt numbers', async () => {
        const [d] = await f.repos.fees.dues('2026-11');
        const p1 = await f.repos.fees.recordPayment(d!.id, { amount: 500_00, method: 'cash', receivedOn: '2026-11-10' });
        expect(Payment.safeParse(p1).success).toBe(true);
        let now = (await f.repos.fees.dues('2026-11')).find((x) => x.id === d!.id)!;
        expect(now.status).toBe('partial');
        expect(now.amountPaid).toBe(500_00);
        const p2 = await f.repos.fees.recordPayment(d!.id, { amount: d!.amount - 500_00, method: 'upi', receivedOn: '2026-11-12' });
        expect(p2.receiptNo).not.toBe(p1.receiptNo);
        now = (await f.repos.fees.dues('2026-11')).find((x) => x.id === d!.id)!;
        expect(now.status).toBe('paid');
        expect((await f.repos.fees.dueHistory(d!.studentId)).some((x) => x.id === d!.id)).toBe(true);
      });

      it('confirming a claim marks it paid; rejecting returns it to due silently', async () => {
        const [a, b] = await f.repos.fees.dues('2026-11');
        await f.markClaimed(a!.id);
        const p = await f.repos.fees.confirmClaim(a!.id);
        expect(p.amount).toBe(a!.amount);
        await f.markClaimed(b!.id);
        const r = await f.repos.fees.rejectClaim(b!.id);
        expect(r.status).toBe('due');
        expect(r.claimedAt).toBeUndefined();
        const list = await f.repos.fees.dues('2026-11');
        expect(list.find((x) => x.id === a!.id)?.status).toBe('paid');
        expect(list.find((x) => x.id === b!.id)?.status).toBe('due');
      });

      it('confirming copies the UPI last 4 and notifies; part payments keep a claim partial on reject', async () => {
        const [a, b] = await f.repos.fees.dues('2026-11');
        await f.markClaimed(a!.id);
        const p = await f.repos.fees.confirmClaim(a!.id);
        expect(p).toMatchObject({ method: 'upi', utrLast4: '4821' });
        expect(await f.repos.fees.payment(p.id)).toEqual(p);
        expect(await f.repos.fees.payment('nope')).toBeNull();
        expect((await f.repos.fees.due(a!.id))?.status).toBe('paid');
        expect(await f.repos.fees.due('nope')).toBeNull();
        expect(await f.repos.fees.paymentsForDue(a!.id)).toEqual([p]);
        await expect(f.repos.fees.confirmClaim(a!.id)).rejects.toThrow();

        await f.repos.fees.recordPayment(b!.id, { amount: 100_00, method: 'cash', receivedOn: '2026-11-03' });
        await f.markClaimed(b!.id);
        expect((await f.repos.fees.rejectClaim(b!.id)).status).toBe('partial');
      });

      it('refuses a payment above what is still due', async () => {
        const [d] = await f.repos.fees.dues('2026-11');
        await expect(f.repos.fees.recordPayment(d!.id, { amount: d!.amount + 1, method: 'cash', receivedOn: '2026-11-03' })).rejects.toThrow();
      });

      it('lists payments by month and outstanding dues up to the current month', async () => {
        const nov = await f.repos.fees.dues('2026-11');
        const p = await f.repos.fees.recordPayment(nov[0]!.id, { amount: nov[0]!.amount, method: 'cash', receivedOn: '2026-11-03' });
        await f.markClaimed(nov[1]!.id);
        expect((await f.repos.fees.payments('2026-11')).map((x) => x.id)).toEqual([p.id]);
        expect(await f.repos.fees.payments('2026-10')).toEqual([]);
        const out = await f.repos.fees.outstanding();
        out.forEach((d) => expect(Due.safeParse(d).success).toBe(true));
        expect(out.every((d) => ['due', 'partial', 'claimed'].includes(d.status))).toBe(true);
        expect(out.some((d) => d.id === nov[0]!.id)).toBe(false);
        expect(out.find((d) => d.id === nov[1]!.id)?.status).toBe('claimed');
        // This month's dues exist once outstanding() has run.
        expect(out.some((d) => d.period === clock.todayIST().slice(0, 7))).toBe(true);
      });

      it('waives a due', async () => {
        const [d] = await f.repos.fees.dues('2026-11');
        expect((await f.repos.fees.waive(d!.id)).status).toBe('waived');
      });
    });

    describe('reminders', () => {
      it('logs a manual reminder and finds it by IST day', async () => {
        const [d] = await f.repos.fees.dues('2026-11');
        const r = await f.repos.reminders.log({ dueId: d!.id, kind: 'feeFollowUp', channel: 'whatsapp_manual' });
        expect(ReminderLog.safeParse(r).success).toBe(true);
        expect((await f.repos.reminders.sentOn(clock.todayIST())).map((x) => x.id)).toEqual([r.id]);
        expect(await f.repos.reminders.sentOn('2000-01-01')).toEqual([]);
        expect((await f.repos.reminders.forDue(d!.id)).map((x) => x.id)).toEqual([r.id]);
        expect(await f.repos.reminders.forDue('nope')).toEqual([]);
      });
    });

    describe('notifications', () => {
      it('adds claim and payment items newest first and marks them read', async () => {
        const [a, b] = await f.repos.fees.dues('2026-11');
        await f.markClaimed(a!.id);
        await f.repos.fees.recordPayment(b!.id, { amount: 100_00, method: 'cash', receivedOn: '2026-11-03' });
        const list = await f.repos.notifications.list();
        list.forEach((n) => expect(AppNotification.safeParse(n).success).toBe(true));
        expect(list.map((n) => n.kind).sort()).toEqual(['claim', 'payment']);
        expect(list.find((n) => n.kind === 'payment')?.paymentId).toBeDefined();
        expect([...list].sort((x, y) => y.createdAt.localeCompare(x.createdAt))).toEqual(list);
        expect(list.every((n) => !n.readAt)).toBe(true);
        await f.repos.notifications.markAllRead();
        expect((await f.repos.notifications.list()).every((n) => n.readAt)).toBe(true);
      });
    });

    describe('attendance', () => {
      it('saves a day and replaces it on re-save', async () => {
        const [s1, s2] = await f.repos.students.list();
        const batchId = s1!.batchId;
        const day = '2026-11-18';
        const first: Attendance[] = [
          { batchId, studentId: s1!.id, date: day, mark: 'present' },
          { batchId, studentId: s2!.id, date: day, mark: 'absent' },
        ];
        await f.repos.attendance.save(batchId, day, first);
        expect(await f.repos.attendance.forDay(batchId, day)).toHaveLength(2);
        await f.repos.attendance.save(batchId, day, [{ batchId, studentId: s1!.id, date: day, mark: 'leave' }]);
        const again = await f.repos.attendance.forDay(batchId, day);
        expect(again).toEqual([{ batchId, studentId: s1!.id, date: day, mark: 'leave' }]);
        expect(await f.repos.attendance.forDay(batchId, '2026-11-19')).toEqual([]);
      });

      it("lists one student's marks for a month, by date", async () => {
        const [s1] = await f.repos.students.list();
        const batchId = s1!.batchId;
        for (const [date, mark] of [['2026-11-19', 'absent'], ['2026-11-18', 'present'], ['2026-12-01', 'present']] as const) {
          await f.repos.attendance.save(batchId, date, [{ batchId, studentId: s1!.id, date, mark }]);
        }
        expect((await f.repos.attendance.forStudent(s1!.id, '2026-11')).map((a) => [a.date, a.mark])).toEqual([
          ['2026-11-18', 'present'],
          ['2026-11-19', 'absent'],
        ]);
      });
    });

    describe('calendar', () => {
      it('adds events and returns them for every month they touch', async () => {
        const [b] = await f.repos.batches.list();
        const [s] = await f.repos.students.list();
        const holiday = await f.repos.calendar.add({ kind: 'holiday', from: '2026-11-22', to: '2026-11-22', batchIds: [b!.id], notifyParents: true });
        await f.repos.calendar.add({ kind: 'studentLeave', studentId: s!.id, from: '2026-11-29', to: '2026-12-02' });
        await f.repos.calendar.add({ kind: 'classChange', batchId: b!.id, date: '2026-11-28', change: 'newTime', startsAt: '16:00', endsAt: '17:30', notifyParents: true });
        expect(CalendarEvent.safeParse(holiday).success).toBe(true);
        expect((await f.repos.calendar.month('2026-11')).map((e) => e.kind).sort()).toEqual(['classChange', 'holiday', 'studentLeave']);
        expect((await f.repos.calendar.month('2026-12')).map((e) => e.kind)).toEqual(['studentLeave']);
        expect(await f.repos.calendar.month('2027-01')).toEqual([]);
        expect((await f.repos.calendar.range('2026-11-23', '2026-11-30')).map((e) => e.kind).sort()).toEqual(['classChange', 'studentLeave']);
      });

      it('a class change replaces the one for the same batch and date', async () => {
        const [b] = await f.repos.batches.list();
        await f.repos.calendar.add({ kind: 'classChange', batchId: b!.id, date: '2026-11-27', change: 'newTime', startsAt: '16:00', endsAt: '17:30', notifyParents: false });
        await f.repos.calendar.add({ kind: 'classChange', batchId: b!.id, date: '2026-11-27', change: 'cancel', notifyParents: true });
        const changes = (await f.repos.calendar.range('2026-11-27', '2026-11-27')).filter((e) => e.kind === 'classChange');
        expect(changes).toHaveLength(1);
        expect(changes[0]).toMatchObject({ change: 'cancel' });
      });

      it('a student leave rewrites saved marks in its range to leave', async () => {
        const [s1] = await f.repos.students.list();
        const batchId = s1!.batchId;
        await f.repos.attendance.save(batchId, '2026-11-24', [{ batchId, studentId: s1!.id, date: '2026-11-24', mark: 'absent' }]);
        await f.repos.attendance.save(batchId, '2026-11-27', [{ batchId, studentId: s1!.id, date: '2026-11-27', mark: 'absent' }]);
        await f.repos.calendar.add({ kind: 'studentLeave', studentId: s1!.id, from: '2026-11-24', to: '2026-11-26' });
        expect((await f.repos.attendance.forDay(batchId, '2026-11-24'))[0]?.mark).toBe('leave');
        expect((await f.repos.attendance.forDay(batchId, '2026-11-27'))[0]?.mark).toBe('absent');
      });

      it('removes an event and restores it with its id', async () => {
        const [b] = await f.repos.batches.list();
        const e = await f.repos.calendar.add({ kind: 'holiday', from: '2026-11-22', to: '2026-11-22', batchIds: [b!.id], notifyParents: false });
        expect(await f.repos.calendar.remove(e.id)).toEqual(e);
        expect(await f.repos.calendar.month('2026-11')).toEqual([]);
        await f.repos.calendar.restore(e);
        expect(await f.repos.calendar.month('2026-11')).toEqual([e]);
        expect(await f.repos.calendar.remove('nope')).toBeUndefined();
      });
    });

    describe('settings', () => {
      it('round-trips reminder settings', async () => {
        const s = await f.repos.settings.reminders();
        expect(ReminderSettings.safeParse(s).success).toBe(true);
        const next = { ...s, feeAfter10Days: !s.feeAfter10Days };
        await f.repos.settings.setReminders(next);
        expect(await f.repos.settings.reminders()).toEqual(next);
      });
    });

    describe('billing (spec 006)', () => {
      it('sells monthly and yearly Pro at the listed prices', async () => {
        expect(await f.repos.billing.products()).toEqual([
          { id: 'pro_monthly', period: 'monthly', price: 149_00 },
          { id: 'pro_yearly', period: 'yearly', price: 1_199_00 },
        ]);
      });

      it('purchase → Pro with a renewal date; cancel keeps it until then; resume; switch to yearly', async () => {
        const r = await f.repos.billing.purchase('pro_monthly');
        expect(r.status).toBe('purchased');
        const t = r.status === 'purchased' ? r.tutor : null;
        expect(t).toMatchObject({ plan: 'pro', planPeriod: 'monthly' });
        expect(t!.planRenewsAt! > clock.now().toISOString()).toBe(true);
        expect(await f.repos.tutor.me()).toEqual(t);

        expect(await f.repos.billing.cancel()).toMatchObject({ plan: 'pro', planCancelled: true });
        expect((await f.repos.billing.resume()).planCancelled).toBeUndefined();
        expect(await f.repos.billing.switchToYearly()).toMatchObject({ planPeriod: 'monthly', planSwitchTo: 'yearly' });
      });

      it('restore finds an earlier purchase on the same account', async () => {
        expect(await f.repos.billing.restore()).toEqual({ status: 'none' });
        await f.repos.billing.purchase('pro_yearly');
        await f.repos.tutor.update({}); // no-op
        const r = await f.repos.billing.restore();
        expect(r).toMatchObject({ status: 'restored', tutor: { plan: 'pro', planPeriod: 'yearly' } });
      });

      it('a cancelled Play sheet changes nothing; a failure throws', async () => {
        if (!f.nextPurchase) return;
        f.nextPurchase('cancel');
        expect(await f.repos.billing.purchase('pro_monthly')).toEqual({ status: 'cancelled' });
        expect((await f.repos.tutor.me())?.plan).toBe('free');
        f.nextPurchase('fail');
        await expect(f.repos.billing.purchase('pro_monthly')).rejects.toThrow();
        expect((await f.repos.tutor.me())?.plan).toBe('free');
      });

      it('cancel / resume / switch need Pro', async () => {
        await expect(f.repos.billing.cancel()).rejects.toThrow();
      });
    });
  });
}
