# 001 — Onboarding
Status: Done (device checks deferred) · Screens: G00–G07 · Depends on: 000

## Goal
A tutor installs Gurukool, signs in with their phone number, tells us their name, class name and UPI ID, and
creates their first batch — in about two minutes, on a budget Android phone, in English, Marathi or Hindi. When
this ships the app has a real front door: a launch router that sends a returning tutor straight to Home and a
half-finished one back to the step they left.

## Out of scope
- Real SMS / Supabase auth (spec 100). The mock accepts any valid Indian mobile and the code `123456`.
- The student-adding flows themselves: G07 only routes to them. Pick from contacts (G18) and Add one by one (G17)
  are built in spec 003; "Paste a list" also lands in 003 (until then it opens G17).
- Persisting the session across app restarts (mock data is in memory; spec 100 brings a stored session).
- Editing any of this later (spec 005, G28) and the student limit (spec 006).

## User stories
- As a tutor, I want to choose my language before anything else, so that every screen after is readable to me.
- As a tutor, I want to sign in with my mobile number and an SMS code, so that I don't need a password or email.
- As a tutor, I want my class name and UPI ID on every reminder, so that parents trust the message and pay me directly.
- As a tutor, I want to check that my UPI ID is right before parents use it, so that money doesn't go astray.
- As a tutor, I want my first batch to carry the fee and due day, so that students I add inherit them.
- As a tutor who closed the app halfway, I want to land on the step I left, so that I don't start over.

## Flow
```
G00 launch ─ no session ──────────────▶ G01 Welcome ─▶ G02 Phone ─▶ G03 Code ─┐
           ├ session, onboarding left ─▶ first unfinished step (G04–G07) ◀─────┤ new account
           └ session, onboarded ───────▶ Home (tabs) ◀──────────────────────────┘ existing, onboarded
G04 Class ─▶ G05 UPI (skippable) ─▶ G06 First batch ─▶ G07 Add students ─▶ Home (+ G17/G18 on top)
```
Resume order (`nextOnboardingStep`): no tutor → G04; no UPI ID and no batch → G05; no batch → G06;
not onboarded → G07; else Home. A tutor who skipped UPI and created a batch is not asked again here (G15 and the
Profile prompt cover it later). G03 → G04 and G07 → Home use `replace`, so Back never returns to sign-in.

## Screens

Every screen: 20 px side margins, primary action full-width at the bottom in the footer (height 48), body
scrolls above the keyboard, all strings via `t()`. Copy for every key is in the table at the end.

### G00 — Launch router
Route `/` (`src/app/index.tsx`). Reads `['session']` and, if signed in, `['tutor']` and `['batches']`, then
`<Redirect>`s by the flow above (`useLaunchRoute`). **Loading:** a plain ivory view (the mock answers at once; spec 100
keeps the native splash up until the session is known). **Error:** treat as signed out → G01.

### G01 — Welcome
Route `/(onboarding)/welcome`. Top→bottom: logo tile (ink, saffron calendar glyph) · display title · body ·
three benefit rows (icon tile, title, sub) · spacer · "App language" pills (English / मराठी / हिंदी; selected
= current i18n language) · footer: **Get started** → G02, footnote.
- Changing language switches the whole app at once (i18next) and is remembered for `tutor.locale` at G04.
- Dev/QA builds (`__DEV__` or `EXPO_PUBLIC_DEBUG_MENU=true`): long-press the logo opens G99.
- States: no loading / empty / error / offline (static).

### G02 — Sign in with phone
Route `/(onboarding)/sign-in`. Top bar (back → G01) · title · body · Field "Mobile number" with `+91` prefix,
phone icon, `phone-pad`, max 10 digits (spaces allowed, stripped) · info note (tip) · footer: **Send code**,
terms line.
- **Validation** (`normalizeIndianMobile`): 10 digits starting 6–9 (a leading `0` or `+91`/`91` pasted in is
  accepted and stripped). Invalid → error under the field on submit; the button stays enabled.
