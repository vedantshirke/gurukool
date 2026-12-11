# 002 — Fees
Status: In progress · Screens: G08–G15 · Depends on: 001

## Goal
A tutor opens Gurukool and sees, for this month, how much has come in, who still owes, and who says they've paid.
From there they confirm a parent's "I've paid", send every pending parent a WhatsApp reminder with a UPI pay link
from their own WhatsApp (one tap each), record cash, send or share a receipt, and read a monthly report. This is
the core loop the product exists for: fees arrive sooner with less awkward chasing.

## Out of scope
- Automatic sending (Pro, spec 104) — every send here is the free flow: opens the tutor's WhatsApp.
- The parent pay page that the link opens (spec 102) and receipt PDFs (spec 101). Links point at
  `https://pay.anveshlabs.com/...` already; they won't resolve until 102.
- Editing message templates (spec 005, G30) — this spec ships the default templates.
- Student detail (G19, spec 003). Until then a pending row opens G11 (record payment).
- Plan gates (spec 006): the Excel export of the report and unbranded receipts are Pro; here nothing is gated, the
  in-app report (G13) is for everyone and receipts always carry "Made with Gurukool".
- Real notifications / push (spec 106). G14 is an in-app feed.

## User stories
- As a tutor, I want to see this month's collection at a glance, so that I know where I stand without a register.
- As a tutor, I want parents who tapped "I've paid" listed first, so that I confirm money that actually arrived.
- As a tutor, I want to send every pending parent a polite reminder with a pay link in a few taps, from my own
  number, so that parents trust it and pay directly to my UPI ID.
- As a tutor, I want to record cash or part payments, so that the dues stay right when parents pay in person.
- As a tutor, I want a receipt I can send on WhatsApp, so that parents have proof without me writing one.
- As a tutor, I want a monthly report, so that I can see which batch pays late and how parents pay.

## Screens
Month names, dates and amounts are formatted at the edge: `formatRupees()` (shared) for paise, `formatPeriod()` /
`formatDay()` (`lib/dates.ts`) for `YYYY-MM` / `YYYY-MM-DD` using `common.months.*`.

### G08 — Home (`/(tabs)/home`)
Top→bottom: header (class name small, "{{month}} fees" large; bell icon button → G14 with an accent dot when there
are unread notifications) · **collected card** (ink, radius 24: overline "Collected this month", collected amount,
"of ₹X · N parents yet to pay" or "everyone has paid", progress bar = collected ÷ expected, link "View monthly
report →" → G13) · **WhatsApp button** "Send reminders to N parents" → G10 (hidden when the reminder queue is empty)
· sections, each a list of Fee rows (Avatar, name, "Class · batch" or, for an earlier month, "{{month}} fee",
amount, status chip):
1. **Needs your OK · n** — `claimed` dues (any month). Row → G09.
2. **Overdue · n** — `due`/`partial` dues past their due date (any month), most late first; meta adds "n days late".
3. **Due on {{date}} · n** — this month's `due`/`partial` dues not yet late. Row → G11.
4. **Paid · n** — this month's `paid` dues, newest first. Row → G12 for its latest payment.
Sections with no rows are hidden. Overdue and Paid show 3 rows and a "See all" toggle ("Show less").
Pull to refresh refetches. `partial` rows show the amount still due.
- **Loading:** skeleton card + 3 grey rows. **Error:** "Couldn't load fees" + Try again. **Offline:** n/a (mock).
- **Empty — no students (G15):** see below. **No dues yet for this month** (students but none joined by now):
  collected card shows ₹0 and the `noDues` line instead of sections.

### G15 — Home, first day (same route; shown when the tutor has no students)
Header "Welcome, {{first name}}" · card "Let's get {{month}}'s fees in", body, three steps with done/now/todo states
(Create a batch = done when a batch exists; Add your students = now; Send the first reminders = todo) and **Add
students** → `/student/new?batchId=<first batch>` (spec 003) · empty illustration block ("No fees yet").

### G09 — Confirm payment (`/confirm-payment/[dueId]`, form sheet)
"Parent says paid" chip · title "{{name}}'s parent says they've paid" · card on ivory: "₹1,200 · November fee",
"Marked paid on {{date}}", and "UPI reference ending 4821" when given · info note · **Yes, I received it**
(primary) · **Not received yet** (secondary).
- Yes → `fees.confirmClaim` → close the sheet → toast "Payment confirmed. Receipt ready." with **View receipt**
  action → G12. No → `fees.rejectClaim` → close → toast "Okay — it stays due…" (the due returns to `due`, or `partial` if part was
  paid before). The parent is never told.
- If the due is no longer `claimed` (handled elsewhere): show `confirm.gone` and a Close button.
- **Loading:** button spinners; buttons disabled while either runs. **Error:** `common.errorGeneric` above buttons.

### G10 — Send reminders (`/reminders`)
Top bar · intro ("7 parents haven't paid…") · **message preview** card: the WhatsApp bubble for the *current*
parent, in that parent's language (`student.parentLocale ?? tutor.locale`), with the pay link · **queue**: one row per
parent from `reminderQueue()` with name, "parent · total" (plus the months when more than one) and state Sent ✓ / Next (accent border) / Waiting ·
footer: **Send to {{name}}'s parent · n of N** (WhatsApp button; n is the parent's place in today's list, so Skip moves it
on) and "Skip {{name}} for now".
- Send → `services/share.openWhatsApp(phone, text)` (a `https://wa.me/91…?text=` link; works without the app on a
  web browser) → `reminders.log({ dueId, kind, channel: 'whatsapp_manual' })` for each due in the message → advance to the next unsent.
  The log is written when WhatsApp opens — we can't know if the tutor pressed Send there (noted in tasks).
