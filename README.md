# Gurukool

Tuition manager for home tutors in India: fees collected over WhatsApp + UPI (parents install nothing),
attendance, holidays and leaves, and reminders to parents. English, मराठी, हिंदी. By Anvesh Labs.

This README is the **source of truth for setting up, running and building the project**. Any change to the process
(a tool version, an environment variable, a script, a build profile, a native module) updates this file in the same
PR. Product and code rules are in [CLAUDE.md](CLAUDE.md); what to build next is in [specs/](specs/README.md).

## Status

| Spec | Scope | Status |
|---|---|---|
| [000 Foundation](specs/000-foundation/spec.md) | tokens, fonts, routes G00–G37, contracts, rules, mock repos, i18n, UI kit, debug menu | Done except T-13 (first dev build) |
| [001 Onboarding](specs/001-onboarding/spec.md) | G00 launch router, G01–G07 phone sign-in (mock OTP), class, UPI, first batch | Done (device checks deferred to first dev build) |
| 002–006 | Fees, students, attendance & calendar, profile, monetization | Done (mock data) |
| [100 Supabase foundation](specs/100-supabase/spec.md) | schema + RLS, phone sign-in (test numbers), hybrid adapters, CI | Done (device checks deferred) |
| [101 Fees backend](specs/101-fees/spec.md) | dues, claims, payments, receipt numbers, notifications, nightly dues job | Done (device checks open) |
| [102 Parent pay pages](specs/102-pay-pages/spec.md) | `apps/pay` on Cloudflare Pages, token links, I've paid, receipts, stop messages, delete my data | In review |

## 1. Prerequisites

| Tool | Version | Needed for |
|---|---|---|
| Node.js | **22.13 or newer** (`.nvmrc` pins 22) | everything (Expo SDK 58 minimum) |
| npm | comes with Node | workspaces install — **npm only** (no yarn/pnpm; `package-lock.json` is the lockfile). `.npmrc` sets `engine-strict`, so `npm install` stops on a Node older than 22.13 |
| Android Studio | latest stable, Android SDK Platform 37, an emulator image (360×800 preferred) | Android emulator, local builds |
| Xcode | 26.4 or newer (macOS only) | iOS later |
| EAS CLI | 24.4.2 or newer (`npm i -g eas-cli`) and the Expo account `vedants99` | cloud development builds |

The app supports **Android 7+** and **iOS 16.4+** (Expo SDK 58).

## 2. First-time setup

```bash
git clone https://github.com/vedantshirke/gurukool.git
cd gurukool
nvm use                                  # Windows: `nvm use 22` (nvm-windows) or `fnm use`
npm install                              # installs apps/mobile and packages/shared (~1 min)
cp .env.example apps/mobile/.env         # mock data + debug menu on (Windows: copy .env.example apps\mobile\.env)
npm run check                            # typecheck + lint + tests — should be green
```

