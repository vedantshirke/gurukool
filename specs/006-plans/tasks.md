# 006 — Tasks

- [x] T-1 Shared: Tutor plan fields, effectivePlan, canAddStudents, slotsLeft, renewalDate, reportCsv (+tests) — AC-006.1, .6
- [x] T-2 Billing repository (types, mock, contract), debug actions, `usePlan` / `useAddGuard` — AC-006.1
- [x] T-3 G33 Paywall + G36 Pro welcome — AC-006.2
- [x] T-4 G34 Student limit sheet; guards in G16, G17, G18, G19, G07; G16 over-limit note — AC-006.3, .4
- [x] T-5 G35 card on G29; unbranded receipts on Pro; G27 plan line → G37 — AC-006.5
- [x] T-6 G13 Excel (CSV) download — AC-006.6
- [x] T-7 G37 Your plan: stats, switch to yearly, Play link, cancel / resume — AC-006.7
- [ ] T-8 Web pass at 360×800 (en/mr) and device check in Expo Go — AC-006.8 *(web pass done; device check open)*

## Notes
- T-1: the report download is split into `reportRows` (structured, pure) and `toCsv` (BOM, CRLF, quoted fields);
  the app supplies the localized headers and status words, so no UI copy lives in shared.
- T-2: the mock "Google account" (`billing.owned`) keeps the last purchase so Restore finds it; the contract fixture
  has an optional `nextPurchase` (test stores only). Debug: Pro monthly / yearly, Expire Pro now, next purchase
  succeeds / tutor cancels / fails. `useAddGuard` passes `left` to G34 for the bulk message.
- T-3: G27's plan line moved to `usePlan()` here (planned for T-5) because the paywall test lands back on it. G33
  passes `name` through to G36. The `plan-limit` route file exists (sheet) with a placeholder screen until T-4.
- T-4: guards on G16 (Add, Pick from contacts), G17 save, G18 save all and G19 Rejoin. G07 isn't guarded itself: its
  options open G17 / G18, which are. The test router has no stack layout, so "Not now keeps the form" is a device
  check (the native stack keeps G17 mounted under the sheet). The client check can be stale if another device adds
  students; spec 100 adds the server check.
- T-5: the G35 card replaces 005's free-plan note on G29 (`settings.reminders.freeNote` removed; 005's copy table
  regenerated). `ReceiptCard` takes `branded`; G12 passes `!has('unbrandedReceipts')`. The G27 line moved in T-3.
- T-6: `services/reportFile.ts` (expo-file-system `File` + expo-sharing, imported lazily; both in Expo Go; README
  notes the `expo-sharing` config plugin). The status column uses the due's state words ("Due", not "Overdue").
  File name: `Gurukool-<class name>-<YYYY-MM>.csv`.
- T-7: "Sent for you" shows 0 until spec 104 sends messages. The mock cancels directly; spec 105 must open Play's
  subscription page instead (apps can't cancel a Play subscription). "Payment and invoices" opens Play's
  subscriptions page for `app.gurukool.com`.
- T-8 web pass (14 Dec 2026, 360×800, en + mr) with "Sign in as Sunita", "Seed overdue fees" and the new debug
  "Fill to 15 students" (also "Fill to 26"): G16 Add → G34 · G29 with the G35 card · G13 with the PRO chip · G27 →
  G33 (monthly, then yearly) → Start Pro → G36 → Done → G27 shows "Pro · renews 14 December 2027" → G37 → Cancel
  confirm. Fixed: G37's list drew a divider above its first row. The Marathi paywall fits at 360 without clipping.
  Still to do in Expo Go on a phone: G34 over G17 keeping what was typed, the share sheet for the CSV (opens in
  Excel / Google Sheets with Marathi intact), the Play link, Hindi, 1.3× font, TalkBack.
