/**
 * Default WhatsApp messages to parents, in the parent's language. These are not app copy: the server sends the
 * same text in spec 104, and tutors edit them in spec 005 (G30). Placeholders: {class} {student} {amount} {month}
 * {link} {dueDay} {first}. A line containing {link} is dropped when there is no link (tutor without a UPI ID).
 */
import type { Locale, ReminderKind } from '../contracts';

export type MessageKind = Extract<ReminderKind, 'feeDue' | 'feeFollowUp' | 'feeFinal' | 'receipt'> | 'welcome' | 'welcomeFirst';
/** `first`: the first month's (prorated) fee, in `welcomeFirst`. */
export type MessageVars = { class: string; student: string; amount: string; month: string; link?: string; dueDay?: string; first?: string };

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
    welcome:
      'Namaste! {student} has joined {class}. The fee is {amount} a month, due on the {dueDay}. Gurukool will remind you on WhatsApp with a link to pay by UPI — no app needed.\n— {class}',
    welcomeFirst:
      'Namaste! {student} has joined {class}. The fee is {amount} a month, due on the {dueDay}. For {month} it is {first}, for the days left.\nPay here: {link}\nAfter this, Gurukool will remind you on WhatsApp with a link to pay by UPI — no app needed.\n— {class}',
  },
  mr: {
    feeDue: 'नमस्कार! {class} कडून आठवण: {student} ची {month} महिन्याची {amount} फी आज भरायची आहे.\nइथे भरा: {link}',
    feeFollowUp: 'नमस्कार, {student} ची {month} महिन्याची {amount} फी अजून बाकी आहे.\nइथे भरा: {link}\nधन्यवाद! — {class}',
    feeFinal: 'नमस्कार, ही शेवटची आठवण: {student} ची {month} महिन्याची {amount} फी बाकी आहे. कृपया लवकरात लवकर भरा.\nइथे भरा: {link}\n— {class}',
    receipt: '{student} ची {month} महिन्याची {amount} फी मिळाली. धन्यवाद!\nपावती: {link}\n— {class}',
    welcome:
      'नमस्कार! {student} यांनी {class} मध्ये प्रवेश घेतला आहे. फी दरमहा {amount}, दर महिन्याच्या {dueDay} तारखेला. Gurukool तुम्हाला WhatsApp वर UPI ने भरण्याच्या लिंकसह आठवण करून देईल — कोणतेही ॲप लागत नाही.\n— {class}',
    welcomeFirst:
      'नमस्कार! {student} यांनी {class} मध्ये प्रवेश घेतला आहे. फी दरमहा {amount}, दर महिन्याच्या {dueDay} तारखेला. {month}ची फी उरलेल्या दिवसांसाठी {first}.\nइथे भरा: {link}\nयापुढे Gurukool तुम्हाला WhatsApp वर UPI ने भरण्याच्या लिंकसह आठवण करून देईल — कोणतेही ॲप लागत नाही.\n— {class}',
  },
  hi: {
    feeDue: 'नमस्ते! {class} की ओर से याद दिलाना: {student} की {month} की {amount} फ़ीस आज देय है.\nयहाँ भुगतान करें: {link}',
    feeFollowUp: 'नमस्ते, {student} की {month} की {amount} फ़ीस अभी बाकी है.\nयहाँ भुगतान करें: {link}\nधन्यवाद! — {class}',
    feeFinal: 'नमस्ते, यह आख़िरी याद दिलाना है: {student} की {month} की {amount} फ़ीस बाकी है. कृपया जल्द से जल्द भुगतान करें.\nयहाँ भुगतान करें: {link}\n— {class}',
    receipt: '{student} की {month} की {amount} फ़ीस मिल गई. धन्यवाद!\nरसीद: {link}\n— {class}',
    welcome:
      'नमस्ते! {student} ने {class} में दाख़िला लिया है. फ़ीस हर महीने {amount}, हर महीने की {dueDay} तारीख़ को. Gurukool आपको WhatsApp पर UPI से भुगतान के लिंक के साथ याद दिलाएगा — कोई ऐप नहीं चाहिए.\n— {class}',
    welcomeFirst:
      'नमस्ते! {student} ने {class} में दाख़िला लिया है. फ़ीस हर महीने {amount}, हर महीने की {dueDay} तारीख़ को. {month} की फ़ीस बचे दिनों के लिए {first} है.\nयहाँ भुगतान करें: {link}\nआगे से Gurukool आपको WhatsApp पर UPI से भुगतान के लिंक के साथ याद दिलाएगा — कोई ऐप नहीं चाहिए.\n— {class}',
  },
};

/** Fills a template. Unknown placeholders are left as typed; the {link} line goes when there's no link. */
export function renderTemplate(template: string, vars: MessageVars): string {
  const lines = vars.link ? template.split('\n') : template.split('\n').filter((l) => !l.includes('{link}'));
  return lines
    .join('\n')
    .replace(/\{(class|student|amount|month|link|dueDay|first)\}/g, (_, k: keyof MessageVars) => vars[k] ?? '')
    .trim();
}

export const renderMessage = (kind: MessageKind, locale: Locale, vars: MessageVars) => renderTemplate(DEFAULT_TEMPLATES[locale][kind], vars);

/** How the due day reads inside a message: "5th" in English, "5" in Marathi/Hindi (the template adds तारखेला/तारीख़). */
export function dueDayLabel(day: number, locale: Locale): string {
  if (locale !== 'en') return String(day);
  const suffix = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th';
  return `${day}${suffix}`;
}
