# 002 — Plan

## Files
```
packages/shared/src/
  contracts/index.ts              ReminderLog, AppNotification; Payment.utrLast4
  rules/home.ts (+test)           homeBuckets, feeSummary
  rules/reminders.ts (+test)      reminderQueue, manualReminderKind
  rules/messages.ts (+test)       DEFAULT_TEMPLATES (en/mr/hi), renderMessage
  rules/links.ts (+test)          waLink, payLink, receiptLink, PAY_BASE_URL
  rules/report.ts (+test)         monthlyReport
apps/mobile/src/
  repositories/types.ts           FeeRepository additions, ReminderRepository, NotificationRepository
  repositories/mock/{store,index}.ts   reminder logs, notifications, utrLast4 on confirm
  repositories/testing/contract.ts     cases for every new method
  debug/actions.ts                seedOverdue also adds claim notifications
  services/share.ts               openWhatsApp(phone, text), shareText(text) — Linking + RN Share (Expo Go)
  lib/dates.ts (+test)            formatPeriod, formatDay, dayLabel (today / yesterday / date), currentPeriod
  lib/queryKeys.ts                fee keys
  components/ui/Toast.tsx         one toast host (zustand `stores/toast.ts`) — sheet results on Home
  components/ui/ProgressBar.tsx, Skeleton.tsx
  features/fees/
    hooks/useFees.ts              useHome, useDue, useConfirmClaim, useRejectClaim, useRecordPayment
    hooks/useReminders.ts         useReminderQueue, useSendReminder
    hooks/useReceipt.ts, useReport.ts, useNotifications.ts
    lib/message.ts                buildReminderMessage / buildReceiptMessage (vars from due+student+tutor)
    components/CollectedCard.tsx, FeeSection.tsx, FirstDayCard.tsx, QueueRow.tsx, ReceiptCard.tsx,
               StatCard.tsx, BatchBar.tsx, NotificationRow.tsx, WhatsAppBubble.tsx
    screens/G08-Home.tsx (G08 + G15), G09 … G14
    __tests__/home.test.tsx, confirm.test.tsx, reminders.test.tsx, record.test.tsx, receipt.test.tsx,
              report.test.tsx, notifications.test.tsx
  test-utils/renderApp.tsx        generalises renderOnboarding: any route map, seeded store
```

## Notes
- Home queries: `['dues', currentPeriod]` (creates this month's dues), `['outstanding']` (earlier months),
  `['students']`, `['batches']`, `['notifications']`. Rows join dues to students in the hook, not the screen.
- Sheets (G09, G11) are native form sheets (`SHEETS` in RootLayout). They close with `router.back()` and report the
  result through the toast store, so Home can show "Payment confirmed" with an action.
- WhatsApp: `Linking.openURL(waLink(...))`. `wa.me` is https, so it opens the app if installed, else the browser —
  no `canOpenURL` query needed (Android 11 package visibility doesn't apply to https). Errors → toast.
- Share: React Native `Share.share({ message })` (in Expo Go).
- Date picker on G11 reuses `@react-native-community/datetimepicker` (spec 001) in `date` mode.
- No new dependencies.

## Risks
- **We can't see whether the tutor pressed Send inside WhatsApp.** We log when WhatsApp opens. Acceptable for the
  free flow; spec 104 (automatic sends) has delivery status.
- **Message length** in Marathi/Hindi with the link stays well under WhatsApp limits; `wa.me` URLs get long when
  encoded (~1 KB) — fine on Android.
- **Form sheet on Android** (react-native-screens) sizes to content; long G11 content scrolls inside `Sheet`.
