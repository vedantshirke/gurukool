/**
 * Row ↔ contract mapping (spec 100). Reads are parsed with the zod contracts, so a bad row throws here instead of
 * reaching a screen. Writes map only the keys present in the patch; a key present with `undefined` clears the column.
 */
import { AppNotification, Batch, Due, Payment, ReminderSettings, Student, Tutor } from '../contracts';
import type { BatchRow, BatchWrite, DueRow, NotificationRow, PaymentRow, StudentRow, StudentWrite, TutorRow, TutorWrite } from './rows';

const opt = <T>(v: T | null): T | undefined => (v === null ? undefined : v);
const orNull = <T>(v: T | undefined): T | null => (v === undefined ? null : v);

/** Copies `patch[from]` to `out[to]` (null when cleared) only if the key is in the patch. */
function put<P extends object, O extends object>(patch: P, out: O, from: keyof P, to: keyof O, conv: (v: never) => unknown = (v) => v) {
  if (from in patch) (out as Record<keyof O, unknown>)[to] = orNull(conv(patch[from] as never) as unknown);
}

export function rowToTutor(r: TutorRow): Tutor {
  return Tutor.parse({
    id: r.id,
    name: r.name,
    className: r.class_name,
    town: opt(r.town),
    phone: r.phone,
    upiVpa: opt(r.upi_vpa),
    locale: r.locale,
    messageLocale: opt(r.message_locale),
    receiptAddress: opt(r.receipt_address),
    templates: Object.keys(r.templates ?? {}).length ? r.templates : undefined,
    plan: r.plan,
    planRenewsAt: opt(r.plan_renews_at),
    planPeriod: opt(r.plan_period),
    planCancelled: r.plan_cancelled ? true : undefined,
    planSwitchTo: opt(r.plan_switch_to),
    teaches: opt(r.teaches),
    onboardedAt: opt(r.onboarded_at),
  });
}

const PLAN_KEYS = ['plan', 'planRenewsAt', 'planPeriod', 'planCancelled', 'planSwitchTo'] as const;

/** The editable columns of a tutor patch. Plan, phone and id are never written by the app — passing them throws. */
export function tutorPatchToRow(patch: Partial<Tutor>): TutorWrite {
  for (const k of [...PLAN_KEYS, 'id', 'phone'] as const) {
    if (k in patch) throw new Error(`tutor.${k} can't be changed from the app`);
  }
  const out: TutorWrite = {};
  put(patch, out, 'name', 'name');
  put(patch, out, 'className', 'class_name');
  put(patch, out, 'town', 'town');
  put(patch, out, 'upiVpa', 'upi_vpa');
  put(patch, out, 'locale', 'locale');
  put(patch, out, 'messageLocale', 'message_locale');
  put(patch, out, 'receiptAddress', 'receipt_address');
  if ('templates' in patch) out.templates = patch.templates ?? {};
  put(patch, out, 'teaches', 'teaches');
  put(patch, out, 'onboardedAt', 'onboarded_at');
  return out;
}

export const rowToReminderSettings = (json: unknown): ReminderSettings => ReminderSettings.parse(json);

export function rowToBatch(r: BatchRow): Batch {
  return Batch.parse({
    id: r.id,
    name: r.name,
    subject: opt(r.subject),
    days: r.days,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    monthlyFee: Number(r.monthly_fee),
    dueDay: r.due_day,
    active: r.active,
  });
}

export function batchToRow(b: Partial<Omit<Batch, 'id'>>): BatchWrite {
  const out: BatchWrite = {};
  put(b, out, 'name', 'name');
  put(b, out, 'subject', 'subject');
  put(b, out, 'days', 'days');
  put(b, out, 'startsAt', 'starts_at');
  put(b, out, 'endsAt', 'ends_at');
  put(b, out, 'monthlyFee', 'monthly_fee');
  put(b, out, 'dueDay', 'due_day');
  put(b, out, 'active', 'active');
  return out;
}

export function rowToStudent(r: StudentRow): Student {
  return Student.parse({
    id: r.id,
    batchId: r.batch_id,
    name: r.name,
    className: opt(r.class_name),
    rollNo: opt(r.roll_no),
    parentName: r.parent_name,
    parentPhone: r.parent_phone,
    parentLocale: opt(r.parent_locale),
    monthlyFee: Number(r.monthly_fee),
    dueDay: r.due_day,
    joinedOn: r.joined_on,
    active: r.active,
    payToken: opt(r.pay_token ?? null),
    parentOptedOutAt: opt(r.parent_opted_out_at ?? null),
    deletionRequestedAt: opt(r.deletion_requested_at ?? null),
  });
}

export function studentToRow(s: Partial<Omit<Student, 'id'>>): StudentWrite {
  const out: StudentWrite = {};
  put(s, out, 'batchId', 'batch_id');
  put(s, out, 'name', 'name');
  put(s, out, 'className', 'class_name');
  put(s, out, 'rollNo', 'roll_no');
  put(s, out, 'parentName', 'parent_name');
  put(s, out, 'parentPhone', 'parent_phone');
  put(s, out, 'parentLocale', 'parent_locale');
  put(s, out, 'monthlyFee', 'monthly_fee');
  put(s, out, 'dueDay', 'due_day');
  put(s, out, 'joinedOn', 'joined_on');
  put(s, out, 'active', 'active');
  return out;
}

/** Spec 101: fees. Bigints may arrive as strings from some drivers; money is always a number of paise here. */
export function rowToDue(r: DueRow): Due {
  return Due.parse({
    id: r.id,
    studentId: r.student_id,
    period: r.period,
    amount: Number(r.amount),
    amountPaid: Number(r.amount_paid),
    dueDate: r.due_date,
    status: r.status,
    claimedAt: opt(r.claimed_at),
    claimUtrLast4: opt(r.claim_utr_last4),
    paidAt: opt(r.paid_at),
  });
}

export function rowToPayment(r: PaymentRow): Payment {
  return Payment.parse({
    id: r.id,
    dueId: r.due_id,
    amount: Number(r.amount),
    method: r.method,
    receivedOn: r.received_on,
    receiptNo: r.receipt_no,
    utrLast4: opt(r.utr_last4),
    receiptToken: opt(r.receipt_token ?? null),
  });
}

export function rowToNotification(r: NotificationRow): AppNotification {
  return AppNotification.parse({
    id: r.id,
    kind: r.kind,
    createdAt: r.created_at,
    readAt: opt(r.read_at),
    dueId: opt(r.due_id),
    paymentId: opt(r.payment_id),
    studentId: opt(r.student_id ?? null),
  });
}
