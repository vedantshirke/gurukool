# 001 — Plan

## Files
```
packages/shared/src/
  contracts/index.ts            Tutor: + onboardedAt, teaches (Teaching enum)
  rules/phone.ts (+test)        normalizeIndianMobile, formatIndianMobile
  rules/upi.ts                  isValidVpa; upiIntent amount optional
  rules/money.ts                parseRupees
  rules/rules.test.ts           new cases
apps/mobile/src/
  repositories/types.ts         AuthRepository, AuthError, NewTutor, TutorRepository.create
  repositories/mock/store.ts    session + pendingOtp; tutor nullable; reset kinds fresh | seed | empty; signInAs()
  repositories/mock/index.ts    auth adapter; tutor.create
  repositories/testing/contract.ts  auth + tutor.create cases; fixture.otpCode
  debug/actions.ts, DebugMenuScreen.tsx   "Fresh install", "Sign in as Sunita"
  lib/queryKeys.ts              ['session'] ['tutor'] ['batches']
  lib/time.ts (+test)           formatClock, toClock(Date) / fromClock
  components/ui/Screen.tsx      KeyboardAvoidingView around body + footer
  components/ui/SelectField.tsx pressable field look-alike (value + icon + chevron), for pickers
  components/ui/Note.tsx        info / success note (icon + text), used by G02, G05
  features/onboarding/
    lib/nextStep.ts (+test)     nextOnboardingStep → route
    hooks/useAuth.ts            useSession, useRequestOtp, useVerifyOtp
    hooks/useOnboarding.ts      useTutor, useSaveTutor, useBatches, useCreateFirstBatch, useCompleteOnboarding
    components/Stepper.tsx      4 bars + "Step n of 4"
    components/OtpBoxes.tsx     hidden TextInput + 6 boxes
    components/OptionCard.tsx   G07 option row
    components/TimeField.tsx    SelectField + DateTimePicker (Android dialog / iOS inline)
    screens/G00-Launch.tsx … G07-SetupStudents.tsx
    __tests__/flow.test.tsx     G01→G07 with the mock (RNTL), resume cases
apps/mobile/src/app/(onboarding)/otp.tsx etc.   unchanged thin re-exports
scripts/copy-table.mjs          spec copy table from the locale files
```

## Components and hooks
- Hooks follow `screen → hook (TanStack Query) → repository`. Mutations invalidate `['session']`, `['tutor']`,
  `['batches']` as needed; screens navigate in `onSuccess`.
- Form state is local `useState` per screen (small forms; no form library). Validation helpers are the shared
  rules; error strings are i18n keys.
- `OtpBoxes` keeps one real `TextInput` (so SMS autofill and paste work) under six presentational boxes.
- `TimeField` uses `@react-native-community/datetimepicker` (in Expo Go; config plugin not needed). Value is
  `HH:MM`; display via `formatClock`.
- QR: `react-native-qrcode-svg` (pure JS on top of `react-native-svg`, already installed).

## New dependencies (via `npx expo install`)
- `@react-native-community/datetimepicker` — native time picker (G06; reused by G20/G24/G26 later).
- `react-native-qrcode-svg` — test QR on G05 (later the receipt/pay QR).

## Repository methods
`auth.session/requestOtp/verifyOtp/signOut`, `tutor.me/create/update`, `batches.list/create`. Contract suite covers
the new auth and create methods for every adapter.

## Risks
- **Keyboard over the footer** with Android edge-to-edge (SDK 58): KeyboardAvoidingView `behavior="padding"` on
  both platforms; verify on the emulator (manual check in T-12).
- **SMS autofill** differs by device; the single-input design keeps paste and autofill working. Real SMS Retriever
  comes with spec 100.
- **Font scale 1.3×** on 360-wide G06 two-column time row — fields stack if the row is narrower than 2 × 140.
- Mock starts signed out, so other specs' developers sign in once per reload (debug "Sign in as Sunita" is one tap).
