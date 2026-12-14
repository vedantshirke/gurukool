/**
 * The mock "backend": one in-memory state object, seeded to match the designs (Sunita's Classes). Seed rows are
 * parsed with the shared zod contracts, so a contract change breaks here first. Only the mock adapter and the
 * debug menu (G99) touch this file — screens go through useRepositories().
 */
import {
  Batch,
  DEFAULT_REMINDER_SETTINGS,
  Student,
  Tutor,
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

const TUTOR = {
  id: 't1',
  name: 'Sunita Kulkarni',
  className: "Sunita's Classes",
  town: 'Baramati',
  phone: '+919822041410',
  upiVpa: 'sunita.k@okaxis',
  locale: 'en',
  plan: 'free',
  teaches: ['school'],
  onboardedAt: '2026-06-01T10:00:00+05:30',
} as const;

/** Sunita's number signs into the designed seed; any other number gets a new, empty account. */
export const SEED_PHONE = TUTOR.phone;
/** The mock SMS code. Shown on G03 in mock builds. */
export const MOCK_OTP_CODE = '123456';
export const OTP_RESEND_AFTER_SEC = 30;
export const OTP_MAX_ATTEMPTS = 5;

const BATCHES = [
  { id: 'b1', name: 'Evening Maths', days: ['mon', 'tue', 'wed', 'thu', 'fri'], startsAt: '17:00', endsAt: '18:30', monthlyFee: 1200_00, dueDay: 5, active: true },
  { id: 'b2', name: 'Morning Science', days: ['mon', 'wed', 'fri'], startsAt: '07:00', endsAt: '08:30', monthlyFee: 1500_00, dueDay: 5, active: true },
  { id: 'b3', name: 'English', days: ['sat', 'sun'], startsAt: '10:00', endsAt: '11:30', monthlyFee: 650_00, dueDay: 5, active: true },
];

const S = (id: string, batchId: string, name: string, parentName: string, phone: string, fee: number, roll: number) => ({
  id, batchId, name, parentName, parentPhone: phone, monthlyFee: fee, dueDay: 5, joinedOn: '2026-06-01', rollNo: roll, active: true,
});

const STUDENTS = [
  S('s1', 'b1', 'Riya Patil', 'Mrs. Patil', '+919850012345', 1200_00, 12),
  S('s2', 'b1', 'Om Pawar', 'Mrs. Anita Pawar', '+919850011273', 1000_00, 7),
  S('s3', 'b1', 'Tanvi Shinde', 'Mrs. Deepa Shinde', '+919011048291', 1200_00, 15),
  S('s4', 'b1', 'Sanika More', 'Mr. Sunil More', '+919922061034', 1200_00, 14),
  S('s5', 'b1', 'Arjun Kale', 'Mr. Kale', '+919850044556', 1000_00, 3),
  S('s6', 'b2', 'Aarav Deshmukh', 'Mrs. Kavita Deshmukh', '+919822041411', 1500_00, 1),
  S('s7', 'b3', 'Meera Jadhav', 'Mr. Prakash Jadhav', '+919730055812', 1200_00, 2),
];

/** The designed account, signed in: 3 batches, 7 students, no dues yet (they are created on demand per month). */
export function seedState(): MockState {
  return {
    session: { phone: SEED_PHONE },
    otp: null,
    tutor: Tutor.parse(TUTOR),
    batches: BATCHES.map((b) => Batch.parse(b)),
    students: STUDENTS.map((s) => Student.parse(s)),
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
