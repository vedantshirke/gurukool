import { dueDayLabel, formatRupees, messageLocaleOf, monthName, payLink, renderMessage, welcomeFirstFee, type Due, type Student, type Tutor } from '@gurukool/shared';

/**
 * The welcome WhatsApp for a new student's parent, in the parent's language. With the first due it names a prorated
 * first month and, when that fee is already due, carries its pay link: `remindsDueId` is then the due this message
 * also reminds about (logged so the due-day reminder isn't sent again the same day).
 */
export function welcomeMessage(
  student: Pick<Student, 'name' | 'monthlyFee' | 'dueDay' | 'parentLocale' | 'payToken'>,
  tutor: Tutor,
  firstDue?: Due,
  today = '',
): { text: string; remindsDueId?: string } {
  const locale = student.parentLocale ?? messageLocaleOf(tutor);
  const { mention, withLink } = welcomeFirstFee(firstDue, student.monthlyFee, today);
  const text = renderMessage(mention ? 'welcomeFirst' : 'welcome', locale, {
    class: tutor.className,
    student: student.name,
    amount: formatRupees(student.monthlyFee),
    month: firstDue ? monthName(firstDue.period, locale) : '',
    first: firstDue ? formatRupees(firstDue.amount) : undefined,
    dueDay: dueDayLabel(student.dueDay, locale),
    // No UPI ID yet → no pay link line, as in reminders.
    link: withLink && firstDue && tutor.upiVpa ? payLink(student.payToken) : undefined,
  });
  return { text, remindsDueId: withLink ? firstDue?.id : undefined };
}