- **Loading:** button spinner while `auth.requestOtp` runs. **Error/offline:** `signIn.sendFailed` under the field.
- Success → G03 with `?phone=+91XXXXXXXXXX`.

### G03 — Enter code
Route `/(onboarding)/otp?phone=`. Top bar (back → G02) · title · "Sent to +91 98220 41410" + **Change number**
link (→ back) · six boxes driven by one hidden `TextInput` (`number-pad`, `autoComplete="sms-otp"`,
`textContentType="oneTimeCode"`, auto-focus) — the active box has a 2 px ink border · resend line · mock hint
(mock data source only) · footer: **Verify** (disabled until 6 digits).
- Filling the 6th digit verifies automatically.
- **Resend:** 30 s countdown (`m:ss`, from `clock.now()`), then a **Resend code** link → `requestOtp` again,
  restart the countdown, show `otp.resent`.
- **Wrong code:** clear boxes, show `otp.wrong`, keep focus. After 5 wrong tries: `otp.tooMany`, Verify disabled
  until a resend.
- **Success:** `verifyOtp` signs in → invalidate `['session']`, `['tutor']`, `['batches']` → `replace` with
  `nextOnboardingStep` (existing onboarded account → Home).

### G04 — About your classes (step 1 of 4)
Route `/(onboarding)/class`. No back button (the account exists now; Back from here would exit the app). Stepper
1/4 · title · body · Field "Your name" (required, `words` caps) · Field "Class name" (required; placeholder
"{{name}}'s Classes" from the name, helper) · Field "Town or city" (optional) · "What do you teach?" multi pills
(school, competitive, arts, languages, other; optional) · footer: **Continue**.
- Prefilled from `tutor` when resuming.
- Submit: empty name/class name → `common.required` under the field. Saves with `tutor.create` (first time:
  `{ name, className, town, teaches, locale: current language }`) or `tutor.update` → G05.
- **Loading:** button spinner. **Error:** `common.errorGeneric` under the button.

### G05 — Your UPI ID (step 2 of 4)
Route `/(onboarding)/upi`. Back → G04 · stepper 2/4 · title · body · Field "UPI ID" (wallet icon,
`email-address` keyboard, no auto-caps, helper) · check card: QR (84 px, white tile) of the **test intent**
`upiIntent({ vpa, payeeName: tutor.name })` with no amount + title + body naming the tutor · green line "No KYC,
no fees…" · footer: **Looks right, continue**, ghost **I'll add it later**.
- The QR updates as the tutor types, but only for a valid VPA (`isValidVpa`); otherwise the card shows
  `upi.checkEmpty` in place of the code.
- Continue with an invalid VPA → `upi.invalid`. Saves `tutor.update({ upiVpa })` (lower-cased, trimmed) → G06.
- **I'll add it later** → G06 without saving.

### G06 — Create first batch (step 3 of 4)
Route `/(onboarding)/batch`. Back → G05 · stepper 3/4 · title · body · Field "Batch name" (placeholder) ·
"Days" multi pills Mon–Sun (default Mon–Fri) · two SelectFields "Starts" / "Ends" (clock icon; open the native time
picker; default 17:00 / 18:30; shown as "5:00 pm") · Field "Monthly fee" (₹ prefix, `number-pad`) · "Fee due on"
pills 1st / 5th / 7th / 10th / 15th (default 5th) with helper · footer: **Create batch**.
- Validation: name required; ≥ 1 day; end after start; fee a whole number of rupees > 0 (`parseRupees`, commas
  allowed). Errors under the relevant control.
- Saves `batches.create({ name, days, startsAt, endsAt, monthlyFee (paise), dueDay })` → G07.
- If a batch already exists when resuming, G06 is skipped by the resume order; entering it via Back shows the form
  pre-filled from the first batch and **updates** nothing — it creates only if there is no batch yet, otherwise it
  just goes to G07 (no duplicate batches).

