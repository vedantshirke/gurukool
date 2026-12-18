/**
 * Contracts — every entity that crosses a repository boundary (CLAUDE.md rule 5).
 * Mock adapters validate their seed data with these schemas; Supabase adapters will validate rows the same way.
 * Money is always in whole paise (integer) to avoid float errors. Dates are ISO strings; "period" is YYYY-MM.
 */
import { VPA_PATTERN } from '../rules/patterns';
import { z } from 'zod';

export const Id = z.string().min(1);
export const Paise = z.number().int().nonnegative();
export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');
export const IsoDateTime = z.string().datetime({ offset: true });
export const Period = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'YYYY-MM');
export const Phone = z.string().regex(/^\+91\d{10}$/, '+91 and 10 digits');
export const Locale = z.enum(['en', 'mr', 'hi']);
export type Locale = z.infer<typeof Locale>;
export const Weekday = z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
/** UPI virtual payment address: name@handle (letters, digits, dot, dash, underscore). */
export { VPA_PATTERN };
export const ClockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:MM, 24-hour');

/** What the tutor teaches (G04). Optional; used to tune copy and, later, analytics. */
export const Teaching = z.enum(['school', 'competitive', 'arts', 'languages', 'other']);
export type Teaching = z.infer<typeof Teaching>;

/** The tutor's account and class ("org"). One per tutor in v1; helpers come later. */
/** Messages a tutor can reword on G30 (spec 005). */
export const EditableTemplate = z.enum(['feeDue', 'feeFollowUp', 'feeFinal', 'receipt', 'holiday', 'absent']);
export type EditableTemplate = z.infer<typeof EditableTemplate>;
const TemplateSet = z.object(Object.fromEntries(EditableTemplate.options.map((k) => [k, z.string().min(1).max(600)])) as Record<EditableTemplate, z.ZodString>).partial();
/** The tutor's own wording, per message language; anything missing uses the default. */
export const TutorTemplates = z.object({ en: TemplateSet, mr: TemplateSet, hi: TemplateSet }).partial();
export type TutorTemplates = z.infer<typeof TutorTemplates>;

export const Tutor = z.object({
  id: Id,
  name: z.string().min(1),
  className: z.string().min(1),
  town: z.string().optional(),
  phone: Phone,
  upiVpa: z.string().regex(VPA_PATTERN, 'name@bank').optional(),
  /** The app language (G31), applied at launch. */
  locale: Locale,
  /** Default language for messages: group messages and parents without their own. Falls back to `locale`. */
  messageLocale: Locale.optional(),
  /** Printed on receipts under the class name (G28). */
  receiptAddress: z.string().max(120).optional(),
  templates: TutorTemplates.optional(),
  plan: z.enum(['free', 'pro']),
  /** When Pro renews, or ends if cancelled (spec 006). */
  planRenewsAt: IsoDateTime.optional(),
  planPeriod: z.enum(['monthly', 'yearly']).optional(),
  /** Cancelled: Pro stays until `planRenewsAt`, then the tutor is on the free plan. */
  planCancelled: z.boolean().optional(),
  /** A monthly tutor who chose yearly moves at the next renewal. */
  planSwitchTo: z.literal('yearly').optional(),
  teaches: z.array(Teaching).optional(),
  /** Set when G07 is passed (option chosen or skipped). Unset = onboarding still in progress. */
  onboardedAt: IsoDateTime.optional(),
});
export type Tutor = z.infer<typeof Tutor>;

export const Batch = z.object({
  id: Id,
  name: z.string().min(1),
  subject: z.string().optional(),
  days: z.array(Weekday).min(1),
  startsAt: ClockTime,
  endsAt: ClockTime,
  monthlyFee: Paise,
  dueDay: z.number().int().min(1).max(28),
  active: z.boolean(),
});
export type Batch = z.infer<typeof Batch>;

/**
 * Token in a parent page link (spec 102): 12 random [A-Za-z0-9] made by the database (the mock makes its own).
 * Optional in the contracts so hand-built fixtures stay valid; every stored student and payment has one.
 */
export const PayToken = z.string().regex(/^[A-Za-z0-9]{12}$/);

export const Student = z.object({
  id: Id,
  batchId: Id,
  name: z.string().min(1),
  className: z.string().optional(),
  rollNo: z.number().int().positive().optional(),
  parentName: z.string().min(1),
  parentPhone: Phone,
  parentLocale: Locale.optional(),
  monthlyFee: Paise,
  dueDay: z.number().int().min(1).max(28),
  joinedOn: IsoDate,
  active: z.boolean(),
  /** Spec 102: the student's pay page, https://pay.anveshlabs.com/f/<payToken>. */
  payToken: PayToken.optional(),
  /** Spec 102: the parent stopped Gurukool messages (P01 footer); never message them. */
  parentOptedOutAt: IsoDateTime.optional(),
  /** Spec 102: the parent asked for this student's data to be deleted (P01 footer). */
  deletionRequestedAt: IsoDateTime.optional(),
});
export type Student = z.infer<typeof Student>;

