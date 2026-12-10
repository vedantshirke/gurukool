# 003 — Plan

## Files
```
packages/shared/src/rules/import.ts (+test)        parsePastedList
packages/shared/src/rules/messages.ts             + welcome template (en/mr/hi), dueDay var
apps/mobile/src/
  repositories/types.ts, mock/index.ts, testing/contract.ts   batches.update, reminders.forDue
  services/contacts.ts                              expo-contacts wrapper (Expo Go)
  lib/schedule.ts (+test)                           formatDays, formatSchedule
  components/ui/FeeRow.tsx                          status optional (no due this month)
  features/shared/components/BatchForm.tsx          from G06; used by G06, G21
  features/students/
    hooks/useStudents.ts                            list view model, detail view model, mutations
    lib/search.ts (+test)                           matchesQuery (name, parent, phone digits)
    components/StudentForm.tsx                      G17 add + edit
    components/ContactRow.tsx, NameRow.tsx, ParentCard.tsx, MonthCard.tsx, HistoryList.tsx, BatchCard.tsx
    screens/G16-Students.tsx, G17-AddStudent.tsx (+ EditStudentScreen), G18-ImportContacts.tsx,
            G19-StudentDetail.tsx, G20-Batches.tsx, G21-AddBatch.tsx (+ EditBatchScreen)
    __tests__/students.test.tsx, form.test.tsx, import.test.tsx, detail.test.tsx, batches.test.tsx
  app/student/[id]/index.tsx, app/student/[id]/edit.tsx, app/batches/[id].tsx   new thin routes
```

## Dependencies
- `expo-contacts` via `npx expo install` (in Expo Go for SDK 58). Config plugin with a contacts permission sentence.

## Notes
- Student list view model joins students, batches and this month's dues in `useStudentList` (search + filter are
  pure functions so they're unit-tested).
- `useStudentDetail(id)` joins the student, batch, `dueHistory`, payments per due and reminder counts.
- Remind on G19 reuses `reminderMessage()` and `useSendReminder()` from fees.
- Bulk add from G18 calls `students.create` per row in sequence (mock and later Supabase), then invalidates once.
- G06 (onboarding) switches to `BatchForm` — no behaviour change; its tests must stay green.

## Risks
- Contacts on a budget phone can be thousands: list with `FlatList`, search in memory, read only name + phones.
- Pasted text varies wildly; anything without a mobile is skipped and shown as a count, never guessed.
