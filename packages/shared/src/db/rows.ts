/**
 * Database rows as PostgREST returns them (spec 100): snake_case, `null` for empty columns, dates as `YYYY-MM-DD`,
 * timestamps as ISO strings with an offset, money as integer paise.
 */
export type TutorRow = {
  id: string;
  user_id: string;
  name: string;
  class_name: string;
  town: string | null;
  phone: string;
  upi_vpa: string | null;
  locale: string;
  message_locale: string | null;
  receipt_address: string | null;
  templates: Record<string, unknown>;
  teaches: string[] | null;
  reminder_settings: Record<string, unknown>;
  plan: string;
  plan_renews_at: string | null;
  plan_period: string | null;
  plan_cancelled: boolean;
  plan_switch_to: string | null;
  onboarded_at: string | null;
  created_at: string;
  updated_at: string;
};

export type BatchRow = {
  id: string;
  tutor_id: string;
  name: string;
  subject: string | null;
  days: string[];
  starts_at: string;
  ends_at: string;
  monthly_fee: number;
  due_day: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type StudentRow = {
  id: string;
  tutor_id: string;
  batch_id: string;
  name: string;
  class_name: string | null;
  roll_no: number | null;
  parent_name: string;
  parent_phone: string;
  parent_locale: string | null;
  monthly_fee: number;
  due_day: number;
  joined_on: string;
  active: boolean;
  pay_token: string;
  parent_opted_out_at: string | null;
  deletion_requested_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Columns the app may write on its own tutor row (the rest are set by the database or the server). */
export const TUTOR_EDITABLE_COLUMNS = [
  'name', 'class_name', 'town', 'upi_vpa', 'locale', 'message_locale', 'receipt_address', 'templates', 'teaches',
  'reminder_settings', 'onboarded_at',
] as const;
export type TutorWrite = Partial<Pick<TutorRow, (typeof TUTOR_EDITABLE_COLUMNS)[number]>>;
export type BatchWrite = Partial<Omit<BatchRow, 'id' | 'tutor_id' | 'created_at' | 'updated_at'>>;
export type StudentWrite = Partial<Omit<StudentRow, 'id' | 'tutor_id' | 'created_at' | 'updated_at' | 'pay_token' | 'parent_opted_out_at' | 'deletion_requested_at'>>;

export type DueRow = {
  id: string;
  tutor_id: string;
  student_id: string;
  period: string;
  amount: number;
  amount_paid: number;
  due_date: string;
  status: string;
  claimed_at: string | null;
  claim_utr_last4: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PaymentRow = {
  id: string;
  tutor_id: string;
  due_id: string;
  amount: number;
  method: string;
  received_on: string;
  receipt_no: string;
  utr_last4: string | null;
  receipt_token: string;
  created_at: string;
};

export type NotificationRow = {
  id: string;
  tutor_id: string;
  kind: string;
  due_id: string | null;
  payment_id: string | null;
  student_id: string | null;
  created_at: string;
  read_at: string | null;
};
