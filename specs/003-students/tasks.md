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
