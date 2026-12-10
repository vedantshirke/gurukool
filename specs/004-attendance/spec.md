# 004 — Attendance, leaves and class changes
Status: In progress · Screens: G22–G26 · Depends on: 003

## Goal
The tutor opens Gurukool every class day: one screen to take attendance in seconds (everyone starts present, tap
the absentees), and a calendar that knows their holidays, their students' leaves and one-off class changes — so a
student on leave is never marked absent, a holiday has no attendance to take, and parents hear about changes from
one WhatsApp share.

## Out of scope
- Messages sent **by Gurukool** to each parent (automatic holiday / class-change / absence sends, "remind again the
  day before", the reminder before each class): they need the server and WhatsApp Cloud API (spec 104) and are Pro.
  In 004 the tutor shares one message to their class group or broadcast list, and messages an absent child's parent
  with one tap.
- The Pro gate on absence messages (spec 006 decides it through `usePlan()`; 004 offers the one-tap message to all).
- Offline storage and the outbox (backend phase, spec 103); the mock is local, so saving never fails offline.
- Monthly attendance reports and exporting attendance.
- Repeating holidays (every Sunday) and recurring class changes — a batch's days already cover the weekly pattern.

## User stories
- As a tutor, I want everyone marked present by default, so that I only tap the two who are missing.
- As a tutor, I want students on leave to show as "On leave", so that they never count as absent.
- As a tutor, I want to add my holiday once and tell all parents in one go, so that nobody turns up to a locked door.
- As a tutor, I want to note a student's leave when a parent tells me, so that attendance handles itself.
- As a tutor, I want to move, cancel or add a class for one day and tell the parents, so that one change doesn't
  mean ten phone calls.
- As a tutor, I want to message an absent child's parent with one tap, so that they know the same day.
- As a tutor, I want a student's page to show their attendance this month, so that I can answer a parent's question.

## Screens

### G22 — Attendance (`/(tabs)/attendance`)
Header "Attendance" with the selected batch's schedule above it ("Evening Maths · 5:00–6:30 pm") · date row: "Today,
Tue 18 Nov" (or "Mon 17 Nov") with previous/next day chevrons (next stops at today; previous goes back 30 days) ·
batch pills (single select; default: the batch whose class is on now or next today, else the first active batch) ·
summary chips **n Present · n Absent · n On leave** · one row per active student of the batch who had joined by
that date: avatar, name, "Roll 3" (or the class, if no roll number), and a two-button P / A toggle (present selected
by default). A student on leave that day shows "Leave till 20 Nov" under the name and an **On leave** chip instead of
the toggle (not tappable). Footer: **Save attendance** (primary).
- After saving: toast "Attendance saved"; the footer reads **Update attendance** while there are unsaved changes, and
  is disabled otherwise ("Saved ✓"). Opening a saved day shows the saved marks.
- Absent students after saving: a card per absent student, "Tell {{name}}'s parent" (WhatsApp button) → opens a chat
  with the parent with the absence message in the parent's language. Sent once → "Told ✓" for that day.
- States by the class on that day (`classOn`):
  - **Scheduled / moved / extra:** the list as above; moved or extra shows a note "Moved to 4:00–5:30 pm today" /
    "Extra class today".
  - **Not a class day** (batch doesn't meet on that weekday): "No Evening Maths class on Tuesdays." with
    **Take attendance anyway** (secondary) → the list.
  - **Holiday** (tutor's leave covering the batch): owl-free card "Holiday — no class" with the holiday's note; no list.
  - **Cancelled** (class change): "Class cancelled for today."; no list.
  - **No batches:** "Create a batch to take attendance." + **Create a batch** (→ G21).
  - **No students in the batch:** "No students in Evening Maths yet." + **Add student** (→ G17 with the batch).
  - **Loading:** skeleton rows.
- Unsaved changes and the tutor switches batch or day: inline note "You have unsaved marks — Save or Discard" with
  both buttons, instead of losing them silently.

### G23 — Calendar (`/(tabs)/calendar`)
Header "Calendar" with "Holidays, leaves and class changes" above it · month grid (Sun–Sat columns, today circled,
selected day filled) with previous/next month chevrons and the month name ("November 2026") · under each day up to
three dots: your holiday (saffron), student leave (blue), class change (ink) · legend · list:
- No day selected: **Coming up** — items from today to 60 days ahead, by first date.
- A day selected: items on that day, header "Sat, 22 Nov"; tapping the selected day again clears it.
- Item rows: a date block (22 / Sat), title and meta, and a chip:
  - Holiday: "No classes" / "No Evening Maths, Morning Science" · "Your leave · all batches" (or the note) ·
    "Shared on WhatsApp" when shared · chip **Holiday**. A range shows "22–24 Nov".
  - Student leave: student name · "On leave till 26 Nov · Family function" · chip **On leave**.
  - Class change: "Evening Maths at 4:00 pm" / "Evening Maths cancelled" / "Extra Evening Maths class" · "Moved from
    5:00 pm, this day only" · chip **Class change**.
- Tap an item → it expands with **Remove** (danger text button) → removes it; toast "Removed" with **Undo** (8 s).
- Empty month and nothing coming up: "Nothing planned. Add your holidays and students' leaves here."
- FAB **Add** → G24 (with the selected day as the start date).

### G24 — Add to calendar: My leave (`/calendar/new?kind=holiday&date=`, sheet)
Sheet title "Add to calendar" · segmented control **My leave** · **Student leave** · **Class change** (the last
opens G26 and closes this sheet) · From / To date fields (To defaults to From; To ≥ From; past dates allowed back
30 days) · Batches: pills, all selected by default (at least one) · note (optional, e.g. "Diwali") · **Message
preview** (tutor's language) · footer **Save and share on WhatsApp** (primary) and **Save without telling
parents** (text button).
- Share opens the system share sheet with the message, so the tutor picks their class group or broadcast list in
  WhatsApp. Helper under the preview: "Pick your class group or broadcast list. {{count}} parents are in these
  batches."
- Saved → closes → toast "Holiday added" (and "Shared" if the share sheet completed). `notifyParents` records whether
  it was shared.
- Overlaps an existing holiday for the same batch: note "You already have a holiday on 22 Nov" (still saveable).

### G25 — Add to calendar: Student leave (same sheet, `kind=studentLeave&studentId=`)
Student field: search-as-you-type over active students ("Aarav Deshmukh · Morning Science"); prefilled and locked
when opened from G19 · From / To · Reason (optional) · note "Attendance will show 'On leave' on these days, so they
don't count as absent." · footer **Save leave**. No parent message (the parent told the tutor).
- Saved → closes → toast "Leave added for Aarav". Attendance already saved as Absent on those days becomes
  **On leave** (the save rewrites those marks).

### G26 — Change a class (`/class-change?batchId=&date=`)
Title "Change a class" · Batch pills · **Which class**: the next 6 classes of the batch (from today, skipping
holidays and cancelled ones) as radio rows "Fri, 28 Nov · 5:00–6:30 pm", plus "Another date…" (date field) ·
**What's changing?** segmented **New time** · **Cancel** · **Extra class** (Extra class shows a date field for any
day the batch doesn't meet, instead of the class list) · New start / New end time fields (New time and Extra class;
default the batch's times; end after start) · **Parents get** preview (tutor's language) · footer **Save and share
on WhatsApp** and **Save without telling parents**.
- Saved → back → toast "Class changed" / "Class cancelled" / "Extra class added".
- A second change for the same batch and date replaces the first (one change per class per day).

### G19 additions (student page, spec 003)
Below the this-month card: **Attendance this month** row: "18 of 20 classes · 1 on leave" (or "No classes marked
yet") and a text button **Add leave** → G25 with the student locked. If the student is on leave today: a chip "On
leave till 26 Nov" next to the name.

## Data & contracts
- `CalendarEvent` (exists): `holiday` gains optional `note`, already there; `notifyParents` means "shared". No new
  entities.
- `Attendance` (exists): one mark per batch/student/date. Leave marks are saved as `leave` so history doesn't
  depend on later edits to leaves; adding a leave rewrites saved marks in its range to `leave`.
- Repositories:
  - `attendance.forDay(batchId, date)`, `attendance.save(batchId, date, marks)` (exist);
  - new `attendance.forStudent(studentId, period)` (G19 summary);
  - `calendar.month(period)`, `calendar.add(event)` (exist); new `calendar.range(from, to)` (Coming up, G22 day
    lookup), `calendar.remove(id)` and `calendar.restore(event)` (Undo).
  - `calendar.add` for a `classChange` replaces an existing one for the same batch and date.
- Contract tests for the new methods run against the mock.
- Absence messages are not logged: `ReminderLog` is keyed by due. "Told ✓" lives in UI state for the visit only,
  until spec 104 adds a message log.

## Business rules (packages/shared/src/rules/calendar.ts)
- `weekdayOf(date)`: IST calendar date → `Weekday`.
- `classOn(batch, date, events)` → `{ status: 'none' | 'scheduled' | 'moved' | 'extra' | 'holiday' | 'cancelled',
  startsAt, endsAt, event? }`. Holiday wins over everything; then a class change for that batch and date; then the
  batch's days.
- `leaveOn(studentId, date, events)` → the leave covering the date, if any.
- `defaultMarks(students, batchId, date, events)` → present, or leave for students on leave.
- `attendanceCounts(marks)` → `{ present, absent, leave }`.
- `upcomingEvents(events, today, days)` → events whose range touches [today, today + days], sorted by first date.
- `eventsOn(events, date)`.
- `nextClasses(batch, from, count, events)` → the next `count` dates the batch meets (status scheduled or moved).
- `parentsInBatches(students, batchIds)` → number of distinct parent phones among active students.
- `studentMonthAttendance(marks, period)` → `{ present, absent, leave }` for one student's marks.
- Messages (`rules/messages.ts`, en/mr/hi):
  - `holiday` (dates, batches or "all batches", resume date): "No tuition on Saturday, 22 Nov (all batches). Classes
    continue as usual from Monday, 24 Nov. — Sunita's Classes".
  - `classMoved`, `classCancelled`, `classExtra`.
  - `absent` (parent's language).
  - Group messages (holiday, class change) use the tutor's language; the absence message uses the parent's.

## Analytics events
Reserved for 106: `attendance_saved { batch_size, absent, leave }`, `absence_message_opened`,
`calendar_item_added { kind, shared }`, `calendar_item_removed { kind }`.

## Acceptance criteria
- AC-004.1 G22 shows the batch's active students present by default; tapping A marks absent; Save stores one mark
  per student; reopening the day shows the saved marks; counts match the marks.
- AC-004.2 A student with a leave covering the day shows "On leave" (not toggleable) and is saved as `leave`; adding
  a leave over already-saved days rewrites those marks to `leave`.
- AC-004.3 G22 handles each day state: not a class day (Take attendance anyway), holiday, cancelled, moved/extra
  note, no batches, no students; previous/next day navigation stops at today and 30 days back; unsaved changes are
  never lost silently.
- AC-004.4 After saving, each absent student offers "Tell {{name}}'s parent", which opens WhatsApp to that parent
  with the absence message in the parent's language.
- AC-004.5 G23 shows the month grid with dots by kind, Coming up by default, a selected day's items, month
  navigation, and Remove with Undo.
- AC-004.6 G24 saves a holiday for the chosen dates and batches, shows the preview and the parent count, opens the
  share sheet with the message on "Save and share", and saves without sharing on the text button.
- AC-004.7 G25 saves a student leave (from G23 or from G19 with the student locked) and attendance treats it as
  On leave.
- AC-004.8 G26 saves a new time, a cancellation or an extra class for one date with a correct preview; G22 and G23
  reflect it; a second change for the same class replaces the first.
- AC-004.9 G19 shows this month's attendance summary and Add leave.
- AC-004.10 All copy in en/mr/hi; web pass at 360×800 (en, mr) and a device check in Expo Go recorded in tasks.md.

## Copy
Locale files are the source; this table is generated with
`node scripts/copy-table.mjs --write specs/004-attendance/spec.md attendance calendar`.
Parent and group messages live in `packages/shared/src/rules/messages.ts`.

<!-- copy-table:start -->
| key | en | mr | hi |
|---|---|---|---|
| `attendance.presentShort` | P | उ | उ |
| `attendance.absentShort` | A | गै | अ |
| `attendance.markPresent` | Mark {{name}} present | {{name}} उपस्थित | {{name}} उपस्थित |
| `attendance.markAbsent` | Mark {{name}} absent | {{name}} गैरहजर | {{name}} अनुपस्थित |
| `attendance.title` | Attendance | हजेरी | हाज़िरी |
| `attendance.today` | Today, {{date}} | आज, {{date}} | आज, {{date}} |
| `attendance.prevDay` | Previous day | आधीचा दिवस | पिछला दिन |
| `attendance.nextDay` | Next day | पुढचा दिवस | अगला दिन |
| `attendance.present` | {{count}} Present | {{count}} हजर | {{count}} हाज़िर |
| `attendance.absent` | {{count}} Absent | {{count}} गैरहजर | {{count}} ग़ैरहाज़िर |
| `attendance.onLeave` | {{count}} On leave | {{count}} रजेवर | {{count}} छुट्टी पर |
| `attendance.leaveChip` | On leave | रजेवर | छुट्टी पर |
| `attendance.leaveTill` | Leave till {{date}} | {{date}} पर्यंत रजा | {{date}} तक छुट्टी |
| `attendance.roll` | Roll {{n}} | हजेरी क्र. {{n}} | रोल {{n}} |
| `attendance.save` | Save attendance | हजेरी सेव्ह करा | हाज़िरी सेव करें |
| `attendance.update` | Update attendance | हजेरी अपडेट करा | हाज़िरी अपडेट करें |
| `attendance.saved` | Saved ✓ | सेव्ह झाली ✓ | सेव हो गई ✓ |
| `attendance.savedToast` | Attendance saved | हजेरी सेव्ह झाली | हाज़िरी सेव हो गई |
| `attendance.tell` | Tell {{name}}'s parent | {{name}} च्या पालकांना कळवा | {{name}} के अभिभावक को बताएँ |
| `attendance.told` | Told ✓ | कळवले ✓ | बता दिया ✓ |
| `attendance.absentTitle` | Absent today | आज गैरहजर | आज ग़ैरहाज़िर |
| `attendance.absentTitleDay` | Absent on {{date}} | {{date}}ला गैरहजर | {{date}} को ग़ैरहाज़िर |
| `attendance.moved` | Moved to {{time}} on this day | या दिवशी वेळ बदलून {{time}} | इस दिन समय बदलकर {{time}} |
| `attendance.extra` | Extra class on this day | या दिवशी जादा तास | इस दिन अतिरिक्त क्लास |
| `attendance.noClass` | No {{batch}} class on {{weekday}}s. | {{weekday}}ला {{batch}} चा तास नसतो. | {{weekday}} को {{batch}} की क्लास नहीं होती. |
| `attendance.takeAnyway` | Take attendance anyway | तरीही हजेरी घ्या | फिर भी हाज़िरी लें |
| `attendance.holiday` | Holiday — no class | सुट्टी — तास नाही | छुट्टी — क्लास नहीं |
| `attendance.cancelled` | Class cancelled for this day. | या दिवशीचा तास रद्द आहे. | इस दिन की क्लास रद्द है. |
| `attendance.noBatches` | Create a batch to take attendance. | हजेरी घेण्यासाठी आधी बॅच तयार करा. | हाज़िरी लेने के लिए पहले बैच बनाएँ. |
| `attendance.createBatch` | Create a batch | बॅच तयार करा | बैच बनाएँ |
| `attendance.noStudents` | No students in {{batch}} yet. | {{batch}} मध्ये अजून विद्यार्थी नाहीत. | {{batch}} में अभी कोई छात्र नहीं. |
| `attendance.addStudent` | Add student | विद्यार्थी जोडा | छात्र जोड़ें |
| `attendance.unsaved` | You have unsaved marks. | हजेरी अजून सेव्ह केलेली नाही. | हाज़िरी अभी सेव नहीं हुई. |
| `attendance.discard` | Discard | रद्द करा | छोड़ दें |
| `attendance.studentA11y` | {{name}}, {{state}} | {{name}}, {{state}} | {{name}}, {{state}} |
| `students.detail.attendance` | Attendance this month | या महिन्याची हजेरी | इस महीने की हाज़िरी |
| `students.detail.addLeave` | Add leave | रजा जोडा | छुट्टी जोड़ें |
| `students.detail.onLeaveTill` | On leave till {{date}} | {{date}} पर्यंत रजेवर | {{date}} तक छुट्टी पर |
| `calendar.title` | Calendar | दिनदर्शिका | कैलेंडर |
| `calendar.sub` | Holidays, leaves and class changes | सुट्ट्या, रजा आणि तासातील बदल | छुट्टियाँ और क्लास में बदलाव |
| `calendar.prevMonth` | Previous month | मागचा महिना | पिछला महीना |
| `calendar.nextMonth` | Next month | पुढचा महिना | अगला महीना |
| `calendar.legendHoliday` | Your holiday | तुमची सुट्टी | आपकी छुट्टी |
| `calendar.legendLeave` | Student leave | विद्यार्थ्याची रजा | छात्र की छुट्टी |
| `calendar.legendChange` | Class change | तासात बदल | क्लास में बदलाव |
| `calendar.comingUp` | Coming up | पुढे येणारे | आने वाले |
| `calendar.empty` | Nothing planned. Add your holidays and students' leaves here. | काहीही ठरलेले नाही. तुमच्या सुट्ट्या आणि विद्यार्थ्यांच्या रजा इथे नोंदवा. | कुछ तय नहीं है. अपनी छुट्टियाँ और छात्रों की छुट्टी यहाँ जोड़ें. |
| `calendar.dayEmpty` | Nothing on this day. | या दिवशी काही नाही. | इस दिन कुछ नहीं. |
| `calendar.add` | Add | जोडा | जोड़ें |
| `calendar.dayA11y` | {{date}}, {{count}} items | {{date}}, {{count}} नोंदी | {{date}}, {{count}} आइटम |
| `calendar.dayA11y_one` | {{date}}, 1 item | {{date}}, 1 नोंद | {{date}}, 1 आइटम |
| `calendar.noClasses` | No classes | तास नाहीत | क्लास नहीं |
| `calendar.noBatchesNamed` | No {{batches}} | {{batches}} नाही | {{batches}} नहीं |
| `calendar.yourLeaveAll` | Your leave · all batches | तुमची रजा · सर्व बॅच | आपकी छुट्टी · सभी बैच |
| `calendar.yourLeave` | Your leave | तुमची रजा | आपकी छुट्टी |
| `calendar.shared` | Shared on WhatsApp | WhatsApp वर कळवले | WhatsApp पर बताया |
| `calendar.leaveTill` | On leave till {{date}} | {{date}} पर्यंत रजेवर | {{date}} तक छुट्टी पर |
| `calendar.changeMoved` | {{batch}} at {{time}} | {{batch}} {{time}} वाजता | {{batch}} {{time}} बजे |
| `calendar.changeCancelled` | {{batch}} cancelled | {{batch}} रद्द | {{batch}} रद्द |
| `calendar.changeExtra` | Extra {{batch}} class | {{batch}} चा जादा तास | {{batch}} की अतिरिक्त क्लास |
| `calendar.movedFrom` | Moved from {{time}}, this day only | {{time}} वरून बदलले, फक्त या दिवशी | {{time}} से बदला, सिर्फ़ इस दिन |
| `calendar.thisDayOnly` | This day only | फक्त या दिवशी | सिर्फ़ इस दिन |
| `calendar.chipHoliday` | Holiday | सुट्टी | छुट्टी |
| `calendar.chipLeave` | On leave | रजेवर | छुट्टी पर |
| `calendar.chipChange` | Class change | बदल | बदलाव |
| `calendar.remove` | Remove | काढून टाका | हटाएँ |
| `calendar.removed` | Removed | काढून टाकले | हटा दिया |
| `calendar.undo` | Undo | पूर्ववत करा | वापस करें |
| `calendar.new.title` | Add to calendar | दिनदर्शिकेत जोडा | कैलेंडर में जोड़ें |
| `calendar.new.myLeave` | My leave | माझी रजा | मेरी छुट्टी |
| `calendar.new.studentLeave` | Student leave | विद्यार्थ्याची रजा | छात्र की छुट्टी |
| `calendar.new.classChange` | Class change | तासात बदल | क्लास में बदलाव |
| `calendar.new.from` | From | पासून | से |
| `calendar.new.to` | To | पर्यंत | तक |
| `calendar.new.toBeforeFrom` | The last day can't be before the first. | शेवटचा दिवस पहिल्या दिवसाच्या आधी असू शकत नाही. | आख़िरी दिन पहले दिन से पहले नहीं हो सकता. |
| `calendar.new.batches` | Batches | बॅच | बैच |
| `calendar.new.pickBatch` | Pick at least one batch. | किमान एक बॅच निवडा. | कम से कम एक बैच चुनें. |
| `calendar.new.note` | Note (optional) | टीप (ऐच्छिक) | नोट (वैकल्पिक) |
| `calendar.new.notePh` | Diwali | दिवाळी | दिवाली |
| `calendar.new.preview` | Message preview | मेसेजचा नमुना | मैसेज का नमूना |
| `calendar.new.shareHelp` | Pick your class group or broadcast list. {{count}} parents are in these batches. | तुमचा क्लासचा ग्रुप किंवा ब्रॉडकास्ट लिस्ट निवडा. या बॅचमध्ये {{count}} पालक आहेत. | अपना क्लास ग्रुप या ब्रॉडकास्ट लिस्ट चुनें. इन बैच में {{count}} अभिभावक हैं. |
| `calendar.new.shareHelp_one` | Pick your class group or broadcast list. 1 parent is in these batches. | तुमचा क्लासचा ग्रुप किंवा ब्रॉडकास्ट लिस्ट निवडा. या बॅचमध्ये 1 पालक आहे. | अपना क्लास ग्रुप या ब्रॉडकास्ट लिस्ट चुनें. इन बैच में 1 अभिभावक है. |
| `calendar.new.saveShare` | Save and share on WhatsApp | सेव्ह करा आणि WhatsApp वर कळवा | सेव करें और WhatsApp पर बताएँ |
| `calendar.new.saveOnly` | Save without telling parents | पालकांना न कळवता सेव्ह करा | अभिभावकों को बताए बिना सेव करें |
| `calendar.new.overlap` | You already have a holiday on {{date}}. | {{date}}ला आधीच सुट्टी आहे. | {{date}} को पहले से छुट्टी है. |
| `calendar.new.holidayAdded` | Holiday added | सुट्टी जोडली | छुट्टी जोड़ी गई |
| `calendar.new.student` | Student | विद्यार्थी | छात्र |
| `calendar.new.studentPh` | Search by name | नावाने शोधा | नाम से खोजें |
| `calendar.new.pickStudent` | Pick a student. | विद्यार्थी निवडा. | छात्र चुनें. |
| `calendar.new.reason` | Reason (optional) | कारण (ऐच्छिक) | कारण (वैकल्पिक) |
| `calendar.new.reasonPh` | Family function | घरगुती कार्यक्रम | पारिवारिक कार्यक्रम |
| `calendar.new.leaveNote` | Attendance will show 'On leave' on these days, so they don't count as absent. | या दिवसांत हजेरीत 'रजेवर' दिसेल, त्यामुळे गैरहजर धरले जाणार नाही. | इन दिनों हाज़िरी में 'छुट्टी पर' दिखेगा, इसलिए ग़ैरहाज़िर नहीं गिना जाएगा. |
| `calendar.new.saveLeave` | Save leave | रजा सेव्ह करा | छुट्टी सेव करें |
| `calendar.new.leaveAdded` | Leave added for {{name}} | {{name}} ची रजा जोडली | {{name}} की छुट्टी जोड़ी गई |
| `calendar.change.title` | Change a class | तासात बदल करा | क्लास बदलें |
| `calendar.change.batch` | Batch | बॅच | बैच |
| `calendar.change.which` | Which class | कोणता तास | कौन सी क्लास |
| `calendar.change.another` | Another date… | दुसरी तारीख… | दूसरी तारीख़… |
| `calendar.change.date` | Date | तारीख | तारीख़ |
| `calendar.change.what` | What's changing? | काय बदलत आहे? | क्या बदल रहा है? |
| `calendar.change.newTime` | New time | नवीन वेळ | नया समय |
| `calendar.change.cancel` | Cancel | रद्द | रद्द |
| `calendar.change.extra` | Extra class | जादा तास | अतिरिक्त क्लास |
| `calendar.change.start` | New start | नवीन सुरुवात | नई शुरुआत |
| `calendar.change.end` | New end | नवीन शेवट | नया अंत |
| `calendar.change.endAfter` | The class must end after it starts. | तास सुरू झाल्यानंतरच संपला पाहिजे. | क्लास शुरू होने के बाद ही ख़त्म होनी चाहिए. |
| `calendar.change.sameTime` | That's the usual time — pick a new one. | ही नेहमीचीच वेळ आहे — नवीन वेळ निवडा. | यह रोज़ का ही समय है — नया समय चुनें. |
| `calendar.change.meetsThatDay` | {{batch}} already meets on this day — use New time instead. | {{batch}} चा तास या दिवशी असतोच — नवीन वेळ वापरा. | {{batch}} की क्लास इस दिन होती ही है — नया समय चुनें. |
| `calendar.change.parentsGet` | Parents get | पालकांना मिळेल | अभिभावकों को मिलेगा |
| `calendar.change.noClasses` | No classes in the next weeks. | पुढच्या काही आठवड्यांत तास नाहीत. | अगले कुछ हफ़्तों में कोई क्लास नहीं. |
| `calendar.change.toastMoved` | Class changed | तासात बदल केला | क्लास बदल दी गई |
| `calendar.change.toastCancelled` | Class cancelled | तास रद्द केला | क्लास रद्द की गई |
| `calendar.change.toastExtra` | Extra class added | जादा तास जोडला | अतिरिक्त क्लास जोड़ी गई |
<!-- copy-table:end -->
