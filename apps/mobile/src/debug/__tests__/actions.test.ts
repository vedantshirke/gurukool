import { addDays, effectivePlan, isOverdue } from '@gurukool/shared';
import { QueryClient } from '@tanstack/react-query';

import { createMockRepositories, createMockStore } from '@/repositories/mock';
import { clock } from '@/services/clock';
import { useDevState } from '@/stores/devState';

import { debugActions, previousPeriod } from '../actions';

function setup() {
  const store = createMockStore();
  const ctx = { queryClient: new QueryClient(), store };
  return { store, ctx, repos: createMockRepositories(store) };
}

afterEach(() => clock.reset());

describe('debug actions (AC-000.8)', () => {
  it('previousPeriod crosses the year', () => {
    expect(previousPeriod('2026-01-04')).toBe('2025-12');
    expect(previousPeriod('2026-12-04')).toBe('2026-11');
  });

  it('switches Free/Pro on the tutor', async () => {
    const { ctx, repos } = setup();
    debugActions.setPlan(ctx, 'pro');
    expect((await repos.tutor.me())?.plan).toBe('pro');
    expect(useDevState.getState().plan).toBe('pro');
    debugActions.setPlan(ctx, 'free');
    expect((await repos.tutor.me())?.plan).toBe('free');
  });

  it('Pro yearly, expiring a cancelled Pro, and the next purchase outcome', async () => {
    const { ctx, repos, store } = setup();
    debugActions.setPlan(ctx, 'pro', 'yearly');
    expect(await repos.tutor.me()).toMatchObject({ plan: 'pro', planPeriod: 'yearly' });
    expect(store.state.billing.owned).toBe('yearly');
    debugActions.expirePro(ctx);
    const t = (await repos.tutor.me())!;
    expect(effectivePlan(t, clock.now().toISOString())).toBe('free');
    debugActions.setNextPurchase(ctx, 'fail');
    await expect(repos.billing.purchase('pro_monthly')).rejects.toThrow();
  });

  it('fills the first batch up to n active students', async () => {
    const { ctx, repos } = setup();
    debugActions.fillStudents(ctx, 15);
    expect((await repos.students.list()).filter((s) => s.active)).toHaveLength(15);
    debugActions.fillStudents(ctx, 15);
    expect((await repos.students.list()).filter((s) => s.active)).toHaveLength(15);
  });

  it('advances the IST day and resets it', () => {
    const { ctx } = setup();
    const before = clock.todayIST();
    debugActions.advanceDays(ctx, 1);
    expect(clock.todayIST()).not.toBe(before);
    expect(useDevState.getState().today).toBe(clock.todayIST());
    debugActions.resetClock(ctx);
    expect(clock.todayIST()).toBe(before);
  });

  it('seeds overdue fees for last month and a claimed + paid due this month', async () => {
    const { ctx, repos } = setup();
    debugActions.seedOverdue(ctx);
    const today = clock.todayIST();
    const last = await repos.fees.dues(previousPeriod(today));
    const students = await repos.students.list();
    expect(last).toHaveLength(students.length);
    expect(last.every((d) => isOverdue(d, today))).toBe(true);
    const now = await repos.fees.dues(today.slice(0, 7));
    expect(now.map((d) => d.status)).toEqual(expect.arrayContaining(['claimed', 'paid', 'due']));
  });

  it('seeds the calendar (holiday, leave, class change) and two weeks of attendance', async () => {
    const { ctx, repos } = setup();
    debugActions.seedCalendar(ctx);
    const today = clock.todayIST();
    const upcoming = await repos.calendar.range(today, addDays(today, 60));
    expect(upcoming.map((e) => e.kind).sort()).toEqual(['classChange', 'holiday', 'studentLeave']);
    const [b] = await repos.batches.list();
    const marked = [];
    for (let i = 1; i <= 14; i++) marked.push(...(await repos.attendance.forDay(b!.id, addDays(today, -i))));
    expect(marked.length).toBeGreaterThan(0);
    expect(marked.some((m) => m.mark === 'absent')).toBe(true);
  });

  it('empties the account, and resets to the seed', async () => {
    const { ctx, repos } = setup();
    debugActions.emptyAccount(ctx);
    expect(await repos.students.list()).toEqual([]);
    expect(await repos.batches.list()).toEqual([]);
    expect(await repos.tutor.me()).not.toBeNull();
    expect(useDevState.getState().account).toBe('empty');
    debugActions.resetSeed(ctx);
    expect((await repos.students.list()).length).toBeGreaterThan(0);
  });

  it('fresh install signs out and wipes; sign-in-as-Sunita restores the seed', async () => {
    const { ctx, repos } = setup();
    debugActions.freshInstall(ctx);
    expect(await repos.auth.session()).toBeNull();
    expect(await repos.tutor.me()).toBeNull();
    expect(useDevState.getState().account).toBe('signedOut');
    debugActions.resetSeed(ctx);
    expect((await repos.tutor.me())?.name).toBe('Sunita Kulkarni');
    expect(useDevState.getState().account).toBe('seeded');
  });
});
