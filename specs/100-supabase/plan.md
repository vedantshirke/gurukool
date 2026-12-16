# 100 — Plan

## Approach
Same shape as Sarav's spec 100, which is proven: database first, then adapters.

1. **Database.** Plain SQL migrations in `supabase/`, a new `@gurukool/db` workspace. Vitest runs the migrations on
   **PGlite** (Postgres in WASM) with a small `auth` stub (roles `anon`, `authenticated`, `service_role`; `auth.users`
   with `phone`; `auth.uid()` from a session setting), so schema, RLS and grants are tested in `npm run check` without
   Docker. CI then runs the real stack.
2. **Seed.** Generated, never hand-written: `supabase/scripts/gen-seed.ts` reads `@gurukool/shared/seed` and writes
   `supabase/seed.sql` (an `auth.users` row for Sunita's test number with a fixed uuid, her tutor row, batches and
   students with fixed uuids). A test fails when the file is stale. The seed is for the local stack only; the hosted
   project starts empty.
3. **Adapters.** `repositories/supabase/*` implements the five interfaces; `hybrid.ts` composes them with the mock set
   and keeps the mock store mirrored. `RepositoryProvider` picks the set from `config.dataSource`.
4. **Hosted project.** Migrations are applied to `gurukool-dev` (`sjlnkscwdeoqyusnehtx`, Mumbai) with
   `npx supabase db push` after `supabase link`. Auth settings (phone on, placeholder Twilio, test numbers) are set in
   the dashboard once and recorded in README.

## Files

**Database (`supabase/`)**
- `config.toml` — `supabase init`, edited: `project_id = "gurukool"`, `[auth.sms] enable_signup = true`,
  `max_frequency = "30s"`, placeholder `[auth.sms.twilio]`, `[auth.sms.test_otp]` (two numbers), email sign-in off,
  `[auth.hook.send_sms]` present but disabled (T-16).
- `migrations/20261215000100_tutors.sql` — `set_updated_at()`, `tutors`, `current_tutor_id()`, insert trigger,
  column grants, RLS.
- `migrations/20261215000200_batches_students.sql` — `batches`, `students`, composite FK, indexes, RLS.
- `migrations/20261215000300_account.sql` — `delete_my_account()`.
- `migrations/20261215000400_lock_trigger_functions.sql` — trigger functions not callable over the API.
- `seed.sql` (generated), `scripts/gen-seed.ts`.
- `package.json` (`@gurukool/db`, CommonJS so `tsx` loads `@gurukool/shared`; scripts `test`, `seed:gen`),
  `vitest.config.mts`, `tsconfig.json`.
- `tests/harness.ts` (PGlite + auth stub + migrations + seed; `as(userId)`, `asAnon()`, `newUser(phone)`),
  `tests/schema.test.ts` (constraints), `tests/rls.test.ts` (two tutors, grants), `tests/account.test.ts`,
  `tests/seed.test.ts` (staleness + rows → contracts).
- `README.md` (short: what lives here, how to reset, how to push to `gurukool-dev`).

**Shared (`packages/shared/src/`)**
- `seed/designed.ts` — Sunita's tutor, batches, students (moved from the mock store, unchanged values); exported.
- `db/rows.ts` — row types (`TutorRow`, `BatchRow`, `StudentRow`).
- `db/mappers.ts` — `rowToTutor`, `tutorPatchToRow`, `rowToBatch`, `batchToRow`, `rowToStudent`, `studentToRow`,
  `rowToReminderSettings`; outputs parsed with the zod contracts; `null` ↔ `undefined` handled in one place.
- `db/mappers.test.ts`.

**Mobile (`apps/mobile/src/`)**
- `repositories/mock/store.ts` — import the designed seed from shared (no behaviour change).
- `repositories/supabase/client.ts` — `createClient(url, publishableKey, { auth: { storage, autoRefreshToken: true,
  persistSession: true, detectSessionInUrl: false } })`; `AppState` → `startAutoRefresh` / `stopAutoRefresh`.
- `repositories/supabase/auth.ts` — table above; attempt counter; `AuthError` mapping.
- `repositories/supabase/account.ts` — tutor (`me` null without a row; `create` without phone/plan; `update` only
  editable columns, plan fields rejected) and settings (`tutors.reminder_settings`).
