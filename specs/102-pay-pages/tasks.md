# 102 — Tasks

- [ ] T-1 Migration: tokens, opt-out / deletion columns, notification kinds, backfill, grants + tests — files: supabase/migrations/…0200_pay_tokens.sql, supabase/tests/pay.test.ts — AC: 102.1
- [ ] T-2 Migration: page functions (anon) + `delete_student` + tests incl. what anon can reach — files: …0300_pay_functions.sql, supabase/tests/pay.test.ts, pay-anon.test.ts — AC: 102.2, 102.5–102.8
- [ ] T-3 Contracts, links, row mappers, designed seed tokens, seed generator — files: packages/shared/src/{contracts,rules/links.ts,db,seed}, supabase/scripts/seed-data.ts, seed.sql — AC: 102.1
- [ ] T-4 Mock adapters: tokens, `students.delete`, simulate opt-out / deletion request; contract suite cases — files: repositories/mock/*, repositories/types.ts, repositories/testing/contract.ts — AC: 102.1, 102.7, 102.8, 102.12
- [ ] T-5 Supabase adapters: new fields, `students.delete`; hybrid mirror — files: repositories/supabase/* — AC: 102.8
- [ ] T-6 App: token links in messages; G10 / G17 / G19 opt-out states; G19 deletion banner + delete flow; G14 new kinds; copy en/mr/hi; debug actions — files: features/fees/*, features/students/*, i18n/locales/*, debug/* — AC: 102.7, 102.8, 102.12
- [ ] T-7 `apps/pay` scaffold: workspace, Vite, routes, api client, i18n, tokens CSS + drift check — files: apps/pay/* — AC: 102.9, 102.11
- [ ] T-8 P01 + P02 (every state), QR, UPI intent — files: apps/pay/src/pages/pay.ts, qr.ts, tests — AC: 102.3, 102.4, 102.5
- [ ] T-9 P03 receipt + print stylesheet; footer stop / delete flows; language switch; branding — files: apps/pay/src/pages/receipt.ts, footer.ts, tests — AC: 102.6–102.10
- [ ] T-10 Cloudflare: `_redirects`, `_headers`, README "Parent pages" (project, env, domain), root scripts, CLAUDE.md, specs index; apply migrations to `gurukool-dev` — AC: 102.11
- [ ] T-11 Verify: CI green; pages against `gurukool-dev` on the Pages preview URL (en/mr/hi, 360 px, 1.3×, TalkBack), UPI app opens on an Android phone; app device checks — AC: all

## Verification

| AC | How | Result |
|---|---|---|
| 102.1 | `pay.test.ts`, links tests, contract suite | |
| 102.2 | `pay-anon.test.ts` | |
| 102.3 | `apps/pay` page tests | |
| 102.4 | page tests (intent string) + phone check | |
| 102.5 | `pay.test.ts` + page tests + live suite | |
| 102.6 | page tests + print check | |
| 102.7 | `pay.test.ts`, app tests (G10, G19) | |
| 102.8 | `pay.test.ts`, contract suite, app test (G19) | |
| 102.9 | page tests (copy keys), manual pass | |
| 102.10 | page tests | |
| 102.11 | preview deployment, headers checked | |
| 102.12 | `npm run check`, mock walkthrough | |

## Notes
