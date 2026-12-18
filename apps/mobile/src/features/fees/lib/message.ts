/** WhatsApp text for a parent, in the parent's language, from a due/payment + student + tutor. */
import { formatRupees, messageLocaleOf, monthList, monthName, payLink, receiptLink, renderMessage, stillDue, type Due, type MessageKind, type Payment, type Student, type Tutor } from '@gurukool/shared';

/** A parent's own language wins; else the tutor's default message language (G31). */
export const parentLocale = (student: Student, tutor: Tutor) => student.parentLocale ?? messageLocaleOf(tutor);

/** One message for all of a student's unpaid months: the total, the months ("October and November") and one link. */
export function reminderMessage(kind: Exclude<MessageKind, 'receipt'>, dues: Due[], student: Student, tutor: Tutor): string {
  const locale = parentLocale(student, tutor);
  return renderMessage(kind, locale, {
    class: tutor.className,
    student: student.name,
    amount: formatRupees(dues.reduce((s, d) => s + stillDue(d), 0)),
    month: monthList(dues.map((d) => d.period), locale),
    // No UPI ID yet → no pay link line (the page would have nowhere to send money). One link per student (spec 102):
    // the page shows every open month, so it matches the months listed here.
    link: tutor.upiVpa ? payLink(student.payToken) : undefined,
  }, tutor.templates);
}

export function receiptMessage(payment: Payment, due: Due, student: Student, tutor: Tutor): string {
  const locale = parentLocale(student, tutor);
  return renderMessage('receipt', locale, {
    class: tutor.className,
    student: student.name,
    amount: formatRupees(payment.amount),
    month: monthName(due.period, locale),
    link: receiptLink(payment.receiptToken),
  }, tutor.templates);
}
