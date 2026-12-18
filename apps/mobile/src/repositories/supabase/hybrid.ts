/**
 * Hybrid repositories for EXPO_PUBLIC_DATA_SOURCE=supabase: auth, tutor, settings, batches, students (spec 100),
 * fees and notifications (spec 101) on Supabase; reminders, attendance, calendar and billing still on the mock until
 * specs 103–105.
 *
 * The server's tutor, batches and students are mirrored into the mock store (after sign-in, on launch with a saved
 * session, and after every write), so mock attendance and calendar see the same students. Mock-backed calls wait for
 * the first mirror. The plan stays the mock billing's (debug Pro switches) until spec 105 puts it on the server.
 */
import { Tutor, type Batch, type Student } from '@gurukool/shared';

import { createMockRepositories, newAccountState, type MockStore } from '../mock';
import type {
  AuthRepository,
  BatchRepository,
  FeeRepository,
  NotificationRepository,
  Repositories,
  SettingsRepository,
  StudentRepository,
  TutorRepository,
} from '../types';

export type ServerRepos = {
  auth: AuthRepository;
  tutor: TutorRepository;
  settings: SettingsRepository;
  batches: BatchRepository & { all(): Promise<Batch[]> };
  students: StudentRepository;
  fees: FeeRepository;
  notifications: NotificationRepository;
};

const PLAN_KEYS = ['plan', 'planRenewsAt', 'planPeriod', 'planCancelled', 'planSwitchTo'] as const;

/** The server tutor with the plan fields of the mock billing's copy (same account only). */
export function withMockPlan(server: Tutor, mock: Tutor | null | undefined): Tutor {
  if (!mock || mock.id !== server.id) return server;
  const t: Record<string, unknown> = { ...server };
  for (const k of PLAN_KEYS) {
    if (mock[k] === undefined) delete t[k];
    else t[k] = mock[k];
  }
  return Tutor.parse(t);
}

export function createHybridRepositories(server: ServerRepos, store: MockStore): Repositories & { ready(): Promise<void> } {
  const mock = createMockRepositories(store);
  let ready: Promise<void> = Promise.resolve();

  /** Copies the signed-in account into the mock store; keeps mock-only data (attendance, calendar…) for the same account. */
  async function mirror(): Promise<void> {
    const session = await server.auth.session();
    if (!session) {
      store.reset('fresh');
      return;
    }
    const tutor = await server.tutor.me();
    const [batches, students]: [Batch[], Student[]] = tutor ? await Promise.all([server.batches.all(), server.students.list()]) : [[], []];
    const cur = store.state;
    const same = cur.session?.phone === session.phone;
    const next = same ? cur : newAccountState(session.phone);
    next.session = { phone: session.phone };
    next.otp = null;
    next.tutor = tutor ? withMockPlan(tutor, same ? cur.tutor : null) : null;
    next.batches = batches;
    next.students = students;
    if (tutor) next.reminderSettings = await server.settings.reminders();
    if (!same) store.replace(next);
  }

  const sync = () => {
    ready = mirror().catch((e: unknown) => {
      // Mock-backed screens then show what they had; the next write or launch mirrors again.
      console.warn('[supabase] mirror failed', e);
    });
    return ready;
  };

  /** Runs a server write, then mirrors before resolving (so a following mock read sees it). */
  const write = <A extends unknown[], R>(fn: (...a: A) => Promise<R>) => async (...a: A): Promise<R> => {
    const r = await fn(...a);
    await sync();
    return r;
  };

  /** Mock-backed repository whose calls wait for the current mirror. */
  const gated = <T extends object>(repo: T): T =>
    Object.fromEntries(
      Object.entries(repo).map(([k, fn]) => [k, async (...a: unknown[]) => {
        await ready;
        return (fn as (...x: unknown[]) => unknown)(...a);
      }]),
    ) as T;

  void sync(); // a saved session on launch

  return {
    ready: () => ready,
    auth: {
      session: server.auth.session,
      requestOtp: server.auth.requestOtp,
      verifyOtp: write(server.auth.verifyOtp),
      signOut: write(server.auth.signOut),
    },
    tutor: {
      me: async () => {
        const t = await server.tutor.me();
        await ready;
        return t ? withMockPlan(t, store.state.tutor) : null;
      },
      create: write(server.tutor.create),
      update: async (patch) => {
        const t = await write(server.tutor.update)(patch);
        return withMockPlan(t, store.state.tutor);
      },
    },
    settings: { reminders: server.settings.reminders, setReminders: write(server.settings.setReminders) },
    batches: { list: server.batches.list, create: write(server.batches.create), update: write(server.batches.update) },
    students: {
      list: server.students.list,
      get: server.students.get,
      create: write(server.students.create),
      update: write(server.students.update),
      delete: write(server.students.delete),
    },
    fees: server.fees,
    reminders: gated(mock.reminders),
    notifications: server.notifications,
    attendance: gated(mock.attendance),
    calendar: gated(mock.calendar),
    billing: gated(mock.billing),
  };
}
