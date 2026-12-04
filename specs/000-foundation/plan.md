# 000 — Plan

## Files

Already in the scaffold (review and finish):

- `packages/shared/src/contracts/index.ts`, `src/rules/{limits,dues,reminders,upi}.ts`, `rules.test.ts`
- `apps/mobile/src/theme/{tokens,fonts}.ts`
- `apps/mobile/src/components/ui/{Text,Button,Screen}.tsx`, `components/dev/ScreenStub.tsx`
- `apps/mobile/src/repositories/{types.ts,RepositoryProvider.tsx,mock/index.ts}`
- `apps/mobile/src/i18n/{index.ts,locales/en.json,mr.json,hi.json}`
- `apps/mobile/src/services/clock.ts`, `src/lib/config.ts`
- `apps/mobile/src/providers/RootLayout.tsx`, `src/features/shared/navigation/TabsLayout.tsx`
- every route in `src/app` and its stub in `src/features/*/screens/`
- `apps/mobile/src/debug/{DebugMenuScreen.tsx,screens.json}`

To add:

- `components/ui/{StatusChip,Avatar,FeeRow,AttendanceRow,ToggleRow,TopBar,Sheet,Field,Pills}.tsx`
- `debug/GalleryScreen.tsx`, `debug/actions.ts` (Free/Pro, advance day, seed overdue, empty account)
- `stores/devState.ts` (Zustand) for the debug toggles
- `repositories/__tests__/contract.test.ts` — the shared repository contract suite, run against mock
- `lib/format.ts` — re-export `formatRupees`, add date labels ("Tue, 18 Nov")

## Components and hooks

- `useRepositories()` from `RepositoryProvider`.
- Feature hooks start in 001+; 000 only provides query client and providers.

## Risks

- Expo SDK 58 versions: copy from Sarav's `package.json` (known good), add new ones only with `npx expo install`.
- Devanagari line heights: test long Marathi strings at 1.3× font scale on a 360×800 emulator.
- `formSheet` presentation on Android: if it misbehaves, fall back to a custom `Sheet` with gesture handler.