### G07 — Add your students (step 4 of 4)
Route `/(onboarding)/students`. Back → G06 · stepper 4/4 · title with the first batch's name · body · three option
cards (icon tile, title, sub, chevron; the first highlighted with an accent border and a "Fastest" chip) · footer:
ghost **Skip, I'll do it later**.
- Any option or Skip first completes onboarding (`tutor.update({ onboardedAt: clock.now() })`), then `replace`
  to Home, then — for an option — pushes `/import-contacts?batchId=` (contacts) or `/student/new?batchId=`
  (one by one, and paste until spec 003 adds it).

## Data & contracts
- `Tutor` gains `onboardedAt?: IsoDateTime` and `teaches?: Teaching[]` (`school | competitive | arts | languages | other`).
- New `AuthRepository`:
  ```ts
  session(): Promise<{ phone: string } | null>;
  requestOtp(phone: string): Promise<{ resendAfterSec: number }>;
  verifyOtp(phone: string, code: string): Promise<{ isNewAccount: boolean }>; // throws AuthError('wrong_code' | 'too_many' | 'no_request')
  signOut(): Promise<void>;
  ```
- `TutorRepository.create(input: NewTutor): Promise<Tutor>` — phone comes from the session; plan starts `free`.
- Used: `tutor.me/create/update`, `batches.list/create`.
- Query keys (`lib/queryKeys.ts`): `['session']`, `['tutor']`, `['batches']`.
- Mock: the app starts **signed out**. `+919822041410` (Sunita) signs into the designed seed; any other number
  gets a new, empty account. Debug menu adds "Fresh install (signed out)" and "Sign in as Sunita".

## Business rules (packages/shared/src/rules)
- `normalizeIndianMobile(" 098220 41410")` → `+919822041410`; `"12345"` → `null`. `formatIndianMobile` →
  `+91 98220 41410`.
- `isValidVpa("sunita.k@okaxis")` → true; `"sunita"` / `"a@b c"` → false (same pattern as the `Tutor` contract).
- `parseRupees("1,200")` → `120000` paise; `""`, `"0"`, `"12.5"`, `"abc"` → `null`.
- `upiIntent` without `amountPaise` omits `am` (test code — the payer types nothing and is told not to pay).
- Mobile-only: `nextOnboardingStep({ session, tutor, batchCount })` and `formatClock("17:00")` → "5:00 pm"
  (am/pm wording per language) live in `features/onboarding/lib` and `lib/time.ts`.

## Analytics events
None fire until spec 106. Names reserved: `onboarding_started`, `otp_requested`, `otp_verified { isNewAccount }`,
`onboarding_step_completed { step }`, `upi_skipped`, `onboarding_completed { firstBatchDays, feePaise }`.

## Acceptance criteria
- AC-001.1 Given a signed-out launch, when the app opens, then G01 shows in the device language if it is en/mr/hi
  (else English), and picking a language pill switches all text immediately.
- AC-001.2 Given G02, when the tutor enters an invalid number and taps Send code, then the invalid-number error shows
  and no code is requested; with `98220 41410` a code is requested and G03 shows "Sent to +91 98220 41410".
- AC-001.3 Given G03, when 6 correct digits are typed, then it verifies without a tap; a wrong code clears the boxes
  and shows the error; the 5th wrong try locks Verify until Resend; Resend is offered only after 30 s.
- AC-001.4 Given a new number verified, then the tutor lands on G04 and Back does not return to G03; given
  Sunita's number, then the tutor lands on Home.
- AC-001.5 Given G04, when name or class name is empty, then Continue shows "Please fill this in." under it;
  otherwise the tutor is saved with the chosen language and G05 opens.
- AC-001.6 Given G05, then a test QR appears only for a valid UPI ID and encodes `upi://pay?pa=<vpa>&pn=<name>`
  with no amount; Continue with an invalid ID shows the error; "I'll add it later" moves on without saving.
- AC-001.7 Given G06, when no day is picked, the end is not after the start, or the fee isn't a positive whole
  rupee amount, then the matching error shows; a valid form creates exactly one batch (fee in paise) and opens G07.
- AC-001.8 Given G07, when the tutor picks an option or skips, then `onboardedAt` is set, Home is the root, and the
  chosen add-student screen is on top.
