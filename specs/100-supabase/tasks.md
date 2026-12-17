# 100 — Tasks

- [x] T-1 `supabase/` workspace: `supabase init` config (phone sign-up, placeholder Twilio, test numbers, 30 s resend), `@gurukool/db` package, root workspace + `db:*` scripts — files: supabase/config.toml, supabase/package.json, package.json — AC: 100.12
- [x] T-2 Move the designed seed to `packages/shared/src/seed/`; mock store imports it (no behaviour change) — files: packages/shared/src/seed/designed.ts, apps/mobile/src/repositories/mock/store.ts — AC: 100.1, 100.13
- [x] T-3 Tutors migration: table, checks, `current_tutor_id()`, insert trigger (user_id, phone), column grants, RLS — files: supabase/migrations/…0100_tutors.sql — AC: 100.2, 100.3, 100.4
- [x] T-4 Batches + students migration: composite FK, checks, indexes, RLS — files: …0200_batches_students.sql — AC: 100.2, 100.4
- [x] T-5 `set_updated_at()` triggers + `delete_my_account()` — files: …0300_account.sql — AC: 100.5
- [x] T-6 PGlite harness (auth stub with phone, roles, migrations, seed, `as()` / `asAnon()` / `newUser()`) + schema, RLS, grants and account tests — files: supabase/tests/* — AC: 100.2–100.5
- [x] T-7 Row types + mappers in shared, with tests — files: packages/shared/src/db/* — AC: 100.1, 100.11
- [x] T-8 Seed generator + generated `seed.sql` + staleness and "rows map to the mock seed" tests — files: supabase/scripts/gen-seed.ts, supabase/seed.sql, supabase/tests/seed.test.ts — AC: 100.1
- [x] T-9 Supabase client (session storage, foreground auto-refresh) + config values + auth adapter (OTP, attempts, error mapping, session, sign out) — files: repositories/supabase/client.ts, auth.ts, lib/config.ts — AC: 100.6, 100.7, 100.8
- [x] T-10 Tutor, settings, batches, students adapters — files: repositories/supabase/tutor.ts, settings.ts, batches.ts, students.ts — AC: 100.6, 100.9
- [x] T-11 Hybrid composition (mirror, `ready`, plan overlay, reset on sign-out) + provider branch (lazy `require`) — files: repositories/supabase/hybrid.ts, index.ts, RepositoryProvider.tsx — AC: 100.10, 100.13
- [x] T-12 Debug menu in supabase mode: data-source chip, server-backed Fill students, "Sign out and clear this phone"; debug seeds look students up instead of using seed ids — files: debug/DebugMenuScreen.tsx, debug/actions.ts — AC: 100.10
- [x] T-13 Live tests: contract suite + both test numbers against a stack (skipped without env); `jest.live.config.js`, `test:live` script — files: repositories/supabase/__tests__/contract.live.test.ts, jest.live.config.js, test/live-stubs.js — AC: 100.6, 100.11
- [x] T-14 CI: check job + Supabase job — files: .github/workflows/ci.yml — AC: 100.12
- [x] T-15 Docs and environments: `with-env.js`, `mobile:local` / `mobile:cloud`, `.env.example`s, README "Backend" section (local stack, `gurukool-dev`, dashboard phone settings, test numbers, emulator URL), CLAUDE.md phase + layout, specs index; push migrations to `gurukool-dev` — AC: 100.14, process rule
- [ ] T-16 **Deferred to before the closed test (107).** Real SMS: DLT registration (entity, sender ID, OTP template); MSG91 account; Edge Function `send-sms` (verify hook signature, call MSG91; secrets `SEND_SMS_HOOK_SECRET`, `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`); enable the Send SMS hook on the hosted project; remove or expire test numbers before launch — AC: none in 100 (107 adds its own)
- [ ] T-17 **Deferred (16 Dec 2026, Vedant will test later; spec 101 started meanwhile).** Verify: CI green on the PR ✅; mock mode unchanged (web walkthrough); device checks for AC-100.6–100.10 on `gurukool-dev` and the local stack, recorded below — AC: all

## Verification

| AC | How | Result |
|---|---|---|
| 100.1 | `seed.test.ts` (staleness, rows → contracts equal the mock seed); CI regenerates and diffs | ✅ `seed.test.ts` (PGlite) + CI regenerates the seed and diffs it |
| 100.2 | `rls.test.ts` (two tutors, cross-tutor batch, anon) | ✅ `rls.test.ts` (PGlite) + live: another tutor's student is invisible and can't be updated |
| 100.3 | `rls.test.ts` (grants, insert trigger) | ✅ `rls.test.ts` (grants, insert trigger) |
| 100.4 | `schema.test.ts` | ✅ `schema.test.ts` |
| 100.5 | `account.test.ts` | ✅ `account.test.ts` |
| 100.6 | live test (both numbers) + device check | ✅ live (CI): Sunita's number → designed account; new number onboards on the server · device check open |
| 100.7 | adapter unit test (error mapping) + device check | ✅ `auth.test.ts` (error mapping) + live contract lock test · device check open |
| 100.8 | live test (session restore, sign out) + device check | ✅ live: sign out, sign in with a new client → account restored · device check open |
| 100.9 | live test (tutor and settings round trip) + device check | ✅ live: receipt address, templates, reminder settings survive sign-out · device check open |
| 100.10 | hybrid unit test (`ready`, mirror, plan overlay) + device check | ✅ `hybrid.test.ts` (ready gate, mirror, new student's due, plan overlay) + live dues · device check open |
| 100.11 | `contract.live.test.ts` in CI | ✅ `contract.live.test.ts` in CI: 39/39 on 15 Dec 2026 (PR #13) |
| 100.12 | `.github/workflows/ci.yml`, both jobs green | ✅ `.github/workflows/ci.yml`, both jobs green on PR #13 |
| 100.13 | `npm run check` unchanged; web walkthrough in mock mode | ✅ `npm run check` (211 Jest, 107 shared, 23 db); mock mode untouched — web walkthrough open |
| 100.14 | grep for `sb_secret` / `service_role` in the repo | ✅ repo scan: only the publishable key (`.env.cloud.example`, docs); no `sb_secret_` / service-role key |

## Notes

- T-1: `npx expo install` couldn't reach api.expo.dev from the build workspace; `EXPO_OFFLINE=1 npx expo install` used
  the versions bundled with SDK 58 (`@supabase/supabase-js` ^2.120.0, `expo-sqlite` ~58.0.18). expo-sqlite adds its
  config plugin to `app.json`; it is in Expo Go.
- T-3: Postgres caps a regex repeat at 255, so the VPA check tests the local part's length separately.
- T-4: no delete policies or grants on batches / students (the app never deletes; account deletion cascades). The
  spec table says so.
- T-5: Supabase's security advisor flagged the trigger functions as callable over the API; migration 0400 revokes
  them. The remaining advisor notes (`current_tutor_id()`, `delete_my_account()` callable by signed-in users) are
  intended.
- T-10: files are `account.ts` (tutor + settings) and `classes.ts` (batches + students) rather than four files.
- T-13: the local stack's auth rate limits are raised and two more test numbers added for the contract suite.
- T-15: migrations were applied to `gurukool-dev` through the Supabase connector and their history versions set to the
  file names, so `npm run db:push` sees them as applied.
- Live tests can't run in the build workspace (no Docker, and `*.supabase.co` isn't reachable from it); they run in CI.

- Hosted project: `gurukool-dev`, ref `sjlnkscwdeoqyusnehtx`, Mumbai (`ap-south-1`), Gurukool org, free plan
  (created 14 Dec 2026).
- SMS provider decision (14 Dec 2026): Supabase test numbers until beta, then MSG91 through the Send SMS hook (T-16).
  No provider offers a usable recurring free tier for Indian SMS; MSG91's startup credits are worth applying for.
