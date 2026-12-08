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
- [ ] T-12 Web pass at 360×800 (en/mr/hi) and device check in Expo Go — AC-002.9 *(web pass done; Expo Go device pass open)*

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
