# 102 — Tasks

- [x] T-1 Migration: tokens, opt-out / deletion columns, notification kinds, backfill, grants + tests — files: supabase/migrations/…0200_pay_tokens.sql, supabase/tests/pay.test.ts — AC: 102.1
- [x] T-2 Migration: page functions (anon) + `delete_student` + tests incl. what anon can reach — files: …0300_pay_functions.sql, supabase/tests/pay.test.ts, pay-anon.test.ts — AC: 102.2, 102.5–102.8
- [x] T-3 Contracts, links, row mappers, designed seed tokens, seed generator — files: packages/shared/src/{contracts,rules/links.ts,db,seed}, supabase/scripts/seed-data.ts, seed.sql — AC: 102.1
- [x] T-4 Mock adapters: tokens, `students.delete`, simulate opt-out / deletion request; contract suite cases — files: repositories/mock/*, repositories/types.ts, repositories/testing/contract.ts — AC: 102.1, 102.7, 102.8, 102.12
- [x] T-5 Supabase adapters: new fields, `students.delete`; hybrid mirror — files: repositories/supabase/* — AC: 102.8
- [x] T-6 App: token links in messages; G10 / G17 / G19 opt-out states; G19 deletion banner + delete flow; G14 new kinds; copy en/mr/hi; debug actions — files: features/fees/*, features/students/*, i18n/locales/*, debug/* — AC: 102.7, 102.8, 102.12
- [x] T-7 `apps/pay` scaffold: workspace, Vite, routes, api client, i18n, tokens CSS + drift check — files: apps/pay/* — AC: 102.9, 102.11
- [x] T-8 P01 + P02 (every state), QR, UPI intent — files: apps/pay/src/pages/pay.ts, qr.ts, tests — AC: 102.3, 102.4, 102.5
- [x] T-9 P03 receipt + print stylesheet; footer stop / delete flows; language switch; branding — files: apps/pay/src/pages/receipt.ts, footer.ts, tests — AC: 102.6–102.10
- [x] T-10 Cloudflare: `_redirects`, `_headers`, README "Parent pages" (project, env, domain), root scripts, CLAUDE.md, specs index; apply migrations to `gurukool-dev` — AC: 102.11
- [ ] T-11 Verify: CI green; pages against `gurukool-dev` on the Pages preview URL (en/mr/hi, 360 px, 1.3×, TalkBack), UPI app opens on an Android phone; app device checks — AC: all

## Verification

| AC | How | Result |
|---|---|---|
| 102.1 | `pay.test.ts`, links tests, contract suite | ✅ tests |
| 102.2 | `pay-anon.test.ts` | ✅ tests |
| 102.3 | `apps/pay` page tests | ✅ tests |
| 102.4 | page tests (intent string) + phone check | ✅ tests · phone check open (T-11) |
| 102.5 | `pay.test.ts` + page tests + live suite | ✅ tests |
| 102.6 | page tests + print check | ✅ tests · print check open (T-11) |
| 102.7 | `pay.test.ts`, app tests (G10, G19) | ✅ tests |
| 102.8 | `pay.test.ts`, contract suite, app test (G19) | ✅ tests |
| 102.9 | page tests (copy keys), manual pass | ✅ tests · manual pass open (T-11) |
| 102.10 | page tests | ✅ tests |
| 102.11 | preview deployment, headers checked | open (T-11, needs the Cloudflare project) |
| 102.12 | `npm run check`, mock walkthrough | ✅ check · walkthrough open (T-11) |

## Notes

- Token fields are optional in the contracts (`payToken?`, `receiptToken?`) so old mock data and rows read before the
  migration still parse; `payLink` / `receiptLink` return `undefined` without a token and the message omits the link.
- P03 leaves out the tutor's phone number (the design shows one); the spec says parent pages carry no phone numbers.
- `apps/pay` deep-imports `rules/messages` and `rules/upi`; `VPA_PATTERN` moved to the zod-free `rules/patterns.ts` so
  the site doesn't bundle zod (41.5 KB → 15.5 KB gzipped).
- `pay_page` and `claim_by_token` create this month's due first if the nightly job hasn't yet (a student added today).
- `new_token()` is executable by `authenticated` because column defaults run as the inserting user.
- T-8 and T-9 were committed one page at a time.
- 2026-12-17: both migrations applied to `gurukool-dev` (versions 20261217000200 / 0300). Security advisor: the six
  anon `security definer` warnings are the intended token-only page functions; the rest predate 102.

