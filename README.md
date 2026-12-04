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
| [001 Onboarding](specs/001-onboarding/spec.md) | G00 launch router, G01–G07 phone sign-in (mock OTP), class, UPI, first batch | In progress (manual check left) |
| 002–006 | Fees, students, attendance & calendar, profile, monetization | Draft |

## 1. Prerequisites

| Tool | Version | Needed for |
|---|---|---|
| Node.js | **22.13 or newer** (`.nvmrc` pins 22) | everything (Expo SDK 58 minimum) |
| npm | comes with Node | workspaces install |
| Android Studio | latest stable, Android SDK Platform 37, an emulator image (360×800 preferred) | Android emulator, local builds |
| Xcode | 26.4 or newer (macOS only) | iOS later |
| EAS CLI | 24.4.2 or newer (`npm i -g eas-cli`) and the Expo account `vedants99` | cloud development builds |

The app supports **Android 7+** and **iOS 16.4+** (Expo SDK 58).

## 2. First-time setup

```bash
git clone https://github.com/vedantshirke/gurukool.git
cd gurukool
nvm use
npm install                              # installs apps/mobile and packages/shared
cp .env.example apps/mobile/.env         # mock data + debug menu on
npm run check                            # typecheck + lint + tests — should be green
```

`.env` values (all public, read at build time):

| Variable | Default | Meaning |
|---|---|---|
| `EXPO_PUBLIC_DATA_SOURCE` | `mock` | adapter set; only `mock` exists until spec 100 |
| `EXPO_PUBLIC_DEBUG_MENU` | `true` | shows the G99 debug menu in non-production builds |

### One-time: link the EAS project

```bash
cd apps/mobile
eas init          # creates the project under vedants99 and writes extra.eas.projectId into app.json
```

Commit the `app.json` change.

## 3. Run the app

| | **Development build** (recommended) | **Expo Go** (quick look) |
|---|---|---|
| Start Metro | `npm run mobile` | `npm run mobile:go` |
| Rebuild needed | after a native change (new native package, app.json plugin/icon change) | never |

While everything is mocked, Expo Go works. Once WhatsApp, billing or notifications land, only a development build
will run the app.

```bash
npm run mobile:android                         # build + install a dev build on the running emulator/device
cd apps/mobile && npm run build:dev:android    # or build it in the cloud with EAS, then install the APK
```

**Signing in with mock data.** The app starts signed out, like a fresh install. On G02 enter **98220 41410** to sign
in as Sunita (the designed sample account) or any other mobile number for a new account; the code is always
**123456**. Each reload starts signed out again (mock data lives in memory until spec 100).

**Debug menu (G99).** In dev builds (or with `EXPO_PUBLIC_DEBUG_MENU=true`) long-press the logo on G01, or open
`/debug`. It switches Free/Pro, moves the IST clock, seeds overdue fees, empties the account, signs in as Sunita
without OTP, resets to a fresh install, and jumps to any screen or the component gallery.

**Native modules.** `@react-native-community/datetimepicker` (spec 001, class times) is a native module with a config
plugin in `app.json`. It's included in Expo Go; a development build made before spec 001 must be rebuilt.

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
| `npm run check` | typecheck + lint + tests in every workspace |
| `node scripts/copy-table.mjs --write specs/NNN/spec.md <key prefixes…>` | regenerate a spec's copy table (key \| en \| mr \| hi) from the locale files |

## Keeping this README current

A PR that changes setup, scripts, environment variables, `eas.json`, `app.json` build settings or adds a native
module updates this file in the same PR.
