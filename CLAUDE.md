# CLAUDE.md — Gurukool

Tuition manager for home tutors and small tuition classes in India. Gurukool collects fees (WhatsApp reminders
with a UPI pay link — parents install nothing), keeps attendance, manages the tutor's holidays and students'
leaves, and sends parents the right reminder at the right time. English, Marathi and Hindi. Studio: Anvesh Labs.
Android first (package **`app.gurukool.com`**), iOS later. Revenue: free up to 15 students; Pro ₹149/month or
₹1,199/year (unlimited students, automatic reminders) via Play Billing.

Read this file fully before any task. It holds the fixed rules; the specs hold everything else.

## Source-of-truth documents

| What | Where |
|---|---|
| Product spec (problem, scope, flows, fees design, WhatsApp costs, data model, pricing, kill criteria) | https://claude.ai/artifact/TrBC2NRCHWD1L2ojK6CiaT ("Tuition Manager — Product Spec v1"; the product is now Gurukool) |
| All screens, every state (G01–G37, P01–P03) | https://claude.ai/artifact/BWaiwv93wn3f4NcNVRYxEd ("Gurukool — Complete App Design") |
| Figma (tokens, components, first screens, app icon) | https://www.figma.com/design/UxZMLBSrjCf9c2QuCbfjH2 |
| Implementation specs (what to build next) | `specs/` in this repo |

When docs disagree, the order is: **repo spec (`specs/NNN/spec.md`) > Figma > design canvas > product spec doc.**
If a spec is wrong, fix the spec in the same PR — never let code and spec drift.

## Current phase: backend (100-series specs)

The frontend (specs 000–006) is complete against **mock adapters**, and `EXPO_PUBLIC_DATA_SOURCE=mock` must keep
working exactly as before. The backend lands one area at a time, as in Sarav:

- `EXPO_PUBLIC_DATA_SOURCE=supabase` is a **hybrid**: areas that a merged backend spec covers use Supabase (spec 100:
  auth, tutor, settings, batches, students; 101: fees, notifications; 102: pay tokens, parent opt-out / deletion,
  `students.delete`); the rest stay mock and see the same students
  because server data is mirrored into the mock store (`repositories/supabase/hybrid.ts`).
- Fee tables are read-only for the app; every write is a database function. The due rule exists twice (TS
  `rules/dues.ts` and SQL `due_for`); `supabase/tests/dues-parity.test.ts` keeps them equal — change both together.
- `supabase/` is the `@gurukool/db` workspace: migrations, `seed.sql` (generated from `packages/shared/src/seed` —
  never hand-edit), config, and PGlite tests for schema / RLS that run in `npm run check`. CI also runs a real
  `supabase start` stack with the live adapter tests.
- Row ↔ contract mapping lives in `packages/shared/src/db`. RLS is the security boundary; the app only ever holds the
  **publishable** key. Hosted dev project: `gurukool-dev` (`sjlnkscwdeoqyusnehtx`, Mumbai).
- Don't add network calls, tables or SDK keys a spec doesn't name. Supabase code is loaded only in `supabase` mode.

## Workflow: spec-driven development

Every piece of work belongs to a spec folder: `specs/NNN-name/` with three files.

1. `spec.md` — the *what*: user stories, screens, every state, data contracts, acceptance criteria (AC-x).
2. `plan.md` — the *how*: files to create, components, hooks, repository methods, risks.
3. `tasks.md` — ordered checklist. Each task is small (≤ ~1 hour), names its files, and cites the AC it satisfies.

Loop for each task:

1. Read the spec's `spec.md` and `plan.md`, then the next unchecked task in `tasks.md`.
2. Implement only that task. No drive-by refactors outside its files.
3. Run `npm run check` from the root (typecheck + lint + tests). Fix everything.
4. Tick the task (`- [x]`) and note any deviation under "Notes" in `tasks.md`.
5. A spec is **done** only when every AC in `spec.md` is verified (tests where possible, otherwise a manual check
   on a 360×800 Android emulator, recorded in `tasks.md`).

Do not start spec N+1 while spec N has open tasks, unless `tasks.md` marks the open item as deferred.

## Repository layout

