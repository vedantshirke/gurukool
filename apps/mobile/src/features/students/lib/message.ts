import { dueDayLabel, formatRupees, renderMessage, type Student, type Tutor } from '@gurukool/shared';

/** The welcome WhatsApp for a new student's parent, in the parent's language. */
export function welcomeMessage(student: Pick<Student, 'name' | 'monthlyFee' | 'dueDay' | 'parentLocale'>, tutor: Tutor): string {
  const locale = student.parentLocale ?? tutor.locale;
  return renderMessage('welcome', locale, {
    class: tutor.className,
    student: student.name,
    amount: formatRupees(student.monthlyFee),
    month: '',
    dueDay: dueDayLabel(student.dueDay, locale),
  });
}
