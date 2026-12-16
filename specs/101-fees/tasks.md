# 101 — Tasks

- [ ] T-1 `due_for()` + parity test against `dueFor` (grid of month lengths, leap years, join days, rounding, inactive) — files: supabase/migrations/…0100_fees_tables.sql (function only), supabase/tests/dues-parity.test.ts — AC: 101.1
- [ ] T-2 Tables: `dues`, `payments`, `receipt_counters`, `notifications`; checks, composite FKs, indexes, RLS, select-only grants — files: …0100_fees_tables.sql — AC: 101.5, 101.6
- [ ] T-3 Functions: `ensure_dues`, `record_payment`, `confirm_claim`, `reject_claim`, `waive_due`, `claim_due` (service role / debug setting), `mark_notifications_read`, `create_monthly_dues` — files: …0200_fees_functions.sql — AC: 101.2–101.4
- [ ] T-4 Nightly job (guarded for PGlite) — files: …0300_fees_cron.sql — AC: 101.7
- [ ] T-5 Database tests: functions, states, receipt numbers, races, RLS, direct-write refusals; seed sets the `debug_claims` dev flag — files: supabase/tests/fees.test.ts, fees-rls.test.ts, harness.ts, scripts/seed-data.ts, seed.sql — AC: 101.2–101.6
- [ ] T-6 Row types + mappers for dues, payments, notifications (+ tests) — files: packages/shared/src/db/* — AC: 101.8
- [ ] T-7 Fees and notifications adapters + unit tests (error mapping, ensure before reads) — files: repositories/supabase/fees.ts, notifications.ts, __tests__/fees.test.ts — AC: 101.8, 101.9
- [ ] T-8 Hybrid: fees and notifications from Supabase, mirror only batches and students; live fixture claims via `claim_due` — files: repositories/supabase/hybrid.ts, index.ts, __tests__/hybrid.test.ts, __tests__/contract.live.test.ts — AC: 101.8, 101.10
- [ ] T-9 Debug menu in supabase mode: server-backed "Seed overdue fees" and "Parent claims a due" — files: debug/actions.ts, debug/DebugMenuScreen.tsx — AC: 101.9
- [ ] T-10 CI: cron job assertion; docs (README Backend, specs index, CLAUDE.md); apply migrations to `gurukool-dev` and insert the `debug_claims` dev flag there — AC: 101.7, process rule
- [ ] T-11 Verify: CI green; device checks for AC-101.9 on `gurukool-dev`, recorded below — AC: all

## Verification

| AC | How | Result |
|---|---|---|
| 101.1 | `dues-parity.test.ts` | |
| 101.2 | `fees.test.ts` (idempotent, concurrent, left students, other tutor) | |
| 101.3 | `fees.test.ts` (receipts, partial → paid, refusals, notification) | |
| 101.4 | `fees.test.ts` (claim, confirm, reject, debug setting) | |
| 101.5 | `fees-rls.test.ts` | |
| 101.6 | `fees-rls.test.ts` (checks) | |
| 101.7 | CI `cron.job` query + `fees.test.ts` (`create_monthly_dues`) | |
| 101.8 | `contract.live.test.ts` in CI | |
| 101.9 | device check on `gurukool-dev` | |
| 101.10 | `npm run check`; mock-mode walkthrough | |

## Notes
