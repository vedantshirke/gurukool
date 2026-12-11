/**
 * Default WhatsApp messages to parents, in the parent's language. These are not app copy: the server sends the
 * same text in spec 104, and tutors edit them in spec 005 (G30). Placeholders: {class} {student} {amount} {month}
 * {link} {dueDay} {first}. A line containing {link} is dropped when there is no link (tutor without a UPI ID).
 */
import type { EditableTemplate, Locale, ReminderKind, Tutor, TutorTemplates } from '../contracts';

export type MessageKind =
  | Extract<ReminderKind, 'feeDue' | 'feeFollowUp' | 'feeFinal' | 'receipt' | 'holiday' | 'absent'>
  | 'welcome'
  | 'welcomeFirst'
  | 'classMoved'
  | 'classCancelled'
  | 'classExtra';
/**
 * `first`: the first month's (prorated) fee, in `welcomeFirst`. Spec 004: `dates` (holiday phrase with its
 * preposition), `batches`, `resume`, `batch`, `day` (weekday), `date`, `time`, `oldTime`.
 */
export type MessageVars = {
  class: string;
  student?: string;
  amount?: string;
  month?: string;
  link?: string;
  dueDay?: string;
  first?: string;
  dates?: string;
  batches?: string;
  resume?: string;
  batch?: string;
  day?: string;
  date?: string;
  time?: string;
  oldTime?: string;
};
const VAR_NAMES = ['class', 'student', 'amount', 'month', 'link', 'dueDay', 'first', 'dates', 'batches', 'resume', 'batch', 'day', 'date', 'time', 'oldTime'] as const;
/** Lines that only make sense with their value: dropped when it's missing (no UPI ID → no pay line; no resume date). */
const OPTIONAL_LINE_VARS = ['link', 'resume'] as const;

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
  return joinList(periods.map((p) => monthName(p, locale)), locale);
}

/** ["A", "B", "C"] → "A, B and C" (आणि / और). */
export function joinList(names: string[], locale: Locale): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${AND[locale]} ${names[names.length - 1]}`;
}

const WEEKDAY_NAMES: Record<Locale, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  mr: ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
};
const dayNum = (date: string) => Number(date.slice(8, 10));

/** "2026-11-22" → "Saturday" (शनिवार). */
export const messageWeekday = (date: string, locale: Locale) => WEEKDAY_NAMES[locale][new Date(`${date}T00:00:00Z`).getUTCDay()]!;
/** "2026-11-22" → "22 November" (22 नोव्हेंबर). */
export const messageDate = (date: string, locale: Locale) => `${dayNum(date)} ${monthName(date.slice(0, 7), locale)}`;
/** "2026-11-24" → "Monday, 24 November". */
export const messageDay = (date: string, locale: Locale) => `${messageWeekday(date, locale)}, ${messageDate(date, locale)}`;

/**
 * A holiday's dates with their preposition, to drop into the `holiday` template: one day → "on Saturday,
 * 22 November" / "शनिवार, 22 नोव्हेंबर रोजी" / "शनिवार, 22 नवंबर को"; a range → "from … to …" / "… ते …" / "… से … तक".
 */
export function messageDates(from: string, to: string, locale: Locale): string {
  if (from === to) return { en: `on ${messageDay(from, locale)}`, mr: `${messageDay(from, locale)} रोजी`, hi: `${messageDay(from, locale)} को` }[locale];
  const a = messageDay(from, locale);
  const b = messageDay(to, locale);
  return { en: `from ${a} to ${b}`, mr: `${a} ते ${b}`, hi: `${a} से ${b} तक` }[locale];
}

const PERIOD: Record<Exclude<Locale, 'en'>, (h: number) => string> = {
  mr: (h) => (h < 12 ? 'सकाळी' : h < 17 ? 'दुपारी' : h < 20 ? 'सायं.' : 'रात्री'),
  hi: (h) => (h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात'),
};
const clock12 = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}`;
};
const hourOf = (hhmm: string) => Number(hhmm.slice(0, 2));

/** "17:00" → "5:00 pm" / "सायं. 5:00" / "शाम 5:00". */
export function messageTime(hhmm: string, locale: Locale): string {
  if (locale === 'en') return `${clock12(hhmm)} ${hourOf(hhmm) < 12 ? 'am' : 'pm'}`;
  return `${PERIOD[locale](hourOf(hhmm))} ${clock12(hhmm)}`;
}

/** "16:00"–"17:30" → "4:00–5:30 pm" (same half of the day) / "दुपारी 4:00–5:30"; else both times in full. */
export function messageTimeRange(start: string, end: string, locale: Locale): string {
  if (locale === 'en') {
    const same = hourOf(start) < 12 === hourOf(end) < 12;
    return same ? `${clock12(start)}–${messageTime(end, locale)}` : `${messageTime(start, locale)}–${messageTime(end, locale)}`;
  }
  const p = PERIOD[locale];
  return p(hourOf(start)) === p(hourOf(end)) ? `${messageTime(start, locale)}–${clock12(end)}` : `${messageTime(start, locale)}–${messageTime(end, locale)}`;
}

