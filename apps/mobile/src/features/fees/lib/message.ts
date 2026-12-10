/** WhatsApp text for a parent, in the parent's language, from a due/payment + student + tutor. */
import { formatRupees, monthName, payLink, receiptLink, renderMessage, stillDue, type Due, type MessageKind, type Payment, type Student, type Tutor } from '@gurukool/shared';

export const parentLocale = (student: Student, tutor: Tutor) => student.parentLocale ?? tutor.locale;

export function reminderMessage(kind: Exclude<MessageKind, 'receipt'>, due: Due, student: Student, tutor: Tutor): string {
  const locale = parentLocale(student, tutor);
  return renderMessage(kind, locale, {
    class: tutor.className,
    student: student.name,
    amount: formatRupees(stillDue(due)),
    month: monthName(due.period, locale),
    // No UPI ID yet → no pay link line (the page would have nowhere to send money).
    link: tutor.upiVpa ? payLink(due.id) : undefined,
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
