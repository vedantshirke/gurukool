import { messageDate, messageLocaleOf, messageWeekday, renderMessage, type Batch, type Student, type Tutor } from '@gurukool/shared';

/** The absence WhatsApp to one parent, in the parent's language. */
export function absentMessage(student: Student, batch: Batch, date: string, tutor: Tutor): string {
  const locale = student.parentLocale ?? messageLocaleOf(tutor);
  return renderMessage('absent', locale, {
    class: tutor.className,
    student: student.name,
    batch: batch.name,
    day: messageWeekday(date, locale),
    date: messageDate(date, locale),
  }, tutor.templates);
}
