# 003 — Students and batches
Status: In progress · Screens: G16–G21 (+ paste list, edit student, edit batch) · Depends on: 002

## Goal
A tutor gets their whole class into Gurukool in minutes, mostly from their phone's contacts or a pasted list, and
keeps it right afterwards: each student's parent, fee and due day, who has left, and the batches they teach. Every
student added here starts producing monthly dues for spec 002.

## Out of scope
- The 15-student free limit and its paywall sheet (spec 006, behind `usePlan()`).
- Attendance and leave on the student page (spec 004) — the page leaves room for them.
- Archiving or deleting batches, and moving students between batches in bulk.
- Welcome messages for students added in bulk from contacts or a list (one tap per parent is too many; the add
  form offers it for one student).

## User stories
- As a tutor, I want to pick parents from my contacts, so that I don't type numbers I already have.
- As a tutor, I want to paste a list from WhatsApp or my notebook, so that a whole batch goes in at once.
- As a tutor, I want to add one student with their fee and joining date, so that their first month is prorated right.
- As a tutor, I want each student's page to show what they owe and their history, so that I can remind or record
  a payment from there.
- As a tutor, I want to mark a student who left, so that they stop getting fees but their unpaid ones remain.
- As a tutor, I want to see and edit my batches, so that new students start with the right days, time and fee.

## Screens

### G16 — Students (`/(tabs)/students`)
Header "Students" with "N students · M batches" above it, a Pick from contacts icon button (→ G18 with the filtered
batch; shown once there are students — the empty state has its own button) and a Batches icon button (→ G20) · search field
(student name, parent name or phone digits) · batch filter pills (All + each batch, single select) · list grouped
by batch (overline "{{batch}} · n"), each row a Fee row: avatar, name, "Class 8 · ₹1,200/month" (class omitted if
empty), and this month's due amount + status chip (none if no due this month) · a "Left · n" section at the end,
collapsed behind See all · FAB **Add student** → G17 with the filtered batch.
- **Empty (no students):** illustration block, "No students yet", **Add student** and **Pick from contacts**.
- **No results:** `students.list.noResults`. **Loading:** skeleton rows. **Error:** retry.
- Row → G19.

