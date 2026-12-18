/**
 * The mock "backend": one in-memory state object, seeded to match the designs (Sunita's Classes). Seed rows are
 * parsed with the shared zod contracts, so a contract change breaks here first. Only the mock adapter and the
 * debug menu (G99) touch this file — screens go through useRepositories().
 */
import {
  DEFAULT_REMINDER_SETTINGS,
  DESIGNED_PHONE,
  designedSeed,
  type Batch,
  type Student,
  type Tutor,
  type AppNotification,
  type Attendance,
  type CalendarEvent,
  type Due,
  type Payment,
  type ReminderLog,
  type ReminderSettings,
} from '@gurukool/shared';

export type MockState = {
  /** Signed-in phone, or null when signed out. */
  session: { phone: string } | null;
  /** The last code request (mock SMS). */
  otp: { phone: string; attempts: number } | null;
  /** Null when signed out, and for a new account until G04 is saved. */
  tutor: Tutor | null;
  batches: Batch[];
  students: Student[];
  dues: Map<string, Due>;
  payments: Payment[];
  reminderLogs: ReminderLog[];
  notifications: AppNotification[];
  attendance: Attendance[];
  events: CalendarEvent[];
  reminderSettings: ReminderSettings;
  /** Mock Google Play (spec 006): the Pro purchase on this "Google account", and how the next purchase ends. */
  billing: { owned: 'monthly' | 'yearly' | null; next: 'succeed' | 'cancel' | 'fail' };
  seq: number;
};

/** Sunita's number signs into the designed seed; any other number gets a new, empty account. */
export const SEED_PHONE = DESIGNED_PHONE;
/** The mock SMS code. Shown on G03 in mock builds. */
export const MOCK_OTP_CODE = '123456';
export const OTP_RESEND_AFTER_SEC = 30;
export const OTP_MAX_ATTEMPTS = 5;

/** The designed account, signed in: 3 batches, 7 students, no dues yet (they are created on demand per month). */
export function seedState(): MockState {
  return {
    session: { phone: SEED_PHONE },
    otp: null,
    ...designedSeed(),
    dues: new Map(),
    payments: [],
    reminderLogs: [],
    notifications: [],
    attendance: [],
    events: [],
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
    billing: { owned: null, next: 'succeed' },
    seq: 0,
  };
}

/** Signed-in tutor who has finished onboarding but has no batches or students yet (G15 first-day state). */
export function emptyState(): MockState {
  return { ...seedState(), batches: [], students: [] };
}

/** A fresh install: signed out, nothing on the phone (G01). */
export function freshState(): MockState {
  return { ...newAccountState(null), session: null };
}

/** Just verified a number that has no account yet: signed in, no tutor (G04 creates it). */
export function newAccountState(phone: string | null): MockState {
  return {
    ...seedState(),
    session: phone ? { phone } : null,
    tutor: null,
    batches: [],
    students: [],
  };
}

export type ResetKind = 'seed' | 'empty' | 'fresh';

export type MockStore = {
  readonly state: MockState;
  reset(kind?: ResetKind): void;
  /** Replaces the whole state (sign-in switches accounts). */
  replace(next: MockState): void;
  nextId(prefix: string): string;
};

export function createMockStore(initial: MockState = seedState()): MockStore {
  let state = initial;
  return {
    get state() {
      return state;
    },
    reset(kind = 'seed') {
      state = kind === 'empty' ? emptyState() : kind === 'fresh' ? freshState() : seedState();
    },
    replace(next) {
      state = next;
    },
    nextId(prefix) {
      state.seq += 1;
      // Underscore keeps generated ids apart from seed ids ("s1" vs "s_1").
      return `${prefix}_${state.seq}`;
    },
  };
}

/** The app-wide mock backend. It starts like a fresh install (G01); tests create their own with createMockStore(). */
export const mockStore = createMockStore(freshState());

/** Spec 102: the mock's stand-in for a database token — 12 [A-Za-z0-9] made from the (unique) mock id. */
export const mockToken = (id: string) => `Mock${id.replace(/[^A-Za-z0-9]/g, '')}`.padEnd(12, '0').slice(0, 12);

/** The parent's "Stop messages" / "Turn messages back on" (P01 footer, spec 102), with the tutor's notification. */
export function simulateParentMessages(store: MockStore, studentId: string, on: boolean, at: string) {
  const st = store.state;
  const i = st.students.findIndex((s) => s.id === studentId);
  const s = st.students[i];
  if (!s) throw new Error(`No student ${studentId}`);
  if (on === !s.parentOptedOutAt) return;
  const { parentOptedOutAt: _was, ...rest } = s;
  st.students[i] = on ? rest : { ...s, parentOptedOutAt: at };
  st.notifications.push({ id: store.nextId('n'), kind: on ? 'opt_in' : 'opt_out', createdAt: at, studentId });
}

/** The parent's "Delete my data" (P01 footer, spec 102): asked once, the tutor is told once. */
export function simulateDeletionRequest(store: MockStore, studentId: string, at: string) {
  const st = store.state;
  const i = st.students.findIndex((s) => s.id === studentId);
  const s = st.students[i];
  if (!s) throw new Error(`No student ${studentId}`);
  if (s.deletionRequestedAt) return;
  st.students[i] = { ...s, deletionRequestedAt: at };
  st.notifications.push({ id: store.nextId('n'), kind: 'deletion_request', createdAt: at, studentId });
}

/**
 * What a parent's "I've paid" tap on the pay page (P01, spec 102) does: the due becomes claimed and the tutor gets a
 * `claim` notification. Used by the debug menu and tests — the app itself never claims.
 */
export function simulateParentClaim(store: MockStore, dueId: string, at: string, utrLast4?: string) {
  const st = store.state;
  const d = st.dues.get(dueId);
  if (!d) throw new Error(`No due ${dueId}`);
  st.dues.set(dueId, { ...d, status: 'claimed', claimedAt: at, claimUtrLast4: utrLast4 });
  st.notifications.push({ id: store.nextId('n'), kind: 'claim', createdAt: at, dueId });
}
