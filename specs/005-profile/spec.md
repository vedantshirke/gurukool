# 005 — Profile and settings
Status: In progress · Screens: G27–G32 · Depends on: 001

## Goal
The Profile tab is where a tutor fixes their details (name, class name, UPI ID), decides what parents are told,
rewords the messages in their own voice, picks languages, and finds help — and the app remembers the language they
chose across restarts.

## Out of scope
- Changing the sign-in mobile number (needs OTP on the new number — spec 100). G28 shows it read-only.
- Profile photo. The avatar stays the initials (no image picker in v1).
- Plans, the paywall and the 15-student limit (spec 006). G27 shows the plan line and links to the paywall route.
- Privacy policy and data export/delete (spec 107, DPDP). No "Privacy and data" row until then.
- Automatic sends that the reminder switches control (Pro, spec 104). On the free plan, Home and G10 list every
  unpaid fee whatever the switches say; G29 says so.
- Editing the welcome and class-change templates (the welcome has two variants; class changes have three). v1
  edits the six messages a tutor sends most: fee due, follow-up, final, receipt, holiday, absent.

## User stories
- As a tutor, I want to correct my class name or UPI ID, so that every message and pay link carries the right one.
- As a tutor, I want to choose which reminders go out, so that parents aren't chased more than I'd like.
- As a tutor, I want to reword the messages in my own words, so that parents hear me, not an app.
- As a tutor, I want the app in Marathi and my messages in Marathi, and the app to remember it.
- As a tutor, I want answers to common questions and a way to reach Gurukool, so that I'm never stuck.
- As a tutor, I want to log out on a shared phone.

## Screens

### G27 — Profile (`/(tabs)/profile`)
Header "Profile" · identity card: initials avatar, name, "Sunita's Classes · Baramati" (town optional), mobile
number, **Edit** (→ G28) · plan row: "Free plan · 7 of 15 students" (or "Pro · renews 12 Jan 2027") with
"See what Pro adds" (→ `/paywall`, built in 006) · rows (48+ pt, chevron), each with a value line:
- **Payments and UPI** — the UPI ID, or "Add your UPI ID to get paid" in the warning colour → G28.
- **Batches** — "3 batches" → G20.
- **Reminders** — "Fees, classes, holidays" → G29.
- **Message templates** — "What parents receive" → G30.
- **Language** — "English · messages in Marathi" (app language, then the default message language when it differs)
  → G31.