/** "all batches" (सर्व बॅच / सभी बैच) when every batch is included, else their names. */
export function messageBatches(names: string[], all: boolean, locale: Locale): string {
  return all ? { en: 'all batches', mr: 'सर्व बॅच', hi: 'सभी बैच' }[locale] : joinList(names, locale);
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
    holiday: 'Namaste! No tuition {dates} ({batches}).\nClasses continue as usual from {resume}.\n— {class}',
    classMoved: "Namaste! {day}'s {batch} class ({date}) will be at {time} instead of {oldTime}.\n— {class}",
    classCancelled: "Namaste! {day}'s {batch} class ({date}) is cancelled. See you at the next class.\n— {class}",
    classExtra: "Namaste! There's an extra {batch} class on {day}, {date} at {time}.\n— {class}",
    absent: 'Namaste, {student} was absent from {batch} on {day}, {date}. Hope all is well.\n— {class}',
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
    holiday: 'नमस्कार! {dates} शिकवणी बंद राहील ({batches}).\n{resume} पासून तास नेहमीप्रमाणे सुरू राहतील.\n— {class}',
    classMoved: 'नमस्कार! {day}, {date} रोजीचा {batch} चा तास {oldTime} ऐवजी {time} होईल.\n— {class}',
    classCancelled: 'नमस्कार! {day}, {date} रोजीचा {batch} चा तास रद्द झाला आहे. पुढच्या तासाला भेटू.\n— {class}',
    classExtra: 'नमस्कार! {day}, {date} रोजी {time} वाजता {batch} चा जादा तास आहे.\n— {class}',
    absent: 'नमस्कार, {student} {day}, {date} रोजी {batch} च्या तासाला गैरहजर होते. सर्व ठीक असेल अशी आशा.\n— {class}',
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
    holiday: 'नमस्ते! {dates} ट्यूशन बंद रहेगी ({batches}).\n{resume} से क्लास हमेशा की तरह चलेंगी.\n— {class}',
    classMoved: 'नमस्ते! {day}, {date} की {batch} क्लास {oldTime} की जगह {time} होगी.\n— {class}',
    classCancelled: 'नमस्ते! {day}, {date} की {batch} क्लास रद्द है. अगली क्लास में मिलते हैं.\n— {class}',
    classExtra: 'नमस्ते! {day}, {date} को {time} बजे {batch} की अतिरिक्त क्लास है.\n— {class}',
    absent: 'नमस्ते, {student} {day}, {date} को {batch} की क्लास में ग़ैरहाज़िर थे. उम्मीद है सब ठीक है.\n— {class}',
  },
};

/**
 * Fills a template. Unknown placeholders are left as typed; a {link} or {resume} line goes when that value is missing
 * (tutor without a UPI ID; no class after a holiday within 60 days).
 */
export function renderTemplate(template: string, vars: MessageVars): string {
  const lines = template.split('\n').filter((l) => OPTIONAL_LINE_VARS.every((k) => vars[k] || !l.includes(`{${k}}`)));
  const known = new RegExp(`\\{(${VAR_NAMES.join('|')})\\}`, 'g');
  return lines
    .join('\n')
    .replace(known, (_, k: keyof MessageVars) => vars[k] ?? '')
    .trim();
}

/** Renders a message in a language, with the tutor's own wording for that language when they saved one (G30). */
export function renderMessage(kind: MessageKind, locale: Locale, vars: MessageVars, overrides?: TutorTemplates): string {
  const own = isEditable(kind) ? overrides?.[locale]?.[kind] : undefined;
  return renderTemplate(own ?? DEFAULT_TEMPLATES[locale][kind], vars);
}

/** The language for messages that aren't to one parent with their own language (spec 005). */
export const messageLocaleOf = (tutor: Pick<Tutor, 'locale' | 'messageLocale'>): Locale => tutor.messageLocale ?? tutor.locale;

/** G30: the messages a tutor can reword, in the order shown. */
export const EDITABLE_TEMPLATES: readonly EditableTemplate[] = ['feeDue', 'feeFollowUp', 'feeFinal', 'receipt', 'holiday', 'absent'];
const isEditable = (k: MessageKind): k is EditableTemplate => (EDITABLE_TEMPLATES as readonly string[]).includes(k);

/** The words Gurukool fills in for a message: the placeholders of its default (English) text, in order. */
export function templatePlaceholders(kind: EditableTemplate): string[] {
  return [...new Set([...DEFAULT_TEMPLATES.en[kind].matchAll(/\{(\w+)\}/g)].map((m) => m[1]!))];
}

export const TEMPLATE_MAX = 600;
const NEEDS_LINK: readonly EditableTemplate[] = ['feeDue', 'feeFollowUp', 'feeFinal'];

/** G30's live check: empty, unknown placeholders, a fee message without {link}, too long. */
export function checkTemplate(kind: EditableTemplate, text: string): { empty: boolean; unknown: string[]; missingLink: boolean; tooLong: boolean; ok: boolean } {
  const allowed = new Set(templatePlaceholders(kind));
  const unknown = [...new Set([...text.matchAll(/\{([^{}\s]*)\}/g)].map((m) => m[1]!).filter((w) => !allowed.has(w)))].map((w) => `{${w}}`);
  const empty = !text.trim();
  const missingLink = NEEDS_LINK.includes(kind) && !text.includes('{link}');
  const tooLong = text.length > TEMPLATE_MAX;
  return { empty, unknown, missingLink, tooLong, ok: !empty && !unknown.length && !missingLink && !tooLong };
}

/** Sample values for G30's preview (in the template's language). */
export function sampleVars(locale: Locale, className: string): MessageVars {
  return {
    class: className,
    student: 'Aarav Deshmukh',
    amount: '₹1,200',
    month: monthName('2026-11', locale),
    link: 'https://pay.anveshlabs.com/f/sample',
    dates: messageDates('2026-11-21', '2026-11-21', locale),
    batches: messageBatches([], true, locale),
    resume: messageDay('2026-11-23', locale),
    batch: 'Evening Maths',
    day: messageWeekday('2026-11-18', locale),
    date: messageDate('2026-11-18', locale),
  };
}

/** How the due day reads inside a message: "5th" in English, "5" in Marathi/Hindi (the template adds तारखेला/तारीख़). */
export function dueDayLabel(day: number, locale: Locale): string {
  if (locale !== 'en') return String(day);
  const suffix = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th';
  return `${day}${suffix}`;
}