```
gurukool/
├── CLAUDE.md                  ← you are here
├── README.md                  ← setup / run / build — source of truth for the process
├── package.json               ← npm workspaces: apps/*, packages/*
├── specs/                     ← spec-driven development (index + templates in specs/README.md)
├── apps/
│   └── mobile/                ← Expo app (SDK 58, expo-router)
│       ├── app.json           ← name Gurukool, package app.gurukool.com, icons, splash
│       ├── assets/            ← images/ (icon, adaptive icon, splash, favicon), playstore/, brand/ (owl source)
│       └── src/
│           ├── app/           ← ROUTES ONLY. Thin files that re-export a screen from features/.
│           │   ├── _layout.tsx               root Stack + providers (sheets = formSheet)
│           │   ├── index.tsx                 G00 launch router
│           │   ├── (onboarding)/             G01–G07
│           │   ├── (tabs)/                   home G08, students G16, attendance G22, calendar G23, profile G27
│           │   ├── confirm-payment/[dueId]   G09 sheet       record-payment/[dueId]  G11 sheet
│           │   ├── reminders  G10 · receipt/[paymentId] G12 · report G13 · notifications G14
│           │   ├── student/new G17 · import-contacts G18 · student/[id] G19 · batches/ G20–G21
│           │   ├── calendar/new G24–G25 sheet · class-change G26
│           │   ├── settings/  profile G28 · reminders G29 · templates G30 · language G31 · help G32
│           │   ├── paywall G33 · pro-welcome G36 · manage-plan G37
│           │   └── debug/                    G99 debug menu (dev/QA builds only)
│           ├── features/      ← one folder per area: onboarding, fees, students, attendance, calendar,
│           │                     profile, monetization, shared — each with screens/, components/, hooks/
│           ├── components/    ← ui/ (mirrors Figma "Components"), dev/ (ScreenStub)
│           ├── theme/         ← tokens.ts (from Figma "Gurukool tokens"), fonts.ts
│           ├── repositories/  ← types.ts (interfaces), mock/, supabase/ (hybrid), RepositoryProvider
│           ├── services/      ← clock (injectable), later: analytics, notifications, share
│           ├── stores/        ← Zustand (UI/session state only — never server data)
│           ├── i18n/          ← i18next + locales/en.json, mr.json, hi.json
│           ├── debug/         ← G99 menu + actions
│           └── lib/           ← small pure helpers
│   └── pay/                   ← parent pages P01–P03 (spec 102): Vite + TS static site on Cloudflare Pages,
│                                 pay.anveshlabs.com; calls six token-only database functions (anon)
├── packages/
│   └── shared/                ← pure TS: zod contracts, business rules (dues, proration, reminders, limits, UPI),
│                                 db/ row mappers, seed/ (the designed account)
└── supabase/                  ← @gurukool/db: migrations, seed.sql (generated), config.toml, tests (PGlite)
```

Later: Edge Functions in `supabase/functions` (running the same `packages/shared` rules).

## Architecture rules (non-negotiable)

1. **Layering:** `screen → feature hook (TanStack Query) → repository interface → adapter`.
   A screen or component **never** imports from `repositories/mock` (or a future `repositories/supabase`), and never
   calls `fetch` or SQLite directly. Get repositories via `useRepositories()`. ESLint enforces this.
2. **Routes are thin.** Files in `src/app/` only import and re-export a screen from `src/features/*/screens/`.
3. **Screen files are named by screen ID:** `G08-Home.tsx`, `G19-StudentDetail.tsx`. The component is `HomeScreen`.
4. **Business rules live in `packages/shared/src/rules`** (dues, first-month proration, overdue days, reminder
   schedule, free-plan limits, UPI links) as pure, unit-tested functions. Never re-implement a rule in a screen.
5. **Contracts first.** Every entity crossing a repository boundary has a zod schema in
   `packages/shared/src/contracts`. Mock adapters validate their seed data with these schemas.
6. **Money is integer paise** everywhere in code and data. Format only at the edge with `formatRupees()`.
7. **Time is injected.** Use `services/clock` (`now()`, `todayIST()`), never `new Date()` or `Date.now()` in
   features. All day boundaries are **midnight Asia/Kolkata (IST)**.
8. **Plan is a single source:** a `usePlan()` hook (spec 006) → `{ plan, canAddStudent, has(feature) }`, built on
   `rules/limits.ts`. Every Pro gate reads it.
9. **Gurukool never holds money.** Parents pay the tutor's UPI ID directly; we only record claims and confirmations.

## UI rules

- **English default, Marathi and Hindi full translations.** Every user-facing string goes through `t('key')`.
  The brand name "Gurukool" stays in Latin script in all languages.
