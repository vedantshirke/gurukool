/**
 * Default WhatsApp messages to parents, in the parent's language. These are not app copy: the server sends the
 * same text in spec 104, and tutors edit them in spec 005 (G30). Placeholders: {class} {student} {amount} {month}
 * {link}. A line containing {link} is dropped when there is no link (tutor without a UPI ID).
 */
import type { Locale, ReminderKind } from '../contracts';

export type MessageKind = Extract<ReminderKind, 'feeDue' | 'feeFollowUp' | 'feeFinal' | 'receipt'>;
export type MessageVars = { class: string; student: string; amount: string; month: string; link?: string };

export const MONTHS: Record<Locale, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  mr: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
};

/** "2026-11" → "November" (or मराठी / हिंदी). */
export const monthName = (period: string, locale: Locale) => MONTHS[locale][Number(period.slice(5, 7)) - 1] ?? period;

const AND: Record<Locale, string> = { en: 'and', mr: 'आणि', hi: 'और' };

/** ["2026-10", "2026-11"] → "October and November"; three or more → "August, October and November". */
export function monthList(periods: string[], locale: Locale): string {
  const names = periods.map((p) => monthName(p, locale));
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${AND[locale]} ${names[names.length - 1]}`;
}

export const DEFAULT_TEMPLATES: Record<Locale, Record<MessageKind, string>> = {
  en: {
    feeDue: "Namaste! A gentle reminder from {class}: {student}'s tuition fee of {amount} for {month} is due today.\nPay here: {link}",
    feeFollowUp: "Namaste, {student}'s fee of {amount} for {month} is still pending.\nPay here: {link}\nThank you! — {class}",
    feeFinal:
      "Namaste, this is a final reminder: {student}'s fee of {amount} for {month} is pending. Please pay at the earliest.\nPay here: {link}\n— {class}",
    receipt: 'Received {amount} for {student}, {month}. Thank you!\nReceipt: {link}\n— {class}',
  },
  mr: {
    feeDue: 'नमस्कार! {class} कडून आठवण: {student} ची {month} महिन्याची {amount} फी आज भरायची आहे.\nइथे भरा: {link}',
    feeFollowUp: 'नमस्कार, {student} ची {month} महिन्याची {amount} फी अजून बाकी आहे.\nइथे भरा: {link}\nधन्यवाद! — {class}',
    feeFinal: 'नमस्कार, ही शेवटची आठवण: {student} ची {month} महिन्याची {amount} फी बाकी आहे. कृपया लवकरात लवकर भरा.\nइथे भरा: {link}\n— {class}',
    receipt: '{student} ची {month} महिन्याची {amount} फी मिळाली. धन्यवाद!\nपावती: {link}\n— {class}',
  },
  hi: {
    feeDue: 'नमस्ते! {class} की ओर से याद दिलाना: {student} की {month} की {amount} फ़ीस आज देय है.\nयहाँ भुगतान करें: {link}',
    feeFollowUp: 'नमस्ते, {student} की {month} की {amount} फ़ीस अभी बाकी है.\nयहाँ भुगतान करें: {link}\nधन्यवाद! — {class}',
    feeFinal: 'नमस्ते, यह आख़िरी याद दिलाना है: {student} की {month} की {amount} फ़ीस बाकी है. कृपया जल्द से जल्द भुगतान करें.\nयहाँ भुगतान करें: {link}\n— {class}',
    receipt: '{student} की {month} की {amount} फ़ीस मिल गई. धन्यवाद!\nरसीद: {link}\n— {class}',
  },
};

/** Fills a template. Unknown placeholders are left as typed; the {link} line goes when there's no link. */
export function renderTemplate(template: string, vars: MessageVars): string {
  const lines = vars.link ? template.split('\n') : template.split('\n').filter((l) => !l.includes('{link}'));
  return lines
    .join('\n')
    .replace(/\{(class|student|amount|month|link)\}/g, (_, k: keyof MessageVars) => vars[k] ?? '')
    .trim();
}

export const renderMessage = (kind: MessageKind, locale: Locale, vars: MessageVars) => renderTemplate(DEFAULT_TEMPLATES[locale][kind], vars);