- `repositories/supabase/classes.ts` — batches and students: list (ordered by `created_at`, `id`), get, create, update.
- `repositories/supabase/result.ts` — result helpers (apart from `client.ts` so unit tests don't load expo-sqlite).
- `repositories/supabase/hybrid.ts` — `createHybridRepositories(real, mockStore)`: mirror after reads/writes,
  `ready` promise awaited by mock-backed methods, plan overlay from mock billing, mock store reset on sign-out.
- `repositories/supabase/index.ts` — `createSupabaseRepositories()`.
- `repositories/RepositoryProvider.tsx` — supabase branch via `require('./supabase')`.
- `repositories/supabase/__tests__/contract.live.test.ts` — the shared contract suite against a live stack (skipped
  without `SUPABASE_TEST_URL` / `SUPABASE_TEST_PUBLISHABLE_KEY`), plus sign-in with both test numbers.
- `jest.live.config.js`, `test/live-stubs.js` — plain Node config for live tests (Sarav note: jest-expo replaces
  `fetch`, so live tests can't run under it).
- `lib/config.ts` — `supabaseUrl`, `supabasePublishableKey`; a clear error when `supabase` mode lacks them.
- `debug/DebugMenuScreen.tsx`, `debug/actions.ts` — data-source chip; supabase-mode actions (see spec).
- `scripts/with-env.js` — `mobile:local` / `mobile:cloud` env injection (no new dependency).

**Repo**
- `package.json` — `supabase` workspace; scripts `db:start`, `db:stop`, `db:reset`, `db:test`, `db:push`,
  `mobile:local`, `mobile:cloud`.
- `.github/workflows/ci.yml` — `check` job (`npm ci`, `npm run check`); `supabase` job (`supabase start`,
  `db reset`, seed staleness `git diff --exit-code`, `npm run test:live -w @gurukool/mobile`).
- `.env.example` (adds the two Supabase variables, commented), `apps/mobile/.env.cloud.example`, README
  ("Backend" section: local stack, hosted project, test numbers, emulator URL, resetting), CLAUDE.md (phase line and
  layout: `supabase/` workspace), `specs/README.md` index.

## Hooks & queries
No new hooks or query keys. After `verifyOtp` and `signOut` the existing hooks already clear the query cache. Hybrid
mirroring keeps mock-backed queries consistent; no screen imports anything new.

## Dependencies
- `@supabase/supabase-js` (mobile, `npx expo install`) — pure JS, works in Expo Go.
- Session storage: `expo-sqlite` (`expo-sqlite/kv-store`, as in Sarav). It is in Expo Go; check the SDK 58 docs at
  implementation time and record the choice in `tasks.md`.
- `@electric-sql/pglite`, `tsx`, `vitest` (dev, `supabase/` workspace).
- Supabase CLI via `npx supabase@<pinned>` in scripts; Docker only for `db:start` and the CI job.

## Risks & open questions
- **Hosted test numbers need a provider configured.** Placeholder Twilio credentials work (Supabase docs), and test
  OTPs on the dashboard need an expiry date. Someone must move that date until the closed test.
- **Hybrid ids.** Server ids are uuids; mock-created dues/payments use `d_1`-style ids. Both are plain strings in the
  contracts, so nothing breaks, but debug seeds that hard-code `s1`… must look students up instead (T-12).
- **Mirror timing.** If a mock-backed query runs before the first mirror, it would see no students. The `ready`
  promise covers it; AC-100.10 tests it.
- **Plan overlay is dev-only.** A tutor "on Pro" via the debug menu is still `free` on the server. Nothing server-side
  reads the plan until 105, so this is safe for now.
- **PGlite vs Supabase Postgres version.** Only portable SQL; the CI job on the real stack is the final check.
- **Free-tier pause.** `gurukool-dev` pauses after a week idle; restore from the dashboard.
- **MSG91 (T-16, deferred).** Needs DLT registration (entity, sender ID, OTP template) — days of lead time — and an
  Edge Function that verifies the Send SMS hook signature (`SEND_SMS_HOOK_SECRET`) and calls MSG91 with
  `MSG91_AUTH_KEY` and `MSG91_TEMPLATE_ID` (Edge Function secrets only). Consider WhatsApp OTP with SMS fallback then.
