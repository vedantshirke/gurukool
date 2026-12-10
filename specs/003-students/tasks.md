# 003 — Tasks

- [x] T-1 Shared: `parsePastedList` + tests; welcome template (`packages/shared`) — AC-003.5, .2
- [x] T-2 Repos: `batches.update`, `reminders.forDue`, contract cases; FeeRow status optional; `lib/schedule.ts` + test — AC-003.6, .8
- [x] T-3 Shared BatchForm (from G06); G20 Batches; G21 new + edit; routes (`BatchForm.tsx`, `G20`, `G21`, `app/batches/[id].tsx`) — AC-003.8
- [x] T-4 G16 Students: list hook, search/filter, sections, left, empty/no-results (`G16-Students.tsx`, `useStudents.ts`, `lib/search.ts`) — AC-003.1
- [x] T-5 G17 Add/Edit student form with proration and welcome message (`StudentForm.tsx`, `G17-AddStudent.tsx`, `app/student/[id]/edit.tsx`) — AC-003.2, .3
- [x] T-6 G19 Student detail: parent, this month by state, earlier unpaid, history, remind, mark as left / rejoin (`G19-StudentDetail.tsx`) — AC-003.6, .7
- [x] T-7 G18 Contacts: `services/contacts.ts`, permission states, pick, names step, bulk create (dep expo-contacts) — AC-003.4
- [x] T-8 G18 Paste a list: paste step → names step; G07 "Paste a list" opens it — AC-003.5
- [ ] T-9 Web pass at 360×800 (en/mr) and device check in Expo Go — AC-003.9 *(web pass done; device check open)*

## Notes
- T-3: `TimeField` moved to `features/shared/components` and the G06 form became `BatchForm` (`useBatchForm` +
  `BatchFields` + `DuePills`); G06 keeps its behaviour (spec 001 tests unchanged and green). New `Fab` UI component.
- T-4: `/students` is ambiguous — `(onboarding)/students` (G07) and `(tabs)/students` (G16) both match it, and
  expo-router picks G07. Always navigate with the group (`/(tabs)/students`, `/(onboarding)/students`); the tab bar
  navigates by route name so users never hit this. Route `student/[id].tsx` moved to `student/[id]/index.tsx` to make
  room for `student/[id]/edit.tsx`. New UI: `SearchField`.
- T-7/T-8: one screen file holds both sources and the names step, so they landed in one commit. Contacts come through
  `services/contacts.ts` (expo-contacts' new `Contact.getAllDetails` API, lazily imported; `toPhoneContacts` is the
  pure filter and is unit-tested). Screen tests replace the service with spies.
- T-7: expo-contacts' plugin adds `WRITE_CONTACTS`; blocked in `app.json` since G18 only reads.
- T-7: going back from the names step to the contacts list clears the selection (the list re-reads contacts).
  Acceptable for v1; noted for the device pass.
- T-8: G07 "Paste a list" now opens `/import-contacts?source=paste` (with the batch id).
- T-9 web pass (10 Dec 2026, 360×800, en + mr): G16 → G19 (due/overdue, Also unpaid, history, Mark as left confirm)
  → G20 → G21 → G17 → G18 (contacts permission card, paste, names step), walked with "Sign in as Sunita" + "Seed
  overdue fees". Fixed: G19 Remind / Record payment sat side by side and "Record payment" wrapped onto two lines —
  now stacked (same for the Mark as left confirm). Debug menu: the G07/G16 jumps used the ambiguous `/students` and
  both opened G07 — now `/(onboarding)/students` and `/(tabs)/students`. Web reload empties the in-memory mock store
  (expected); navigate inside the app.
  Still to do in Expo Go on a phone: the contacts permission prompt and picker with a real address book, WhatsApp
  chat / call from G19, the date picker on G17, Hindi, 1.3× font scale, TalkBack.
