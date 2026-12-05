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
  type Attendance,
  type CalendarEvent,
  type Due,
  type Payment,
  type ReminderSettings,
} from '@gurukool/shared';

export type MockState = {
  tutor: Tutor;
  batches: Batch[];
  students: Student[];
  dues: Map<string, Due>;
  payments: Payment[];
  attendance: Attendance[];
  events: CalendarEvent[];
  reminderSettings: ReminderSettings;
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
} as const;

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

/** The designed account: 3 batches, 7 students, no dues yet (they are created on demand per month). */
export function seedState(): MockState {
  return {
    tutor: Tutor.parse(TUTOR),
    batches: BATCHES.map((b) => Batch.parse(b)),
    students: STUDENTS.map((s) => Student.parse(s)),
    dues: new Map(),
    payments: [],
    attendance: [],
    events: [],
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
    seq: 0,
  };
}

/** Signed-in tutor who has finished onboarding but has no batches or students yet (G15 first-day state). */
export function emptyState(): MockState {
  return { ...seedState(), batches: [], students: [] };
}

export type MockStore = {
  readonly state: MockState;
  reset(kind?: 'seed' | 'empty'): void;
  nextId(prefix: string): string;
};

export function createMockStore(initial: MockState = seedState()): MockStore {
  let state = initial;
  return {
    get state() {
      return state;
    },
    reset(kind = 'seed') {
      state = kind === 'empty' ? emptyState() : seedState();
    },
    nextId(prefix) {
      state.seq += 1;
      // Underscore keeps generated ids apart from seed ids ("s1" vs "s_1").
      return `${prefix}_${state.seq}`;
    },
  };
}

/** The app-wide mock backend. Tests create their own with createMockStore(). */
export const mockStore = createMockStore();
