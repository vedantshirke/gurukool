# 100 — Supabase foundation
Status: Draft · Screens: none new (G00–G07, G27–G29 behaviour) · Depends on: 006

## Goal
Put the real backend under the existing app without changing what tutors see. After this spec a developer can run the
app with `EXPO_PUBLIC_DATA_SOURCE=supabase` against the local Supabase stack or the hosted `gurukool-dev` project:
phone sign-in, the tutor's account (profile, class, UPI ID, languages, templates, reminder settings), batches and
students come from Supabase. Fees, reminders, notifications, attendance, calendar and billing stay mock until their
backend specs (101, 103, 104, 105). Schema and RLS are tested in `npm run check` (PGlite) and in CI (the real stack).

## Out of scope
- Dues, claims, payments, receipts, the monthly dues job (101); parent pages (102); attendance and calendar (103);
  WhatsApp sending (104); Play Billing and server-side plan (105); push, analytics, crashes (106).
- **Real SMS.** Until beta, sign-in uses Supabase **test phone numbers** with fixed codes; nothing is sent. The MSG91
  Send SMS hook and DLT registration are specified here (T-16) but **deferred** until before the closed test (107).
- Enforcing the 15-student free limit on the server (the plan is still mocked; spec 105 adds it with the real plan).
- A "Delete account" button. The database function ships here (AC-100.5); the G27/G32 entry point comes with the
  Play listing work in 107.
- Helpers / several users per class. The schema keeps a separate `tutors` row per class so that can come later.

## User stories
- As a developer, I want `npm run db:start` + `npm run db:reset` to give me a local backend that signs Sunita's test
  number into the same designed account the mock uses, so both data sources look the same.
- As a tutor, I want my class, batches and students kept on the server, so a new phone or a reinstall brings them back
  after I sign in with my number.
- As the team, I want CI to prove that one tutor can never read or change another tutor's data, and that the Supabase
  adapters pass the same repository contract tests as the mock.

## Data source behaviour

| `EXPO_PUBLIC_DATA_SOURCE` | auth, tutor, settings, batches, students | fees, reminders, notifications, attendance, calendar, billing |
|---|---|---|
| `mock` (default) | mock | mock |
| `supabase` | **Supabase** | mock (**hybrid**) |

Hybrid rules (until 101–105 replace the rest):
- After sign-in, on launch with a saved session, and after every write, the server's tutor, batches and students are
  **mirrored into the mock store**, so mock fees, attendance and calendar see the same students (same ids).
- Every mock-backed method waits for the first mirror to finish, so Home never computes dues from an empty list.
- **Plan:** the server's plan columns are read-only for the app and stay `free` until 105. In hybrid mode the plan
  fields (`plan`, `planRenewsAt`, `planPeriod`, `planCancelled`, `planSwitchTo`) come from the mock billing state, so
  the debug Pro switches and the mock paywall keep working.
- Mock-backed data lives in memory, so dues, payments and attendance reset when the app restarts — the same as mock
  mode today. Spec 101 makes fees persistent.

## Schema (`supabase/migrations/`)

All tables have RLS on. `current_tutor_id()` is a `security definer`, `stable` SQL function returning the `tutors.id`
whose `user_id = auth.uid()` (null when signed out or before G04). Helpers later change only this function.

