# 006 — Plan

## Files
```
packages/shared/src/contracts/index.ts        Tutor.planPeriod / planCancelled / planSwitchTo; BillingProduct
packages/shared/src/rules/limits.ts           effectivePlan, canAddStudents, slotsLeft, renewalDate (+tests)
packages/shared/src/rules/report.ts           reportCsv (+tests)
apps/mobile/src/
  repositories/types.ts, mock/index.ts, testing/contract.ts   BillingRepository (+ mock "Google account" state)
  debug/actions.ts, DebugMenuScreen.tsx       Make Pro, Back to free, Expire Pro, next purchase outcome
  features/monetization/
    hooks/usePlan.ts                          usePlan, useAddGuard
    hooks/useBilling.ts                       products, purchase, restore, cancel, resume, switchToYearly
    components/ProCard.tsx                    G35 card; ProChip
    screens/G33-Paywall.tsx, G34-PlanLimit.tsx, G36-ProWelcome.tsx, G37-ManagePlan.tsx
    __tests__/paywall.test.tsx, limit.test.tsx, manage.test.tsx, plan.test.ts
  app/plan-limit.tsx (new sheet route; RootLayout sheet list)
  features/students: G16 (Add + over-limit note), G17 save, G18 save all, G19 rejoin; onboarding G07
  features/profile: G27 plan line → G37; G29 card
  features/fees: ReceiptCard branding by plan; G13 download (lib/reportFile.ts: expo-file-system + expo-sharing)
```

## Dependencies
`expo-sharing` and `expo-file-system` (both in Expo Go for SDK 58), added with `npx expo install`, for the report
download. No billing SDK yet (spec 105).

## Notes
- `usePlan` derives everything from `useTutor()` and `useStudents()` — no new query. Purchases put the returned tutor
  in the cache (`qk.tutor`), so every gate flips at once.
- `useAddGuard` lives in monetization and is called from students/onboarding: `guard({ name } | { count }, run)`.
- G33 remembers where it came from with `router.back()`; G36's Done does `router.dismissTo` the screen under the
  modal stack (falls back to `/`).
- Expiry is computed on read (`effectivePlan` with the clock), so "Expire Pro now" in debug just moves
  `planRenewsAt` to yesterday with `planCancelled: true`.

## Risks
- The 15-student check is client-side until spec 100 adds the server check (RLS / trigger). Noted for 100.
- Play policy: no external payment links for the subscription; the paywall says "Google Play" only.