- Skip → moves that parent to the end of the queue for this visit only.
- Dues already reminded **today** start as Sent. Done state when all are sent: "All N reminders sent" + Back to Home.
- **No UPI ID** on the tutor: note "Add your UPI ID first…" + button → `/settings/profile` (spec 005); sending is
  still allowed but the message has no pay link (template without the link line).
- **Empty:** "Nobody to remind". **Error** opening WhatsApp: `reminders.whatsappMissing` toast.

### G11 — Record a payment (`/record-payment/[dueId]`, form sheet)
Title "Record payment for {{name}}" · "{{month}} fee · ₹X due" · "How was it paid?" pills Cash / UPI (outside the
link) / Bank transfer (default Cash) · two fields: Amount received (₹, prefilled with the amount still due) and
Date (SelectField → native date picker, default today IST, no future dates) · hint "Paid less?…" · toggle **Send
receipt on WhatsApp** (default on) "To {{parent}}, {{phone}}" · **Save payment**.
- Validation: amount `parseRupees` > 0 and ≤ still due (else `record.tooMuch`).
- Save → `fees.recordPayment` → close → if the toggle is on, open WhatsApp with the receipt message → toast
  "Payment saved.". A part payment leaves the due `partial` (Home shows what is still due).

### G12 — Receipt (`/receipt/[paymentId]`)
Top bar · receipt card: class name, town · phone; Paid chip (or "Part paid" with "Still due ₹X"); "Receipt No.
GK-2026-1001"; rows Student, Batch, For (month), Paid on, Method, Reference (UPI last 4 when known); divider;
"Amount received" + amount (amount type); footer line "Made with Gurukool · anveshlabs.com" (Pro removes it in 006) ·
success note if it was just sent · footer: **Share** (secondary, system share sheet with the receipt message) and
**Resend on WhatsApp** (WhatsApp button).
- **Not found:** `receipt.notFound`.

### G13 — Monthly report (`/report?period=YYYY-MM`, default this month)
Top bar "{{month}} report" · 2×2 stat cards: Collected (₹, "% of ₹total"), Pending (₹, "n students", danger),
Paid on time (count, "by the due date"), Avg. delay ("n days" or "—", "after the due date") · **By batch** card:
per batch name, "₹collected / ₹expected" and a bar · **How parents paid** card: one row per method with count.
All numbers from `monthlyReport()`. **Empty:** "No fees for {{month}}." Export (Pro) arrives in 006.