- T-9 device pass, part 1 (10 Dec 2026): Galaxy Z Fold inner screen, Expo Go (SDK 58.1.2), English, Node 22.
  Verified: AC-003.1 (groups, this month's status, search by parent name and phone digits, no-results, batch filter,
  Left section, row → G19); AC-003.2 (empty-save errors on every required field, batch fills fee 1,200, 10 Dec join →
  "₹850 for the 22 days left", future dates disabled in the native picker, saved with ₹850 first due, welcome message
  opened in WhatsApp with name/fee/due day — not sent); AC-003.3 (fee 1,200 → 1,500 saved, December stays ₹850);
  AC-003.4 (permission card → system prompt → real address book, search keeps the selection, names step validation,
  "2 students added." with ₹710 prorated dues); AC-003.5 (4 pasted lines → "3 students found · 1 line without a
  mobile number", names prefilled); AC-003.6 (Call → tel: chooser, Chat and Remind → WhatsApp, "2 reminders sent"
  after Remind, Record → G11); AC-003.7 (Mark as left → banner + Rejoin, Left · 1 on G16, Rejoin restores);
  AC-003.8 (G20 schedule/count/fee/% paid, English 650 → 700 keeps Meera at 1,200, new batch created, empty state).
  002 follow-up (PR #7) also checked: one row per parent with months, combined "₹2,400 for November and December"
  with one link, Sent ✓, See all / Skip at 48 dp.
  Fixed: Mark as left's confirm opened below the fold (half under the nav bar) → G19 scrolls it into view
  (`Screen` gains `scrollRef`); G17 kept "Enter the monthly fee" after picking a batch filled the fee → cleared;
  G18 with no active batch showed "students in ." and "batch . Fee /month" with a dead button → G17's "Create a
  batch first" note + Create a batch; "1 batches" → `students.list.studentCount` / `batchCount` plurals (copy
  table regenerated).
  For the owner: (1) a student who joins after the due day gets a first due dated *before* they joined, so it is
  Overdue (and chased) on day one — `dueFor` uses the due day of the joining month; suggest max(due date, joinedOn)
  or the next month's due day for the first due; (2) G18 is only reachable from an empty G16 or onboarding — a tutor
  with students can't bulk-add; (3) placeholders ("Class 7", "Mrs. Rekha Joshi", "₹1,200") read like filled values;
  (4) the welcome message quotes the monthly fee, not the prorated first month; (5) G10's "1 of 7" counts sends, so
  after two skips the third parent is still "1 of 7". Minor: "View monthly report" 32 dp tall, search clear 44 dp,
  filter/day pills 36 dp (as elsewhere). Not done (phone dropped off USB): Hindi/Marathi on 003, 1.3×, TalkBack,
  the contacts *denied* state.
- Owner's decisions (10 Dec 2026), done and checked on the phone in English:
  (1) **First due date**: the due day, or the joining day if the student joins after it (`dueFor` in
  `packages/shared/src/rules/dues.ts`, Vitest case added; CLAUDE.md product rules and this spec updated). Kiran
  joining 10 Dec with due day 5th → "Due on 10 December", chip Due, not Overdue. Note: the due-day reminder for that
  first fee therefore falls on the joining day.
  (2) **Placeholders**: new token `color/placeholder` #8A8EA3 (3.2:1 on surface; Figma variable added in "Gurukool
  tokens", TEXT_FILL scope; tokens.ts `placeholder`) used by Field, SearchField and the G18 paste box instead of
  `muted` (6.3:1, same as real secondary text). "Class 7" / "Mrs. Rekha Joshi" now read as examples.
  Also rechecked on the phone: Mark as left's confirm scrolls fully into view; the fee error clears when a batch
  fills the fee; G18 with no batch shows "Create a batch first"; "1 student · 1 batch".
  Still open: 1.3×, TalkBack, contacts denied.
- Hindi and Marathi pass on the phone (10 Dec 2026, Fold unfolded, Expo Go): G16 (list, filters, no-results),
  G19 (this month, earlier unpaid, history, Mark as left confirm → left banner → Rejoin, toasts), G17 add (errors,
  batch fills fee, proration line) and edit (fee-change note), G20, G21 new (errors) and edit, G18 paste → names step
  (line without a number skipped, required parent name, "1 student added"), G18 picker header. No clipping or
  overflow anywhere; the thin-space fix holds; ₹850 proration correct in both.
  Fixed copy: Marathi attached postpositions after Marathi month/date placeholders (`{{month}}ची`, `{{date}}ला` —
  was "डिसेंबर ची", "5 डिसेंबर ला"; also touches 002 keys `fees.home.due/noDues/firstDay.card`, `fees.report.empty`,
  `students.detail.dueOn/paidOn/claimedOn/noDue`, `students.form.prorated`); `{{name}} ची` kept spaced for Latin names. `batches.form.editNote`
  in mr and hi made plural (fee and date). Both copy tables regenerated; rechecked on the phone after a clean start.
  Known, not changed: the joining-date and time pickers are the system dialogs, so they follow the phone's language,
  not the app's; hi `brand.tagline` is the only string ending in "।" (the rest use "."); Fast Refresh of a locale
  file resets the app to English (dev only).
- Follow-ups from the device pass (10 Dec 2026, branch `fix/003-followups`):
  (1) G16 header gains a Pick from contacts icon button (with students; carries the filtered batch).
  (2) The welcome names a prorated first month (`welcomeFirst`, en/mr/hi).
  (3) If the first fee is already due, the welcome carries its pay link and is logged as its `feeDue` reminder
  (`useSendWelcome`), so G10 shows the parent as Sent today and no second message goes out. Spec 101's automatic
  due-day reminder must read the same log.
  (4) G10 "n of N" is the parent's place in today's list (two skips → "3 of 7").
  (5) "View monthly report" and the search clear button are 48 dp (their bounds, not hitSlop); pills already reach
  48 dp through hitSlop.
