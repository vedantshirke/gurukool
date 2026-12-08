# 001 — Tasks

- [x] T-1 Shared rules + contract: phone, isValidVpa, parseRupees, optional amount in upiIntent, Tutor.onboardedAt/teaches, tests (`packages/shared`) — AC-001.2, .6, .7
- [x] T-2 Auth repository + mock session (fresh / seed / empty), tutor.create, contract suite cases, debug actions (`repositories/*`, `debug/*`) — AC-001.3, .4
- [x] T-3 Query keys, auth + onboarding hooks, `nextOnboardingStep` + tests, G00 launch router (`lib/queryKeys.ts`, `features/onboarding/{lib,hooks}`, `G00-Launch.tsx`) — AC-001.4, .9
- [x] T-4 UI: keyboard-aware Screen, SelectField, Note, Stepper, `formatClock` + tests (`components/ui`, `lib/time.ts`, `features/onboarding/components/Stepper.tsx`) — AC-001.10
- [x] T-5 G01 Welcome with language pills and dev long-press to G99 (`G01-Welcome.tsx`) — AC-001.1
- [x] T-6 G02 Sign in with phone (`G02-SignIn.tsx`) — AC-001.2
- [x] T-7 G03 Enter code: OtpBoxes, auto-verify, resend countdown, lockout (`G03-Otp.tsx`, `OtpBoxes.tsx`) — AC-001.3, .4
- [x] T-8 G04 About your classes (`G04-SetupClass.tsx`) — AC-001.5
- [x] T-9 G05 UPI ID with test QR (`G05-SetupUpi.tsx`; dep react-native-qrcode-svg) — AC-001.6
- [x] T-10 G06 First batch with time pickers (`G06-SetupBatch.tsx`, `TimeField.tsx`; dep datetimepicker) — AC-001.7
- [x] T-11 G07 Add students + completion; flow test G01→Home and resume cases (`G07-SetupStudents.tsx`, `OptionCard.tsx`, `__tests__/flow.test.tsx`) — AC-001.8, .9
- [x] T-12 Manual check *(device pass done; the remainder deferred — see Notes)* on 360×800 emulator: en/mr/hi, 1.3× font scale, keyboard, TalkBack labels — AC-001.10

## Notes
- T-2: the mock app starts **signed out** (fresh install); `createMockStore()` in tests still starts as Sunita.
  `verifyOtp` with Sunita's number loads the designed seed, any other number a new empty account; re-verifying the
  same number keeps its data. Debug menu: "Sign in as Sunita (designed seed)" and "Fresh install (signed out)".
- T-3: G00 shows a plain ivory view while loading instead of holding the splash (mock answers at once); spec updated.
  `RepositoryProvider` takes an optional `repos` prop for tests.
- T-4: `Screen` gained a `header` slot (TopBar stays fixed above the scroll) and lifts the footer with the keyboard.
- T-7: tests render the real routes with expo-router's `renderRouter` (`src/test-utils/renderOnboarding.tsx`); ESLint
  lets `__tests__` import the mock store to seed it. Both new deps were installed with `npx expo install` in offline
  mode (exp.host isn't reachable from the build machine), which picks Expo's bundled versions.
- T-8/9/10: each form screen is a loader + form so resume prefill is initial state (React's
  `set-state-in-effect` rule). G06 "Fee due on" is pills (1st/5th/7th/10th/15th) rather than a dropdown — every due
  day 1–28 is still valid in data and editable per student in spec 003.
- T-11: the flow test found that `router.replace` only swaps the top screen, so Back from Home could reach setup.
  `resetTo()` clears the stack first; used after G03 and G07. "Paste a list" opens G17 until spec 003 adds paste.
- T-12 (partial, 4 Dec 2026): walked G01→G07 in a web export at 360×800 (Playwright). Layout matches the design;
  fixed two slips found there: the six code boxes overflowed 320 pt (now flexible, max 48) and G06 showed ₹ twice.
  Still to do on a 360×800 Android emulator: Marathi/Hindi line heights, 1.3× font scale, keyboard over the footer,
  the native time dialog, SMS autofill, TalkBack labels.
- T-12 (device pass, 5 Dec 2026): Galaxy Z Fold cover screen (~475×751 dp), Expo Go, en/hi/mr, font scale 1.0 and 1.3.
  AC-001.1–.8 pass on device (G00 cold start → G01; validation on G02/G04/G05/G06; G03 auto-verify, wrong code,
  5-try lockout, 30 s resend; G04 Back exits the app; G05 QR decodes to `upi://pay?pa=asha%40okaxis&pn=Asha`, no
  `am`; native time dialog; G07 → Home root with G17/G18 on top; Sunita's number → Home). AC-001.9 can't be checked
  on device (mock session is in memory; any reload signs out) and rests on `flow.test.tsx`.
  Fixed: code boxes collapsed to their borders on native (`flex:1`+`maxWidth`) → fixed 48 basis that shrinks;
  footer kept the nav-bar inset above the keyboard (~48 dp gap hid field errors) → inset dropped while the keyboard
  is up; G06 time error had a blank line above it (SelectField rendered the `' '` marker); Button labels clipped
  their last word in Hindi/Marathi → icon-less labels stretch full width.
  Still open: other content-sized Mukta text draws wider than it measures and clips its last word — G04 "What do
  you teach?" pills and G03 "Change number" in Marathi. Unknown whether it's Expo Go only (scoped fonts); check in
  a dev build before fixing. Also not yet done: TalkBack walk-through, SMS autofill, 360×800 emulator.
- T-12 closed (8 Dec 2026) with these **deferred to the first development build** (spec 000/T-13, expected with
  spec 105), so spec 002 can start: (1) Mukta text drawing wider than it measures and clipping its last word —
  G04 "What do you teach?" pills, G03 "Change number" in Marathi — check whether it reproduces outside Expo Go
  before fixing; (2) TalkBack walk-through; (3) SMS autofill; (4) 360×800 emulator pass. AC-001.10 stays partly
  unverified until then; AC-001.1–.9 are verified (device + tests).