### G14 — Notifications (`/notifications`)
Top bar · grouped Today / Yesterday / date · rows: tinted icon tile, title, sub, time, unread dot ·
kinds: `claim` (→ G09), `payment` (→ G12). Unread rows are highlighted with a dot; leaving the screen marks all read
(`notifications.markAllRead`), so the bell's dot is gone when the tutor is back on Home.
**Empty:** `notifications.empty`.

## Data & contracts
New in `packages/shared/src/contracts`:
- `ReminderLog { id, dueId, kind: ReminderKind, channel: 'whatsapp_manual' | 'whatsapp_auto', sentAt }`
- `AppNotification { id, kind: 'claim' | 'payment', createdAt, readAt?, dueId, paymentId? }`
- `Payment` gains `utrLast4?` (copied from the claim on confirm).

Repository changes (`repositories/types.ts`):
```ts
fees.outstanding(): Promise<Due[]>            // every due / partial / claimed due, any month up to the current one
fees.due(id): Promise<Due | null>
fees.payment(id): Promise<Payment | null>
fees.payments(period): Promise<Payment[]>     // payments against that month's dues
fees.paymentsForDue(dueId): Promise<Payment[]>
reminders.log(input: Omit<ReminderLog, 'id' | 'sentAt'>): Promise<ReminderLog>
reminders.sentOn(date: IsoDate): Promise<ReminderLog[]>   // IST day
notifications.list(): Promise<AppNotification[]>   // newest first
notifications.markAllRead(): Promise<void>
```
The mock adds a `claim` notification whenever a due becomes `claimed` (debug "Seed overdue fees") and a `payment`
notification on `confirmClaim` / `recordPayment`; the seed has none.

Query keys (`lib/queryKeys.ts`): `['dues', period]`, `['outstanding']`, `['payment', id]`, `['payments', period]`,
`['reminders', date]`, `['notifications']`, plus `['students']`. Every fee mutation invalidates `dues`,
`outstanding`, `payments`, `notifications`.

## Business rules (packages/shared/src/rules)
- `homeBuckets(dues, today)` → `{ needsOk, overdue, upcoming, paid }` as in G08 (sorting included).
- `feeSummary(currentMonthDues)` → `{ expected, collected, unpaidCount }`; waived dues are left out of expected;
  collected counts `amountPaid` (so part payments count). ₹18,500 of ₹26,000 → 71%.
- `reminderQueue(outstanding, today, remindedToday)` → **one entry per student** with all their dues that are
  `due`/`partial` with due date ≤ today (never `claimed`/`paid`/`waived`), oldest first, the total still due and the
  template of the oldest; most late first; flagged sent when every one of its dues was reminded today. A parent with
  two unpaid months gets **one message**: "₹2,400 for October and November" (`monthList`) with one pay link for both
  (`payLink([ids])`; spec 102 pays the total).
- `manualReminderKind(due, today, settings)` → `feeDue` on the due day, `feeFinal` from 10 days late when the final
  reminder is switched on in G29 (spec 005; off by default), else `feeFollowUp`.
- `renderMessage(kind, locale, vars)` with default templates (en/mr/hi) for `feeDue`, `feeFollowUp`, `feeFinal`,
  `receipt`; `{class} {student} {amount} {month} {link}` placeholders; the link line is dropped when there's no link.
- `waLink('+919822041410', text)` → `https://wa.me/919822041410?text=<encoded>`.
- `payLink(dueIds)` → `https://pay.anveshlabs.com/f/<id>[.<id>…]`; `receiptLink(paymentId)` → `…/r/<paymentId>`
  (opaque tokens replace ids in spec 102).
- `monthlyReport({ dues, payments, students, batches })` → collected, expected, pending, pendingCount, paidOnTime
  (paid in full on or before the due date), avgDelayDays (paid-late dues, rounded), byBatch, byMethod.

## Analytics events
Reserved for spec 106: `home_viewed`, `claim_confirmed`, `claim_rejected`, `reminder_opened { kind }`,
`payment_recorded { method, partial }`, `receipt_shared { via }`, `report_viewed`.

## Acceptance criteria
- AC-002.1 Given the seed after "Seed overdue fees", when Home opens, then the card shows collected of expected for
  this month and the parents-yet-to-pay count, and the sections show the claimed due under Needs your OK, last
  month's unpaid dues under Overdue (most late first), this month's pending under Due on…, and the paid one under Paid.