For local Android builds, Android Studio must be findable from the terminal. Add to your shell profile (macOS shown;
on Windows set the same variables in System → Environment Variables, SDK path `%LOCALAPPDATA%\Android\Sdk`):

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"          # Linux: $HOME/Android/Sdk
export PATH="$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools"
```

Check with `adb --version`. Android Studio ships the JDK that Gradle needs; no separate Java install.

`.env` values (all public, read at build time):

| Variable | Default | Meaning |
|---|---|---|
| `EXPO_PUBLIC_DATA_SOURCE` | `mock` | `mock`, or `supabase` (hybrid, spec 100 — see [Backend](#6-backend-supabase)) |
| `EXPO_PUBLIC_SUPABASE_URL` | _(empty)_ | `supabase` mode only: the API URL (set for you by `mobile:local` / `mobile:cloud`) |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | _(empty)_ | `supabase` mode only: the **publishable** key (`sb_publishable_…`). Never the secret / service-role key |
| `EXPO_PUBLIC_DEBUG_MENU` | `true` | shows the G99 debug menu in non-production builds |
| `EXPO_PUBLIC_SUPPORT_WHATSAPP` | _(empty)_ | G32 "Chat with support" number; when empty, Help offers email (support@anveshlabs.com) instead |

After changing `.env`, restart Metro with a clear cache: `npm run mobile -- --clear`.

## 3. Run the app

Pick one. **D (Expo Go)** is what we use day to day for now; **A–C** are for when a native module arrives.

### A. Android emulator, local development build (recommended)

1. Android Studio → **Device Manager** → **Create device**. For the 360×800 target, use **New Hardware Profile**:
   1080 × 2400 px, 6.3", density **480 dpi** (= 360 × 800 dp), then a recent Google APIs system image.
2. Start the emulator.
3. From the repo root:
   ```bash
   npm run mobile:android
   ```
   The first run generates `apps/mobile/android/` (git-ignored), builds with Gradle (5–15 min the first time),
   installs **Gurukool** on the emulator, starts Metro and opens the app.
4. Afterwards, day to day: `npm run mobile`, then open Gurukool on the emulator (press `a` in the Metro terminal).
   Code changes reload instantly. **Rebuild with step 3** only after a native change: a new native package, a
   config plugin or icon/splash change in `app.json`, or a PR whose description says "rebuild your dev build".

### B. Your Android phone over USB

Settings → About phone → tap **Build number** 7 times → Developer options → turn on **USB debugging**. Plug in,
accept the prompt on the phone, check `adb devices` lists it, then run `npm run mobile:android` as in A.

### C. Cloud development build (no Android Studio needed)

```bash
npm i -g eas-cli && eas login            # Expo account vedants99
cd apps/mobile
eas init                                 # once: links the EAS project, writes extra.eas.projectId to app.json — commit it
npm run build:dev:android                # ~10–20 min on EAS; ends with a link + QR to the APK
```

Install the APK on the phone, then from the repo root run `npm run mobile` and open Gurukool. Phone and computer
must be on the same Wi-Fi; otherwise use `npm run mobile -- --tunnel`.

### D. Expo Go (quick look, no build)

Install **Expo Go** (a build that supports SDK 58) on the phone, run `npm run mobile:go`, scan the QR code.
**This is the team's default for now** (see CLAUDE.md → Expo rules): new work stays Expo Go-compatible until a
feature can't — expected first with real Play Billing (spec 105; spec 006 mocks purchases). Until then you don't need Android Studio or EAS.

### First run

**Signing in with mock data.** The app starts signed out, like a fresh install. On G02 enter **98220 41410** to sign
in as Sunita (the designed sample account) or any other mobile number for a new account; the code is always
**123456**. Each reload starts signed out again (mock data lives in memory until spec 100).

**Debug menu (G99).** In dev builds (or with `EXPO_PUBLIC_DEBUG_MENU=true`) long-press the logo on G01 (dev build: or run `npx uri-scheme open gurukool://debug --android`). It switches Free/Pro, moves the IST clock, seeds overdue fees, empties the
account, signs in as Sunita without OTP, resets to a fresh install, and jumps to any screen or the component gallery.

**Native modules.** `@react-native-community/datetimepicker` (spec 001, class times) is a native module with a config
plugin in `app.json`. It's included in Expo Go; a development build made before spec 001 must be rebuilt.
`expo-contacts` (spec 003, G18 "Pick from contacts") is the same: in Expo Go, config plugin in `app.json` (Android asks for
`READ_CONTACTS` only — `WRITE_CONTACTS` is in `android.blockedPermissions`). Rebuild a development build made before
spec 003. To test the permission prompt again, clear the app's permissions in Android Settings → Apps → Gurukool
(Expo Go: the Expo Go app). On web the picker shows "Contacts access is off" — use Paste a list.
`expo-file-system` and `expo-sharing` (spec 006, G13 "Download report (Excel)") are in Expo Go too; `expo-sharing`
adds a config plugin in `app.json`, so rebuild a development build made before spec 006.

### Troubleshooting

