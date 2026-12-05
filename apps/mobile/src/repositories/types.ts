/**
 * Repository interfaces (CLAUDE.md rule 1). Screens reach these only through useRepositories(); the mock adapter
 * implements them now, a Supabase adapter later — with no screen changes.
 */
import type { Attendance, Batch, CalendarEvent, Due, Payment, ReminderSettings, Student, Tutor } from '@gurukool/shared';

/** Omit that keeps a discriminated union a union (plain Omit collapses it to the shared keys). */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type NewCalendarEvent = DistributiveOmit<CalendarEvent, 'id'>;

export type Session = { phone: string };

/**
 * Phone + SMS code sign-in (G02/G03). Mock: any valid number, code 123456. Supabase (spec 100): phone OTP.
 * verifyOtp throws AuthError ('wrong_code' | 'too_many' | 'no_request').
 */
export interface AuthRepository {
  session(): Promise<Session | null>;
  requestOtp(phone: string): Promise<{ resendAfterSec: number }>;
  verifyOtp(phone: string, code: string): Promise<{ isNewAccount: boolean }>;
  signOut(): Promise<void>;
}

/** What G04 collects; the phone comes from the session and every account starts on the free plan. */
export type NewTutor = Pick<Tutor, 'name' | 'className' | 'locale'> & Partial<Pick<Tutor, 'town' | 'teaches' | 'upiVpa'>>;

export interface TutorRepository {
  /** The signed-in tutor, or null when signed out or before G04 is saved. */
  me(): Promise<Tutor | null>;
  create(input: NewTutor): Promise<Tutor>;
  update(patch: Partial<Omit<Tutor, 'id' | 'plan'>>): Promise<Tutor>;
}

export interface BatchRepository {
  list(): Promise<Batch[]>;
  create(input: Omit<Batch, 'id' | 'active'>): Promise<Batch>;
}

export interface StudentRepository {
  list(filter?: { batchId?: string }): Promise<Student[]>;
  get(id: string): Promise<Student | null>;
  create(input: Omit<Student, 'id' | 'active'>): Promise<Student>;
  update(id: string, patch: Partial<Omit<Student, 'id'>>): Promise<Student>;
}

export interface FeeRepository {
  /** Dues for a month, created on demand from students (rules/dues.ts). */
  dues(period: string): Promise<Due[]>;
  dueHistory(studentId: string): Promise<Due[]>;
  confirmClaim(dueId: string): Promise<Payment>;
  rejectClaim(dueId: string): Promise<Due>;
  recordPayment(dueId: string, input: Pick<Payment, 'amount' | 'method' | 'receivedOn'>): Promise<Payment>;
  waive(dueId: string): Promise<Due>;
}

export interface AttendanceRepository {
  forDay(batchId: string, date: string): Promise<Attendance[]>;
  save(batchId: string, date: string, marks: Attendance[]): Promise<void>;
}

export interface CalendarRepository {
  month(period: string): Promise<CalendarEvent[]>;
  add(event: NewCalendarEvent): Promise<CalendarEvent>;
}

export interface SettingsRepository {
  reminders(): Promise<ReminderSettings>;
  setReminders(s: ReminderSettings): Promise<ReminderSettings>;
}

export interface Repositories {
  auth: AuthRepository;
  tutor: TutorRepository;
  batches: BatchRepository;
  students: StudentRepository;
  fees: FeeRepository;
  attendance: AttendanceRepository;
  calendar: CalendarRepository;
  settings: SettingsRepository;
}
