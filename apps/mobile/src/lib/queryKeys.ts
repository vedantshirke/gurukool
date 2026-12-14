/** TanStack Query keys shared across features. One place, so invalidation after a mutation can't miss a key. */
export const qk = {
  session: ['session'] as const,
  tutor: ['tutor'] as const,
  batches: ['batches'] as const,
  students: ['students'] as const,
  dues: (period: string) => ['dues', period] as const,
  allDues: ['dues'] as const,
  outstanding: ['outstanding'] as const,
  due: (id: string) => ['due', id] as const,
  payment: (id: string) => ['payment', id] as const,
  payments: (period: string) => ['payments', period] as const,
  allPayments: ['payments'] as const,
  paymentsForDue: (dueId: string) => ['payment', 'due', dueId] as const,
  reminders: (date: string) => ['reminders', date] as const,
  reminderSettings: ['settings', 'reminders'] as const,
  attendanceDay: (batchId: string, date: string) => ['attendance', batchId, date] as const,
  attendanceStudent: (studentId: string, period: string) => ['attendance', 'student', studentId, period] as const,
  calendarRange: (from: string, to: string) => ['calendar', 'range', from, to] as const,
  calendarMonth: (period: string) => ['calendar', 'month', period] as const,
  remindersForDue: (dueId: string) => ['reminders', 'due', dueId] as const,
  dueHistory: (studentId: string) => ['dues', 'student', studentId] as const,
  notifications: ['notifications'] as const,
};

/** Every key whose data a fee mutation (confirm, reject, record) can change. */
export const FEE_KEYS = [qk.allDues, qk.outstanding, qk.allPayments, ['payment'], ['due'], qk.notifications] as const;
