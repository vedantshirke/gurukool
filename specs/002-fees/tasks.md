# 002 — Tasks

- [x] T-1 Shared: contracts (ReminderLog, AppNotification, Payment.utrLast4) + rules home, reminders queue, messages, links, report, with Vitest (`packages/shared`) — AC-002.1, .4, .7
- [x] T-2 Repositories: fee additions, reminders, notifications; mock + contract suite; debug seed adds claim notifications (`repositories/*`, `debug/actions.ts`) — AC-002.3, .4, .8
- [x] T-3 App plumbing: query keys, `lib/dates.ts` (+test), `services/share.ts`, toast store + Toast, ProgressBar, Skeleton, `test-utils/renderApp.tsx` — AC-002.9
- [x] T-4 G08 Home: hooks, CollectedCard, FeeSection (see all), reminders button, bell dot, loading/error/no-dues states (`G08-Home.tsx`, `features/fees/{hooks,components}`) — AC-002.1
- [x] T-5 G15 first-day state in Home (`FirstDayCard.tsx`) — AC-002.2
- [x] T-6 G09 Confirm payment sheet + toasts (`G09-ConfirmPayment.tsx`) — AC-002.3
- [x] T-7 G10 Send reminders: queue, preview bubble, send/skip, done/empty/no-UPI states (`G10-SendReminders.tsx`, `QueueRow`, `WhatsAppBubble`, `lib/message.ts`) — AC-002.4
- [x] T-8 G11 Record payment sheet with date picker and receipt toggle (`G11-RecordPayment.tsx`) — AC-002.5
- [x] T-9 G12 Receipt: card, share, resend (`G12-Receipt.tsx`, `ReceiptCard.tsx`) — AC-002.6
- [x] T-10 G13 Monthly report (`G13-Report.tsx`, `StatCard`, `BatchBar`) — AC-002.7
- [x] T-11 G14 Notifications + bell unread dot (`G14-Notifications.tsx`, `NotificationRow`) — AC-002.8
- [ ] T-12 Web pass at 360×800 (en/mr/hi) and device check in Expo Go — AC-002.9 *(web pass and en/mr/hi device pass done; 1.3× and TalkBack open)*

## Notes
- T-4: `useTutor/useBatches/useStudents` moved to `features/shared/hooks/useCore.ts` (onboarding re-exports them).
  `Screen` gained `inTabs` (no bottom inset under the tab bar) and pull-to-refresh. `clock.setNow()` added for tests,
  which pin "today" to 18 Nov 2026, the designs' date. With the seed + "Seed overdue fees" on that day: ₹1,000 of
  ₹8,300, 6 yet to pay, 12 overdue (7 October + 5 November), 1 claim, 1 paid.
