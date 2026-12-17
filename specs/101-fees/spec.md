# 101 — Fees backend
Status: Draft · Screens: none new (G08–G14, G19 behaviour) · Depends on: 100

## Goal
Move fees to Supabase so they are real and lasting: monthly dues, the parent's "I've paid" claim, payments with
receipt numbers, waivers, and the tutor's in-app notifications (claims and payments). After this spec, a tutor's
fees survive an app restart and a new phone, and every due exists on the server even when the app isn't opened (a
nightly job), which the parent pages (102) and automatic WhatsApp reminders (104) build on. Nothing changes on screen.

## Out of scope
- The parent pay pages and how a parent claims (102). Here the claim is a database function that 102 will call;
  until then only tests and the debug menu (dev projects) can claim.
- Reminder logs and sending (104), push notifications to the phone (106), attendance and calendar (103), billing (105).
- **Receipt PDFs.** Receipts are WhatsApp text today (G12, `receipt` template) and stay so. A receipt web page for
  parents comes with 102 (P03). The specs index is corrected.
- Editing or deleting a recorded payment (not in the app today).

## User stories
- As a tutor, I want my dues, payments and receipts kept on the server, so restarting the app or changing phones
  never loses who has paid.
- As a tutor, I want each month's dues to appear on the 1st even if I haven't opened the app, so reminders and pay
  links (104, 102) work for every student.
- As the team, I want the server to enforce the due states (`due → claimed → paid`, `partial`, `waived`) and the
  amounts, so the app, the parent page and future jobs can't leave a due inconsistent.

## Data source behaviour

| `EXPO_PUBLIC_DATA_SOURCE` | auth, tutor, settings, batches, students | **fees, notifications** | reminders, attendance, calendar, billing |
|---|---|---|---|
| `mock` (default) | mock | mock | mock |
| `supabase` | Supabase | **Supabase** | mock (hybrid) |

Hybrid after 101: students are still mirrored into the mock store (attendance and calendar need them); dues,
payments and notifications are no longer mirrored — mock reminders reference due ids only, which are plain strings.

## The one rule source
Due amounts and dates come from `dueFor` / `proratedFirstFee` in `packages/shared/src/rules/dues.ts` (first month
prorated by days left including the joining day, rounded to ₹10; due on the due day, or on the joining day if later).
The server needs the same rule in SQL (`public.due_for(...)`) so the nightly job can run without the app. The SQL is a
**checked mirror**: a parity test runs both on a grid of cases (every month length, leap Februaries, joining on the
1st, on the due day, after it, the last day of the month, fees that round up and down, inactive students) and fails on
any difference. The TypeScript stays the source; changing it without the SQL breaks `npm run check`.

## Schema (`supabase/migrations/`)

| Table | Columns | App access (RLS: `tutor_id = current_tutor_id()`) |
|---|---|---|
| `dues` | `id uuid pk`, `tutor_id`, `student_id` (composite FK with `tutor_id` → `students`), `period text` (`YYYY-MM`), `amount bigint` (paise, ≥ 0), `amount_paid bigint` (0 ≤ paid ≤ amount), `due_date date`, `status text` (`due`/`claimed`/`partial`/`paid`/`waived`), `claimed_at timestamptz`, `claim_utr_last4 text` (4 digits), `paid_at timestamptz`, `created_at`, `updated_at`; **`unique (student_id, period)`**; status/amount consistency check | select only |
| `payments` | `id uuid pk`, `tutor_id`, `due_id` (composite FK → `dues`), `amount bigint` (> 0), `method text` (`upi`/`cash`/`bank`/`gateway`), `received_on date`, `receipt_no text` (unique per tutor), `utr_last4 text`, `created_at` | select only |
| `receipt_counters` | `tutor_id`, `year int`, `last int` — pk (`tutor_id`, `year`) | none |
| `dev_flags` | `name text pk` (`debug_claims`) — dev projects only, never production | none |
| `notifications` | `id uuid pk`, `tutor_id`, `kind text` (`claim`/`payment`), `due_id`, `payment_id`, `created_at`, `read_at` | select; `mark_notifications_read()` |

**All writes go through functions** (`security definer`, each checks the due belongs to `current_tutor_id()`;
granted to `authenticated` unless noted). Each runs in one transaction, so a due and its payment never disagree.

