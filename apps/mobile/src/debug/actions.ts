/* Debug-menu actions (G99, AC-000.8). They edit the mock "backend" directly, then invalidate every query so the
   UI shows the new state. Never imported by feature code. */
import { addDays, classOn, defaultMarks, dueFor, hasClass, nextClasses, renewalDate, type Plan, type Student } from '@gurukool/shared';
import type { QueryClient } from '@tanstack/react-query';

import { mockStore, mockToken, simulateDeletionRequest, simulateParentClaim, simulateParentMessages, type MockStore } from '@/repositories/mock';
import type { Repositories } from '@/repositories/types';
import { clock } from '@/services/clock';
import { useDevState } from '@/stores/devState';

export type DebugContext = { queryClient: QueryClient; store?: MockStore };

const storeOf = (ctx: DebugContext) => ctx.store ?? mockStore;

function refresh(ctx: DebugContext) {
  void ctx.queryClient.invalidateQueries();
  const s = storeOf(ctx).state;
  useDevState.getState().set({
    today: clock.todayIST(),
    plan: s.tutor?.plan ?? 'free',
    nextPurchase: s.billing.next,
    account: !s.session ? 'signedOut' : !s.tutor ? 'onboarding' : s.students.length ? 'seeded' : 'empty',
  });
}

