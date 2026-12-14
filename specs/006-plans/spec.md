# 006 — Plans and Pro (Play Billing mocked)
Status: In progress · Screens: G33–G37, `usePlan()` · Depends on: 002, 003, 005

## Goal
A tutor on the free plan always knows what Pro adds and meets it exactly where it helps — at the 16th student, on
the reminder settings, on the report — and can buy it, see it, switch it and cancel it. Every Pro gate reads one
hook, `usePlan()`. Purchases are mocked behind a billing repository so the app stays in Expo Go; spec 105 swaps in
Play Billing (RevenueCat) and the server entitlement.

## Out of scope
- Real purchases, receipts validation, grace periods and the server entitlement (spec 105).
- Automatic sends that Pro switches on (spec 104). Pro changes what G29 says and what the receipts show now; the
  sends themselves arrive with 104.
- Referral months, promo codes, a free trial (not in the product spec; revisit after launch).
- Gating absence messages: the free plan keeps the one-tap message from the tutor's own WhatsApp (spec 004), as with
  fee reminders; Pro's absence messages are the automatic ones (spec 104). The pricing table's "Absence messages —
  Pro" means automatic.

## User stories
- As a free tutor, I want to see what Pro gives me and its price, so that I can decide in a minute.
- As a free tutor with 15 students, I want to be told clearly when I hit the limit — and that nothing is lost.
- As a Pro tutor, I want my class name alone on receipts and a monthly report I can send to my CA.
- As a Pro tutor, I want to switch to yearly, or cancel, without hunting through Play.

## Screens

