# 101 — Tasks

- [x] T-1 `due_for()` + parity test against `dueFor` (grid of month lengths, leap years, join days, rounding, inactive) — files: supabase/migrations/…0100_fees_tables.sql (function only), supabase/tests/dues-parity.test.ts — AC: 101.1
- [x] T-2 Tables: `dues`, `payments`, `receipt_counters`, `notifications`; checks, composite FKs, indexes, RLS, select-only grants — files: …0100_fees_tables.sql — AC: 101.5, 101.6
- [x] T-3 Functions: `ensure_dues`, `record_payment`, `confirm_claim`, `reject_claim`, `waive_due`, `claim_due` (service role / debug setting), `mark_notifications_read`, `create_monthly_dues` — files: …0200_fees_functions.sql — AC: 101.2–101.4
- [x] T-4 Nightly job (guarded for PGlite) — files: …0300_fees_cron.sql — AC: 101.7
- [x] T-5 Database tests: functions, states, receipt numbers, races, RLS, direct-write refusals; seed sets the `debug_claims` dev flag — files: supabase/tests/fees.test.ts, fees-rls.test.ts, harness.ts, scripts/seed-data.ts, seed.sql — AC: 101.2–101.6
- [x] T-6 Row types + mappers for dues, payments, notifications (+ tests) — files: packages/shared/src/db/* — AC: 101.8
- [x] T-7 Fees and notifications adapters + unit tests (error mapping, ensure before reads) — files: repositories/supabase/fees.ts, notifications.ts, __tests__/fees.test.ts — AC: 101.8, 101.9
- [x] T-8 Hybrid: fees and notifications from Supabase, mirror only batches and students; live fixture claims via `claim_due` — files: repositories/supabase/hybrid.ts, index.ts, __tests__/hybrid.test.ts, __tests__/contract.live.test.ts — AC: 101.8, 101.10
- [x] T-9 Debug menu in supabase mode: server-backed "Seed overdue fees" and "Parent claims a due" — files: debug/actions.ts, debug/DebugMenuScreen.tsx — AC: 101.9
- [x] T-10 CI: cron job assertion; docs (README Backend, specs index, CLAUDE.md); apply migrations to `gurukool-dev` and insert the `debug_claims` dev flag there — AC: 101.7, process rule
- [x] T-12 Review fixes (17 Dec 2026): `payments(period)` is one query joined through the due's month (no id list in the URL, which broke past a few hundred students); a second `claim_due` on a claimed due changes nothing; covering indexes for all composite foreign keys + a test that every foreign key has one — files: supabase/migrations/…20261217000100_fees_review.sql, supabase/tests/indexes.test.ts, supabase/tests/fees.test.ts, repositories/supabase/fees.ts, __tests__/fees.test.ts — AC: 101.3, 101.4, 101.8. Applied to `gurukool-dev` on 17 Dec 2026; performance advisor: no unindexed foreign keys.
- [ ] T-11 Verify: CI green; device checks for AC-101.9 on `gurukool-dev`, recorded below — AC: all

## Verification

| AC | How | Result |
|---|---|---|
| 101.1 | `dues-parity.test.ts`  | ✅ `dues-parity.test.ts`: 2,000+ cases equal |
| 101.2 | `fees.test.ts` (idempotent, concurrent, left students, other tutor)  | ✅ `fees.test.ts` (idempotent, 3 concurrent calls, left/not-joined students, other tutor, fee change) |
| 101.3 | `fees.test.ts` (receipts, partial → paid, refusals, notification)  | ✅ `fees.test.ts` (GK-2026-1001/1002, GK-2027-1001, partial → paid, refusals use no number, 4 concurrent payments) |
| 101.4 | `fees.test.ts` (claim, confirm, reject, debug setting)  | ✅ `fees.test.ts` (claim, confirm with last 4, reject → due/partial, dev flag, service role) |
| 101.5 | `fees-rls.test.ts`  | ✅ `fees-rls.test.ts` |
| 101.6 | `fees-rls.test.ts` (checks)  | ✅ `fees-rls.test.ts` (`dues_state` check) |
| 101.7 | CI `cron.job` query + `fees.test.ts` (`create_monthly_dues`)  | ✅ CI asserts `gurukool-monthly-dues @ 35 18 * * *`; `fees.test.ts`; scheduled on `gurukool-dev` (16 Dec 2026) |
| 101.8 | `contract.live.test.ts` in CI  | ✅ `contract.live.test.ts` in CI: 39/39 (PR #14) |
| 101.9 | device check on `gurukool-dev`  | device check open |
| 101.10 | `npm run check`; mock-mode walkthrough  | ✅ `npm run check` (217 Jest, 109 shared, 42 db); mock path untouched — walkthrough open |

## Notes

- T-3/T-5: debug claims were first a database setting (`app.debug_claims`); Supabase's `postgres` role may not set
  custom parameters (the seed failed in CI), so they are a `dev_flags` table row instead.
- T-3: the claim check is one-way (a `claimed` due needs `claimed_at`); a paid due keeps its claim's time and digits,
  as in the mock.
- T-8: the live contract suite assumes fresh dues per test; the fixture clears Sunita's fee rows before each test and
  claims dues with the local stack's service key (`SUPABASE_TEST_SERVICE_KEY`, CI only).
- T-9: the debug menu reaches `claim_due` through an optional `repos.devTools.claimDue` (Supabase set only), so it
  doesn't import Supabase code.
- T-10: migrations applied to `gurukool-dev` through the Supabase connector, history versions set to the file names;
  `debug_claims` dev flag inserted there. Security advisor: only intended items (write functions for signed-in tutors,
  function-only tables).