/** Previous month of an IST date: "2026-01-04" → "2025-12". */
export function previousPeriod(isoDate: string): string {
  const [y, m] = isoDate.split('-').map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

export const debugActions = {
  /** Pro (monthly or yearly, renewing from today) or back to free; the mock Google account owns what's set. */
  setPlan(ctx: DebugContext, plan: Plan, period: 'monthly' | 'yearly' = 'monthly') {
    const st = storeOf(ctx).state;
    if (!st.tutor) return;
    const pro = plan === 'pro';
    st.tutor = {
      ...st.tutor,
      plan,
      planPeriod: pro ? period : undefined,
      planRenewsAt: pro ? renewalDate(clock.now().toISOString(), period) : undefined,
      planCancelled: undefined,
      planSwitchTo: undefined,
    };
    st.billing.owned = pro ? period : null;
    refresh(ctx);
  },

  /** A cancelled Pro whose end date has just passed: the tutor is on the free plan again (G16 over-limit note). */
  expirePro(ctx: DebugContext) {
    const st = storeOf(ctx).state;
    if (!st.tutor || st.tutor.plan !== 'pro') return;
    st.tutor = { ...st.tutor, planCancelled: true, planRenewsAt: new Date(clock.now().getTime() - 60_000).toISOString() };
    st.billing.owned = null;
    refresh(ctx);
  },

  /**
   * Supabase mode (spec 100): the same made-up students, created on the server through the repository (the hybrid
   * mirror then puts them in the mock store for fees).
   */
  async fillStudentsOnServer(ctx: DebugContext, repos: Repositories, n: number) {
    const [batch] = await repos.batches.list();
    if (!batch) return;
    const all = await repos.students.list();
    for (let i = all.filter((x) => x.active).length; i < n; i++) {
      await repos.students.create({
        batchId: batch.id,
        name: `Test Student ${i + 1}`,
        parentName: `Test Parent ${i + 1}`,
        parentPhone: `+9198700${String(10000 + i).slice(-5)}`,
        monthlyFee: batch.monthlyFee,
        dueDay: batch.dueDay,
        joinedOn: clock.todayIST(),
      });
    }
    refresh(ctx);
  },

  /**
   * Supabase mode (spec 101): last and this month's dues on the server, one claimed by the "parent" (dev backends with
   * the debug_claims dev flag only) and one paid by UPI. Returns a note when the claim step was refused.
   */
  async seedOverdueOnServer(ctx: DebugContext, repos: Repositories): Promise<string | null> {
    const today = clock.todayIST();
    const current = today.slice(0, 7);
    await repos.fees.dues(previousPeriod(today));
    const open = (await repos.fees.dues(current)).filter((d) => d.status === 'due');
    const [claimed, paid] = open;
    let note: string | null = null;
    if (claimed && repos.devTools) {
      try {
        await repos.devTools.claimDue(claimed.id, '4821');
      } catch (e) {
        note = e instanceof Error ? e.message : String(e);
      }
    }
    if (paid) await repos.fees.recordPayment(paid.id, { amount: paid.amount, method: 'upi', receivedOn: today });
    refresh(ctx);
    return note;
  },

  /**
   * Spec 102: a parent stops Gurukool messages on the pay page (the first active student whose parent still gets
   * them), or restarts them (the first who stopped). Mock store, or the server's page function in supabase mode.
   */
  async parentMessages(ctx: DebugContext, repos: Repositories | null, on: boolean) {
    const pick = (list: Student[]) => list.find((x) => x.active && (on ? !!x.parentOptedOutAt : !x.parentOptedOutAt));
    if (repos?.devTools) {
      const s = pick(await repos.students.list());
      if (s?.payToken) await repos.devTools.parentMessages(s.payToken, on);
    } else {
      const s = pick(storeOf(ctx).state.students);
      if (s) simulateParentMessages(storeOf(ctx), s.id, on, clock.now().toISOString());
    }
    refresh(ctx);
  },

  /** Spec 102: the first active student's parent asks for their data to be deleted. */
  async parentRequestsDeletion(ctx: DebugContext, repos: Repositories | null) {
    if (repos?.devTools) {
      const s = (await repos.students.list()).find((x) => x.active && x.payToken);
      if (s?.payToken) await repos.devTools.parentRequestsDeletion(s.payToken);
    } else {
      const s = storeOf(ctx).state.students.find((x) => x.active);
      if (s) simulateDeletionRequest(storeOf(ctx), s.id, clock.now().toISOString());
    }
    refresh(ctx);
  },

  /** Supabase mode: signs out and clears this phone (the account stays on the server). */
  async signOutAndClear(ctx: DebugContext, repos: Repositories) {
    await repos.auth.signOut();
    void ctx.queryClient.resetQueries();
    refresh(ctx);
  },

  /** Adds made-up students to the first batch until there are `n` active (G34 at 15, G16's over-limit note above). */
  fillStudents(ctx: DebugContext, n: number) {
    const store = storeOf(ctx);
    const st = store.state;
    const batch = st.batches.find((b) => b.active);
    if (!batch) return;
    for (let i = st.students.filter((x) => x.active).length; i < n; i++) {
      st.students.push({
        id: store.nextId('s'),
        batchId: batch.id,
        name: `Test Student ${i + 1}`,
        parentName: `Test Parent ${i + 1}`,
        parentPhone: `+9198700${String(10000 + i).slice(-5)}`,
        monthlyFee: batch.monthlyFee,
        dueDay: batch.dueDay,
        joinedOn: clock.todayIST(),
        active: true,
      });
    }
    refresh(ctx);
  },

  /** How the next mock Play purchase ends. */
  setNextPurchase(ctx: DebugContext, next: 'succeed' | 'cancel' | 'fail') {
    storeOf(ctx).state.billing.next = next;
    refresh(ctx);
  },

  /** Moves the injected clock; every IST "today" in the app follows it. */
  advanceDays(ctx: DebugContext, days: number) {
    clock.advanceDays(days);
    useDevState.getState().set({ dayOffset: useDevState.getState().dayOffset + days });
    refresh(ctx);
  },

  resetClock(ctx: DebugContext) {
    clock.reset();
    useDevState.getState().set({ dayOffset: 0 });
    refresh(ctx);
  },

  /**
   * Last month's fees left unpaid for every active student (so they are overdue today), plus this month's dues
   * with one claimed by a parent and one paid — enough to show every Home (G08) bucket.
   */
  seedOverdue(ctx: DebugContext) {
    const store = storeOf(ctx);
    const st = store.state;
    const today = clock.todayIST();
    const prev = previousPeriod(today);
    const current = today.slice(0, 7);
    for (const period of [prev, current]) {
      for (const s of st.students) {
        const exists = [...st.dues.values()].some((d) => d.studentId === s.id && d.period === period);
        const d = exists ? null : dueFor(s, period, () => store.nextId('d'));
        if (d) st.dues.set(d.id, d);
      }
    }
    const thisMonth = [...st.dues.values()].filter((d) => d.period === current && d.status === 'due');
    const [claimed, paid] = thisMonth;
    if (claimed) simulateParentClaim(store, claimed.id, clock.now().toISOString(), '4821');
    if (paid) {
      st.dues.set(paid.id, { ...paid, status: 'paid', amountPaid: paid.amount, paidAt: clock.now().toISOString() });
      const id = store.nextId('p');
      st.payments.push({ id, dueId: paid.id, amount: paid.amount, method: 'upi', receivedOn: clock.todayIST(), receiptNo: `GK-${current.slice(0, 4)}-${1000 + st.payments.length + 1}`, receiptToken: mockToken(id) });
    }
    refresh(ctx);
  },

  /**
   * The designed calendar, relative to today: a holiday for all batches in 4 days, the first Morning Science
   * student on leave from day 6 to 8, Evening Maths' class moved to 4:00 pm on its first class from day 9; and the
   * last two weeks of attendance saved for every batch (the second student of each batch absent every third class).
   */
  seedCalendar(ctx: DebugContext) {
    const store = storeOf(ctx);
    const st = store.state;
    const today = clock.todayIST();
    const batches = st.batches.filter((b) => b.active);
    if (!batches.length) return;
    const add = (e: Record<string, unknown>) => st.events.push({ ...e, id: store.nextId('e') } as (typeof st.events)[number]);
    const h = addDays(today, 4);
    add({ kind: 'holiday', from: h, to: h, batchIds: batches.map((b) => b.id), note: 'Diwali', notifyParents: true });
    const science = batches[1] ?? batches[0]!;
    const onLeave = st.students.find((s) => s.active && s.batchId === science.id);
    if (onLeave) add({ kind: 'studentLeave', studentId: onLeave.id, from: addDays(today, 6), to: addDays(today, 8), reason: 'Family function' });
    const maths = batches[0]!;
    const moveOn = nextClasses(maths, addDays(today, 9), 1, st.events)[0];
    if (moveOn) add({ kind: 'classChange', batchId: maths.id, date: moveOn.date, change: 'newTime', startsAt: '16:00', endsAt: '17:30', notifyParents: true });
    for (const b of batches) {
      let n = 0;
      for (let i = 14; i >= 1; i--) {
        const date = addDays(today, -i);
        if (!hasClass(classOn(b, date, st.events))) continue;
        n += 1;
        const marks = defaultMarks(st.students, b.id, date, st.events).map((m, idx) => (idx === 1 && n % 3 === 0 && m.mark === 'present' ? { ...m, mark: 'absent' as const } : m));
        st.attendance = [...st.attendance.filter((a) => !(a.batchId === b.id && a.date === date)), ...marks];
      }
    }
    refresh(ctx);
  },

  /** Onboarded tutor with no batches, students or fees (G15). */
  emptyAccount(ctx: DebugContext) {
    storeOf(ctx).reset('empty');
    // Not clear(): mounted screens (Home under the stack) would keep the old account's data. Reset refetches them.
    void ctx.queryClient.resetQueries();
    refresh(ctx);
  },

  /** Signed out with nothing on the phone — walk onboarding from G01 (spec 001). */
  freshInstall(ctx: DebugContext) {
    storeOf(ctx).reset('fresh');
    // Not clear(): mounted screens (Home under the stack) would keep the old account's data. Reset refetches them.
    void ctx.queryClient.resetQueries();
    refresh(ctx);
  },

  /** Signed in as Sunita with the designed seed, skipping OTP. */
  resetSeed(ctx: DebugContext) {
    storeOf(ctx).reset('seed');
    // Not clear(): mounted screens (Home under the stack) would keep the old account's data. Reset refetches them.
    void ctx.queryClient.resetQueries();
    refresh(ctx);
  },
};
