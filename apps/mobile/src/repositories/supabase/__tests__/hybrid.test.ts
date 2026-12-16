import { DEFAULT_REMINDER_SETTINGS, designedSeed } from '@gurukool/shared';

import { clock } from '@/services/clock';
import { DESIGN_NOW } from '@/test-utils/feeFixtures';

import { createMockRepositories, createMockStore, freshState, MOCK_OTP_CODE, SEED_PHONE } from '../../mock';
import { createHybridRepositories, withMockPlan, type ServerRepos } from '../hybrid';

/** A stand-in server: the mock adapter on its own store, with `batches.all` (the Supabase adapter's extra). */
function fakeServer() {
  const serverStore = createMockStore(freshState());
  const r = createMockRepositories(serverStore);
  const server: ServerRepos = {
    auth: r.auth,
    tutor: r.tutor,
    settings: r.settings,
    batches: { ...r.batches, all: async () => serverStore.state.batches },
    students: r.students,
    fees: r.fees,
    notifications: r.notifications,
  };
  return { server, serverStore };
}

beforeEach(() => clock.setNow(DESIGN_NOW));
afterEach(() => clock.reset());

async function signedInHybrid() {
  const { server, serverStore } = fakeServer();
  const local = createMockStore(freshState());
  const repos = createHybridRepositories(server, local);
  await repos.auth.requestOtp(SEED_PHONE);
  await repos.auth.verifyOtp(SEED_PHONE, MOCK_OTP_CODE);
  return { repos, local, serverStore };
}

describe('hybrid repositories (spec 100)', () => {
  it("AC-100.10 mirrors the server's account into the mock store (attendance and calendar see its students)", async () => {
    const { repos, local } = await signedInHybrid();
    const seed = designedSeed();
    expect(local.state.students.map((s) => s.id)).toEqual(seed.students.map((s) => s.id));
    const due = await repos.fees.outstanding();
    expect(new Set(due.map((d) => d.studentId))).toEqual(new Set(seed.students.filter((s) => s.active).map((s) => s.id)));
  });

  it('spec 101: fees and notifications come from the server, not the mock store', async () => {
    const { repos, local, serverStore } = await signedInHybrid();
    const [d] = await repos.fees.dues('2026-11');
    await repos.fees.recordPayment(d!.id, { amount: 100_00, method: 'cash', receivedOn: '2026-11-10' });
    expect(serverStore.state.payments).toHaveLength(1);
    expect(local.state.payments).toHaveLength(0);
    expect(local.state.dues.size).toBe(0);
    expect((await repos.notifications.list()).map((n) => n.kind)).toEqual(['payment']);
  });

  it('a new student on the server gets a due in the mock fees', async () => {
    const { repos } = await signedInHybrid();
    const [b] = await repos.batches.list();
    const s = await repos.students.create({ batchId: b!.id, name: 'Neha Jadhav', parentName: 'Mrs. Jadhav', parentPhone: '+919850077777', monthlyFee: 1200_00, dueDay: 5, joinedOn: '2026-11-01' });
    const dues = await repos.fees.dues('2026-11');
    expect(dues.some((d) => d.studentId === s.id)).toBe(true);
  });

  it('mock-backed calls wait for the launch mirror (a saved session)', async () => {
    const { server, serverStore } = fakeServer();
    await server.auth.requestOtp(SEED_PHONE);
    await server.auth.verifyOtp(SEED_PHONE, MOCK_OTP_CODE); // already signed in on the "server" before launch
    const local = createMockStore(freshState());
    const repos = createHybridRepositories(server, local);
    await repos.attendance.forStudent(serverStore.state.students[0]!.id, '2026-11'); // no await on ready() first
    expect(local.state.students).toHaveLength(serverStore.state.students.length);
  });

  it('the plan comes from mock billing (debug Pro), the rest from the server', async () => {
    const { repos, serverStore } = await signedInHybrid();
    await repos.billing.purchase('pro_yearly');
    const me = await repos.tutor.me();
    expect(me).toMatchObject({ plan: 'pro', planPeriod: 'yearly' });
    expect(serverStore.state.tutor?.plan).toBe('free');
    const edited = await repos.tutor.update({ town: 'Pune' });
    expect(edited).toMatchObject({ town: 'Pune', plan: 'pro' });
    expect(serverStore.state.tutor?.town).toBe('Pune');
  });

  it('settings live on the server and are mirrored', async () => {
    const { repos, local, serverStore } = await signedInHybrid();
    await repos.settings.setReminders({ ...DEFAULT_REMINDER_SETTINGS, feeAfter10Days: true });
    expect(serverStore.state.reminderSettings.feeAfter10Days).toBe(true);
    expect(local.state.reminderSettings.feeAfter10Days).toBe(true);
  });

  it('signing out clears this phone; another number starts empty', async () => {
    const { repos, local } = await signedInHybrid();
    await repos.auth.signOut();
    expect(local.state.session).toBeNull();
    expect(local.state.students).toEqual([]);
    await repos.auth.requestOtp('+919000000001');
    expect(await repos.auth.verifyOtp('+919000000001', MOCK_OTP_CODE)).toEqual({ isNewAccount: true });
    expect(await repos.tutor.me()).toBeNull();
    expect(local.state.students).toEqual([]);
  });

  it('withMockPlan only copies the plan for the same account', () => {
    const t = designedSeed().tutor;
    expect(withMockPlan(t, { ...t, plan: 'pro', planPeriod: 'monthly' })).toMatchObject({ plan: 'pro', planPeriod: 'monthly' });
    expect(withMockPlan(t, { ...t, id: 'other', plan: 'pro' }).plan).toBe('free');
  });
});
