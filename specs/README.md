# specs/

Spec-driven development for Gurukool. Each feature is a folder `NNN-short-name/` with `spec.md`, `plan.md` and
`tasks.md`. Rules for working through them are in the root `CLAUDE.md` → "Workflow". Templates are at the bottom.

## Screen IDs

Screen IDs match the design canvas ("Gurukool — Complete App Design") and Figma frame names.

| IDs | Area | Canvas row |
|---|---|---|
| G00 | Launch router | — |
| G01–G07 | Welcome, phone sign-in, OTP, about your classes, UPI ID, first batch, add students | Sign up and setup |
| G08–G15 | Home (fees this month), confirm payment sheet, send reminders, record payment sheet, receipt, monthly report, notifications; G15 = Home first-day empty state | Fees and payments |
| G16–G21 | Students, add student, pick from contacts, student detail, batches, new batch | Students and batches |
| G22–G26 | Attendance, calendar, add leave or holiday sheet (G24 my leave / G25 student leave), change a class | Attendance, leaves and class changes |
| G27–G32 | Profile, edit profile, reminder settings, message templates, language, help | Profile and settings |
| G33–G37 | Paywall, student-limit sheet (G34), automatic-reminders sheet (G35), welcome to Pro, manage plan | Upgrade to Pro |
| P01–P03 | Parent web pages: pay, payment noted, receipt (no app) | What parents see |
| G99 | Debug menu (dev/QA builds only) | — |

## Index (frontend phase — mock data)

| # | Spec | Screens | Depends on |
|---|---|---|---|
| 000 | [Foundation](000-foundation/spec.md) — tokens, fonts, UI kit, contracts, rules, mock repos, i18n, clock, debug menu | G99, gallery | — |
| 001 | [Onboarding](001-onboarding/spec.md) — phone sign-in (mock OTP), class, UPI, first batch, resume | G00–G07 | 000 |
| 002 | [Fees](002-fees/spec.md) — Home, confirm claims, WhatsApp reminders (one tap each), record cash, receipts, report, notifications | G08–G15 | 001 |
| 003 | [Students and batches](003-students/spec.md) — list, add/edit, import from contacts, paste a list, student page, left/rejoin, batches | G16–G21 | 001 |
| 004 | [Attendance, leaves and class changes](004-attendance/spec.md) — attendance with leave-aware defaults, calendar, holidays, student leaves, one-off class changes, WhatsApp share | G22–G26 | 003 |
| 005 | [Profile and settings](005-profile/spec.md) — profile, edit details and UPI, reminder switches, editable message templates, app and message language, help, log out | G27–G32 | 001 |
| 006 | [Plans and Pro](006-plans/spec.md) — `usePlan()`, paywall, student limit, Pro card, unbranded receipts, Excel report, manage plan (billing mocked) | G33–G37, `usePlan()` | 002, 003 |

## Index (backend phase)

| # | Spec | Replaces mock | Depends on |
|---|---|---|---|
| 100 | [Supabase foundation](100-supabase/spec.md) — schema + RLS (one tutor per class), phone sign-in (test numbers; MSG91 later), seed, hybrid adapters, CI | auth, tutor, settings, batches, students | 006 |
| 101 | [Fees backend](101-fees/spec.md) — dues (nightly pg_cron job), claims, payments, receipt numbers, notifications | fees, notifications | 100 |
| 102 | [Parent pay pages](102-pay-pages/spec.md) — `apps/pay` (P01–P03) on pay.anveshlabs.com via Cloudflare Pages; token links, "I've paid", receipts, stop messages, delete my data | — | 101 |
| 103 | Attendance and calendar backend | attendance, calendar | 100 |
| 104 | WhatsApp — `wa.me` queue (free) and Cloud API utility templates (Pro) | reminders | 101 |
| 105 | Billing — Play Billing via RevenueCat, server entitlement | plan | 100 |
| 106 | Notifications, analytics, crashes | — | 101 |
| 107 | Launch — Play listing, Data safety (DPDP), closed test with 10 tutors | — | all |

## Conventions

- **IDs:** acceptance criteria are `AC-<spec>.<n>` (e.g. `AC-002.7`). Tasks are `T-<n>` within a spec.
- **Copy:** strings live in the spec next to their i18n key (key | en | mr | hi).
- **States:** every screen lists Loading / Empty / Error / Offline states explicitly, even if "n/a".
- **Status line** at the top of each `spec.md`: `Draft` → `Ready` → `In progress` → `Done`.

## Templates

### spec.md

```markdown
# NNN — Title
Status: Draft · Screens: Gxx–Gyy · Depends on: NNN

## Goal
One paragraph: what the tutor can do when this ships and why it matters.

## Out of scope
- …

## User stories
- As a <tutor | parent>, I want <thing>, so that <outcome>.

## Screens
### Gxx — Name
Route · entry points · layout (top→bottom) · states · interactions · copy table (key | en | mr | hi)

## Data & contracts
Entities read/written, repository methods used (with signatures), query keys.

## Business rules
Rules referenced from packages/shared/src/rules, with examples.

## Analytics events
event_name { props } — fired when.

## Acceptance criteria
- AC-NNN.1 Given … when … then …
```

### plan.md

```markdown
# NNN — Plan
## Files
## Components and hooks
## Repository methods
## Risks
```

### tasks.md

```markdown
# NNN — Tasks
- [ ] T-1 … (files) — AC-NNN.1
## Notes
```
