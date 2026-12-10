# 004 — Plan

## Files
```
packages/shared/src/rules/calendar.ts (+calendar.test.ts)   classOn, leaveOn, defaultMarks, attendanceCounts,
                                                           upcomingEvents, eventsOn, nextClasses, parentsInBatches,
                                                           studentMonthAttendance, weekdayOf, addDays
packages/shared/src/rules/messages.ts                      holiday, classMoved, classCancelled, classExtra, absent
                                                           (en/mr/hi), vars dates/batch/time/oldTime/resume/date
apps/mobile/src/
  repositories/types.ts, mock/index.ts, testing/contract.ts   attendance.forStudent, calendar.range/remove/restore,
                                                              classChange replaces same batch+date; leave rewrites marks
  services/share.ts                                         shareText already exists (system sheet) — reused
  debug/actions.ts                                          "Seed calendar & attendance" (design's Nov items)
  lib/calendar.ts (+test)                                   monthGrid(period) → weeks of dates; formatDayShort/range
  features/attendance/
    hooks/useAttendance.ts                                  day view model (batch, class state, roster, saved marks),
                                                            save mutation, draft marks (local state in the screen)
    lib/message.ts                                          absentMessage(student, batch, date, tutor)
    components/AttendanceRow.tsx, MarkToggle.tsx, AbsentCard.tsx
    screens/G22-Attendance.tsx
    __tests__/attendance.test.tsx
  features/calendar/
    hooks/useCalendar.ts                                    month events, upcoming, add/remove/restore mutations
    lib/message.ts                                          holidayMessage, classChangeMessage (tutor's language)
    components/MonthGrid.tsx, EventRow.tsx, Segmented.tsx (→ components/ui if reused)
    screens/G23-Calendar.tsx, G24-AddCalendarItem.tsx (My leave + Student leave), G26-ClassChange.tsx
    __tests__/calendar.test.tsx, add.test.tsx, classChange.test.tsx
  features/students/screens/G19-StudentDetail.tsx           attendance row, Add leave, on-leave chip
  app/class-change.tsx                                      thin route (G26); calendar/new.tsx exists
  test-utils/renderApp.tsx                                  routes for G22–G26
```

## Dependencies
None. Share uses React Native's `Share` (core), already wrapped in `services/share.ts`.

## Notes
- Query keys: `['attendance', batchId, date]`, `['attendance', 'student', id, period]`, `['calendar', ...]`.
  Saving attendance or a leave invalidates `['attendance']`; calendar mutations invalidate `['calendar']` and
  `['attendance']` (a holiday or leave changes the day view).
- G22 draft marks are screen state (`useState` keyed by batch+date), seeded from saved marks or `defaultMarks`.
  "Unsaved changes" = draft differs from what's saved (or nothing saved yet and the tutor toggled someone).
- The batch pick "on now or next today" is a pure helper in `rules/calendar.ts` (`currentBatch(batches, now, events)`)
  so it is unit-tested with IST times.
- `calendar.range(from, to)` backs both Coming up (today → +60) and the per-day lookups in G22 (one query per day).
- Leave rewrite: `calendar.add(studentLeave)` in the mock rewrites saved marks for that student in the range to
  `leave`; `calendar.remove` of a leave does **not** turn them back (the tutor re-marks if needed) — noted in spec.
- G24/G25 is one screen with a segmented control; "Class change" replaces the sheet with G26 (`router.replace`).
- Sheets use the root Stack `formSheet` presentation like G09/G11; G26 is a full screen.

## Risks
- Date maths across IST midnight: every rule takes IST date strings (`YYYY-MM-DD`) and never `Date` objects from
  features; tests cover month ends, Sundays and leap days.
- Long rosters (40+): the list is a plain `map` inside the screen ScrollView; fine up to ~100 rows on a budget phone.
- The share sheet result is unreliable on Android (it often reports "dismissed" after a share); we record
  `notifyParents: true` when the tutor chose "Save and share", whatever the sheet reports.
