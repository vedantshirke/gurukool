# 101 — Plan

## Approach
Same pattern as spec 100: database first (migrations + PGlite tests), then the adapters, then the live contract
suite in CI, then `gurukool-dev`.

1. **Rule mirror.** `due_for(fee, due_day, joined_on, active, period)` in SQL (`immutable`, numeric arithmetic,
   `round(fee * days_left / days_in_month / 1000) * 1000`, same as `Math.round` for positive values). A Vitest
   parity test in `supabase/tests` imports `dueFor` from `@gurukool/shared` and compares on a generated grid
   (~2,000 cases).
2. **Tables + functions.** One migration for tables, checks and RLS; one for the write functions; one for the cron
   job. Functions are `security definer` with `set search_path = ''`, check ownership through `current_tutor_id()`,
   lock the due row (`for update`) before changing it, and raise errors with fixed messages the adapter maps.
3. **Receipt numbers.** `receipt_counters` upserted with `on conflict … do update set last = last + 1 returning last`
   inside `record_payment`, so concurrent payments get distinct numbers; `unique (tutor_id, receipt_no)` backs it.
4. **Race-safe dues.** `insert … on conflict (student_id, period) do nothing` in `ensure_dues`.
5. **Cron.** `create extension if not exists pg_cron` and `cron.schedule('gurukool-monthly-dues', '35 18 * * *', …)`
   inside a `do` block that checks `pg_available_extensions`, so PGlite skips it. The job computes the IST month
   itself: `to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM')`.
6. **Debug claims.** `claim_due` allows `authenticated` only when the `dev_flags` table has a `debug_claims` row (no
   grants: only the functions read it). The local `seed.sql` (generator) inserts it; on `gurukool-dev` it is inserted
   once by hand (README). Production never has it. (A database setting was the first idea, but Supabase's `postgres`
   role may not set custom parameters.)

## Files

**Database (`supabase/`)**
- `migrations/20261216000100_fees_tables.sql` — `due_for()`, `dues`, `payments`, `receipt_counters`,
  `notifications`, checks, indexes, RLS, grants (select only).
- `migrations/20261216000200_fees_functions.sql` — `ensure_dues`, `record_payment` (+ internal `pay_due`),
  `confirm_claim`, `reject_claim`, `waive_due`, `claim_due`, `mark_notifications_read`, `create_monthly_dues`;
  execute grants.
- `migrations/20261216000300_fees_cron.sql` — the nightly job (guarded).
- `migrations/20261217000100_fees_review.sql` — review fixes: a repeated claim is a no-op; covering indexes for the
  composite foreign keys (replacing single-column ones).
- `scripts/seed-data.ts` — adds `the debug_claims dev flag` to the local seed; `seed.sql` regenerated.
- `tests/harness.ts` — `newStudent()` helper.
- `tests/dues-parity.test.ts`, `tests/fees.test.ts` (functions, states, receipts, races), `tests/fees-rls.test.ts`.

**Shared (`packages/shared/src/db/`)**
- `rows.ts` — `DueRow`, `PaymentRow`, `NotificationRow`.
- `mappers.ts` — `rowToDue`, `rowToPayment`, `rowToNotification` (+ tests).

**Mobile (`apps/mobile/src/`)**
- `repositories/supabase/fees.ts`, `repositories/supabase/notifications.ts`.
- `repositories/supabase/hybrid.ts`, `index.ts` — fees and notifications from Supabase; mirror only students and
  batches; `ready` still gates the remaining mock areas.
- `repositories/supabase/__tests__/fees.test.ts` — error mapping, `ensure_dues` before reads (fake client).
- `repositories/supabase/__tests__/contract.live.test.ts` — `markClaimed` via `claim_due`.
- `debug/actions.ts`, `debug/DebugMenuScreen.tsx` — server-backed fee seeds and claims in `supabase` mode.

**Repo**
- `.github/workflows/ci.yml` — assert the cron job exists (`select … from cron.job`).
- README (Backend: what's on the server now, `the debug_claims dev flag` on `gurukool-dev`), `specs/README.md` (101 row:
  drop "receipts PDF"), CLAUDE.md (hybrid line).

## Hooks & queries
No changes. Existing query keys (`['dues', period]`, `['outstanding']`, `['payments', …]`, `['notifications']`) and
their invalidation after writes stay as they are.

## Dependencies
None new.

## Risks & open questions
- **Two copies of the due rule.** Accepted for now so the nightly job needs no Edge Function. The parity test is the
  guard. If rules multiply (reminder schedule in 104), move to Edge Functions running `packages/shared` instead.
- **Debug clock vs server time.** The app passes its own month and dates (`ensure_dues(period)`,
  `confirm_claim(…, received_on)`); only `created_at` / `claimed_at` / `paid_at` use server time. Advancing the debug
  clock into a future month creates that month's dues early — acceptable on dev projects.
- **Existing mock-mode data.** In `supabase` mode, dues created in-memory before this spec are simply gone; nothing to
  migrate (no real users yet).
- **The `debug_claims` dev flag on `gurukool-dev`** must never exist on the production project. Spec 107's
  launch checklist gets the line.
- **pg_cron on hosted free projects** is available; the job's first run is verified by a manual check after deploy.