| Symptom | Fix |
|---|---|
| `SDK location not found` / `adb: command not found` | set `ANDROID_HOME` and `PATH` as in section 2, open a new terminal |
| App opens but can't reach Metro ("Could not connect to development server") | make sure `npm run mobile` is running; over USB run `adb reverse tcp:8081 tcp:8081` |
| Red screen about a missing native module after pulling | a native dependency was added — rebuild: `npm run mobile:android` |
| Gradle build fails after a dependency upgrade | `cd apps/mobile && npx expo prebuild --clean --platform android`, then `npm run mobile:android` |
| Expo Go says the project is incompatible | update Expo Go, or use A–C |
| `TypeError: Promise.withResolvers is not a function` when Metro starts | Node is older than 22 — `nvm use` (reads `.nvmrc`), then `rm -rf node_modules && npm install` |
| A `packageManager: yarn…` line appears in `package.json` | Corepack added it — delete the line; this repo uses npm |
| Stale screens or `.env` not picked up | `npm run mobile -- --clear` |

## 4. App identity

| Setting | Value | Where |
|---|---|---|
| Name | Gurukool | `apps/mobile/app.json` |
| Android package / iOS bundle id | `app.gurukool.com` | `app.json` — **cannot change after the first Play upload** |
| Icon | the Gurukool owl | `assets/images/icon.png` (1024), adaptive `android-icon-foreground/background.png` |
| Play Store icon | 512×512 PNG | `assets/playstore/icon-512.png` |
| Splash | owl on ivory `#F7F5F0` | `assets/images/splash-icon.png` |
| Owl source art | 1024×1024 | `assets/brand/gurukool-owl-1024.png` (also in Figma, "App icon — Gurukool") |

## 5. Scripts