- AC-001.9 Given a tutor who left after G05 (or G06), when the app relaunches with that session, then it opens G06
  (or G07); an onboarded tutor opens Home.
- AC-001.10 Every screen meets the UI rules: 48-pt targets, labels on every pressable and field, no clipping at
  1.3× font scale on 360×800, Marathi and Hindi complete (manual check, recorded in tasks.md).

## Copy
Source of truth is `apps/mobile/src/i18n/locales/*.json`; this table is generated from them
(`node scripts/copy-table.mjs --write specs/001-onboarding/spec.md onboarding common.weekdays common.am common.pm common.required common.errorGeneric common.continue`).

<!-- copy-table:start -->
| key | en | mr | hi |
|---|---|---|---|
| `common.errorGeneric` | Something went wrong. Please try again. | काहीतरी चुकले. पुन्हा प्रयत्न करा. | कुछ गड़बड़ हो गई. फिर से कोशिश करें. |
| `common.required` | Please fill this in. | हे भरा. | यह भरें. |
| `common.continue` | Continue | पुढे | आगे |
| `common.weekdays.mon` | Mon | सोम | सोम |
| `common.weekdays.tue` | Tue | मंगळ | मंगल |
| `common.weekdays.wed` | Wed | बुध | बुध |
| `common.weekdays.thu` | Thu | गुरु | गुरु |
| `common.weekdays.fri` | Fri | शुक्र | शुक्र |
| `common.weekdays.sat` | Sat | शनि | शनि |
| `common.weekdays.sun` | Sun | रवि | रवि |
| `common.am` | {{time}} am | सकाळी {{time}} | सुबह {{time}} |
| `common.pm` | {{time}} pm | सायं. {{time}} | शाम {{time}} |
| `onboarding.step` | Step {{n}} of {{total}} | पायरी {{n}} / {{total}} | चरण {{n}} / {{total}} |
| `onboarding.welcome.title` | Your tuition, organised. | तुमचे क्लासेस, व्यवस्थित. | आपकी ट्यूशन, व्यवस्थित. |
| `onboarding.welcome.body` | Gurukool collects fees, tracks attendance and leaves, and sends parents the right reminder at the right time. | Gurukool फी गोळा करते, हजेरी आणि रजा सांभाळते, आणि पालकांना योग्य वेळी योग्य आठवण पाठवते. | Gurukool फ़ीस इकट्ठा करता है, हाज़िरी और छुट्टियाँ संभालता है, और अभिभावकों को सही समय पर सही याद दिलाता है. |
| `onboarding.welcome.b1Title` | Get paid on time | फी वेळेवर मिळवा | फ़ीस समय पर पाएँ |
| `onboarding.welcome.b1Sub` | WhatsApp reminders with a UPI pay link | UPI पेमेंट लिंकसह WhatsApp आठवण | UPI पेमेंट लिंक के साथ WhatsApp रिमाइंडर |
| `onboarding.welcome.b2Title` | Attendance in seconds | काही सेकंदांत हजेरी | सेकंडों में हाज़िरी |
| `onboarding.welcome.b2Sub` | Tap the absentees, done | गैरहजर मुलांवर टॅप करा, झाले | गैरहाज़िर बच्चों पर टैप करें, हो गया |
| `onboarding.welcome.b3Title` | Leaves and holidays | रजा आणि सुट्ट्या | छुट्टियाँ और अवकाश |
| `onboarding.welcome.b3Sub` | Every parent is told automatically | प्रत्येक पालकाला आपोआप कळवले जाते | हर अभिभावक को अपने आप बताया जाता है |
| `onboarding.welcome.language` | App language | ॲपची भाषा | ऐप की भाषा |
| `onboarding.welcome.cta` | Get started | सुरू करा | शुरू करें |
| `onboarding.welcome.footnote` | Parents never need to install anything. | पालकांना काहीही इन्स्टॉल करावे लागत नाही. | अभिभावकों को कुछ भी इंस्टॉल नहीं करना पड़ता. |
| `onboarding.signIn.title` | What's your mobile number? | तुमचा मोबाइल नंबर कोणता? | आपका मोबाइल नंबर क्या है? |
| `onboarding.signIn.body` | We'll send a 6-digit code by SMS. This number is also where parents can reach you. | आम्ही SMS ने 6 अंकी कोड पाठवू. पालक तुम्हाला याच नंबरवर संपर्क करू शकतात. | हम SMS से 6 अंकों का कोड भेजेंगे. अभिभावक इसी नंबर पर आपसे संपर्क कर सकते हैं. |
| `onboarding.signIn.label` | Mobile number | मोबाइल नंबर | मोबाइल नंबर |
| `onboarding.signIn.tip` | Use the number parents already have saved, so reminders feel familiar. | पालकांकडे आधीच सेव्ह असलेला नंबर वापरा, म्हणजे आठवण ओळखीची वाटेल. | वह नंबर इस्तेमाल करें जो अभिभावकों के पास पहले से सेव है, ताकि रिमाइंडर जाना-पहचाना लगे. |
| `onboarding.signIn.cta` | Send code | कोड पाठवा | कोड भेजें |
| `onboarding.signIn.terms` | By continuing you agree to the Terms and Privacy Policy. | पुढे जाऊन तुम्ही अटी आणि गोपनीयता धोरण मान्य करता. | आगे बढ़कर आप शर्तें और प्राइवेसी पॉलिसी मानते हैं. |
| `onboarding.signIn.invalid` | Enter a 10-digit mobile number starting with 6, 7, 8 or 9. | 6, 7, 8 किंवा 9 ने सुरू होणारा 10 अंकी मोबाइल नंबर टाका. | 6, 7, 8 या 9 से शुरू होने वाला 10 अंकों का मोबाइल नंबर डालें. |
| `onboarding.signIn.sendFailed` | Couldn't send the code. Check your internet and try again. | कोड पाठवता आला नाही. इंटरनेट तपासा आणि पुन्हा प्रयत्न करा. | कोड नहीं भेजा जा सका. इंटरनेट जाँचें और फिर कोशिश करें. |
| `onboarding.otp.title` | Enter the code | कोड टाका | कोड डालें |
| `onboarding.otp.sentTo` | Sent to {{phone}} | {{phone}} वर पाठवला | {{phone}} पर भेजा गया |
| `onboarding.otp.change` | Change number | नंबर बदला | नंबर बदलें |
| `onboarding.otp.a11y` | 6-digit code | 6 अंकी कोड | 6 अंकों का कोड |
| `onboarding.otp.resendIn` | Resend code in {{time}} | {{time}} नंतर कोड पुन्हा पाठवा | {{time}} में कोड फिर भेजें |
| `onboarding.otp.resend` | Resend code | कोड पुन्हा पाठवा | कोड फिर भेजें |
| `onboarding.otp.resent` | A new code is on its way. | नवीन कोड पाठवला आहे. | नया कोड भेज दिया गया है. |
| `onboarding.otp.cta` | Verify | तपासा | जाँचें |
| `onboarding.otp.wrong` | That code isn't right. Check the SMS and try again. | हा कोड बरोबर नाही. SMS तपासा आणि पुन्हा प्रयत्न करा. | यह कोड सही नहीं है. SMS देखें और फिर कोशिश करें. |
| `onboarding.otp.tooMany` | Too many tries. Ask for a new code. | खूप प्रयत्न झाले. नवीन कोड मागवा. | बहुत कोशिशें हो गईं. नया कोड मँगाएँ. |
| `onboarding.otp.mockHint` | Test build: the code is 123456. | टेस्ट बिल्ड: कोड 123456 आहे. | टेस्ट बिल्ड: कोड 123456 है. |
| `onboarding.class.title` | About your classes | तुमच्या क्लासेसबद्दल | आपकी क्लासेस के बारे में |
| `onboarding.class.body` | This is how your name appears on reminders and receipts. | आठवणी आणि पावत्यांवर तुमचे नाव असे दिसेल. | रिमाइंडर और रसीदों पर आपका नाम ऐसे दिखेगा. |
| `onboarding.class.name` | Your name | तुमचे नाव | आपका नाम |
| `onboarding.class.className` | Class name | क्लासचे नाव | क्लास का नाम |
| `onboarding.class.classNameHelper` | Parents see this in every message. | प्रत्येक मेसेजमध्ये पालकांना हे दिसते. | अभिभावकों को यह हर मैसेज में दिखता है. |
| `onboarding.class.classNamePh` | {{name}}'s Classes | {{name}} क्लासेस | {{name}} क्लासेस |
| `onboarding.class.town` | Town or city | गाव किंवा शहर | गाँव या शहर |
| `onboarding.class.teach` | What do you teach? | तुम्ही काय शिकवता? | आप क्या पढ़ाते हैं? |
| `onboarding.class.teaches.school` | School subjects | शालेय विषय | स्कूल के विषय |
| `onboarding.class.teaches.competitive` | Competitive exams | स्पर्धा परीक्षा | प्रतियोगी परीक्षाएँ |
| `onboarding.class.teaches.arts` | Music or dance | संगीत किंवा नृत्य | संगीत या नृत्य |
| `onboarding.class.teaches.languages` | Languages | भाषा | भाषाएँ |
| `onboarding.class.teaches.other` | Other | इतर | अन्य |
| `onboarding.upi.title` | Where should fees go? | फी कुठे जमा व्हावी? | फ़ीस कहाँ जमा हो? |
| `onboarding.upi.body` | Parents pay straight into this UPI ID. Gurukool never holds your money. | पालक थेट या UPI ID वर पैसे भरतात. Gurukool तुमचे पैसे कधीच ठेवत नाही. | अभिभावक सीधे इस UPI ID पर भुगतान करते हैं. Gurukool आपका पैसा कभी नहीं रखता. |
| `onboarding.upi.label` | UPI ID | UPI ID | UPI ID |
| `onboarding.upi.helper` | Find it in GPay, PhonePe or Paytm under your profile. | GPay, PhonePe किंवा Paytm मध्ये प्रोफाइलमध्ये सापडेल. | GPay, PhonePe या Paytm में प्रोफ़ाइल में मिलेगा. |
| `onboarding.upi.invalid` | A UPI ID looks like name@bank, for example sunita.k@okaxis. | UPI ID असा दिसतो: name@bank, उदा. sunita.k@okaxis. | UPI ID ऐसा दिखता है: name@bank, जैसे sunita.k@okaxis. |
| `onboarding.upi.checkTitle` | Check it's right | बरोबर आहे का ते तपासा | सही है या नहीं, जाँचें |
| `onboarding.upi.checkBody` | Scan this test code with your own UPI app. It should show “{{name}}”. Don't pay. | हा टेस्ट कोड तुमच्या UPI ॲपने स्कॅन करा. त्यात “{{name}}” दिसले पाहिजे. पैसे भरू नका. | यह टेस्ट कोड अपने UPI ऐप से स्कैन करें. उसमें “{{name}}” दिखना चाहिए. भुगतान न करें. |
| `onboarding.upi.checkEmpty` | Type your UPI ID to see a test code. | टेस्ट कोड पाहण्यासाठी UPI ID टाका. | टेस्ट कोड देखने के लिए UPI ID डालें. |
| `onboarding.upi.safe` | No KYC, no fees. Money reaches you instantly. | KYC नाही, शुल्क नाही. पैसे लगेच तुमच्या खात्यात. | न KYC, न शुल्क. पैसा तुरंत आपके खाते में. |
| `onboarding.upi.cta` | Looks right, continue | बरोबर आहे, पुढे | सही है, आगे |
| `onboarding.upi.later` | I'll add it later | नंतर टाकेन | बाद में डालूँगा |
| `onboarding.batch.title` | Create your first batch | तुमची पहिली बॅच तयार करा | अपना पहला बैच बनाएँ |
| `onboarding.batch.body` | A batch is a group you teach together. You can add more later. | बॅच म्हणजे तुम्ही एकत्र शिकवता तो गट. नंतर आणखी जोडू शकता. | बैच यानी वह समूह जिसे आप साथ पढ़ाते हैं. बाद में और जोड़ सकते हैं. |
| `onboarding.batch.name` | Batch name | बॅचचे नाव | बैच का नाम |
| `onboarding.batch.namePh` | Evening Maths | संध्याकाळ गणित | शाम का गणित |
| `onboarding.batch.days` | Days | दिवस | दिन |
| `onboarding.batch.starts` | Starts | सुरुवात | शुरू |
| `onboarding.batch.ends` | Ends | शेवट | खत्म |
| `onboarding.batch.fee` | Monthly fee | मासिक फी | मासिक फ़ीस |
| `onboarding.batch.dueDay` | Fee due on | फी भरण्याची तारीख | फ़ीस की तारीख |
| `onboarding.batch.noDays` | Pick at least one day. | किमान एक दिवस निवडा. | कम से कम एक दिन चुनें. |
| `onboarding.batch.endBeforeStart` | The class must end after it starts. | क्लास सुरू झाल्यानंतरच संपला पाहिजे. | क्लास शुरू होने के बाद ही खत्म हो सकती है. |
| `onboarding.batch.feeInvalid` | Enter the monthly fee in rupees. | मासिक फी रुपयांत टाका. | मासिक फ़ीस रुपयों में डालें. |
| `onboarding.batch.cta` | Create batch | बॅच तयार करा | बैच बनाएँ |
| `onboarding.batch.dueDays.d1` | 1st | 1 तारीख | 1 तारीख |
| `onboarding.batch.dueDays.d5` | 5th | 5 तारीख | 5 तारीख |
| `onboarding.batch.dueDays.d7` | 7th | 7 तारीख | 7 तारीख |
| `onboarding.batch.dueDays.d10` | 10th | 10 तारीख | 10 तारीख |
| `onboarding.batch.dueDays.d15` | 15th | 15 तारीख | 15 तारीख |
| `onboarding.batch.dueDayHelper` | Reminders go out on this day each month. | दर महिन्याला या दिवशी आठवण जाते. | हर महीने इसी दिन रिमाइंडर जाता है. |
| `onboarding.students.title` | Add students to {{batch}} | {{batch}} मध्ये विद्यार्थी जोडा | {{batch}} में छात्र जोड़ें |
| `onboarding.students.body` | Pick the quickest way. You only need each child's name and a parent's number. | सगळ्यात सोपा मार्ग निवडा. फक्त मुलाचे नाव आणि पालकाचा नंबर लागतो. | सबसे आसान तरीका चुनें. बस बच्चे का नाम और अभिभावक का नंबर चाहिए. |
| `onboarding.students.contacts` | Pick parents from contacts | कॉन्टॅक्ट्समधून पालक निवडा | कॉन्टैक्ट्स से अभिभावक चुनें |
| `onboarding.students.contactsSub` | Choose many at once, then add names | एकाच वेळी अनेक निवडा, मग नावे टाका | एक साथ कई चुनें, फिर नाम डालें |
| `onboarding.students.fastest` | Fastest | सर्वात जलद | सबसे तेज़ |
| `onboarding.students.paste` | Paste a list | यादी पेस्ट करा | सूची पेस्ट करें |
| `onboarding.students.pasteSub` | From WhatsApp or a notebook | WhatsApp किंवा वहीतून | WhatsApp या कॉपी से |
| `onboarding.students.one` | Add one by one | एकेक करून जोडा | एक-एक करके जोड़ें |
| `onboarding.students.oneSub` | Fill a short form for each student | प्रत्येक विद्यार्थ्यासाठी छोटा फॉर्म | हर छात्र के लिए छोटा फ़ॉर्म |
| `onboarding.students.skip` | Skip, I'll do it later | वगळा, नंतर करेन | छोड़ें, बाद में करूँगा |
<!-- copy-table:end -->