- **Tokens only.** Colours, spacing, radii and text styles from `src/theme/tokens.ts` (mirrors Figma variables).
  No raw hex values (ESLint blocks them). If a token is missing, add it to Figma and tokens.ts together.
- **Fonts:** Ubuntu (Regular/Medium/Bold) for Latin, Mukta for Devanagari; `<Text>` switches automatically and
  uses taller line heights for Devanagari. Tabular numbers for amounts.
- **Target device:** budget Android, 360×800. iPhone 390×844 second.
- **Ergonomics:** one primary action per screen, full-width at the bottom, height 48; tap targets ≥ 48×48;
  20 px side margins; cards radius 16, sheets radius 28.
- **Accessibility:** every pressable has `accessibilityRole` + `accessibilityLabel`; font scale up to 1.3×.
- **Parents never install anything.** Anything a parent sees is a WhatsApp message or a web page.
- **Parent links carry tokens only** (`payLink(student.payToken)`, `receiptLink(payment.receiptToken)`), never ids
  or receipt numbers. A parent who stopped messages (`canMessage`) is never messaged.
- **Mascot:** the Gurukool owl (spectacles, saffron scarf). Source art in `assets/brand/`. Never draw it in code.
- Light mode only for v1.

## Product rules (encoded in `packages/shared/src/rules`)

- Dues are created per student per month (period `YYYY-MM`), due on the student's due day (default 5th).
- First month is prorated by days left including the joining day, rounded to ₹10 (₹1,200 from 18 Nov → ₹520), and
  is due on the due day, or on the joining day if they join after it (never overdue on day one).
- Due states: `due → claimed (parent tapped "I've paid") → paid`; also `partial`, `waived`. Rejecting a claim
  returns it to `due` silently.
- Fee reminders: due day (on), +5 days (on), +10 days final (off by default); a claimed or paid due is never chased.
  A new student's welcome message carries the first fee's pay link when it's already due and counts as its due-day
  reminder.
- Free plan: 15 active students; reminders sent from the tutor's own WhatsApp (one tap each). Pro: unlimited
  students, automatic sends, absence messages, unbranded receipts, monthly report.
- Student leave days count as "On leave", never "Absent".

## Commands

Run from the repo root. Full setup and build instructions are in [README.md](README.md).

```bash
npm install                        # install all workspaces
npm run mobile                     # Metro for the development build (`npm run mobile:go` for Expo Go)
npm run mobile:android             # build + install the dev build locally
npm run check                      # typecheck + lint + tests — run before ticking a task
cd apps/mobile && npx expo install <pkg>   # ALWAYS use this to add mobile deps (SDK-compatible versions)
```

**Process changes are documented in README.md in the same PR** (tool versions, `.env` variables, scripts,
`eas.json` profiles, `app.json` settings, new native modules).

## Expo rules

- **Expo Go first.** The team runs the app in Expo Go until a feature truly can't. Before adding a dependency,
  confirm it is in Expo Go for SDK 58; if it isn't, prefer an Expo Go alternative (e.g. a `wa.me` / `upi://` link via
  `Linking` instead of a native share SDK). A spec that needs a non-Expo-Go module (expected first: real Play Billing in
  spec 105 — spec 006 mocks purchases and stays in Expo Go) says so in `plan.md`, loads it lazily behind its repository so the rest of the app still opens in Expo Go,
  and updates README.
- Expo SDK **58**. Check `https://docs.expo.dev/versions/v58.0.0/` before using an Expo/RN API. Don't trust memory.
- Add mobile dependencies only with `npx expo install` inside `apps/mobile`.
- `ios/` and `android/` are generated (CNG) and git-ignored. Never create or edit them.

## Testing

- `packages/shared`: Vitest for every rule, including month lengths, leap years and IST day boundaries.
- `apps/mobile`: Jest + React Native Testing Library for hooks and components with logic; repository contract
  tests run against the mock adapter (and later Supabase with the same suite).

## Git

- Branch per spec: `spec/002-fees`. Commit per task: `feat(002): G09 confirm sheet states [T-04]`.
- Never commit `.env`, keys, keystores, `google-services.json` or generated native folders.

## Don't

- Don't add a dependency a spec's `plan.md` doesn't name without noting why in `tasks.md`.
- Don't put copy, colours or business rules in screens.
- Don't build backend code in the frontend phase.
- Don't show a Pro gate without reading `usePlan()`.