| Table | Columns | Policies |
|---|---|---|
| `tutors` | `id uuid pk default gen_random_uuid()`, `user_id uuid not null unique → auth.users on delete cascade`, `name text` (1–80), `class_name text` (1–80), `town text` (≤ 60), `phone text not null` (`^\+91\d{10}$`), `upi_vpa text` (VPA pattern), `locale text` (`en`/`mr`/`hi`), `message_locale text` (same, nullable), `receipt_address text` (≤ 120), `templates jsonb not null default '{}'`, `teaches text[]` (⊆ school, competitive, arts, languages, other), `reminder_settings jsonb not null` (defaults = `DEFAULT_REMINDER_SETTINGS`), `plan text not null default 'free'` (`free`/`pro`), `plan_renews_at timestamptz`, `plan_period text` (`monthly`/`yearly`), `plan_cancelled boolean not null default false`, `plan_switch_to text` (`yearly`), `onboarded_at timestamptz`, `created_at`, `updated_at` | select / insert / update own row (`user_id = auth.uid()`); no delete. **Column grants:** `authenticated` may insert and update every column except `id`, `user_id`, `phone`, `plan*`, `created_at`, `updated_at`. |
| `batches` | `id uuid pk`, `tutor_id uuid not null → tutors on delete cascade`, `name text` (1–60), `subject text` (≤ 60), `days text[]` (1–7 items ⊆ mon…sun), `starts_at text` / `ends_at text` (`HH:MM`), `monthly_fee bigint` (paise, ≥ 0), `due_day smallint` (1–28), `active boolean default true`, `created_at`, `updated_at`; `unique (tutor_id, id)` | select / insert / update where `tutor_id = current_tutor_id()`; no delete |
| `students` | `id uuid pk`, `tutor_id uuid not null → tutors on delete cascade`, `batch_id uuid not null`, **`foreign key (tutor_id, batch_id) → batches (tutor_id, id)`**, `name text` (1–80), `class_name text` (≤ 40), `roll_no int` (> 0), `parent_name text` (1–80), `parent_phone text` (`^\+91\d{10}$`), `parent_locale text`, `monthly_fee bigint` (≥ 0), `due_day smallint` (1–28), `joined_on date`, `active boolean default true`, `created_at`, `updated_at` | select / insert / update where `tutor_id = current_tutor_id()`; no delete |

Triggers and functions:
- `tutors_before_insert` sets `user_id = auth.uid()` and `phone = '+' || auth.users.phone`, whatever the client sent.
- `set_updated_at()` on all three tables. Trigger functions are not executable by `anon` or `authenticated`.
- `delete_my_account()` — `security definer`; deletes the caller's `auth.users` row, which cascades to the tutor,
  batches and students. Executable by `authenticated` only.
- Indexes: `batches (tutor_id)`, `students (tutor_id)`, `students (batch_id)`.

The composite foreign key means a student can only be put in one of the same tutor's batches, even by a crafted call.
Batches are never deleted (`active = false`), matching the app.

## Auth

| Call | Supabase | Errors → `AuthError` |
|---|---|---|
| `requestOtp(phone)` | `auth.signInWithOtp({ phone, options: { channel: 'sms' } })`; returns `{ resendAfterSec: 30 }` | rate limit (`over_sms_send_rate_limit`, 429) → `too_many`; anything else rethrown (G02 shows "Couldn't send the code") |
| `verifyOtp(phone, code)` | `auth.verifyOtp({ phone, token: code, type: 'sms' })`; `isNewAccount` = no `tutors` row for the user | no request this session → `no_request`; wrong or expired code → `wrong_code`; the 5th wrong code, or Supabase's verify rate limit → `too_many` (the adapter counts attempts per request, as the mock does) |
| `session()` | the stored Supabase session → `{ phone: '+' + user.phone }`, else `null` | — |
| `signOut()` | `auth.signOut()`, then the mock store resets to a fresh install | — |

- Phone numbers: the app's `+91XXXXXXXXXX` is sent as is; Supabase stores it without `+`.
- **Test numbers** (no SMS is sent, the code is fixed):
  - Local (`supabase/config.toml` → `[auth.sms.test_otp]`): `919822041410 = "123456"` (Sunita, seeded) and
    `919000000001 = "123456"` (a new account).
  - Hosted `gurukool-dev`: the same two, set in the dashboard (Authentication → Sign In / Providers → Phone) with a
    placeholder Twilio provider, because Supabase requires a provider even for test numbers. **Test OTPs valid until**
    is set to the planned closed-test date and moved as needed; they must be removed before launch (107 checklist).
- The session is stored on the phone and refreshed while the app is in the foreground (supabase-js auth storage on the
  storage named in `plan.md`; web uses `localStorage`).
- Requests and verifies are limited by Supabase's own rate limits (hosted: dashboard defaults); the app's 30-second
  resend timer stays as it is. The local stack raises them (`max_frequency = 1s`, high per-hour limits) because the
  live contract tests sign in dozens of times; it also has the contract suite's numbers `919890100001` and
  `919890100002`.

## Repository changes
- `repositories/supabase/` (new): `client.ts`, `auth.ts`, `tutor.ts`, `settings.ts`, `batches.ts`, `students.ts`,
  `hybrid.ts`, `index.ts`. `RepositoryProvider` loads it with `require` **only** in `supabase` mode, so mock mode and
  Expo Go never evaluate it.
- Row ↔ contract mapping lives in `packages/shared/src/db/` (pure functions, unit-tested, output parsed with the
  existing zod contracts). Unknown or invalid rows throw rather than reaching a screen.
