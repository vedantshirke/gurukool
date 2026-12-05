# 000 — Tasks

- [x] T-1 Monorepo scaffold: root workspaces, `apps/mobile` (Expo 58, expo-router, app.json with `app.gurukool.com`,
      eas.json), `packages/shared` — AC-000.9 (build check pending)
- [x] T-2 Contracts for Tutor, Batch, Student, Due, Payment, Attendance, CalendarEvent, ReminderSettings
      (`packages/shared/src/contracts`) — AC-000.3
- [x] T-3 Rules + tests: limits, dues/proration, reminders, UPI link and ₹ formatting (11 tests) — AC-000.3
- [x] T-4 Tokens and fonts from Figma "Gurukool tokens" (`theme/`) — AC-000.6
- [x] T-5 Routes for G00–G37 + stub screens named by ID; tabs layout; G99 jump list — AC-000.2
- [x] T-6 Repository interfaces, mock adapter with seed, RepositoryProvider — AC-000.4
- [x] T-7 i18n en/mr/hi with tab labels; `Text` switches to Mukta for Devanagari — AC-000.6
- [x] T-8 `npm install` at the root, then `npm run check` green (typecheck + lint + jest + vitest) — AC-000.1
- [x] T-9 UI kit: StatusChip, Avatar, FeeRow, AttendanceRow, ToggleRow, TopBar, Sheet, Field, Pills — AC-000.7
- [x] T-10 Component gallery (`debug/GalleryScreen.tsx`) — AC-000.7
- [x] T-11 Debug actions: Free/Pro, advance IST day, seed overdue, empty account (`debug/actions.ts`,
      `stores/devState.ts`) — AC-000.8
- [x] T-12 Repository contract test suite against mock (`repositories/__tests__/contract.test.ts`) — AC-000.4
- [ ] T-13 *(deferred — needs the owner's Expo login and an emulator; spec 001 proceeds meanwhile)* `eas init` (creates the EAS project id), first development build on a 360×800 emulator — AC-000.9

## Notes

- Scaffold generated from Sarav's structure on 4 Dec 2026. `npm run check` is green (one ESLint warning in
  `i18n/index.ts`, same pattern as Sarav) and `npx expo export --platform android` bundles every route.
  `expo-doctor`'s three online checks still need a run on a machine with internet.
- Package name is `app.gurukool.com` as created in Play Console. It cannot change after the first upload.
- T-9: `StatusChip` also covers `partial`, `waived` and `pro` (needed by G19 history and G37). `Sheet` is the body of
  a native form sheet; `standalone` draws its own corners for the gallery. Jest: `standard-navigation` added to
  `transformIgnorePatterns` (expo-router 58 ships it as ESM). RNTL 14's `fireEvent` is async — always `await` it.
- T-11: mock state moved to `repositories/mock/store.ts` (`createMockStore`, `reset('seed'|'empty')`) so the debug
  menu and tests can reset it; the adapter reads state at call time. Small adapter fixes on the way: `batches.list`
  returns active batches only, `calendar.month` includes leaves/holidays that span the month, `dueHistory` is newest
  first. Plan state for Free/Pro sits on the mock tutor until spec 006 adds `usePlan()`.
- T-12: the suite lives in `repositories/testing/contract.ts` (`runRepositoryContract(name, fixture)`) so spec 100
  can run it against Supabase; `__tests__/contract.test.ts` runs it on the mock. It caught two bugs, both fixed:
  generated mock ids collided with seed ids (`s1`), and `CalendarRepository.add` took `Omit<CalendarEvent,'id'>`,
  which collapses the union — now `NewCalendarEvent` (`DistributiveOmit`).
- 5 Dec 2026: the app runs in Expo Go on the owner's phone. Decision: stay on Expo Go until a feature needs a native
  module, so T-13 (first dev build) stays deferred until then.