export const DueStatus = z.enum(['due', 'claimed', 'partial', 'paid', 'waived']);
export type DueStatus = z.infer<typeof DueStatus>;

/** One student's fee for one month. */
export const Due = z.object({
  id: Id,
  studentId: Id,
  period: Period,
  amount: Paise,
  amountPaid: Paise,
  dueDate: IsoDate,
  status: DueStatus,
  claimedAt: IsoDateTime.optional(),
  claimUtrLast4: z.string().regex(/^\d{4}$/).optional(),
  paidAt: IsoDateTime.optional(),
});
export type Due = z.infer<typeof Due>;

export const Payment = z.object({
  id: Id,
  dueId: Id,
  amount: Paise.refine((n) => n > 0, 'must be more than zero'),
  method: z.enum(['upi', 'cash', 'bank', 'gateway']),
  receivedOn: IsoDate,
  receiptNo: z.string().min(1),
  /** Last 4 digits of the UPI reference, copied from the parent's claim when the tutor confirms it. */
  utrLast4: z.string().regex(/^\d{4}$/).optional(),
  /** Spec 102: the parent's receipt page, https://pay.anveshlabs.com/r/<receiptToken>. */
  receiptToken: PayToken.optional(),
});
export type Payment = z.infer<typeof Payment>;

export const AttendanceMark = z.enum(['present', 'absent', 'leave']);
export const Attendance = z.object({
  batchId: Id,
  studentId: Id,
  date: IsoDate,
  mark: AttendanceMark,
});
export type Attendance = z.infer<typeof Attendance>;

/** Calendar items: the tutor's leave or holiday, a student's leave, or a one-off class change. */
export const CalendarEvent = z.discriminatedUnion('kind', [
  z.object({ id: Id, kind: z.literal('holiday'), from: IsoDate, to: IsoDate, batchIds: z.array(Id).min(1), note: z.string().optional(), notifyParents: z.boolean() }),
  z.object({ id: Id, kind: z.literal('studentLeave'), studentId: Id, from: IsoDate, to: IsoDate, reason: z.string().optional() }),
  z.object({
    id: Id,
    kind: z.literal('classChange'),
    batchId: Id,
    date: IsoDate,
    change: z.enum(['newTime', 'cancel', 'extra']),
    startsAt: ClockTime.optional(),
    endsAt: ClockTime.optional(),
    notifyParents: z.boolean(),
  }),
]);
export type CalendarEvent = z.infer<typeof CalendarEvent>;

export const ReminderKind = z.enum(['feeDue', 'feeFollowUp', 'feeFinal', 'receipt', 'holiday', 'holidayEve', 'classChange', 'classBefore', 'absent']);
export type ReminderKind = z.infer<typeof ReminderKind>;

export const ReminderSettings = z.object({
  feeOnDueDay: z.boolean(),
  feeAfter5Days: z.boolean(),
  feeAfter10Days: z.boolean(),
  beforeEachClass: z.boolean(),
  onClassChange: z.boolean(),
  onHoliday: z.boolean(),
  holidayEve: z.boolean(),
  sendTime: ClockTime,
});
export type ReminderSettings = z.infer<typeof ReminderSettings>;

/** A reminder the tutor opened in WhatsApp (free) or Gurukool sent (Pro, spec 104). */
export const ReminderLog = z.object({
  id: Id,
  dueId: Id,
  kind: ReminderKind,
  channel: z.enum(['whatsapp_manual', 'whatsapp_auto']),
  sentAt: IsoDateTime,
});
export type ReminderLog = z.infer<typeof ReminderLog>;

/** In-app feed item (G14). Push notifications come with spec 106. */
/** Fee events carry the due; a parent's page actions (spec 102) carry the student. */
export const AppNotification = z
  .object({
    id: Id,
    kind: z.enum(['claim', 'payment', 'opt_out', 'opt_in', 'deletion_request']),
    createdAt: IsoDateTime,
    readAt: IsoDateTime.optional(),
    dueId: Id.optional(),
    paymentId: Id.optional(),
    studentId: Id.optional(),
  })
  .refine((n) => (n.kind === 'claim' || n.kind === 'payment' ? n.dueId !== undefined : n.studentId !== undefined), 'a fee notification needs its due; a parent notification its student');
export type AppNotification = z.infer<typeof AppNotification>;

/** A Pro subscription the paywall sells (spec 006; Play Billing products in spec 105). */
export const BillingProduct = z.object({ id: z.enum(['pro_monthly', 'pro_yearly']), period: z.enum(['monthly', 'yearly']), price: Paise });
export type BillingProduct = z.infer<typeof BillingProduct>;