| Function | Does | Errors |
|---|---|---|
| `ensure_dues(period)` | creates the caller's missing dues for `period` (active students who had joined) with `due_for`; returns nothing | — |
| `record_payment(due_id, amount, method, received_on)` | inserts a payment with the next receipt number `GK-<year of received_on>-<1001…>` (per tutor, per year), adds to `amount_paid`, sets status (`partial` / `paid`, `paid_at`), adds a `payment` notification; returns the payment | `more_than_due`, `not_payable` (waived / paid) |
| `confirm_claim(due_id, received_on)` | records a UPI payment of what's left on `received_on` (the app's today, so the debug clock still works), copying `claim_utr_last4`; returns it | `not_claimed` |
| `reject_claim(due_id)` | back to `due` (or `partial` if something was paid), clears the claim; the parent isn't told | `not_claimed` |
| `waive_due(due_id)` | status `waived` | `not_waivable` (paid) |
| `mark_notifications_read()` | sets `read_at` on the caller's unread notifications | — |
| `claim_due(due_id, utr_last4)` | status `claimed`, `claimed_at`, a `claim` notification; a due that is already claimed is returned unchanged (a parent tapping twice). **service_role only** (102's Edge Function). An `authenticated` caller is allowed only for their own due **and** when the `dev_flags` table has a `debug_claims` row (local seed and `gurukool-dev` only — never production) | `not_claimable` (paid / waived) |
| `create_monthly_dues(period)` | `ensure_dues` for every tutor; **not** granted to app roles | — |

**Nightly job:** `pg_cron` runs `create_monthly_dues(<current IST month>)` every day at 00:05 IST (18:35 UTC).
Daily rather than monthly, so a missed run fixes itself the next night. Skipped where `pg_cron` isn't available (the
PGlite tests).

Behaviour kept from the mock: dues never change when a student's fee changes later; a student who left gets no new
dues but keeps the old ones; `outstanding` = due / partial / claimed dues up to the current month, oldest due date
first; receipt numbers are never reused.

## Repository changes
- `repositories/supabase/fees.ts` — `FeeRepository`: `dues(period)` and `outstanding()` call `ensure_dues` for the
  month first (the app's clock, so the debug clock still works); reads with `select`; writes through the functions
  above. Function errors map to the same errors the mock throws (`More than is due`, `… is not claimed`).
- `repositories/supabase/notifications.ts` — `NotificationRepository`.
- Row ↔ contract mappers for `Due`, `Payment`, `AppNotification` in `packages/shared/src/db`.
- `hybrid.ts` — fees and notifications from Supabase; stop mirroring dues/payments.
- Contract suite fixture: `markClaimed` calls `claim_due` (the live tests claim with the local stack's service key).

## Debug menu (G99) in `supabase` mode
- **Seed overdue fees** creates last and this month's dues on the server (`ensure_dues`), claims one (`claim_due`,
  dev projects only, through the optional `repos.devTools.claimDue`) and pays one (`record_payment`). On a project
  without the `debug_claims` dev flag the claim step is skipped and the menu shows why.

## Acceptance criteria
- AC-101.1 `due_for` in SQL equals `dueFor` in TypeScript on the whole parity grid (amount, due date, or none).
- AC-101.2 `ensure_dues` creates exactly one due per active, joined student per month, is idempotent (also when two
  calls race), never creates one for a student who left, and touches only the caller's students.
- AC-101.3 `record_payment` issues receipt numbers `GK-YYYY-1001`, `-1002`… per tutor and year with no gaps or
  repeats, moves the due to `partial` then `paid` (with `paid_at`), rejects more than is left and payments on waived
  or paid dues, and adds a `payment` notification.
- AC-101.4 Claims: `claim_due` → `claimed` + a `claim` notification; `confirm_claim` pays the rest by UPI with the
  claim's last 4 digits; `reject_claim` returns to `due` (or `partial`) silently; confirming or rejecting a due that
  isn't claimed fails. `claim_due` is refused for `anon`, and for `authenticated` unless the `debug_claims` dev flag is set.
- AC-101.5 RLS: a tutor reads only their own dues, payments and notifications; every function refuses another
  tutor's due; the app cannot insert, update or delete these tables directly, nor call `create_monthly_dues`.
- AC-101.6 The table checks make inconsistent dues impossible (paid more than the amount; `paid` without
  `amount_paid = amount`; `claimed` without `claimed_at`).
- AC-101.7 The nightly job is scheduled on the real stack (CI checks `cron.job`) and `create_monthly_dues` creates
  the month's dues for every tutor.
- AC-101.8 The fee and notification parts of the repository contract suite pass against the live stack (CI), with
  no change to the suite's expectations.
- AC-101.9 In `supabase` mode on a phone: Home, G10, G11, G12, G13 and G14 work as in mock mode; recorded payments,
  receipts and confirmed claims are still there after closing the app and after signing in on another phone.
- AC-101.10 Mock mode, its tests and Expo Go are unchanged.
