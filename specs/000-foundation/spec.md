# 000 — Foundation

Status: In progress · Screens: G99 (debug menu), component gallery · Depends on: —

## Goal

Everything the feature specs stand on: design tokens and fonts, the UI kit that mirrors the Figma "Components"
board, the zod contracts and business rules in `@gurukool/shared`, repository interfaces with **mock adapters and
seed data**, i18n (en/mr/hi), an injectable clock, providers, and a debug menu that can put the app into any state
a screen needs to be checked in. When 000 ships, any screen in 001–006 can be built without touching
infrastructure.

## Out of scope

- Any real network, Supabase, phone OTP, WhatsApp, Play Billing or push SDK (all mocked).
- Feature screens G01–G37 (only stubs exist; built in 001–006).
- Dark mode, tablets, iOS polish.

## User stories

- As the developer, I can open every route from the debug menu and see its screen ID, so routes match the design.
- As the developer, I can open a component gallery and see every UI-kit component in every state at 360×800.
- As the developer, I can switch Free/Pro, advance the IST day, add overdue fees or empty the account from the
  debug menu, so every screen state can be reached without a backend.
- As the developer, I can swap the mock adapter for a Supabase adapter later without editing a screen.
- As a tutor (indirectly), the app is in English by default and switches to Marathi or Hindi instantly.

## Design tokens & typography

Source: Figma file `UxZMLBSrjCf9c2QuCbfjH2`, variables collection **"Gurukool tokens"** and the Ubuntu text styles.
Mirrored in `apps/mobile/src/theme/tokens.ts`.

- Fonts: Ubuntu 400/500/700 (Latin) and Mukta 400/500 (Devanagari) via `@expo-google-fonts`; splash stays until
  fonts load.
- `<Text variant color>` is the only way to render text; it picks Mukta and taller line heights for mr/hi and caps
  font scale at 1.3×.

## UI kit (src/components/ui)

| Component | Props / variants | Figma ref |
|---|---|---|
| `Text` | variant (display, amount, title, subtitle, body, bodyStrong, label, caption, overline), color | Text styles |
| `Screen` | safe area, `scroll`, `footer` (sticky primary action) | — |
| `Button` | kind: primary, secondary, ghost, whatsapp, accent; disabled; loading; icon | Button |
| `StatusChip` | status: paid, due, overdue, claimed, leave, holiday | Status chip |
| `Avatar` | initials, size | Avatar |
| `FeeRow` | name, meta, amount, status, onPress | Fee row |
| `AttendanceRow` | name, meta, mark: present / absent / leave, onChange | Attendance row |
| `ToggleRow` | title, sub, value, onChange (role switch) | Toggle row |
| `TopBar` | title, onBack, right slot | Top bar |
| `Sheet` | children; used by G09, G11, G24, G34, G35 | Bottom sheet |
| `Field` | label, value, helper, error, prefix (+91 / ₹), icon | — |
| `Pills` | options, selected, multi | — |

## Data & contracts

All in `packages/shared/src/contracts`: `Tutor`, `Batch`, `Student`, `Due` (+ `DueStatus`), `Payment`,
`Attendance`, `CalendarEvent` (holiday | studentLeave | classChange), `ReminderSettings`. Money in paise.

Repository interfaces in `apps/mobile/src/repositories/types.ts`: tutor, batches, students, fees, attendance,
calendar, settings. Mock adapter seeds "Sunita's Classes" (3 batches, 7 students) to match the designs.

## Business rules

`packages/shared/src/rules`: `limits` (15 free students, prices, yearly saving ₹589), `dues` (month lengths,
proration ₹1,200 from 18 Nov → ₹520, overdue days, payment status), `reminders` (due day / +5 / +10, never chase a
claim), `upi` (intent link, ₹ formatting with Indian grouping).

## Acceptance criteria

- AC-000.1 `npm run check` passes from a clean clone (typecheck, lint, tests in every workspace).
- AC-000.2 Every route in `src/app` opens a screen showing its screen ID; G99 lists and opens each one.
- AC-000.3 Every rule in `packages/shared/src/rules` has unit tests, including leap February and month ends.
- AC-000.4 ESLint fails if a feature, component or route imports `repositories/mock` directly.
- AC-000.5 ESLint fails on a raw hex colour outside `theme/tokens.ts`.
- AC-000.6 Switching language between en, mr and hi re-renders text immediately, Devanagari in Mukta.
- AC-000.7 The component gallery shows every UI-kit component in every state at 360×800, side by side with Figma.
- AC-000.8 The debug menu can switch Free/Pro, advance the IST day, seed overdue dues and empty the account.
- AC-000.9 The app builds as a development build with name "Gurukool", package `app.gurukool.com` and the owl icon.