- The designed seed (Sunita, 3 batches, 7 students) moves from the mock store to `packages/shared/src/seed/` so the
  mock store and the SQL seed generator read the same data.
- **Interfaces don't change.** The repository contract suite (`repositories/testing/contract.ts`) runs against the
  mock as today and against Supabase in the live tests.

## Debug menu (G99) in `supabase` mode
- Shows a "Data: Supabase (local | gurukool-dev)" chip.
- Plan switches, next-purchase outcome, Expire Pro, clock, Seed overdue fees and Seed calendar keep working (mock).
- **Fill to 15 / 26 students** create real students on the server through the repository.
- **Sign in as Sunita**, **Empty account** and **Fresh install** are replaced by one **Sign out and clear this
  phone** action (the server account stays). A note explains that the designed account is Sunita's test number on the
  local stack.

## Environment

| Variable | File | Meaning |
|---|---|---|
| `EXPO_PUBLIC_DATA_SOURCE` | `apps/mobile/.env` | `mock` (default) or `supabase` |
| `EXPO_PUBLIC_SUPABASE_URL` | `apps/mobile/.env` | API URL: `http://<LAN IP>:54321` for the local stack on a phone/emulator, or `https://sjlnkscwdeoqyusnehtx.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `apps/mobile/.env` | the publishable key (`sb_publishable_…`). Safe in the app because RLS guards every table. **Never** the secret or service-role key |

Scripts: `npm run mobile` stays mock; `npm run mobile:local` fills the URL and key from `supabase status`;
`npm run mobile:cloud` uses `gurukool-dev` (key from `apps/mobile/.env.cloud`, git-ignored).

## Acceptance criteria
- AC-100.1 Given a fresh local stack, when migrations and `seed.sql` apply, then the seed equals the generator output
  from `packages/shared/src/seed`, and every seeded row maps to a valid contract equal to the mock seed.
- AC-100.2 Given tutors A and B, A can select, insert and update only A's tutor row, batches and students; B's rows are
  invisible to A, and inserts or updates that point at B's tutor or B's batch are rejected. The `anon` role reads
  nothing.
- AC-100.3 A tutor cannot change `plan`, `plan_*`, `phone`, `user_id` or `id` on their row; `phone` and `user_id` are
  set from the signed-in user on insert whatever the client sends.
- AC-100.4 Check constraints reject what the zod contracts reject: a bad phone or VPA, a fee below 0, a due day outside
  1–28, an empty or unknown weekday list, an unknown locale.
- AC-100.5 `delete_my_account()` removes the caller's auth user, tutor row, batches and students, and nobody else's;
  `anon` cannot execute it.
- AC-100.6 In `supabase` mode on the local stack, signing in with `+91 98220 41410` and code `123456` lands on G08
  with Sunita's 3 batches and 7 students; `+91 90000 00001` gets a new account and goes through G04–G07, and the
  tutor, first batch and students are saved on the server.
- AC-100.7 A wrong code shows `onboarding.otp.wrong`; the fifth wrong code locks G03 with `onboarding.otp.tooMany`;
  an unreachable server on G02 shows `onboarding.signIn.sendFailed`. (No new copy.)
- AC-100.8 Closing and reopening the app keeps the tutor signed in and resumes on G08 (or on the onboarding step they
  left); signing out returns to G01, and signing back in on the same or another phone restores the account.
- AC-100.9 Edits on G28 (profile, UPI ID, receipt address), G29 (reminder switches, send time), G30 (templates) and
  G31 (message language) are saved on the server and survive sign-out and sign-in.
- AC-100.10 In hybrid mode, Home (G08) shows dues for the server's students on first launch after sign-in (no empty
  flash), adding a student on G17 adds their due, and the debug Pro switch unlocks Pro screens.
- AC-100.11 The Supabase adapters pass the shared repository contract suite for auth, tutor, settings, batches and
  students against a live stack (CI).
- AC-100.12 CI runs `npm run check` (with the PGlite schema and RLS tests) and a Supabase job (`supabase start`,
  `db reset`, live adapter tests) on every PR; both must pass.
- AC-100.13 With `EXPO_PUBLIC_DATA_SOURCE=mock` (default) the app, its tests and Expo Go behave exactly as before, and
  no Supabase code is loaded.
- AC-100.14 Only the publishable key is in the app, `.env.example` files and README; no secret key is committed.
