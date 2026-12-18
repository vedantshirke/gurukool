# 102 — Plan

## Approach
1. **Database first.** One migration adds the tokens, opt-out / deletion columns and notification kinds; one adds
   the page functions (`anon`) and `delete_student` (tutor). PGlite tests cover tokens, every page function, what
   `anon` can and can't reach, and deletion.
2. **Contracts and links.** New contract fields, row mappers, `payLink(token)` / `receiptLink(token)`; the mock and the
   designed seed generate tokens; message builders switch to them.
3. **App UI.** Opt-out and deletion states on G10, G14, G19 (+ G17's welcome offer), `students.delete`; debug actions to
   simulate the parent on mock data.
4. **`apps/pay`.** A Vite + TypeScript static site (no UI framework: three small pages). One `api.ts` calls the six
   functions with `fetch`; `render/*.ts` build each page's DOM; `i18n.ts` holds en / mr / hi copy (the page reuses
   `formatRupees`, `upiIntent`, `monthName` from `@gurukool/shared`). Vitest + happy-dom tests per page state.
5. **Cloudflare Pages.** `_redirects`, `_headers`, README steps for the project, env vars and the custom domain.

## Files

**Database (`supabase/`)**
- `migrations/20261217000200_pay_tokens.sql` — `new_token()`, `students.pay_token` / `parent_opted_out_at` /
  `deletion_requested_at`, `payments.receipt_token`, notifications (`student_id`, kinds, checks), column grants
  (the app can't write the new student columns), backfill.
- `migrations/20261217000300_pay_functions.sql` — `pay_page`, `claim_by_token`, `add_claim_reference`, `receipt_page`,
  `set_messages`, `request_deletion` (anon), `delete_student` (authenticated); grants.
- `tests/pay.test.ts`, `tests/pay-anon.test.ts`; `scripts/seed-data.ts` (tokens), `seed.sql`.

**Shared (`packages/shared/src/`)**
- `contracts/index.ts` — `Student.payToken`, `parentOptedOutAt?`, `deletionRequestedAt?`; `Payment.receiptToken`;
  `AppNotification` kinds + `studentId`.
- `rules/links.ts` — `payLink(token)`, `receiptLink(token)`, `PAY_TOKEN_PATTERN`; tests.
- `seed/designed.ts` — fixed tokens for the designed students.
- `db/rows.ts`, `db/mappers.ts` (+ tests) — new columns.

**Mobile (`apps/mobile/src/`)**
- `repositories/types.ts` — `StudentRepository.delete(id)`.
- `repositories/mock/*` — tokens on create (students, payments), `delete`, `simulateOptOut`,
  `simulateDeletionRequest`; contract suite cases.
- `repositories/supabase/classes.ts` — `delete` via `delete_student`; the hybrid mirror drops a deleted student.
- `features/fees/lib/message.ts`, `features/students/lib/message.ts` — token links.
- `features/fees/screens/G10-Reminders.tsx` (+ the queue hook) — opted-out rows; `G14-Notifications.tsx` — new kinds;
  `features/students/screens/G19-StudentDetail.tsx` — opt-out line, deletion banner + delete flow; G17 welcome offer.
- `i18n/locales/{en,mr,hi}.json` — new copy; `debug/*` — "Parent stops messages", "Parent asks to delete".

**Pay site (`apps/pay/`, new workspace `@gurukool/pay`)**
- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `public/_redirects`, `public/_headers`,
  `public/fonts` (none: Google Fonts link, like the app's web build).
- `src/main.ts` (route `/f/:token`, `/r/:token`), `src/api.ts`, `src/i18n.ts`, `src/dom.ts` (tiny element helper),
  `src/pages/pay.ts` (P01 + P02), `src/pages/receipt.ts` (P03), `src/pages/footer.ts` (stop / delete flows),
  `src/qr.ts`, `src/styles.css` (tokens copied from `apps/mobile/src/theme/tokens.ts` by a check script).
- `src/__tests__/*.test.ts` — each state of each page against a fake `fetch`.
- `scripts/check-tokens.mjs` — fails when the site's colour tokens drift from the app's.

**Repo**
- Root `package.json` scripts `pay:dev`, `pay:build`; README "Parent pages" section; CLAUDE.md layout; specs index.

## Dependencies
- `apps/pay`: `vite`, `vitest`, `happy-dom` (dev), `qrcode-generator` (≈ 20 KB, no deps) for the QR code.
- No new mobile dependency.

## Risks & open questions
- **Tokens in the mock.** Existing mock data (persisted dev stores) has no tokens; the mock store's version bump
  resets it, as earlier specs did.
- **`claim_by_token` claims every open month.** A parent paying only one of two months would claim both; the tutor
  confirms or rejects per due (G09), so the record stays right. The page says which months it covers.
- **Opt-out before 104.** Until 104 sends anything automatically, opt-out only changes G10, G17 and G19; that's all a
  tutor can send today.
- **Cloudflare / DNS** need the owner's accounts: the site is verified on its `*.pages.dev` URL first; the custom domain
  is a README step for Vedant.
- **UPI intents from a browser** open the app chooser on Android; iOS needs the UPI app installed and may only offer
  some apps. The QR covers paying from another phone.
