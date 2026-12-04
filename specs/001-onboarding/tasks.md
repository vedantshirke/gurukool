# 001 — Tasks

- [x] T-1 Shared rules + contract: phone, isValidVpa, parseRupees, optional amount in upiIntent, Tutor.onboardedAt/teaches, tests (`packages/shared`) — AC-001.2, .6, .7
- [ ] T-2 Auth repository + mock session (fresh / seed / empty), tutor.create, contract suite cases, debug actions (`repositories/*`, `debug/*`) — AC-001.3, .4
- [ ] T-3 Query keys, auth + onboarding hooks, `nextOnboardingStep` + tests, G00 launch router (`lib/queryKeys.ts`, `features/onboarding/{lib,hooks}`, `G00-Launch.tsx`) — AC-001.4, .9
- [ ] T-4 UI: keyboard-aware Screen, SelectField, Note, Stepper, `formatClock` + tests (`components/ui`, `lib/time.ts`, `features/onboarding/components/Stepper.tsx`) — AC-001.10
- [ ] T-5 G01 Welcome with language pills and dev long-press to G99 (`G01-Welcome.tsx`) — AC-001.1
- [ ] T-6 G02 Sign in with phone (`G02-SignIn.tsx`) — AC-001.2
- [ ] T-7 G03 Enter code: OtpBoxes, auto-verify, resend countdown, lockout (`G03-Otp.tsx`, `OtpBoxes.tsx`) — AC-001.3, .4
- [ ] T-8 G04 About your classes (`G04-SetupClass.tsx`) — AC-001.5
- [ ] T-9 G05 UPI ID with test QR (`G05-SetupUpi.tsx`; dep react-native-qrcode-svg) — AC-001.6
- [ ] T-10 G06 First batch with time pickers (`G06-SetupBatch.tsx`, `TimeField.tsx`; dep datetimepicker) — AC-001.7
- [ ] T-11 G07 Add students + completion; flow test G01→Home and resume cases (`G07-SetupStudents.tsx`, `OptionCard.tsx`, `__tests__/flow.test.tsx`) — AC-001.8, .9
- [ ] T-12 Manual check on 360×800 emulator: en/mr/hi, 1.3× font scale, keyboard, TalkBack labels — AC-001.10

## Notes