### G33 — Gurukool Pro (`/paywall?reason=`, full-screen modal)
Close (×) · overline "GURUKOOL PRO" · title "Get paid on time, without lifting a finger" · five benefit rows with
icons: Unlimited students ("The free plan stops at 15") · Reminders go out on their own ("On the due day and after,
on your schedule") · Absent and holiday messages ("Parents are told without you typing") · Your class name on
receipts ("No Gurukool branding") · Monthly Excel report ("For your accounts or your CA") · **Choose a plan**: two
radio cards — Monthly ₹149 per month (selected by default) · Yearly ₹1,199 "₹100 a month" with the badge "2 months
free" · note "Cancel anytime from Google Play. Your data stays if you go back to the free plan." · footer **Start
Pro · ₹149/month** (or "· ₹1,199/year") and **Restore purchase** (text button).
- Purchasing: the button shows a spinner and the screen ignores taps. Success → G36. The tutor cancelled the Play
  sheet → back to G33 silently. Failure → toast "The purchase didn't go through. You haven't been charged." Restore
  with nothing to restore → toast "No Pro purchase found on this Google account."
- Already Pro (opened from a stale link) → replaced by G37.
- `reason` (`limit`, `reminders`, `report`, `profile`) is recorded for analytics only.

### G34 — Student limit reached (`/plan-limit?name=&count=`, sheet)
Shown instead of adding when a free tutor with 15 active students adds one more (G16 Add, G17 Save, G18 Save all,
G19 Rejoin, G07 Add a student): title "You've reached 15 students" · "The free plan covers 15 students. Ishaan would
be your 16th. Upgrade to keep adding students and let reminders go out on their own." (without a name: "…A new
student would be your 16th…"; bulk: "You can add {{left}} more on the free plan; you picked {{count}}.") · chips
Unlimited students · Automatic reminders · "From ₹149 a month" · **See Pro plans** (→ G33, `reason=limit`) · **Not
now** (closes; the form keeps what was typed).
- Students who left don't count. Over the limit after Pro ends (e.g. 26 students): nobody is removed; G16 shows a
  note "You have 26 students on the free plan. They all stay; to add more, go Pro or mark some as left." and adding
  opens G34.

### G35 — Automatic reminders are part of Pro (card on G29)
On G29, for free tutors, the info note becomes a card: title "Automatic reminders are part of Pro" · "On the free
plan, Gurukool gets each reminder ready and you send it from your WhatsApp with one tap. With Pro, they go out on
schedule while you teach." · **Try Pro · ₹149/month** (→ G33, `reason=reminders`) · **Keep sending them myself**
(hides the card for this visit). Pro tutors see a short note instead: "Pro sends these for you at the time below."

### G36 — You're on Pro (`/pro-welcome`, after a purchase)
Check badge · "You're on Pro" · "Thank you, Sunita. Here's what changed just now." · three rows: Automatic reminders
are on ("Due day and 5 days after, at 10:00 am" — from G29's settings) · Unlimited students ("Add {{name}} and
anyone else" when they came from G34, else "Add as many as you teach") · Receipts show {{class}} only ("Starting
with the next receipt") · **Review the reminder schedule** (text → G29) · footer **Done** (→ back to where the
paywall opened from, or Home).

### G37 — Your plan (`/manage-plan`)
Plan card: "GURUKOOL PRO · MONTHLY" (or YEARLY) with chip **Active** (or **Ends {{date}}** when cancelled) · "₹149
a month" · "Renews on 18 Dec 2026 through Google Play" (or "Pro ends on 18 Dec 2026. You won't be charged again.") ·
two stats: Students {{n}} "No limit" · Sent for you {{n}} "messages this month" (0 until spec 104) · rows: **Switch
to yearly** "₹1,199 a year · save ₹589" (monthly only; → confirm sheet "Switch to yearly? From {{date}} you'll pay
₹1,199 a year." → toast "You'll move to yearly on {{date}}") · **Payment and invoices** "Managed in Google Play"
(opens Play subscriptions) · **Cancel Pro** (danger) "You keep Pro until {{date}}" → inline confirm "If you cancel,
nothing is deleted. You go back to sending reminders yourself, and you keep all students." **Cancel Pro** / **Keep
Pro** → toast "Pro will end on {{date}}" · when cancelled: **Keep Pro** (resubscribe) instead of Cancel.
- Free tutors opening it → replaced by G33.
- In spec 105 "Cancel" opens Play's subscription page (apps can't cancel Play subscriptions themselves); the mock
  cancels directly so the states can be tested in Expo Go.

### Elsewhere
- **G27:** the plan line links to G37 for Pro ("Pro · renews 18 Dec 2026", "Pro · ends 18 Dec 2026").
- **G12 receipts:** "Made with Gurukool · anveshlabs.com" only on the free plan.
- **G13 report:** **Download report (Excel)** — Pro: writes `Gurukool-{{class}}-2026-11.csv` (UTF-8 with BOM so
  Excel shows Marathi) and opens the share sheet; free: the button shows a small "PRO" chip and opens G33
  (`reason=report`).
- **G99 debug:** Make Pro (monthly / yearly), Back to free, Expire Pro now, and "Next purchase: succeed / cancel /
  fail".

## Data & contracts
- `Tutor` gains `planPeriod?: 'monthly' | 'yearly'`, `planCancelled?: boolean`, `planSwitchTo?: 'yearly'` (pending
  switch at renewal). `plan` and `planRenewsAt` exist.
- New `BillingRepository`:
  - `products()` → `[{ id: 'pro_monthly', period: 'monthly', price }, { id: 'pro_yearly', period: 'yearly', price }]`
    (prices from `PRICES`);
  - `purchase(productId)` → `{ status: 'purchased', tutor } | { status: 'cancelled' } | throws`;
  - `restore()` → `{ status: 'restored', tutor } | { status: 'none' }`;
  - `cancel()`, `resume()`, `switchToYearly()` → tutor.
  The mock sets the plan, period and renewal (+1 month / +1 year from today), and keeps the purchase on the mock
  "Google account" so Restore finds it after Back to free. Contract tests cover each.

## Business rules (packages/shared/src/rules/limits.ts)
- `effectivePlan(tutor, now)` → `'pro'` while `plan === 'pro'` and (`!planCancelled` or `now < planRenewsAt`); else
  `'free'`. Everything reads the effective plan.
- `canAddStudents(plan, active, n = 1)` and `slotsLeft(plan, active)` (`Infinity` on Pro, never negative).
- `hasFeature(plan, feature)` (exists).
- `renewalDate(from, period)` → +1 calendar month (clamped to the month's last day) or +1 year.
- `reportCsv(rows, locale)` in `rules/report.ts`: columns Student, Parent, Phone, Batch, Month, Fee, Paid, Status,
  Paid on, Method; amounts in rupees; status words in the locale; quoted fields; `﻿` first.

## `usePlan()`
`{ plan, isPro, isPending, activeStudents, limit, slotsLeft, canAddStudent, canAdd(n), has(feature), renewsAt,
period, cancelled }` from the tutor (effective plan) and the student list. Every Pro gate and plan line reads it.
`useAddGuard()` returns `guard(nameOrCount, proceed)` that either runs `proceed` or opens G34.

## Analytics events
Reserved for 106: `paywall_viewed { reason }`, `plan_selected { period }`, `purchase_started`, `purchase_completed
{ period }`, `purchase_cancelled`, `purchase_failed`, `restore { found }`, `limit_reached { source }`,
`pro_cancelled`, `pro_resumed`, `switched_to_yearly`, `report_downloaded`.

## Acceptance criteria
- AC-006.1 `usePlan()` gives the effective plan and limits; a cancelled Pro stays Pro until its renewal date.
- AC-006.2 G33 shows benefits and both plans, buys the selected plan (mock), handles cancelled and failed purchases
  and Restore, and lands on G36; G36 shows the real schedule and returns where the paywall was opened from.
- AC-006.3 Adding a 16th active student from G16, G17, G18, G19 (Rejoin) or G07 opens G34 instead; G34 names the
  student; Not now keeps the form; See Pro plans opens G33; Pro tutors are never stopped.
- AC-006.4 Over the limit on the free plan: nothing is removed; G16 shows the note.
- AC-006.5 G29 shows the G35 card to free tutors and a note to Pro tutors; receipts are unbranded on Pro.
- AC-006.6 G13's Excel download shares a CSV on Pro and opens G33 on free.
- AC-006.7 G37 shows the plan, stats, switch to yearly, Play link, cancel with confirm, and resume; free → G33.
- AC-006.8 All copy in en/mr/hi; web pass at 360×800 (en, mr) and a device check in Expo Go recorded in tasks.md.

## Copy
Locale files are the source; this table is generated with
`node scripts/copy-table.mjs --write specs/006-plans/spec.md plan`.

<!-- copy-table:start -->
| key | en | mr | hi |
|---|---|---|---|
| `plan.paywall.overline` | GURUKOOL PRO | GURUKOOL PRO | GURUKOOL PRO |
| `plan.paywall.title` | Get paid on time, without lifting a finger | काहीही न करता वेळेवर फी मिळवा | बिना कुछ किए समय पर फ़ीस पाएँ |
| `plan.paywall.close` | Close | बंद करा | बंद करें |
| `plan.paywall.choose` | Choose a plan | प्लॅन निवडा | प्लान चुनें |
| `plan.paywall.monthly` | Monthly | मासिक | मासिक |
| `plan.paywall.yearly` | Yearly | वार्षिक | वार्षिक |
| `plan.paywall.perMonth` | per month | दरमहा | प्रति माह |
| `plan.paywall.yearlyMonthly` | {{amount}} a month | महिन्याला {{amount}} | {{amount}} प्रति माह |
| `plan.paywall.free2` | 2 months free | 2 महिने मोफत | 2 महीने मुफ़्त |
| `plan.paywall.note` | Cancel anytime from Google Play. Your data stays if you go back to the free plan. | Google Play मधून कधीही रद्द करा. मोफत प्लॅनवर परत आलात तरी तुमचा डेटा राहतो. | Google Play से कभी भी रद्द करें. फ़्री प्लान पर लौटने पर भी आपका डेटा रहता है. |
| `plan.paywall.startMonthly` | Start Pro · {{price}}/month | Pro सुरू करा · {{price}}/महिना | Pro शुरू करें · {{price}}/माह |
| `plan.paywall.startYearly` | Start Pro · {{price}}/year | Pro सुरू करा · {{price}}/वर्ष | Pro शुरू करें · {{price}}/साल |
| `plan.paywall.restore` | Restore purchase | आधीची खरेदी परत आणा | पिछली ख़रीद वापस लाएँ |
| `plan.paywall.failed` | The purchase didn't go through. You haven't been charged. | खरेदी पूर्ण झाली नाही. तुमच्याकडून पैसे घेतलेले नाहीत. | ख़रीद पूरी नहीं हुई. आपसे पैसे नहीं लिए गए. |
| `plan.paywall.noRestore` | No Pro purchase found on this Google account. | या Google खात्यावर Pro ची खरेदी सापडली नाही. | इस Google खाते पर Pro की ख़रीद नहीं मिली. |
| `plan.paywall.restored` | Pro restored | Pro परत आले | Pro वापस आ गया |
| `plan.benefit.students` | Unlimited students | हवे तितके विद्यार्थी | जितने चाहें उतने छात्र |
| `plan.benefit.studentsSub` | The free plan stops at {{limit}} | मोफत प्लॅनमध्ये {{limit}} पर्यंतच | फ़्री प्लान में सिर्फ़ {{limit}} तक |
| `plan.benefit.auto` | Reminders go out on their own | आठवणी आपोआप जातात | रिमाइंडर अपने आप जाते हैं |
| `plan.benefit.autoSub` | On the due day and after, on your schedule | फीच्या दिवशी आणि नंतर, तुमच्या वेळेनुसार | फ़ीस की तारीख़ पर और बाद में, आपके समय पर |
| `plan.benefit.absent` | Absent and holiday messages | गैरहजेरी आणि सुट्टीचे मेसेज | ग़ैरहाज़िरी और छुट्टी के मैसेज |
| `plan.benefit.absentSub` | Parents are told without you typing | तुम्ही न लिहिता पालकांना कळते | आपके लिखे बिना अभिभावकों को पता चलता है |
| `plan.benefit.brand` | Your class name on receipts | पावतीवर फक्त तुमच्या क्लासचे नाव | रसीद पर सिर्फ़ आपकी क्लास का नाम |
| `plan.benefit.brandSub` | No Gurukool branding | Gurukool चे नाव नाही | Gurukool का नाम नहीं |
| `plan.benefit.report` | Monthly Excel report | मासिक Excel रिपोर्ट | मासिक Excel रिपोर्ट |
| `plan.benefit.reportSub` | For your accounts or your CA | तुमच्या हिशोबासाठी किंवा CA साठी | आपके हिसाब या CA के लिए |
| `plan.limit.title` | You've reached {{limit}} students | तुमचे {{limit}} विद्यार्थी पूर्ण झाले | आपके {{limit}} छात्र पूरे हो गए |
| `plan.limit.bodyName` | The free plan covers {{limit}} students. {{name}} would be your {{next}}. Upgrade to keep adding students and let reminders go out on their own. | मोफत प्लॅनमध्ये {{limit}} विद्यार्थी येतात. {{name}} तुमचा {{next}} विद्यार्थी असेल. आणखी विद्यार्थी जोडण्यासाठी आणि आठवणी आपोआप पाठवण्यासाठी Pro घ्या. | फ़्री प्लान में {{limit}} छात्र आते हैं. {{name}} आपका {{next}} छात्र होगा. और छात्र जोड़ने और रिमाइंडर अपने आप भेजने के लिए Pro लें. |
| `plan.limit.body` | The free plan covers {{limit}} students. A new student would be your {{next}}. Upgrade to keep adding students and let reminders go out on their own. | मोफत प्लॅनमध्ये {{limit}} विद्यार्थी येतात. नवीन विद्यार्थी तुमचा {{next}} असेल. आणखी विद्यार्थी जोडण्यासाठी आणि आठवणी आपोआप पाठवण्यासाठी Pro घ्या. | फ़्री प्लान में {{limit}} छात्र आते हैं. नया छात्र आपका {{next}} होगा. और छात्र जोड़ने और रिमाइंडर अपने आप भेजने के लिए Pro लें. |
| `plan.limit.bodyBulk` | You can add {{left}} more on the free plan; you picked {{count}}. Upgrade to add them all and let reminders go out on their own. | मोफत प्लॅनवर आणखी {{left}} जोडता येतील; तुम्ही {{count}} निवडले. सगळे जोडण्यासाठी आणि आठवणी आपोआप पाठवण्यासाठी Pro घ्या. | फ़्री प्लान पर {{left}} और जोड़ सकते हैं; आपने {{count}} चुने. सभी जोड़ने और रिमाइंडर अपने आप भेजने के लिए Pro लें. |
| `plan.limit.ordinal` | {{n}}th | {{n}} वा | {{n}}वाँ |
| `plan.limit.from` | From {{price}} a month | महिन्याला {{price}} पासून | {{price}} प्रति माह से |
| `plan.limit.see` | See Pro plans | Pro प्लॅन पाहा | Pro प्लान देखें |
| `plan.limit.notNow` | Not now | आत्ता नको | अभी नहीं |
| `plan.limit.over` | You have {{count}} students on the free plan. They all stay; to add more, go Pro or mark some as left. | मोफत प्लॅनवर तुमचे {{count}} विद्यार्थी आहेत. ते सगळे राहतील; आणखी जोडण्यासाठी Pro घ्या किंवा काहींना "क्लास सोडला" म्हणून नोंदवा. | फ़्री प्लान पर आपके {{count}} छात्र हैं. सभी रहेंगे; और जोड़ने के लिए Pro लें या कुछ को "क्लास छोड़ दी" के रूप में दर्ज करें. |
| `plan.feature.title` | Automatic reminders are part of Pro | आपोआप आठवणी Pro मध्ये आहेत | अपने आप रिमाइंडर Pro में हैं |
| `plan.feature.body` | On the free plan, Gurukool gets each reminder ready and you send it from your WhatsApp with one tap. With Pro, they go out on schedule while you teach. | मोफत प्लॅनवर Gurukool प्रत्येक आठवण तयार ठेवते आणि तुम्ही एका टॅपने तुमच्या WhatsApp वरून पाठवता. Pro मध्ये तुम्ही शिकवत असताना त्या वेळेवर जातात. | फ़्री प्लान पर Gurukool हर रिमाइंडर तैयार रखता है और आप एक टैप में अपने WhatsApp से भेजते हैं. Pro में आप पढ़ाते रहें, वे समय पर चले जाते हैं. |
| `plan.feature.try` | Try Pro · {{price}}/month | Pro घ्या · {{price}}/महिना | Pro लें · {{price}}/माह |
| `plan.feature.keep` | Keep sending them myself | मीच पाठवत राहीन | मैं ख़ुद ही भेजता रहूँगा |
| `plan.feature.proNote` | Pro sends these for you at the time below. | Pro हे तुमच्यासाठी खालील वेळी पाठवते. | Pro ये आपके लिए नीचे दिए समय पर भेजता है. |
| `plan.chip` | PRO | PRO | PRO |
| `plan.welcome.title` | You're on Pro | तुम्ही Pro वर आहात | आप Pro पर हैं |
| `plan.welcome.thanks` | Thank you, {{name}}. Here's what changed just now. | धन्यवाद, {{name}}. आत्ता हे बदलले: | धन्यवाद, {{name}}. अभी यह बदला: |
| `plan.welcome.auto` | Automatic reminders are on | आपोआप आठवणी सुरू आहेत | अपने आप रिमाइंडर चालू हैं |
| `plan.welcome.autoSub` | {{which}}, at {{time}} | {{which}}, {{time}} वाजता | {{which}}, {{time}} बजे |
| `plan.welcome.dueDay` | Due day | फीचा दिवस | फ़ीस की तारीख़ |
| `plan.welcome.after5` | 5 days after | 5 दिवसांनी | 5 दिन बाद |
| `plan.welcome.after10` | 10 days after | 10 दिवसांनी | 10 दिन बाद |
| `plan.welcome.none` | All switched off — turn them on in Reminders | सर्व बंद आहेत — आठवणींमध्ये सुरू करा | सभी बंद हैं — रिमाइंडर में चालू करें |
| `plan.welcome.students` | Unlimited students | हवे तितके विद्यार्थी | जितने चाहें उतने छात्र |
| `plan.welcome.studentsName` | Add {{name}} and anyone else | {{name}} आणि इतर कोणालाही जोडा | {{name}} और किसी को भी जोड़ें |
| `plan.welcome.studentsSub` | Add as many as you teach | तुम्ही शिकवता तितके जोडा | जितने पढ़ाते हैं, उतने जोड़ें |
| `plan.welcome.receipts` | Receipts show {{class}} only | पावतीवर फक्त {{class}} | रसीद पर सिर्फ़ {{class}} |
| `plan.welcome.receiptsSub` | Starting with the next receipt | पुढच्या पावतीपासून | अगली रसीद से |
| `plan.welcome.review` | Review the reminder schedule | आठवणींची वेळ पाहा | रिमाइंडर का समय देखें |
| `plan.welcome.done` | Done | झाले | हो गया |
| `plan.manage.title` | Your plan | तुमचा प्लॅन | आपका प्लान |
| `plan.manage.monthly` | GURUKOOL PRO · MONTHLY | GURUKOOL PRO · मासिक | GURUKOOL PRO · मासिक |
| `plan.manage.yearly` | GURUKOOL PRO · YEARLY | GURUKOOL PRO · वार्षिक | GURUKOOL PRO · वार्षिक |
| `plan.manage.active` | Active | सुरू | चालू |
| `plan.manage.ends` | Ends {{date}} | {{date}} ला संपेल | {{date}} को ख़त्म |
| `plan.manage.priceMonthly` | {{price}} a month | महिन्याला {{price}} | {{price}} प्रति माह |
| `plan.manage.priceYearly` | {{price}} a year | वर्षाला {{price}} | {{price}} प्रति वर्ष |
| `plan.manage.renews` | Renews on {{date}} through Google Play | {{date}} ला Google Play द्वारे नूतनीकरण | {{date}} को Google Play से रिन्यू |
| `plan.manage.switchPending` | Moves to yearly on {{date}} | {{date}} पासून वार्षिक | {{date}} से वार्षिक |
| `plan.manage.endsLong` | Pro ends on {{date}}. You won't be charged again. | Pro {{date}} ला संपेल. पुन्हा पैसे घेतले जाणार नाहीत. | Pro {{date}} को ख़त्म होगा. आपसे दोबारा पैसे नहीं लिए जाएँगे. |
| `plan.manage.students` | Students | विद्यार्थी | छात्र |
| `plan.manage.noLimit` | No limit | मर्यादा नाही | कोई सीमा नहीं |
| `plan.manage.sent` | Sent for you | तुमच्यासाठी पाठवले | आपके लिए भेजे |
| `plan.manage.sentSub` | messages this month | या महिन्यातील मेसेज | इस महीने के मैसेज |
| `plan.manage.switch` | Switch to yearly | वार्षिक प्लॅनवर जा | वार्षिक प्लान पर जाएँ |
| `plan.manage.switchSub` | {{price}} a year · save {{saving}} | वर्षाला {{price}} · {{saving}} वाचवा | {{price}} प्रति वर्ष · {{saving}} बचाएँ |
| `plan.manage.switchConfirm` | Switch to yearly? From {{date}} you'll pay {{price}} a year. | वार्षिक प्लॅनवर जायचे? {{date}} पासून वर्षाला {{price}} भराल. | वार्षिक प्लान पर जाएँ? {{date}} से आप {{price}} प्रति वर्ष देंगे. |
| `plan.manage.switchYes` | Switch to yearly | वार्षिक करा | वार्षिक करें |
| `plan.manage.switched` | You'll move to yearly on {{date}} | {{date}} पासून तुम्ही वार्षिक प्लॅनवर असाल | {{date}} से आप वार्षिक प्लान पर होंगे |
| `plan.manage.billing` | Payment and invoices | पेमेंट आणि बिले | भुगतान और बिल |
| `plan.manage.billingSub` | Managed in Google Play | Google Play मध्ये | Google Play में |
| `plan.manage.cancel` | Cancel Pro | Pro रद्द करा | Pro रद्द करें |
| `plan.manage.cancelSub` | You keep Pro until {{date}} | {{date}} पर्यंत Pro राहील | {{date}} तक Pro रहेगा |
| `plan.manage.cancelConfirm` | If you cancel, nothing is deleted. You go back to sending reminders yourself, and you keep all students. | रद्द केल्यास काहीही डिलीट होत नाही. तुम्ही पुन्हा स्वतः आठवणी पाठवाल आणि सर्व विद्यार्थी राहतील. | रद्द करने पर कुछ भी डिलीट नहीं होता. आप फिर से ख़ुद रिमाइंडर भेजेंगे और सभी छात्र रहेंगे. |
| `plan.manage.keep` | Keep Pro | Pro ठेवा | Pro रखें |
| `plan.manage.cancelled` | Pro will end on {{date}} | Pro {{date}} ला संपेल | Pro {{date}} को ख़त्म होगा |
| `plan.manage.resumed` | Pro will renew on {{date}} | Pro {{date}} ला नूतनीकरण होईल | Pro {{date}} को रिन्यू होगा |
| `plan.report.download` | Download report (Excel) | रिपोर्ट डाउनलोड करा (Excel) | रिपोर्ट डाउनलोड करें (Excel) |
| `plan.report.col.student` | Student | विद्यार्थी | छात्र |
| `plan.report.col.parent` | Parent | पालक | अभिभावक |
| `plan.report.col.phone` | Phone | फोन | फ़ोन |
| `plan.report.col.batch` | Batch | बॅच | बैच |
| `plan.report.col.month` | Month | महिना | महीना |
| `plan.report.col.fee` | Fee (₹) | फी (₹) | फ़ीस (₹) |
| `plan.report.col.paid` | Paid (₹) | भरले (₹) | भरा (₹) |
| `plan.report.col.status` | Status | स्थिती | स्थिति |
| `plan.report.col.paidOn` | Paid on | भरल्याची तारीख | भरने की तारीख़ |
| `plan.report.col.method` | Method | पद्धत | तरीक़ा |
| `plan.report.failed` | Couldn't create the report. Try again. | रिपोर्ट तयार झाली नाही. पुन्हा प्रयत्न करा. | रिपोर्ट नहीं बन पाई. फिर कोशिश करें. |
<!-- copy-table:end -->