### G17 — Add student (`/student/new?batchId=`) and Edit student (`/student/[id]/edit`)
Top bar · **Student:** name (required), class (optional, free text) · **Batch** pills (required; defaults to the
param or the only batch; no batches → note + Create a batch → G21) · **Parent:** parent's name (required), WhatsApp
number (+91, required, `normalizeIndianMobile`), "Messages to this parent in" pills (Same as mine / English / मराठी /
हिंदी) · **Fees:** monthly fee (₹, default the batch fee, helper "Batch fee: ₹1,200"), due day pills 1/5/7/10/15
(default the batch's), joined on (date picker, default today, no future dates) · helper:
- new student joining after the 1st: "November fee will be ₹520 for the 13 days left." (`proratedFirstFee`);
- edit: "Fee changes apply from {{next month}}." (this month's due already exists).

Footer: (new only) toggle **Send a welcome message** (default on) · **Save student** / **Save changes**.
- Picking another batch resets fee and due day to that batch's unless the tutor changed them.
- Save → create/update → back → toast "Ishaan Joshi added." / "Changes saved."; with the toggle on, WhatsApp opens
  with the welcome message (parent's language): who joined, the fee and due day, and that reminders come on WhatsApp
  with a UPI link. When the first month is prorated, it also names that month's amount (`welcomeFirst`); when the
  first fee is already due (joined on or after the due day), it carries that fee's pay link and is logged as its
  due-day reminder, so the parent doesn't get a second message the same day (`welcomeFirstFee`, follow-up 10 Dec 2026).
- Errors under each field; `common.errorGeneric` above the button on failure.

### G18 — Pick parents from contacts (`/import-contacts?batchId=&source=contacts|paste`)
Two steps on one route.

**Step 1a — contacts** (`source=contacts`, default): permission request card (title, body, **Allow contacts**) →
system prompt. Granted: "Pick parents" top bar with "n selected" · intro · search · list of contacts that have an
Indian mobile (`normalizeIndianMobile` on each number; first valid one wins), each a row with avatar, name, number,
checkbox; numbers already used by a student show "Already a parent here" (still selectable — siblings) · footer
**Next: add n children's names** (disabled at 0). Denied: note + **Open settings** + **Paste a list instead**.
**Step 1b — paste** (`source=paste`): intro · multiline field · live result "n students found · m lines without a
mobile number" · **Review**. Parsing is `parsePastedList()` (below).

**Step 2 — names:** "Add children's names" · intro "n parents · batch Evening Maths. Fee ₹1,200/month from the batch."
· batch pills when the route had no batch · per parent: child's name field (prefilled from a pasted line),
parent's name field (prefilled from the contact / line), "Parent: … · +91 …" caption, remove button · footer
**Add n students** → creates every student with the batch fee and due day, joined today → back to where the flow
started → toast "n students added."
- Child's name and parent's name required per row; the first missing one scrolls into view with an error.

### G19 — Student (`/student/[id]`)
Top bar "Student" + edit icon (→ G17 edit) · avatar 56, name, "Class 10 · Morning Science" · **Parent** card: name,
phone, icon buttons WhatsApp (opens a chat, no text) and Call (`tel:`) · **This month** card: "November fee",
amount, status chip, one line by state —
- due/overdue: "Due on 5 November · 13 days late · 2 reminders sent"; buttons **Remind** (WhatsApp; one combined
  message for every unpaid month, logged like G10) and **Record payment** (→ G11 for the oldest open due);
- partial: "₹500 paid · ₹700 still due"; same buttons;
- claimed: "Parent says paid on …"; button **Check payment** (→ G09);
- paid: "Paid on 4 November"; button **View receipt** (→ G12);
- no due this month (joined later / left): "No fee this month — joined on …".

**Also unpaid** (earlier months, if any): one line each "October · ₹1,200 · Overdue" → G11 · **Payment history**:
every due newest first — month, amount, chip, and **Receipt** (→ G12) for each payment · bottom: **Mark as left**
(ghost, danger) → inline confirm "Stop Ishaan's monthly fees? Earlier unpaid fees stay." with **Yes, mark as left** /
Cancel → `active: false` → toast. A student who left shows a "Left the class" note and **Rejoin** instead.
- **Not found:** `common.notFound`. **Loading:** skeletons.

### G20 — Batches (`/batches`)
Top bar · one card per batch: name, "Mon–Fri · 5:00–6:30 pm", "11 students · ₹1,200/month", "82% paid" (this month,
green above 70 %, amber below) and a bar → G21 edit · FAB **New batch** → G21. **Empty:** `batches.list.empty`.

### G21 — New batch (`/batches/new`) and Edit batch (`/batches/[id]`)
The onboarding batch form (spec 001 G06), now a shared `BatchForm`: name, subject (optional), days, start/end time,
monthly fee, due day; note (new: `form.note`, edit: `form.editNote`) · **Create batch** / **Save changes** → back → toast.
Editing never changes existing students' fee or due day.

## Data & contracts
- No new entities. `Student.active=false` = left: `dueFor` creates no new dues (already the rule); `students.list()`
  returns everyone and the hooks split active / left.
- Repository additions: `batches.update(id, patch)`, `reminders.forDue(dueId)`.
- Contacts: `services/contacts.ts` wraps `expo-contacts` (`getPermission`, `requestPermission`, `listWithMobiles()` →
  `{ id, name, phones: string[] }`) so tests can replace it. Works in Expo Go.
- Query keys: `['students']`, `['batches']`, `['reminders', 'due', id]`, plus 002's fee keys after any change.

## Business rules (packages/shared/src/rules)
- `parsePastedList(text)` → `{ rows: { childName?, parentName?, phone }[], skipped: string[] }`: one row per line with
  an Indian mobile anywhere in it (+91, 0, spaces and dashes allowed); the rest of the line is split on `-`, `,`, `|`,
  `:`, tab or 2+ spaces into child name then parent name; blank lines ignored; a line with no valid mobile is skipped;
  duplicate phone+child lines are kept once. Tested with WhatsApp-style, notebook-style and Devanagari lines.
- `formatDays(days)` (mobile, `lib/schedule.ts`): runs of 3+ consecutive weekdays as "Mon–Fri", else a list.
- Welcome message: new `welcome` and `welcomeFirst` templates (en/mr/hi) in `rules/messages.ts`; `welcomeFirstFee`
  in `rules/reminders.ts` decides whether it names the first month and carries its link.
- First-month helper uses the existing `proratedFirstFee` (₹1,200 from 18 Nov → ₹520).
- The first due is dated the due day, or the joining day if the student joins after it (`dueFor`): joining on 18 Nov
  with fees due on the 5th → due 18 Nov, not 5 Nov, so it isn't overdue or chased on day one (owner's decision,
  device check 10 Dec 2026).

## Analytics events
Reserved for 106: `student_added { source: form | contacts | paste }`, `students_imported { count, source }`,
`student_left`, `student_rejoined`, `batch_created`, `batch_updated`.

## Acceptance criteria
- AC-003.1 G16 lists active students grouped by batch with this month's status, filters by batch, searches name /
  parent / phone digits, shows left students separately, and opens G19 on tap.
- AC-003.2 G17 validates name, parent name and mobile; defaults fee and due day from the batch; shows the prorated
  first-month amount for a mid-month joiner; saves a student whose first due is prorated and dated no earlier than the joining day; with the toggle on, opens
  WhatsApp with the welcome message to the parent's number (with the prorated first month and, if already due, its pay
  link, logged as a reminder).
- AC-003.3 Editing a student saves the change; a fee change applies to dues created after it (this month's stays).
- AC-003.4 G18 contacts: asks permission; denied shows Settings and paste; granted lists only contacts with an Indian
  mobile, marks existing parents, and the names step creates one student per picked parent with the batch's fee.
- AC-003.5 G18 paste: `parsePastedList` rules (Vitest); the screen shows found/skipped counts and creates the students.
- AC-003.6 G19 shows parent actions, this month by state (due, partial, claimed, paid, none), earlier unpaid months,
  history with receipts; Remind opens one combined WhatsApp message and logs every due; Record opens G11.
- AC-003.7 Mark as left stops new dues (next month has none) and moves the student to Left; Rejoin restores them.
- AC-003.8 G20 shows each batch's schedule, count, fee and % paid; G21 creates and edits batches; editing doesn't
  change existing students.
- AC-003.9 UI rules as before: tokens, labels, 48-pt targets, en/mr/hi complete, no clipping at 1.3× (manual).

## Copy
Generated from the locale files
(`node scripts/copy-table.mjs --write specs/003-students/spec.md students batches common.save common.cancel common.edit common.search common.call common.chatOnWhatsApp common.perMonth common.notFound`).
Parent messages (welcome) live in `packages/shared/src/rules/messages.ts`.

<!-- copy-table:start -->
| key | en | mr | hi |
|---|---|---|---|
| `common.save` | Save | सेव्ह करा | सेव करें |
| `common.cancel` | Cancel | रद्द करा | रद्द करें |
| `common.edit` | Edit | बदला | बदलें |
| `common.search` | Search | शोधा | खोजें |
| `common.call` | Call | कॉल करा | कॉल करें |
| `common.chatOnWhatsApp` | Chat on WhatsApp | WhatsApp वर बोला | WhatsApp पर बात करें |
| `common.perMonth` | {{amount}}/month | {{amount}}/महिना | {{amount}}/महीना |
| `common.notFound` | This no longer exists. | हे आता उपलब्ध नाही. | यह अब उपलब्ध नहीं है. |
| `students.list.title` | Students | विद्यार्थी | छात्र |
| `students.list.studentCount` | {{count}} students | {{count}} विद्यार्थी | {{count}} छात्र |
| `students.list.studentCount_one` | {{count}} student | {{count}} विद्यार्थी | {{count}} छात्र |
| `students.list.batchCount` | {{count}} batches | {{count}} बॅच | {{count}} बैच |
| `students.list.batchCount_one` | {{count}} batch | {{count}} बॅच | {{count}} बैच |
| `students.list.search` | Search by student or parent | विद्यार्थी किंवा पालकाच्या नावाने शोधा | छात्र या अभिभावक के नाम से खोजें |
| `students.list.all` | All | सर्व | सभी |
| `students.list.section` | {{batch}} · {{count}} | {{batch}} · {{count}} | {{batch}} · {{count}} |
| `students.list.noBatch` | No batch | बॅच नाही | बैच नहीं |
| `students.list.add` | Add student | विद्यार्थी जोडा | छात्र जोड़ें |
| `students.list.batches` | Batches | बॅच | बैच |
| `students.list.noResults` | No student or parent matches "{{q}}". | "{{q}}" शी जुळणारा विद्यार्थी किंवा पालक नाही. | "{{q}}" से मिलता कोई छात्र या अभिभावक नहीं. |
| `students.list.emptyTitle` | No students yet | अजून विद्यार्थी नाहीत | अभी कोई छात्र नहीं |
| `students.list.emptyBody` | Add them one by one, or pick their parents from your contacts. | एकेक करून जोडा, किंवा कॉन्टॅक्ट्समधून पालक निवडा. | एक-एक करके जोड़ें, या कॉन्टैक्ट्स से अभिभावक चुनें. |
| `students.list.import` | Pick from contacts | कॉन्टॅक्ट्समधून निवडा | कॉन्टैक्ट्स से चुनें |
| `students.list.rowMeta` | {{class}} · {{fee}}/month | {{class}} · {{fee}}/महिना | {{class}} · {{fee}}/महीना |
| `students.list.left` | Left · {{count}} | सोडून गेले · {{count}} | छोड़ चुके · {{count}} |
| `students.form.newTitle` | Add student | विद्यार्थी जोडा | छात्र जोड़ें |
| `students.form.editTitle` | Edit student | विद्यार्थी बदला | छात्र बदलें |
| `students.form.student` | Student | विद्यार्थी | छात्र |
| `students.form.name` | Student's full name | विद्यार्थ्याचे पूर्ण नाव | छात्र का पूरा नाम |
| `students.form.className` | Class or standard | इयत्ता | कक्षा |
| `students.form.classNamePh` | Class 7 | इयत्ता 7 | कक्षा 7 |
| `students.form.batch` | Batch | बॅच | बैच |
| `students.form.noBatches` | Create a batch first — it sets the timing and fee. | आधी बॅच तयार करा — त्यात वेळ आणि फी ठरते. | पहले बैच बनाएँ — उसमें समय और फ़ीस तय होती है. |
| `students.form.createBatch` | Create a batch | बॅच तयार करा | बैच बनाएँ |
| `students.form.parent` | Parent | पालक | अभिभावक |
| `students.form.parentName` | Parent's name | पालकाचे नाव | अभिभावक का नाम |
| `students.form.parentNamePh` | Mrs. Rekha Joshi | सौ. रेखा जोशी | श्रीमती रेखा जोशी |
| `students.form.parentPhone` | Parent's WhatsApp number | पालकाचा WhatsApp नंबर | अभिभावक का WhatsApp नंबर |
| `students.form.parentPhoneHelper` | Reminders and receipts go to this number. | आठवणी आणि पावत्या या नंबरवर जातात. | रिमाइंडर और रसीदें इसी नंबर पर जाती हैं. |
| `students.form.parentLanguage` | Messages to this parent in | या पालकांना मेसेज कोणत्या भाषेत | इस अभिभावक को मैसेज किस भाषा में |
| `students.form.sameAsMine` | Same as mine | माझ्याप्रमाणे | मेरी भाषा |
| `students.form.fees` | Fees | फी | फ़ीस |
| `students.form.fee` | Monthly fee | मासिक फी | मासिक फ़ीस |
| `students.form.feeHelper` | Batch fee: {{amount}} | बॅचची फी: {{amount}} | बैच की फ़ीस: {{amount}} |
| `students.form.dueDay` | Fee due on | फी भरण्याची तारीख | फ़ीस की तारीख |
| `students.form.joinedOn` | Joined on | प्रवेशाची तारीख | जुड़ने की तारीख |
| `students.form.prorated` | {{month}} fee will be {{amount}} for the {{days}} days left. | उरलेल्या {{days}} दिवसांसाठी {{month}}ची फी {{amount}} असेल. | बचे {{days}} दिनों के लिए {{month}} की फ़ीस {{amount}} होगी. |
| `students.form.feeChangeNext` | Fee changes apply from {{month}}. | फीतील बदल {{month}} पासून लागू. | फ़ीस में बदलाव {{month}} से लागू होगा. |
| `students.form.welcome` | Send a welcome message | स्वागत मेसेज पाठवा | स्वागत मैसेज भेजें |
| `students.form.welcomeSub` | Introduces Gurukool and your UPI pay link | Gurukool आणि तुमची UPI पेमेंट लिंक ओळखून देतो | Gurukool और आपका UPI पेमेंट लिंक बताता है |
| `students.form.save` | Save student | विद्यार्थी सेव्ह करा | छात्र सेव करें |
| `students.form.saveChanges` | Save changes | बदल सेव्ह करा | बदलाव सेव करें |
| `students.form.saved` | {{name}} added. | {{name}} जोडले. | {{name}} जोड़ दिया. |
| `students.form.updated` | Changes saved. | बदल सेव्ह झाले. | बदलाव सेव हो गए. |
| `students.form.phoneInvalid` | Enter the parent's 10-digit mobile number. | पालकाचा 10 अंकी मोबाइल नंबर टाका. | अभिभावक का 10 अंकों का मोबाइल नंबर डालें. |
| `students.form.futureJoin` | The joining date can't be in the future. | प्रवेशाची तारीख भविष्यातील असू शकत नाही. | जुड़ने की तारीख भविष्य की नहीं हो सकती. |
| `students.import.contactsTitle` | Pick parents | पालक निवडा | अभिभावक चुनें |
| `students.import.pasteTitle` | Paste a list | यादी पेस्ट करा | सूची पेस्ट करें |
| `students.import.selected` | {{count}} selected | {{count}} निवडले | {{count}} चुने |
| `students.import.intro` | Choose the parents of students in {{batch}}. You'll add each child's name next. | {{batch}} मधील विद्यार्थ्यांचे पालक निवडा. पुढे प्रत्येक मुलाचे नाव टाकाल. | {{batch}} के छात्रों के अभिभावक चुनें. आगे हर बच्चे का नाम डालेंगे. |
| `students.import.next` | Next: add children's names | पुढे: मुलांची नावे टाका | आगे: बच्चों के नाम डालें |
| `students.import.next_count` | Next: add {{count}} children's names | पुढे: {{count}} मुलांची नावे टाका | आगे: {{count}} बच्चों के नाम डालें |
| `students.import.search` | Search contacts | कॉन्टॅक्ट्स शोधा | कॉन्टैक्ट्स खोजें |
| `students.import.noMobile` | No mobile number | मोबाइल नंबर नाही | मोबाइल नंबर नहीं |
| `students.import.alreadyParent` | Already a parent here | आधीच पालक आहेत | पहले से अभिभावक |
| `students.import.permissionTitle` | Allow access to contacts | कॉन्टॅक्ट्स वापरण्याची परवानगी द्या | कॉन्टैक्ट्स की अनुमति दें |
| `students.import.permissionBody` | Gurukool reads names and numbers only to fill in parents. Nothing is uploaded until you save. | पालकांची माहिती भरण्यासाठी Gurukool फक्त नावे आणि नंबर वाचते. सेव्ह करेपर्यंत काहीही अपलोड होत नाही. | अभिभावकों की जानकारी भरने के लिए Gurukool सिर्फ़ नाम और नंबर पढ़ता है. सेव करने तक कुछ भी अपलोड नहीं होता. |
| `students.import.allow` | Allow contacts | कॉन्टॅक्ट्सची परवानगी द्या | कॉन्टैक्ट्स की अनुमति दें |
| `students.import.openSettings` | Open settings | सेटिंग्ज उघडा | सेटिंग्स खोलें |
| `students.import.denied` | Contacts access is off. Turn it on in Settings, or paste a list instead. | कॉन्टॅक्ट्सची परवानगी बंद आहे. सेटिंग्जमध्ये चालू करा, किंवा यादी पेस्ट करा. | कॉन्टैक्ट्स की अनुमति बंद है. सेटिंग्स में चालू करें, या सूची पेस्ट करें. |
| `students.import.pasteInstead` | Paste a list instead | त्याऐवजी यादी पेस्ट करा | इसके बजाय सूची पेस्ट करें |
| `students.import.loading` | Reading contacts… | कॉन्टॅक्ट्स वाचत आहे… | कॉन्टैक्ट्स पढ़ रहे हैं… |
| `students.import.noContacts` | No contacts with an Indian mobile number. | भारतीय मोबाइल नंबर असलेले कॉन्टॅक्ट्स नाहीत. | भारतीय मोबाइल नंबर वाले कॉन्टैक्ट्स नहीं हैं. |
| `students.import.pasteIntro` | Paste one student per line: child's name, parent's name and mobile number — from WhatsApp or a notebook. Lines without a number are skipped. | प्रत्येक ओळीत एक विद्यार्थी पेस्ट करा: मुलाचे नाव, पालकाचे नाव आणि मोबाइल नंबर — WhatsApp किंवा वहीतून. नंबर नसलेल्या ओळी वगळल्या जातात. | हर लाइन में एक छात्र पेस्ट करें: बच्चे का नाम, अभिभावक का नाम और मोबाइल नंबर — WhatsApp या कॉपी से. बिना नंबर वाली लाइनें छोड़ दी जाती हैं. |
| `students.import.pastePh` | Ishaan Joshi - Rekha Joshi - 98901 22654 | इशान जोशी - रेखा जोशी - 98901 22654 | ईशान जोशी - रेखा जोशी - 98901 22654 |
| `students.import.pasteFound` | {{count}} students found | {{count}} विद्यार्थी सापडले | {{count}} छात्र मिले |
| `students.import.pasteFound_one` | 1 student found | 1 विद्यार्थी सापडला | 1 छात्र मिला |
| `students.import.pasteSkipped` | {{count}} lines without a mobile number | मोबाइल नंबर नसलेल्या {{count}} ओळी | बिना मोबाइल नंबर की {{count}} लाइनें |
| `students.import.pasteSkipped_one` | 1 line without a mobile number | मोबाइल नंबर नसलेली 1 ओळ | बिना मोबाइल नंबर की 1 लाइन |
| `students.import.review` | Review | तपासा | जाँचें |
| `students.import.namesTitle` | Add children's names | मुलांची नावे टाका | बच्चों के नाम डालें |
| `students.import.namesIntro` | {{count}} parents · batch {{batch}}. Fee {{fee}}/month from the batch. | {{count}} पालक · बॅच {{batch}}. बॅचची फी {{fee}}/महिना. | {{count}} अभिभावक · बैच {{batch}}. बैच की फ़ीस {{fee}}/महीना. |
| `students.import.childName` | Child's name | मुलाचे नाव | बच्चे का नाम |
| `students.import.parentLabel` | Parent: {{name}} · {{phone}} | पालक: {{name}} · {{phone}} | अभिभावक: {{name}} · {{phone}} |
| `students.import.parentNameField` | Parent's name | पालकाचे नाव | अभिभावक का नाम |
| `students.import.saveAll` | Add {{count}} students | {{count}} विद्यार्थी जोडा | {{count}} छात्र जोड़ें |
| `students.import.saveAll_one` | Add 1 student | 1 विद्यार्थी जोडा | 1 छात्र जोड़ें |
| `students.import.added` | {{count}} students added. | {{count}} विद्यार्थी जोडले. | {{count}} छात्र जोड़े गए. |
| `students.import.added_one` | 1 student added. | 1 विद्यार्थी जोडला. | 1 छात्र जोड़ा गया. |
| `students.import.remove` | Remove {{name}} | {{name}} काढा | {{name}} हटाएँ |
| `students.import.batchPick` | Batch | बॅच | बैच |
| `students.detail.title` | Student | विद्यार्थी | छात्र |
| `students.detail.edit` | Edit student | विद्यार्थी बदला | छात्र बदलें |
| `students.detail.parent` | Parent | पालक | अभिभावक |
| `students.detail.thisMonth` | {{month}} fee | {{month}} फी | {{month}} की फ़ीस |
| `students.detail.dueOn` | Due on {{date}} | {{date}}ला देय | {{date}} को देय |
| `students.detail.late` | {{days}} days late | {{days}} दिवस उशीर | {{days}} दिन देर |
| `students.detail.late_one` | 1 day late | 1 दिवस उशीर | 1 दिन देर |
| `students.detail.reminders` | {{count}} reminders sent | {{count}} आठवणी पाठवल्या | {{count}} रिमाइंडर भेजे |
| `students.detail.reminders_one` | 1 reminder sent | 1 आठवण पाठवली | 1 रिमाइंडर भेजा |
| `students.detail.paidOn` | Paid on {{date}} | {{date}}ला भरले | {{date}} को भुगतान |
| `students.detail.partial` | {{paid}} paid · {{left}} still due | {{paid}} भरले · {{left}} अजून देय | {{paid}} जमा · {{left}} अभी देय |
| `students.detail.claimedOn` | Parent says paid on {{date}} | {{date}}ला भरले असे पालकांनी सांगितले | {{date}} को अभिभावक ने भुगतान बताया |
| `students.detail.noDue` | No fee this month — joined on {{date}}. | या महिन्यात फी नाही — {{date}}ला प्रवेश. | इस महीने फ़ीस नहीं — {{date}} को जुड़े. |
| `students.detail.alsoUnpaid` | Also unpaid | हेही बाकी | यह भी बाकी |
| `students.detail.remind` | Remind | आठवण करा | याद दिलाएँ |
| `students.detail.record` | Record payment | पेमेंट नोंदवा | भुगतान दर्ज करें |
| `students.detail.check` | Check payment | पेमेंट तपासा | भुगतान जाँचें |
| `students.detail.viewReceipt` | View receipt | पावती पहा | रसीद देखें |
| `students.detail.history` | Payment history | पेमेंटचा इतिहास | भुगतान का इतिहास |
| `students.detail.noHistory` | No fees yet. | अजून फी नाही. | अभी कोई फ़ीस नहीं. |
| `students.detail.receipt` | Receipt | पावती | रसीद |
| `students.detail.left` | Left the class | क्लास सोडला | क्लास छोड़ दी |
| `students.detail.leftBody` | No new fees are created. Earlier unpaid fees stay on Home. | नवीन फी तयार होत नाही. आधीची बाकी फी होमवर दिसत राहते. | नई फ़ीस नहीं बनती. पहले की बकाया फ़ीस होम पर दिखती रहती है. |
| `students.detail.markLeft` | Mark as left | क्लास सोडला म्हणून नोंदवा | क्लास छोड़ी दर्ज करें |
| `students.detail.markLeftConfirm` | Stop {{name}}'s monthly fees? Earlier unpaid fees stay. | {{name}} ची मासिक फी थांबवायची? आधीची बाकी फी राहील. | {{name}} की मासिक फ़ीस रोकें? पहले की बकाया फ़ीस रहेगी. |
| `students.detail.markLeftYes` | Yes, mark as left | हो, क्लास सोडला | हाँ, क्लास छोड़ी |
| `students.detail.rejoin` | Rejoin | पुन्हा जोडा | फिर जोड़ें |
| `students.detail.rejoined` | {{name}} is back. Fees start next month. | {{name}} परत आले. फी पुढच्या महिन्यापासून. | {{name}} वापस आ गए. फ़ीस अगले महीने से. |
| `students.detail.markedLeft` | {{name}} marked as left. | {{name}} ने क्लास सोडला म्हणून नोंदवले. | {{name}} की क्लास छोड़ी दर्ज हुई. |
| `batches.list.title` | Batches | बॅच | बैच |
| `batches.list.new` | New batch | नवीन बॅच | नया बैच |
| `batches.list.meta` | {{count}} students · {{fee}}/month | {{count}} विद्यार्थी · {{fee}}/महिना | {{count}} छात्र · {{fee}}/महीना |
| `batches.list.meta_one` | 1 student · {{fee}}/month | 1 विद्यार्थी · {{fee}}/महिना | 1 छात्र · {{fee}}/महीना |
| `batches.list.paid` | {{pct}}% paid | {{pct}}% भरले | {{pct}}% जमा |
| `batches.list.empty` | No batches yet. A batch is a group you teach together — it sets the days, time and fee. | अजून बॅच नाही. बॅच म्हणजे तुम्ही एकत्र शिकवता तो गट — त्यात दिवस, वेळ आणि फी ठरते. | अभी कोई बैच नहीं. बैच यानी वह समूह जिसे आप साथ पढ़ाते हैं — उसमें दिन, समय और फ़ीस तय होती है. |
| `batches.form.newTitle` | New batch | नवीन बॅच | नया बैच |
| `batches.form.editTitle` | Edit batch | बॅच बदला | बैच बदलें |
| `batches.form.subject` | Subject (optional) | विषय (ऐच्छिक) | विषय (वैकल्पिक) |
| `batches.form.subjectPh` | Maths and Science | गणित आणि विज्ञान | गणित और विज्ञान |
| `batches.form.note` | New students in this batch start with these settings. You can change any student's fee later. | या बॅचमधील नवीन विद्यार्थ्यांना हीच माहिती लागू होईल. कोणत्याही विद्यार्थ्याची फी नंतर बदलू शकता. | इस बैच के नए छात्रों पर यही सेटिंग लागू होगी. किसी भी छात्र की फ़ीस बाद में बदल सकते हैं. |
| `batches.form.editNote` | Existing students keep their own fee and due day — change those on each student's page. | सध्याच्या विद्यार्थ्यांची फी आणि तारीख तशाच राहतात — त्या प्रत्येक विद्यार्थ्याच्या पानावर बदला. | मौजूदा छात्रों की अपनी फ़ीस और तारीख वैसी ही रहती हैं — इन्हें हर छात्र के पेज पर बदलें. |
| `batches.form.save` | Create batch | बॅच तयार करा | बैच बनाएँ |
| `batches.form.saveChanges` | Save changes | बदल सेव्ह करा | बदलाव सेव करें |
| `batches.form.saved` | Batch created. | बॅच तयार झाली. | बैच बन गया. |
| `batches.form.updated` | Batch saved. | बॅच सेव्ह झाली. | बैच सेव हो गया. |
<!-- copy-table:end -->