- **Help and support** → G32.
Then **Log out** (danger text button) → inline confirm "Log out of Gurukool on this phone? Your data stays safe." with
**Log out** / **Cancel** → signs out, clears cached data, back to G01. Footer line: "Gurukool 1.0.0".
- Loading: skeletons. Signed-out (shouldn't happen): back to G00.

### G28 — Edit profile (`/settings/profile`)
Initials avatar (no photo) · **Your name** · **Class name** (helper "Shown on every message and receipt.") · **Town**
(optional) · **Mobile number** read-only with helper "This is how you sign in. To change it, contact support." ·
**UPI ID for fees** (helper "Changing this updates all future pay links."; validated as name@bank; empty allowed —
then reminders go without a pay link) · **Address on receipts** (optional, up to 120 characters, multiline) · footer
**Save changes** (disabled until something changed) → toast "Profile saved" → back.
- Validation on save: name and class name required; UPI format "Enter a UPI ID like name@bank"; inline errors.
- Leaving with unsaved changes: no prompt (sheet-free screen; the back gesture discards) — a toast would be noise.

### G29 — Reminder settings (`/settings/reminders`)
Intro: "Choose what parents are told. Messages always carry your class name." · note (info): "On the free plan, Home
shows who to remind and you send each message from WhatsApp. With Pro, Gurukool sends these for you at the time
below." · sections with switches (the existing `ToggleRow`):
- **Fee reminders:** On the due day ("{{day}} of every month") · 5 days after the due date ("Only to parents who
  haven't paid") · Final reminder after 10 days ("A firmer note, still polite").
- **Classes:** Before each class ("1 hour before, to that batch's parents") · When you change a class ("Sent as soon
  as you save").
- **Holidays and leaves:** When you add a holiday ("To parents in the batches affected") · The evening before ("A
  short reminder at 7:00 pm").
- **Send time** row: "Reminders go out at 10:00 am" (time picker; 7:00 am–9:00 pm).
Every change saves immediately (optimistic; on failure the switch flips back and a toast says "Couldn't save. Try
again.").
- The final-reminder switch also chooses the wording of manual reminders 10+ days late: on → the final template,
  off → the follow-up template (so "off" really means "never the firm one").

### G30 — Message templates (`/settings/templates`, `/settings/templates/[kind]`)
List: intro "Words in {curly brackets} are filled in for each parent. Keep messages about the fee or class only." ·
language pills for the template language (default: the default message language) · one card per editable message:
title, the text (3 lines), "Sent on the due day" (when it's sent), and "Edited" chip when changed from the default.
Tap → editor:
- Title, "When it's sent" line, a multiline text field (min 6 lines, up to 600 characters, counter "412 / 600"),
  **placeholder chips** for that message ("{student}", "{amount}", …) — tapping one inserts it at the end,
  a **Preview** bubble filled with sample values (Aarav Deshmukh, ₹1,200, November, a sample link),
  footer **Save** (disabled while invalid or unchanged) and **Reset to default** (text button, only when edited).
- Validation (`checkTemplate`): not empty; no unknown placeholders ("{amont} isn't one of the words Gurukool fills
  in."); fee messages keep {link} ("Keep {link} so parents can pay."). Shown live under the field.
- Saved → toast "Template saved" → back; Reset → back to the default text (saved as no override).
- Overrides are per language: editing the Marathi fee-due message doesn't touch the English one.

### G31 — Language (`/settings/language`)
**App language** — radio rows English / मराठी (Marathi) / हिंदी (Hindi): switches the app at once and is saved on the
account (applied at every launch). **Messages to parents** — "Default language for messages" radio rows (same three)
with the note "Group messages (holidays, class changes) and parents without their own language use this. You can set
a language per parent on the student's page." Saved immediately; toast "Saved".

### G32 — Help (`/settings/help`)
Search field ("Search help") filtering the questions (title and answer) · **Common questions** — accordion rows
(one open at a time, 48+ pt): how parents pay; why confirm payments; changing a student's fee; cash payments;
a parent says they paid but it doesn't show; reminders not opening WhatsApp; is my students' data safe · no
matches: "No answers match. Message us instead." · card **Still stuck?** "Message us on WhatsApp. We reply within a
day." **Chat with support** (WhatsApp to the support number, text "Hi, I need help with Gurukool."). The support
number comes from `EXPO_PUBLIC_SUPPORT_WHATSAPP`; when it's unset the card says "Email us at
support@anveshlabs.com" (mailto link) instead.

## Data & contracts
- `Tutor` gains optional `messageLocale` (default message language; falls back to `locale`), `receiptAddress`
  (≤120 chars) and `templates` (`Partial<Record<Locale, Partial<Record<EditableTemplate, string>>>>`).
- `tutor.locale` is the app language: G31 changes it, and the root layout applies it to i18n when the tutor loads.
- No new repositories: `tutor.update` and `settings.reminders / setReminders` exist. Contract tests cover the new
  tutor fields round-tripping.
- G12 receipt shows `receiptAddress` under the class name when set.

## Business rules (packages/shared)
- `messageLocaleOf(tutor)` = `messageLocale ?? locale`; a parent's own `parentLocale` still wins for one-to-one
  messages. All message builders use it.
- `renderMessage(kind, locale, vars, overrides?)` uses `overrides[locale][kind]` when present.
- `EDITABLE_TEMPLATES` = feeDue, feeFollowUp, feeFinal, receipt, holiday, absent.
- `templatePlaceholders(kind)` = the placeholders in the default (English) template.
- `checkTemplate(kind, text)` → `{ empty, unknown: string[], missingLink, tooLong }`.
- `manualReminderKind(due, today, settings)`: 10+ days late → `feeFinal` only when `feeAfter10Days` is on, else
  `feeFollowUp`. (Default settings have it off, so the default follow-up wording is used for long-late fees; this
  changes spec 002's G10 text for 10+ days — spec 002 is updated.)

## Analytics events
Reserved for 106: `profile_saved { fields }`, `reminder_setting_changed { key, on }`, `template_saved { kind, locale }`,
`template_reset`, `language_changed { app | messages, locale }`, `help_opened { question }`, `support_chat_opened`,
`logged_out`.

## Acceptance criteria
- AC-005.1 G27 shows the tutor's details, plan line, UPI value (or the add prompt), batch count and language summary,
  and every row opens its screen.
- AC-005.2 Log out asks first, then signs out, clears cached data and returns to G01.
- AC-005.3 G28 saves name, class name, town, UPI ID and receipt address with validation; the phone is read-only; the
  receipt shows the address; pay links use the new UPI ID.
- AC-005.4 G29 switches and send time save immediately and survive reopening; the final-reminder switch picks the
  10+ day wording in G10.
- AC-005.5 G30 lists the six editable messages per language; the editor validates live, previews with sample values,
  saves an override used by real messages in that language only, and Reset restores the default.
- AC-005.6 G31 changes the app language at once and keeps it after a restart (applied from the account); the default
  message language changes group messages and messages to parents without their own language.
- AC-005.7 G32 filters questions by search, expands one at a time, and opens WhatsApp support (or the email fallback).
- AC-005.8 All copy in en/mr/hi; web pass at 360×800 (en, mr) and a device check in Expo Go recorded in tasks.md.

## Copy
Locale files are the source; this table is generated with
`node scripts/copy-table.mjs --write specs/005-profile/spec.md profile settings help`.
Message templates live in `packages/shared/src/rules/messages.ts`.

<!-- copy-table:start -->
| key | en | mr | hi |
|---|---|---|---|
| `profile.title` | Profile | प्रोफाइल | प्रोफ़ाइल |
| `profile.edit` | Edit profile | प्रोफाइल बदला | प्रोफ़ाइल बदलें |
| `profile.planFree` | Free plan · {{count}} of {{limit}} students | मोफत प्लॅन · {{limit}} पैकी {{count}} विद्यार्थी | फ़्री प्लान · {{limit}} में से {{count}} छात्र |
| `profile.planPro` | Pro · renews {{date}} | Pro · {{date}} ला नूतनीकरण | Pro · {{date}} को रिन्यू |
| `profile.planProNoDate` | Pro | Pro | Pro |
| `profile.seePro` | See what Pro adds | Pro मध्ये काय मिळते ते पाहा | देखें Pro में क्या मिलता है |
| `profile.upi` | Payments and UPI | पेमेंट आणि UPI | पेमेंट और UPI |
| `profile.upiMissing` | Add your UPI ID to get paid | पैसे मिळण्यासाठी तुमचा UPI ID जोडा | भुगतान पाने के लिए अपना UPI ID जोड़ें |
| `profile.batches` | Batches | बॅच | बैच |
| `profile.batchCount` | {{count}} batches | {{count}} बॅच | {{count}} बैच |
| `profile.batchCount_one` | 1 batch | 1 बॅच | 1 बैच |
| `profile.reminders` | Reminders | आठवणी | रिमाइंडर |
| `profile.remindersSub` | Fees, classes, holidays | फी, तास, सुट्ट्या | फ़ीस, क्लास, छुट्टियाँ |
| `profile.templates` | Message templates | मेसेजचे नमुने | मैसेज टेम्पलेट |
| `profile.templatesSub` | What parents receive | पालकांना काय मिळते | अभिभावकों को क्या मिलता है |
| `profile.language` | Language | भाषा | भाषा |
| `profile.languageSub` | {{app}} · messages in {{messages}} | {{app}} · मेसेज {{messages}} मध्ये | {{app}} · मैसेज {{messages}} में |
| `profile.help` | Help and support | मदत आणि सपोर्ट | मदद और सपोर्ट |
| `profile.logout` | Log out | लॉग आउट | लॉग आउट |
| `profile.logoutConfirm` | Log out of Gurukool on this phone? Your data stays safe. | या फोनवर Gurukool मधून लॉग आउट करायचे? तुमचा डेटा सुरक्षित राहील. | इस फ़ोन पर Gurukool से लॉग आउट करें? आपका डेटा सुरक्षित रहेगा. |
| `profile.version` | Gurukool {{version}} | Gurukool {{version}} | Gurukool {{version}} |
| `settings.profile.title` | Edit profile | प्रोफाइल बदला | प्रोफ़ाइल बदलें |
| `settings.profile.name` | Your name | तुमचे नाव | आपका नाम |
| `settings.profile.className` | Class name | क्लासचे नाव | क्लास का नाम |
| `settings.profile.classHelp` | Shown on every message and receipt. | प्रत्येक मेसेज आणि पावतीवर दिसते. | हर मैसेज और रसीद पर दिखता है. |
| `settings.profile.town` | Town (optional) | गाव / शहर (ऐच्छिक) | शहर (वैकल्पिक) |
| `settings.profile.phone` | Mobile number | मोबाइल नंबर | मोबाइल नंबर |
| `settings.profile.phoneHelp` | This is how you sign in. To change it, contact support. | याच नंबरने तुम्ही साइन इन करता. बदलायचा असल्यास सपोर्टशी संपर्क करा. | इसी नंबर से आप साइन इन करते हैं. बदलने के लिए सपोर्ट से संपर्क करें. |
| `settings.profile.upi` | UPI ID for fees | फीसाठी UPI ID | फ़ीस के लिए UPI ID |
| `settings.profile.upiHelp` | Changing this updates all future pay links. | हा बदलल्यास पुढच्या सर्व पेमेंट लिंक बदलतील. | इसे बदलने से आगे के सभी भुगतान लिंक बदल जाएँगे. |
| `settings.profile.upiInvalid` | Enter a UPI ID like name@bank | name@bank सारखा UPI ID लिहा | name@bank जैसा UPI ID लिखें |
| `settings.profile.address` | Address on receipts (optional) | पावतीवरील पत्ता (ऐच्छिक) | रसीद पर पता (वैकल्पिक) |
| `settings.profile.save` | Save changes | बदल सेव्ह करा | बदलाव सेव करें |
| `settings.profile.saved` | Profile saved | प्रोफाइल सेव्ह झाले | प्रोफ़ाइल सेव हो गई |
| `settings.reminders.title` | Reminders | आठवणी | रिमाइंडर |
| `settings.reminders.intro` | Choose what parents are told. Messages always carry your class name. | पालकांना काय कळवायचे ते निवडा. प्रत्येक मेसेजमध्ये तुमच्या क्लासचे नाव असते. | चुनें कि अभिभावकों को क्या बताया जाए. हर मैसेज में आपकी क्लास का नाम होता है. |
| `settings.reminders.freeNote` | On the free plan, Home shows who to remind and you send each message from WhatsApp. With Pro, Gurukool sends these for you at the time below. | मोफत प्लॅनवर होम स्क्रीनवर कोणाला आठवण करायची ते दिसते आणि तुम्ही प्रत्येक मेसेज WhatsApp वरून पाठवता. Pro मध्ये Gurukool हे खालील वेळी तुमच्यासाठी पाठवते. | फ़्री प्लान पर होम पर दिखता है कि किसे याद दिलाना है और आप हर मैसेज WhatsApp से भेजते हैं. Pro में Gurukool ये नीचे दिए समय पर आपके लिए भेजता है. |
| `settings.reminders.fees` | Fee reminders | फीच्या आठवणी | फ़ीस रिमाइंडर |
| `settings.reminders.dueDay` | On the due day | फी भरण्याच्या दिवशी | फ़ीस की तारीख़ पर |
| `settings.reminders.dueDaySub` | {{day}} of every month | दर महिन्याच्या {{day}} तारखेला | हर महीने की {{day}} तारीख़ |
| `settings.reminders.after5` | 5 days after the due date | मुदतीनंतर 5 दिवसांनी | तारीख़ के 5 दिन बाद |
| `settings.reminders.after5Sub` | Only to parents who haven't paid | फक्त ज्यांनी भरलेली नाही त्या पालकांना | सिर्फ़ उन अभिभावकों को जिन्होंने नहीं भरी |
| `settings.reminders.after10` | Final reminder after 10 days | 10 दिवसांनी शेवटची आठवण | 10 दिन बाद आख़िरी रिमाइंडर |
| `settings.reminders.after10Sub` | A firmer note, still polite | थोडे ठामपणे, पण नम्रपणे | थोड़ा सख़्त, पर विनम्र |
| `settings.reminders.classes` | Classes | तास | क्लास |
| `settings.reminders.beforeClass` | Before each class | प्रत्येक तासाआधी | हर क्लास से पहले |
| `settings.reminders.beforeClassSub` | 1 hour before, to that batch's parents | 1 तास आधी, त्या बॅचच्या पालकांना | 1 घंटा पहले, उस बैच के अभिभावकों को |
| `settings.reminders.onChange` | When you change a class | तासात बदल केल्यावर | क्लास बदलने पर |
| `settings.reminders.onChangeSub` | Sent as soon as you save | सेव्ह करताच पाठवले जाते | सेव करते ही भेजा जाता है |
| `settings.reminders.holidays` | Holidays and leaves | सुट्ट्या आणि रजा | छुट्टियाँ |
| `settings.reminders.onHoliday` | When you add a holiday | सुट्टी जोडल्यावर | छुट्टी जोड़ने पर |
| `settings.reminders.onHolidaySub` | To parents in the batches affected | त्या बॅचमधील पालकांना | उन बैच के अभिभावकों को |
| `settings.reminders.eve` | The evening before | आदल्या संध्याकाळी | एक दिन पहले शाम को |
| `settings.reminders.eveSub` | A short reminder at 7:00 pm | सायं. 7:00 वाजता छोटी आठवण | शाम 7:00 बजे छोटा रिमाइंडर |
| `settings.reminders.sendTime` | Send time | पाठवण्याची वेळ | भेजने का समय |
| `settings.reminders.sendTimeLabel` | Reminders go out at | आठवणी जाण्याची वेळ | रिमाइंडर इस समय जाते हैं |
| `settings.reminders.saveFailed` | Couldn't save. Try again. | सेव्ह झाले नाही. पुन्हा प्रयत्न करा. | सेव नहीं हुआ. फिर कोशिश करें. |
| `settings.templates.title` | Message templates | मेसेजचे नमुने | मैसेज टेम्पलेट |
| `settings.templates.intro` | Words in {curly brackets} are filled in for each parent. Keep messages about the fee or class only. | {कंसातील} शब्द प्रत्येक पालकासाठी भरले जातात. मेसेज फक्त फी किंवा तासाबद्दल ठेवा. | {ब्रैकेट} वाले शब्द हर अभिभावक के लिए भरे जाते हैं. मैसेज सिर्फ़ फ़ीस या क्लास के बारे में रखें. |
| `settings.templates.languageFor` | Messages in | मेसेजची भाषा | मैसेज की भाषा |
| `settings.templates.edited` | Edited | बदललेला | बदला हुआ |
| `settings.templates.kind.feeDue` | Fee due | फी भरण्याची आठवण | फ़ीस की तारीख़ |
| `settings.templates.kind.feeFollowUp` | Fee reminder | फीची आठवण | फ़ीस रिमाइंडर |
| `settings.templates.kind.feeFinal` | Final reminder | शेवटची आठवण | आख़िरी रिमाइंडर |
| `settings.templates.kind.receipt` | Receipt | पावती | रसीद |
| `settings.templates.kind.holiday` | Holiday | सुट्टी | छुट्टी |
| `settings.templates.kind.absent` | Absent | गैरहजर | ग़ैरहाज़िर |
| `settings.templates.when.feeDue` | Sent on the due day | फी भरण्याच्या दिवशी पाठवला जातो | फ़ीस की तारीख़ पर भेजा जाता है |
| `settings.templates.when.feeFollowUp` | After the due date | मुदतीनंतर | तारीख़ के बाद |
| `settings.templates.when.feeFinal` | 10 days after the due date, if switched on | मुदतीनंतर 10 दिवसांनी, सुरू असल्यास | तारीख़ के 10 दिन बाद, अगर चालू हो |
| `settings.templates.when.receipt` | After a payment is confirmed | पेमेंट नक्की केल्यावर | भुगतान पक्का होने पर |
| `settings.templates.when.holiday` | When you add a holiday | सुट्टी जोडल्यावर | छुट्टी जोड़ने पर |
| `settings.templates.when.absent` | After attendance, for absent students | हजेरीनंतर, गैरहजर विद्यार्थ्यांसाठी | हाज़िरी के बाद, ग़ैरहाज़िर छात्रों के लिए |
| `settings.templates.field` | Message | मेसेज | मैसेज |
| `settings.templates.count` | {{n}} / {{max}} | {{n}} / {{max}} | {{n}} / {{max}} |
| `settings.templates.insert` | Tap to add | जोडण्यासाठी टॅप करा | जोड़ने के लिए टैप करें |
| `settings.templates.insertA11y` | Add {{word}} | {{word}} जोडा | {{word}} जोड़ें |
| `settings.templates.preview` | Preview | नमुना | नमूना |
| `settings.templates.save` | Save | सेव्ह करा | सेव करें |
| `settings.templates.reset` | Reset to default | मूळ मेसेज परत आणा | मूल मैसेज वापस लाएँ |
| `settings.templates.saved` | Template saved | नमुना सेव्ह झाला | टेम्पलेट सेव हो गया |
| `settings.templates.resetDone` | Back to the default | मूळ मेसेज परत आला | मूल मैसेज वापस आ गया |
| `settings.templates.empty` | Write the message. | मेसेज लिहा. | मैसेज लिखें. |
| `settings.templates.unknown` | {{word}} isn't one of the words Gurukool fills in. | {{word}} हा Gurukool भरत असलेला शब्द नाही. | {{word}} वह शब्द नहीं है जिसे Gurukool भरता है. |
| `settings.templates.needsLink` | Keep {link} so parents can pay. | पालकांना पैसे भरता यावेत म्हणून {link} ठेवा. | {link} रखें ताकि अभिभावक भुगतान कर सकें. |
| `settings.templates.tooLong` | Keep it under {{max}} characters. | {{max}} अक्षरांपेक्षा कमी ठेवा. | {{max}} अक्षरों से कम रखें. |
| `settings.language.title` | Language | भाषा | भाषा |
| `settings.language.app` | App language | ॲपची भाषा | ऐप की भाषा |
| `settings.language.messages` | Messages to parents | पालकांना मेसेज | अभिभावकों को मैसेज |
| `settings.language.messagesLabel` | Default language for messages | मेसेजची मूळ भाषा | मैसेज की डिफ़ॉल्ट भाषा |
| `settings.language.messagesNote` | Group messages (holidays, class changes) and parents without their own language use this. You can set a language per parent on the student's page. | ग्रुप मेसेज (सुट्ट्या, तासातील बदल) आणि ज्या पालकांची स्वतःची भाषा निवडलेली नाही त्यांना ही भाषा वापरली जाते. प्रत्येक पालकाची भाषा विद्यार्थ्याच्या पानावर निवडता येते. | ग्रुप मैसेज (छुट्टियाँ, क्लास में बदलाव) और जिन अभिभावकों की अपनी भाषा नहीं चुनी है, उन्हें यही भाषा जाती है. हर अभिभावक की भाषा छात्र के पेज पर चुन सकते हैं. |
| `settings.language.saved` | Saved | सेव्ह झाले | सेव हो गया |
| `settings.language.name.en` | English | English | English |
| `settings.language.name.mr` | मराठी | मराठी | मराठी |
| `settings.language.name.hi` | हिंदी | हिंदी | हिंदी |
| `settings.language.sub.en` | English | इंग्रजी | अंग्रेज़ी |
| `settings.language.sub.mr` | Marathi | मराठी | मराठी |
| `settings.language.sub.hi` | Hindi | हिंदी | हिंदी |
| `help.title` | Help | मदत | मदद |
| `help.search` | Search help | मदत शोधा | मदद खोजें |
| `help.common` | Common questions | नेहमीचे प्रश्न | आम सवाल |
| `help.noMatch` | No answers match. Message us instead. | उत्तर सापडले नाही. आम्हाला मेसेज करा. | कोई जवाब नहीं मिला. हमें मैसेज करें. |
| `help.stuck` | Still stuck? | अजूनही अडचण आहे? | अब भी परेशानी है? |
| `help.stuckBody` | Message us on WhatsApp. We reply within a day. | आम्हाला WhatsApp वर मेसेज करा. आम्ही एका दिवसात उत्तर देतो. | हमें WhatsApp पर मैसेज करें. हम एक दिन में जवाब देते हैं. |
| `help.chat` | Chat with support | सपोर्टशी बोला | सपोर्ट से बात करें |
| `help.chatText` | Hi, I need help with Gurukool. | नमस्कार, मला Gurukool बद्दल मदत हवी आहे. | नमस्ते, मुझे Gurukool में मदद चाहिए. |
| `help.emailBody` | Email us at {{email}}. We reply within a day. | आम्हाला {{email}} वर ईमेल करा. आम्ही एका दिवसात उत्तर देतो. | हमें {{email}} पर ईमेल करें. हम एक दिन में जवाब देते हैं. |
| `help.email` | Email support | सपोर्टला ईमेल करा | सपोर्ट को ईमेल करें |
| `help.q.pay` | How do parents pay? | पालक पैसे कसे भरतात? | अभिभावक भुगतान कैसे करते हैं? |
| `help.q.confirm` | Why do I need to confirm payments? | पेमेंट नक्की का करावे लागते? | भुगतान पक्का क्यों करना पड़ता है? |
| `help.q.fee` | Can I change a student's fee? | विद्यार्थ्याची फी बदलता येते का? | क्या छात्र की फ़ीस बदल सकते हैं? |
| `help.q.cash` | What if a parent pays in cash? | पालकाने रोख पैसे दिले तर? | अगर अभिभावक नक़द दें तो? |
| `help.q.claim` | A parent says they paid, but it doesn't show | पालक म्हणतात भरले, पण दिसत नाही | अभिभावक कहते हैं भर दिया, पर दिख नहीं रहा |
| `help.q.whatsapp` | Reminders don't open WhatsApp | आठवणीतून WhatsApp उघडत नाही | रिमाइंडर से WhatsApp नहीं खुलता |
| `help.q.data` | Is my students' data safe? | माझ्या विद्यार्थ्यांचा डेटा सुरक्षित आहे का? | क्या मेरे छात्रों का डेटा सुरक्षित है? |
| `help.a.pay` | They tap the link in your WhatsApp reminder and pay from any UPI app. The money goes straight to your UPI ID — Gurukool never holds it. | ते तुमच्या WhatsApp आठवणीतील लिंकवर टॅप करून कोणत्याही UPI ॲपने भरतात. पैसे थेट तुमच्या UPI ID वर जातात — Gurukool कधीच पैसे ठेवत नाही. | वे आपके WhatsApp रिमाइंडर में लिंक पर टैप करके किसी भी UPI ऐप से भुगतान करते हैं. पैसा सीधे आपके UPI ID में जाता है — Gurukool कभी पैसा नहीं रखता. |
| `help.a.confirm` | Gurukool can't see your bank account. When a parent taps "I've paid", check your UPI app and confirm — then the receipt goes out and the reminders stop. | Gurukool तुमचे बँक खाते पाहू शकत नाही. पालकाने "मी भरले" वर टॅप केल्यावर तुमचे UPI ॲप तपासा आणि नक्की करा — मग पावती जाते आणि आठवणी थांबतात. | Gurukool आपका बैंक खाता नहीं देख सकता. जब अभिभावक "मैंने भर दिया" पर टैप करें, अपना UPI ऐप देखें और पक्का करें — फिर रसीद जाती है और रिमाइंडर रुक जाते हैं. |
| `help.a.fee` | Yes. Open the student, tap the pencil, and change the fee. It applies from next month; this month's fee stays as it is. | हो. विद्यार्थ्याचे पान उघडा, पेन्सिलवर टॅप करा आणि फी बदला. नवीन फी पुढच्या महिन्यापासून लागू होते; या महिन्याची फी तशीच राहते. | हाँ. छात्र का पेज खोलें, पेंसिल पर टैप करें और फ़ीस बदलें. यह अगले महीने से लागू होती है; इस महीने की फ़ीस वैसी ही रहती है. |
| `help.a.cash` | On Home or the student's page, tap "Record payment", choose Cash and the amount. The parent gets a receipt on WhatsApp. | होम किंवा विद्यार्थ्याच्या पानावर "पेमेंट नोंदवा" वर टॅप करा, रोख आणि रक्कम निवडा. पालकाला WhatsApp वर पावती मिळते. | होम या छात्र के पेज पर "भुगतान दर्ज करें" पर टैप करें, नक़द और रक़म चुनें. अभिभावक को WhatsApp पर रसीद मिलती है. |
| `help.a.claim` | Ask them to tap "I've paid" on the pay page after paying. If they paid another way, record it yourself from the student's page. | पैसे भरल्यानंतर पेमेंट पानावर "मी भरले" वर टॅप करायला सांगा. दुसऱ्या मार्गाने भरले असल्यास विद्यार्थ्याच्या पानावरून स्वतः नोंदवा. | उनसे कहें कि भुगतान के बाद पेज पर "मैंने भर दिया" पर टैप करें. किसी और तरीक़े से भरा हो तो छात्र के पेज से ख़ुद दर्ज करें. |
| `help.a.whatsapp` | Make sure WhatsApp (or WhatsApp Business) is installed and signed in on this phone, then try again. | या फोनवर WhatsApp (किंवा WhatsApp Business) इन्स्टॉल असून साइन इन असल्याची खात्री करा आणि पुन्हा प्रयत्न करा. | पक्का करें कि इस फ़ोन पर WhatsApp (या WhatsApp Business) इंस्टॉल है और साइन इन है, फिर कोशिश करें. |
| `help.a.data` | Only you can see your students and payments. We never sell data or message parents about anything but your fees and classes. | तुमचे विद्यार्थी आणि पेमेंट फक्त तुम्हालाच दिसतात. आम्ही डेटा कधीच विकत नाही आणि पालकांना फी आणि तासांशिवाय कशाबद्दलही मेसेज करत नाही. | आपके छात्र और भुगतान सिर्फ़ आपको दिखते हैं. हम डेटा कभी नहीं बेचते और अभिभावकों को फ़ीस और क्लास के अलावा किसी बात का मैसेज नहीं करते. |
<!-- copy-table:end -->