- T-9: added `fees.due(id)` to the repository (and contract suite) so a receipt can find its due in any month.
- T-7: new colour token `whatsappSoft` (#DCF3E3, the bubble in the designs) — **add it to Figma "Gurukool tokens"**.
  The reminder is logged when WhatsApp opens; we can't see whether Send was pressed there. Skip only reorders
  for the current visit. Tests: render once per test and navigate (expo-router keeps one app instance; a second
  render in the same test renders nothing).
- T-12 web pass (8 Dec 2026, 360×800, en + mr): G08 → G10 → G09 → toast → G12 → G11 → G13 → G14 walked with
  "Sign in as Sunita" + "Seed overdue fees". Fixed: G11 amount/date sat side by side and the date read "8 Dece…"
  (now stacked below 352 pt); tab label "Attendance" truncated at 360 (tab items lose their side padding — spec 000
  file, one line). Web-only, not fixed: the switch thumb is teal (react-native-web default; native uses ours).
  Still to do in Expo Go on a phone: form sheets (G09/G11) on Android, WhatsApp opening with the text typed in, the
  share sheet, the native date picker, Hindi, 1.3× font scale, TalkBack.
- T-12 device pass, part 1 (10 Dec 2026): Galaxy Z Fold inner screen (~704×933 dp), Expo Go, English, 1.08× font,
  Sunita + "Seed overdue fees" with the real date (10 Dec). Verified on device: AC-002.1 (₹1,000 of ₹8,300, 6 yet to
  pay, 1 claim, 12 overdue most late first, 1 paid, See all/Show less); AC-002.2 (G15 checklist, Add students → G17);
  AC-002.3 confirm (paid, GK-2026-1002, ••••4821, payment notification, row leaves Needs your OK; already-handled
  state from an old claim notification); AC-002.4 (final-reminder preview with pay link, Skip, Send opens wa.me for
  the parent's number, Sent ✓ and queue advances, Sent kept on reopen, Home count 12 → 11); AC-002.5 (empty and
  too-much errors, native date picker blocks future dates, ₹500 of ₹1,200 leaves ₹700 due, toggle off = no
  WhatsApp); AC-002.6 (receipt fields, Share opens the system sheet with text + link, Resend opens WhatsApp);
  AC-002.7 (G13 numbers consistent); AC-002.8 (bell dot, G14 newest first under Today, dot cleared on return).
  Fixed: G09/G11 form sheets opened full height on Android with ivory under the white body and hid Home →
  `sheetAllowedDetents: 'fitToContents'` + white `contentStyle` (RootLayout); the bell's TalkBack label always said
  "1 unread" → real count. Spec prose said the confirm toast action is "Send receipt"; copy and code say "View
  receipt" → spec fixed. Seed parent numbers aren't on WhatsApp, so the prefilled text was checked in the share
  sheet and the preview, not inside WhatsApp.
  Not done (phone dropped off USB): Hindi/Marathi and 1.3× on G08–G14, the part-paid receipt view, G09 "Not received
  yet", TalkBack. Notes for later: debug "Sign in as Sunita"/"Empty account" call `queryClient.clear()`, which leaves
  mounted screens (Home under the stack) showing the old account; G10 lists one row per due, so a parent with two
  unpaid months appears twice with no month shown and gets two messages; "See all" (~43 dp with hitSlop) and "Skip …
  for now" (44 dp) are just under 48; the G11 receipt row exposes an unlabelled inner Switch to TalkBack; actionable
  toasts last 4.5 s.
- T-12 device pass, part 2 (10 Dec 2026): same phone, Hindi (Expo Go, then the dev build) and Marathi (Expo Go),
  G08 → G09 → G10 → G11 → G12 → G13 → G14. Verified: G09 "Not received yet" (claim returns to overdue silently,
  counts 12 → 13, toast says the parent isn't told); the part-paid receipt (Part paid chip, ₹500, Still due ₹700,
  Cash); all fee screens in both languages. G10 previews stay English because Sunita's tutor locale is `en` and no
  seeded parent has its own — per spec (parent's language), not a bug.
  Fixed: content-sized Devanagari text clipped its last word — "सब देखें" → "सब", the G09 chip, the toast's "रसीद
  देखें", G12's "शेयर करें" / "WhatsApp पर फिर भेजें". Reproduced in the dev build and with the system font, so neither
  Expo Go nor Mukta: RN 0.88 lays complex scripts out with StaticLayout at exactly the measured width, and pixel
  snapping can leave the box a fraction narrower, wrapping the last word onto a hidden line. `<Text>` now adds a
  trailing thin space to Android strings with Devanagari (`lib/devanagari.ts`, tested), which widens the measure
  but hangs when breaking lines. This also fixes the 001 deferred item (G03 "नंबर बदला" now whole; G04 pills not
  rechecked). Still open: 1.3× font scale, TalkBack.
- Device findings follow-up (10 Dec 2026, owner's decisions): **one combined reminder per parent** — the queue is
  per student; "₹2,400 for October and November" with one link for both dues; one log per due. Home counts parents
  (seed on 18 Nov: 7, was 12 dues). Debug account switches use `resetQueries()` instead of `clear()`, so mounted
  screens refetch. "See all" and "Skip … for now" are real 48-pt targets. The ToggleRow's inner Switch is hidden
  from TalkBack (the row is the switch). Toasts with an action stay 8 s (plain ones 4.5 s). Repo is **npm only**:
  `packageManager` removed again, `.npmrc` `engine-strict=true`. Expo 58.0.25 → 58.1.2 (`expo install --fix`:
  expo-router 58.0.35, RN 0.88.2, react-native-screens 4.31, expo-status-bar plugin added to app.json).