| Root script | Does |
|---|---|
| `npm run mobile` / `mobile:go` | Metro for a dev build / Expo Go |
| `npm run mobile:android` / `mobile:ios` | local native build and install |
| `npm run check` | typecheck + lint + tests in every workspace (incl. the PGlite database tests) |
| `npm run mobile:local` / `mobile:cloud` | Metro in `supabase` mode against the local stack / `gurukool-dev` ([Backend](#6-backend-supabase)) |
| `npm run pay:dev` / `pay:build` | the parent pages (`apps/pay`) on http://localhost:5174 / into `apps/pay/dist` ([Parent pages](#7-parent-pages-paydotanveshlabscom)) |
| `npm run db:start` / `db:stop` / `db:reset` | local Supabase stack (Docker); `db:reset` re-applies migrations + seed |
| `npm run db:test` | database schema / RLS tests only (PGlite, no Docker) |
| `npm run db:seed:gen` | regenerate `supabase/seed.sql` from the designed account in `@gurukool/shared` |
| `npm run db:link` then `db:push` | apply new migrations to `gurukool-dev` |
| `npm run test:live -w @gurukool/mobile` | adapter tests against a running stack (needs `SUPABASE_TEST_URL` / `SUPABASE_TEST_PUBLISHABLE_KEY`; CI runs them) |
| `node scripts/copy-table.mjs --write specs/NNN/spec.md <key prefixes…>` | regenerate a spec's copy table (key \| en \| mr \| hi) from the locale files |

## 6. Backend (Supabase)

Spec 100 adds the backend. **Mock stays the default**; nothing below is needed for frontend work.

In `supabase` mode the app is **hybrid**: sign-in, the tutor's account (profile, languages, templates, reminder
settings), batches, students (spec 100), **fees and notifications** (spec 101) come from Supabase; reminders,
attendance, calendar and billing are still mock (specs 103–105) and see the server's students. That mock data still
resets when the app restarts.

**Fees on the server (spec 101).** The app reads `dues`, `payments` and `notifications` and changes them only
through database functions (`record_payment`, `confirm_claim`, …). A `pg_cron` job (`gurukool-monthly-dues`, 00:05
IST daily) creates every tutor's dues for the month. A parent's "I've paid" is `claim_due`, called with the service
role by the pay page (spec 102). On dev projects a signed-in tutor may call it too (debug menu → Seed overdue fees)
because of the `debug_claims` row in `dev_flags`: the local seed adds it, and on `gurukool-dev` it was added by hand
(`insert into public.dev_flags (name) values ('debug_claims')`). **Never add it on a production project.**

| | Local stack | Hosted `gurukool-dev` |
|---|---|---|
| What | Docker, on your computer | Supabase project `sjlnkscwdeoqyusnehtx`, Mumbai, Gurukool org (free plan) |
| Start | `npm run db:start` (first run downloads images), then `npm run mobile:local` | copy `apps/mobile/.env.cloud.example` → `.env.cloud`, then `npm run mobile:cloud` |
| Data | seeded: Sunita's designed account | empty — onboard from G01 |
| Sign in | `+91 98220 41410` / `123456` (Sunita) · `+91 90000 00001` / `123456` (new account) | the test numbers set in the dashboard (below) |
| Reset | `npm run db:reset` | delete users in the dashboard (Authentication → Users); their data goes with them |

**Test numbers, no SMS.** Until real SMS (spec 100 T-16: MSG91 via the Send SMS hook, after DLT registration), only
test numbers can sign in; they take a fixed code and nothing is sent. Local: `[auth.sms.test_otp]` in
`supabase/config.toml`. Hosted: dashboard → Authentication → Sign In / Providers → **Phone** (enabled, Twilio with
placeholder values, **Test Phone Numbers and OTPs** `919822041410=123456,919000000001=123456`, and **Test OTPs Valid
Until** — move that date forward when it passes, and remove test numbers before launch).

**Reaching the local stack from a phone or emulator.** `mobile:local` puts this computer's LAN IP in the URL. On the
Android emulator you can use `SUPABASE_HOST=10.0.2.2 npm run mobile:local`. The phone and computer must be on the same
Wi-Fi.

**Migrations.** Plain SQL in `supabase/migrations/`, tested on PGlite in `npm run check` and on the real stack in CI.
To apply new ones to `gurukool-dev`: `npm run db:link` (once; asks for the database password from the dashboard),
then `npm run db:push`. Never edit an applied migration — add a new one.

**Keys.** The app holds only the publishable key; RLS protects every table. Secret / service-role keys stay in the
dashboard (later: Edge Function secrets) and are never committed. `.env`, `.env.cloud` and `.env.*` are git-ignored.

**Free-plan pause.** Supabase pauses `gurukool-dev` after about a week without activity; press **Restore** in the
dashboard.

**New dependencies (spec 100):** `@supabase/supabase-js` and `expo-sqlite` (session storage; config plugin added to
`app.json`). Both are in Expo Go, so `supabase` mode works there too; a dev build made before spec 100 needs
rebuilding for `expo-sqlite`.

## 7. Parent pages (pay.anveshlabs.com)

Spec 102. What a parent opens from a WhatsApp message: `/f/<payToken>` (pay: P01, "I've paid": P02) and
`/r/<receiptToken>` (receipt: P03). A static site in `apps/pay` (Vite + TypeScript, no framework) that calls six
database functions by token with the **publishable** key; it can't read any table.

**Run it locally**

1. `cp apps/pay/.env.example apps/pay/.env.local` (points at `gurukool-dev`).
2. `npm run pay:dev` → http://localhost:5174/f/<token>. Get a token from a student on `gurukool-dev`
   (dashboard → Table editor → `students.pay_token`), or open a reminder the app built and copy its link.
3. `npm run test -w @gurukool/pay` runs the page tests (happy-dom); `npm run check` includes them.

**Cloudflare Pages (one-time, by the owner)**

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → `vedantshirke/gurukool`.
   Project name `gurukool-pay`; production branch `main`.
2. Build settings: framework preset **None**; build command `npm run pay:build`; build output directory
   `apps/pay/dist`; root directory empty (repo root, so the workspace's `@gurukool/shared` builds too).
3. Environment variables (Production and Preview): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (values in
   `apps/pay/.env.example`), and `NODE_VERSION` = `22`.
4. Every PR then gets a preview URL (`<hash>.gurukool-pay.pages.dev`); `main` deploys to `gurukool-pay.pages.dev`.
5. Custom domain: the project → Custom domains → `pay.anveshlabs.com`. If `anveshlabs.com`'s DNS is on Cloudflare
   this is one click; otherwise add the CNAME `pay` → `gurukool-pay.pages.dev` at your DNS host.
6. `apps/pay/public/_headers` sets no-referrer, noindex and a CSP; `_redirects` serves `/f/*` and `/r/*`.

**Production** will need its own Supabase project and these two variables pointed at it (spec 107).

## Keeping this README current

A PR that changes setup, scripts, environment variables, `eas.json`, `app.json` build settings or adds a native
module updates this file in the same PR.
