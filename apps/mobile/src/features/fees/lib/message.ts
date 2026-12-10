/** WhatsApp text for a parent, in the parent's language, from a due/payment + student + tutor. */
import { formatRupees, monthList, monthName, payLink, receiptLink, renderMessage, stillDue, type Due, type MessageKind, type Payment, type Student, type Tutor } from '@gurukool/shared';

export const parentLocale = (student: Student, tutor: Tutor) => student.parentLocale ?? tutor.locale;

/** One message for all of a student's unpaid months: the total, the months ("October and November") and one link. */
export function reminderMessage(kind: Exclude<MessageKind, 'receipt'>, dues: Due[], student: Student, tutor: Tutor): string {
  const locale = parentLocale(student, tutor);
  return renderMessage(kind, locale, {
    class: tutor.className,
    student: student.name,
    amount: formatRupees(dues.reduce((s, d) => s + stillDue(d), 0)),
    month: monthList(dues.map((d) => d.period), locale),
    // No UPI ID yet → no pay link line (the page would have nowhere to send money).
    link: tutor.upiVpa ? payLink(dues.map((d) => d.id)) : undefined,
  });
}

export function receiptMessage(payment: Payment, due: Due, student: Student, tutor: Tutor): string {
  const locale = parentLocale(student, tutor);
  return renderMessage('receipt', locale, {
    class: tutor.className,
    student: student.name,
    amount: formatRupees(payment.amount),
    month: monthName(due.period, locale),
    link: receiptLink(payment.id),
  });
}