- AC-002.2 Given a tutor with no students, then Home shows the first-day checklist with Create a batch done and
  Add students opening the add-student route with the first batch.
- AC-002.3 Given a claimed due, when the tutor taps Yes, then the due is paid, a payment with a receipt number and
  the parent's UPI last 4 exists, a `payment` notification is added, and the row moves to Paid; when they tap Not
  received yet, the due returns to `due` and nothing is sent to the parent.
- AC-002.4 Given pending parents, when the tutor sends from G10, then WhatsApp opens with `https://wa.me/91<number>`
  and the parent's-language message containing the amount, month, class name and pay link; a reminder is logged; the
  queue advances; reopening G10 the same day shows them as Sent; claimed or paid dues are never in the queue.
- AC-002.5 Given G11, when the amount is empty, zero or more than still due, then an error shows; a valid amount less
  than due leaves the due `partial` with the rest still due; a full amount makes it `paid`; with the toggle on,
  WhatsApp opens with the receipt message.
- AC-002.6 Given a payment, G12 shows its receipt number, student, batch, month, date, method and amount; Share opens
  the system share sheet; Resend opens WhatsApp with the receipt message and link.
- AC-002.7 Given the seed, G13 shows numbers equal to `monthlyReport()` for that month (Vitest covers the rule:
  on-time, average delay, by batch, by method, waived excluded).
- AC-002.8 Given new claims or payments, the bell shows an unread dot; G14 lists them newest first, grouped by day, new
  ones highlighted; coming back from it clears the dot; tapping a claim opens G09, a payment opens G12.
- AC-002.9 All fee screens: tokens only, every pressable labelled, 48-pt targets, amounts tabular, Marathi and Hindi
  complete, no clipping at 1.3× (manual, recorded in tasks.md; device checks may be deferred as in 001).

## Copy
Source of truth is `apps/mobile/src/i18n/locales/*.json`; this table is generated
(`node scripts/copy-table.mjs --write specs/002-fees/spec.md fees common.months common.method common.seeAll common.showLess common.today common.yesterday common.share common.date`).
Messages to **parents** are not app copy: they are the default templates in `packages/shared/src/rules/messages.ts`.

