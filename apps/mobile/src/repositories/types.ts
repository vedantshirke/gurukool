/**
 * Repository interfaces (CLAUDE.md rule 1). Screens reach these only through useRepositories(); the mock adapter
 * implements them now, a Supabase adapter later — with no screen changes.
 */
import type {
  BillingProduct, AppNotification, Attendance, Batch, CalendarEvent, Due, Payment, ReminderLog, ReminderSettings, Student, Tutor } from '@gurukool/shared';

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
  /** Changes the batch only — students keep their own fee and due day. */
  update(id: string, patch: Partial<Omit<Batch, 'id'>>): Promise<Batch>;
}

export interface StudentRepository {
  /** Everyone, including students who left (`active: false`). */
  list(filter?: { batchId?: string }): Promise<Student[]>;
  get(id: string): Promise<Student | null>;
  /** The parent-page fields (`payToken`, `parentOptedOutAt`, `deletionRequestedAt`) are set by the backend only. */
  create(input: Omit<Student, 'id' | 'active' | ParentPageFields>): Promise<Student>;
  update(id: string, patch: Partial<Omit<Student, 'id' | ParentPageFields>>): Promise<Student>;
  /** Spec 102: removes the student with their dues, payments and notifications (a parent's deletion request). */
  delete(id: string): Promise<void>;
}

/** Student fields only the parent's pay page changes (spec 102). */
type ParentPageFields = 'payToken' | 'parentOptedOutAt' | 'deletionRequestedAt';

export interface FeeRepository {
  /** Dues for a month, created on demand from students (rules/dues.ts). */
  dues(period: string): Promise<Due[]>;
  /** Every due, part-paid or claimed due from any month up to the current one (creates this month's first). */
  outstanding(): Promise<Due[]>;
  dueHistory(studentId: string): Promise<Due[]>;
  /** Marks a claimed due paid in full (UPI), copying the parent's UPI last 4 onto the payment. */
  confirmClaim(dueId: string): Promise<Payment>;
  /** Returns a claimed due to `due`. The parent is not told. */
  rejectClaim(dueId: string): Promise<Due>;
  recordPayment(dueId: string, input: Pick<Payment, 'amount' | 'method' | 'receivedOn'>): Promise<Payment>;
  waive(dueId: string): Promise<Due>;
  due(id: string): Promise<Due | null>;
  payment(id: string): Promise<Payment | null>;
  /** Payments made against that month's dues. */
  payments(period: string): Promise<Payment[]>;
  paymentsForDue(dueId: string): Promise<Payment[]>;
}

/** Reminders the tutor opened in WhatsApp (G10). */
export interface ReminderRepository {
  log(input: Omit<ReminderLog, 'id' | 'sentAt'>): Promise<ReminderLog>;
  /** Reminders logged on an IST day (YYYY-MM-DD). */
  sentOn(date: string): Promise<ReminderLog[]>;
  /** Every reminder logged for one due, oldest first. */
  forDue(dueId: string): Promise<ReminderLog[]>;
}

/** In-app feed (G14). */
export interface NotificationRepository {
  /** Newest first. */
  list(): Promise<AppNotification[]>;
  markAllRead(): Promise<void>;
}

export interface AttendanceRepository {
  forDay(batchId: string, date: string): Promise<Attendance[]>;
  /** Replaces the day's marks for the batch. */
  save(batchId: string, date: string, marks: Attendance[]): Promise<void>;
  /** One student's marks in a month (any batch), by date. */
  forStudent(studentId: string, period: string): Promise<Attendance[]>;
}

export interface CalendarRepository {
  /** Events touching the month. */
  month(period: string): Promise<CalendarEvent[]>;
  /** Events touching [from, to]. */
  range(from: string, to: string): Promise<CalendarEvent[]>;
  /**
   * A class change replaces any change for the same batch and date. A student leave rewrites that student's saved
   * marks in its range to `leave` (they never count as absent).
   */
  add(event: NewCalendarEvent): Promise<CalendarEvent>;
  /** Removes and returns the event (for Undo). Marks rewritten by a leave stay as they are. */
  remove(id: string): Promise<CalendarEvent | undefined>;
  /** Puts a removed event back with its id. */
  restore(event: CalendarEvent): Promise<void>;
}

export interface SettingsRepository {
  reminders(): Promise<ReminderSettings>;
  setReminders(s: ReminderSettings): Promise<ReminderSettings>;
}

/** Pro subscriptions (spec 006 mock; Play Billing via RevenueCat in spec 105). */
export type PurchaseResult = { status: 'purchased'; tutor: Tutor } | { status: 'cancelled' };
export interface BillingRepository {
  products(): Promise<BillingProduct[]>;
  /** Throws when the purchase fails; `cancelled` when the tutor closed the Play sheet. */
  purchase(productId: BillingProduct['id']): Promise<PurchaseResult>;
  restore(): Promise<{ status: 'restored'; tutor: Tutor } | { status: 'none' }>;
  /** Pro stays until the renewal date, then ends (spec 105: opens Play's subscription page instead). */
  cancel(): Promise<Tutor>;
  /** Undoes a cancel before the end date. */
  resume(): Promise<Tutor>;
  /** Monthly → yearly from the next renewal. */
  switchToYearly(): Promise<Tutor>;
}

export interface Repositories {
  auth: AuthRepository;
  tutor: TutorRepository;
  batches: BatchRepository;
  students: StudentRepository;
  fees: FeeRepository;
  reminders: ReminderRepository;
  notifications: NotificationRepository;
  attendance: AttendanceRepository;
  calendar: CalendarRepository;
  settings: SettingsRepository;
  billing: BillingRepository;
  /**
   * Debug menu only (spec 101): a parent's "I've paid" on a dev backend. Present in `supabase` mode; the server
   * allows it only where `the debug_claims dev flag` is on (local stack, gurukool-dev).
   */
  devTools?: {
    claimDue(dueId: string, utrLast4?: string): Promise<void>;
    /** What the pay page's footer does (spec 102), by the student's pay token. */
    parentMessages(payToken: string, on: boolean): Promise<void>;
    parentRequestsDeletion(payToken: string): Promise<void>;
  };
}