<!-- copy-table:start -->
| key | en | mr | hi |
|---|---|---|---|
| `common.months.m01` | January | जानेवारी | जनवरी |
| `common.months.m02` | February | फेब्रुवारी | फ़रवरी |
| `common.months.m03` | March | मार्च | मार्च |
| `common.months.m04` | April | एप्रिल | अप्रैल |
| `common.months.m05` | May | मे | मई |
| `common.months.m06` | June | जून | जून |
| `common.months.m07` | July | जुलै | जुलाई |
| `common.months.m08` | August | ऑगस्ट | अगस्त |
| `common.months.m09` | September | सप्टेंबर | सितंबर |
| `common.months.m10` | October | ऑक्टोबर | अक्टूबर |
| `common.months.m11` | November | नोव्हेंबर | नवंबर |
| `common.months.m12` | December | डिसेंबर | दिसंबर |
| `common.seeAll` | See all | सर्व पहा | सब देखें |
| `common.showLess` | Show less | कमी दाखवा | कम दिखाएँ |
| `common.today` | Today | आज | आज |
| `common.yesterday` | Yesterday | काल | कल |
| `common.share` | Share | शेअर करा | शेयर करें |
| `common.date` | Date | तारीख | तारीख |
| `common.method.upi` | UPI | UPI | UPI |
| `common.method.cash` | Cash | रोख | नकद |
| `common.method.bank` | Bank transfer | बँक ट्रान्सफर | बैंक ट्रांसफ़र |
| `common.method.gateway` | Online | ऑनलाइन | ऑनलाइन |
| `fees.home.title` | {{month}} fees | {{month}} फी | {{month}} की फ़ीस |
| `fees.home.collected` | Collected this month | या महिन्यात जमा | इस महीने जमा |
| `fees.home.ofTotal` | of {{total}} · {{count}} parents yet to pay | {{total}} पैकी · {{count}} पालकांचे भरणे बाकी | {{total}} में से · {{count}} अभिभावकों का बाकी |
| `fees.home.ofTotal_one` | of {{total}} · 1 parent yet to pay | {{total}} पैकी · 1 पालकाचे भरणे बाकी | {{total}} में से · 1 अभिभावक का बाकी |
| `fees.home.allPaid` | of {{total}} · everyone has paid | {{total}} पैकी · सर्वांनी भरले | {{total}} में से · सबने भर दिया |
| `fees.home.report` | View monthly report | मासिक अहवाल पहा | मासिक रिपोर्ट देखें |
| `fees.home.sendReminders` | Send reminders to {{count}} parents | {{count}} पालकांना आठवण पाठवा | {{count}} अभिभावकों को रिमाइंडर भेजें |
| `fees.home.sendReminders_one` | Send reminder to 1 parent | 1 पालकाला आठवण पाठवा | 1 अभिभावक को रिमाइंडर भेजें |
| `fees.home.notifications` | Notifications | सूचना | सूचनाएँ |
| `fees.home.unread` | {{count}} unread | {{count}} न वाचलेल्या | {{count}} बिना पढ़ी |
| `fees.home.needsOk` | Needs your OK · {{count}} | तुमची खात्री हवी · {{count}} | आपकी पुष्टि चाहिए · {{count}} |
| `fees.home.overdue` | Overdue · {{count}} | थकीत · {{count}} | बकाया · {{count}} |
| `fees.home.due` | Due on {{date}} · {{count}} | {{date}}ला देय · {{count}} | {{date}} को देय · {{count}} |
| `fees.home.paid` | Paid · {{count}} | भरले · {{count}} | जमा · {{count}} |
| `fees.home.earlier` | {{month}} fee | {{month}} फी | {{month}} की फ़ीस |
| `fees.home.late` | {{days}} days late | {{days}} दिवस उशीर | {{days}} दिन देर |
| `fees.home.late_one` | 1 day late | 1 दिवस उशीर | 1 दिन देर |
| `fees.home.noDues` | No fees for {{month}} yet. They appear on the 1st for every active student. | {{month}}ची फी अजून नाही. प्रत्येक सक्रिय विद्यार्थ्याची फी 1 तारखेला दिसते. | {{month}} की फ़ीस अभी नहीं है. हर सक्रिय छात्र की फ़ीस 1 तारीख को दिखती है. |
| `fees.home.firstDay.title` | Welcome, {{name}} | स्वागत आहे, {{name}} | स्वागत है, {{name}} |
| `fees.home.firstDay.card` | Let's get {{month}}'s fees in | {{month}}ची फी गोळा करूया | {{month}} की फ़ीस इकट्ठा करें |
| `fees.home.firstDay.cardBody` | Three steps and Gurukool will do the asking for you. | तीन पायऱ्या, आणि मग आठवण करून देण्याचे काम Gurukool करेल. | तीन कदम, और फिर याद दिलाने का काम Gurukool करेगा. |
| `fees.home.firstDay.stepBatch` | Create a batch | बॅच तयार करा | बैच बनाएँ |
| `fees.home.firstDay.stepStudents` | Add your students | विद्यार्थी जोडा | छात्र जोड़ें |
| `fees.home.firstDay.stepRemind` | Send the first reminders | पहिली आठवण पाठवा | पहले रिमाइंडर भेजें |
| `fees.home.firstDay.cta` | Add students | विद्यार्थी जोडा | छात्र जोड़ें |
| `fees.home.firstDay.emptyTitle` | No fees yet | अजून फी नाही | अभी कोई फ़ीस नहीं |
| `fees.home.firstDay.emptyBody` | Once students are added, this month's dues show up here. | विद्यार्थी जोडल्यावर या महिन्याची फी इथे दिसेल. | छात्र जोड़ने के बाद इस महीने की फ़ीस यहाँ दिखेगी. |
| `fees.home.errorTitle` | Couldn't load fees | फी लोड झाली नाही | फ़ीस लोड नहीं हुई |
| `fees.home.retry` | Try again | पुन्हा प्रयत्न करा | फिर कोशिश करें |
| `fees.home.rowA11y` | {{name}}, {{status}}, {{amount}} | {{name}}, {{status}}, {{amount}} | {{name}}, {{status}}, {{amount}} |
| `fees.confirm.title` | {{name}}'s parent says they've paid | {{name}} च्या पालकांनी भरले असे सांगितले | {{name}} के अभिभावक कहते हैं भुगतान हो गया |
| `fees.confirm.feeFor` | {{amount}} · {{month}} fee | {{amount}} · {{month}} फी | {{amount}} · {{month}} की फ़ीस |
| `fees.confirm.markedAt` | Marked paid on {{date}} | {{date}} रोजी भरले म्हणून सांगितले | {{date}} को भुगतान बताया |
| `fees.confirm.utr` | UPI reference ending {{last4}} | UPI संदर्भाचे शेवटचे अंक {{last4}} | UPI रेफ़रेंस के आख़िरी अंक {{last4}} |
| `fees.confirm.check` | Check your UPI app or bank for {{amount}} before confirming. A receipt goes to the parent on WhatsApp. | खात्री करण्यापूर्वी तुमच्या UPI ॲप किंवा बँकेत {{amount}} आले का ते पहा. पालकांना WhatsApp वर पावती जाईल. | पुष्टि से पहले अपने UPI ऐप या बैंक में {{amount}} देख लें. अभिभावक को WhatsApp पर रसीद जाएगी. |
| `fees.confirm.yes` | Yes, I received it | हो, मला मिळाले | हाँ, मिल गया |
| `fees.confirm.no` | Not received yet | अजून मिळाले नाही | अभी नहीं मिला |
| `fees.confirm.confirmed` | Payment confirmed. Receipt ready. | पेमेंट नोंदवले. पावती तयार. | भुगतान दर्ज हुआ. रसीद तैयार. |
| `fees.confirm.rejected` | Okay — it stays due. The parent isn't told. | ठीक आहे — फी देय राहील. पालकांना कळवले जात नाही. | ठीक है — फ़ीस देय रहेगी. अभिभावक को नहीं बताया जाता. |
| `fees.confirm.gone` | This payment was already handled. | हे पेमेंट आधीच नोंदवले आहे. | यह भुगतान पहले ही दर्ज हो चुका है. |
| `fees.confirm.viewReceipt` | View receipt | पावती पहा | रसीद देखें |
| `fees.reminders.title` | Send reminders | आठवण पाठवा | रिमाइंडर भेजें |
| `fees.reminders.intro` | {{count}} parents haven't paid. Each message opens in your WhatsApp, so it comes from your own number. Just tap send. | {{count}} पालकांनी भरले नाही. प्रत्येक मेसेज तुमच्या WhatsApp मध्ये उघडतो, म्हणजे तो तुमच्याच नंबरवरून जातो. फक्त पाठवा दाबा. | {{count}} अभिभावकों ने भुगतान नहीं किया. हर मैसेज आपके WhatsApp में खुलता है, यानी आपके अपने नंबर से जाता है. बस भेजें दबाएँ. |
| `fees.reminders.intro_one` | 1 parent hasn't paid. The message opens in your WhatsApp, so it comes from your own number. Just tap send. | 1 पालकाने भरले नाही. मेसेज तुमच्या WhatsApp मध्ये उघडतो, म्हणजे तो तुमच्याच नंबरवरून जातो. फक्त पाठवा दाबा. | 1 अभिभावक ने भुगतान नहीं किया. मैसेज आपके WhatsApp में खुलता है, यानी आपके अपने नंबर से जाता है. बस भेजें दबाएँ. |
| `fees.reminders.preview` | Message preview | मेसेज कसा दिसेल | मैसेज ऐसा दिखेगा |
| `fees.reminders.queue` | Queue · {{sent}} of {{total}} sent | यादी · {{total}} पैकी {{sent}} पाठवले | सूची · {{total}} में से {{sent}} भेजे |
| `fees.reminders.sent` | Sent | पाठवले | भेजा |
| `fees.reminders.next` | Next | पुढचा | अगला |
| `fees.reminders.waiting` | Waiting | बाकी | बाकी |
| `fees.reminders.sendTo` | Send to {{name}}'s parent · {{n}} of {{total}} | {{name}} च्या पालकांना पाठवा · {{total}} पैकी {{n}} | {{name}} के अभिभावक को भेजें · {{total}} में से {{n}} |
| `fees.reminders.skip` | Skip {{name}} for now | {{name}} आत्ता वगळा | {{name}} को अभी छोड़ें |
| `fees.reminders.done` | All {{count}} reminders sent | सर्व {{count}} आठवणी पाठवल्या | सभी {{count}} रिमाइंडर भेज दिए |
| `fees.reminders.doneBody` | We'll show you who pays. Parents who tap "I've paid" appear under Needs your OK. | कोणी भरले ते आम्ही दाखवू. "मी भरले" दाबणारे पालक 'तुमची खात्री हवी' मध्ये दिसतील. | कौन भुगतान करता है, हम दिखाएँगे. "मैंने भुगतान किया" दबाने वाले अभिभावक 'आपकी पुष्टि चाहिए' में दिखेंगे. |
| `fees.reminders.backHome` | Back to Home | होमवर जा | होम पर जाएँ |
| `fees.reminders.noneTitle` | Nobody to remind | आठवण करण्यासाठी कोणी नाही | याद दिलाने के लिए कोई नहीं |
| `fees.reminders.noneBody` | Every parent has paid or told you they've paid. | सर्व पालकांनी भरले आहे किंवा भरल्याचे सांगितले आहे. | सभी अभिभावकों ने भुगतान कर दिया है या बता दिया है. |
| `fees.reminders.noUpi` | Add your UPI ID first, so the message carries a pay link. | आधी तुमचा UPI ID टाका, म्हणजे मेसेजमध्ये पेमेंट लिंक जाईल. | पहले अपना UPI ID डालें, ताकि मैसेज में पेमेंट लिंक जाए. |
| `fees.reminders.addUpi` | Add UPI ID | UPI ID टाका | UPI ID डालें |
| `fees.reminders.whatsappMissing` | WhatsApp isn't installed on this phone. | या फोनवर WhatsApp नाही. | इस फ़ोन पर WhatsApp नहीं है. |
| `fees.reminders.parentA11y` | {{name}}, {{parent}}, {{amount}}, {{state}} | {{name}}, {{parent}}, {{amount}}, {{state}} | {{name}}, {{parent}}, {{amount}}, {{state}} |
| `fees.record.title` | Record payment for {{name}} | {{name}} चे पेमेंट नोंदवा | {{name}} का भुगतान दर्ज करें |
| `fees.record.sub` | {{month}} fee · {{amount}} due | {{month}} फी · {{amount}} देय | {{month}} की फ़ीस · {{amount}} देय |
| `fees.record.how` | How was it paid? | कसे भरले? | कैसे भुगतान हुआ? |
| `fees.record.amount` | Amount received | मिळालेली रक्कम | मिली रक़म |
| `fees.record.partialHint` | Paid less? Enter the amount — the rest stays due. | कमी भरले? रक्कम टाका — उरलेली देय राहील. | कम मिला? रक़म डालें — बाकी देय रहेगी. |
| `fees.record.tooMuch` | That's more than the {{amount}} due. | हे {{amount}} देयापेक्षा जास्त आहे. | यह {{amount}} देय से ज़्यादा है. |
| `fees.record.invalid` | Enter the amount in rupees. | रक्कम रुपयांत टाका. | रक़म रुपयों में डालें. |
| `fees.record.sendReceipt` | Send receipt on WhatsApp | WhatsApp वर पावती पाठवा | WhatsApp पर रसीद भेजें |
| `fees.record.sendReceiptTo` | To {{parent}}, {{phone}} | {{parent}} यांना, {{phone}} | {{parent}} को, {{phone}} |
| `fees.record.save` | Save payment | पेमेंट नोंदवा | भुगतान दर्ज करें |
| `fees.record.saved` | Payment saved. | पेमेंट नोंदवले. | भुगतान दर्ज हुआ. |
| `fees.receipt.title` | Receipt | पावती | रसीद |
| `fees.receipt.no` | Receipt No. {{no}} | पावती क्र. {{no}} | रसीद नं. {{no}} |
| `fees.receipt.student` | Student | विद्यार्थी | छात्र |
| `fees.receipt.batch` | Batch | बॅच | बैच |
| `fees.receipt.for` | For | कशासाठी | किसके लिए |
| `fees.receipt.paidOn` | Paid on | भरल्याची तारीख | भुगतान की तारीख |
| `fees.receipt.method` | Method | पद्धत | तरीका |
| `fees.receipt.reference` | Reference | संदर्भ | रेफ़रेंस |
| `fees.receipt.received` | Amount received | मिळालेली रक्कम | मिली रक़म |
| `fees.receipt.balance` | Still due | अजून देय | अभी देय |
| `fees.receipt.madeWith` | Made with Gurukool · anveshlabs.com | Gurukool ने बनवले · anveshlabs.com | Gurukool से बना · anveshlabs.com |
| `fees.receipt.share` | Share | शेअर करा | शेयर करें |
| `fees.receipt.resend` | Resend on WhatsApp | WhatsApp वर पुन्हा पाठवा | WhatsApp पर फिर भेजें |
| `fees.receipt.notFound` | This receipt doesn't exist any more. | ही पावती आता उपलब्ध नाही. | यह रसीद अब उपलब्ध नहीं है. |
| `fees.report.title` | {{month}} report | {{month}} अहवाल | {{month}} रिपोर्ट |
| `fees.report.collected` | Collected | जमा | जमा |
| `fees.report.collectedSub` | {{pct}}% of {{total}} | {{total}} पैकी {{pct}}% | {{total}} का {{pct}}% |
| `fees.report.pending` | Pending | बाकी | बाकी |
| `fees.report.pendingSub` | {{count}} students | {{count}} विद्यार्थी | {{count}} छात्र |
| `fees.report.pendingSub_one` | 1 student | 1 विद्यार्थी | 1 छात्र |
| `fees.report.onTime` | Paid on time | वेळेवर भरले | समय पर भुगतान |
| `fees.report.onTimeSub` | by the due date | देय तारखेपर्यंत | देय तारीख तक |
| `fees.report.delay` | Avg. delay | सरासरी उशीर | औसत देरी |
| `fees.report.delayValue` | {{days}} days | {{days}} दिवस | {{days}} दिन |
| `fees.report.delayValue_one` | 1 day | 1 दिवस | 1 दिन |
| `fees.report.delaySub` | after the due date | देय तारखेनंतर | देय तारीख के बाद |
| `fees.report.delayNone` | — | — | — |
| `fees.report.byBatch` | By batch | बॅचनुसार | बैच के हिसाब से |
| `fees.report.howPaid` | How parents paid | पालकांनी कसे भरले | अभिभावकों ने कैसे भुगतान किया |
| `fees.report.empty` | No fees for {{month}}. | {{month}}ची फी नाही. | {{month}} की कोई फ़ीस नहीं. |
| `fees.notifications.title` | Notifications | सूचना | सूचनाएँ |
| `fees.notifications.empty` | Nothing new. Payments and claims will show up here. | काही नवीन नाही. पेमेंट आणि 'भरले' संदेश इथे दिसतील. | कुछ नया नहीं. भुगतान और 'भुगतान किया' संदेश यहाँ दिखेंगे. |
| `fees.notifications.claim` | {{name}}'s parent says they've paid {{amount}} | {{name}} च्या पालकांनी {{amount}} भरले असे सांगितले | {{name}} के अभिभावक कहते हैं {{amount}} भुगतान किया |
| `fees.notifications.claimSub` | Tap to check and confirm | तपासून खात्री करा | जाँचें और पुष्टि करें |
| `fees.notifications.payment` | {{name}}'s fee received · {{amount}} | {{name}} ची फी मिळाली · {{amount}} | {{name}} की फ़ीस मिली · {{amount}} |
| `fees.notifications.paymentSub` | Receipt ready to send | पावती पाठवण्यासाठी तयार | रसीद भेजने के लिए तैयार |
| `fees.notifications.remindersReady` | Reminders for {{count}} parents are ready | {{count}} पालकांसाठी आठवणी तयार | {{count}} अभिभावकों के रिमाइंडर तैयार |
| `fees.notifications.remindersReadySub` | {{month}} fees | {{month}} फी | {{month}} की फ़ीस |
<!-- copy-table:end -->
