# 102 — Parent pay pages
Status: Draft · Screens: P01 pay, P02 payment noted, P03 receipt (web) · app: G10, G12, G14, G19 changes · Depends on: 101

## Goal
Give parents the pages behind the links in Gurukool's WhatsApp messages, with nothing to install: see what's owed,
pay the tutor's UPI ID straight from their UPI app (or scan a QR from another phone), tap "I've paid" so the tutor can
confirm it, and open the receipt. Parents can also stop messages and ask for their data to be deleted. The pages live
on `pay.anveshlabs.com` (Cloudflare Pages), a static site in `apps/pay` that talks to Supabase only through a few
narrow database functions. Gurukool never holds money: the UPI request goes to the tutor's own UPI ID.

## Out of scope
- Sending messages (104). Here only the links they carry change.
- Payment gateways or checking that money actually arrived. The tutor confirms a claim (G09), as today.
- Push notifications to the tutor's phone (106): claims, opt-outs and deletion requests appear on G14.
- A real PDF. "Download PDF" is the browser's print-to-PDF with a print stylesheet.
- Custom domains per tutor, or tutor branding beyond the class name and initials.

## User stories
- As a parent, I tap the link in the tutor's WhatsApp message and see my child's fee, the tutor's name and UPI ID, so I
  know who I'm paying.
- As a parent, I pay with one tap in GPay / PhonePe / Paytm / BHIM, or scan a QR code from another phone.
- As a parent, after paying I tap "I've paid" (and may add the last 4 digits of the UPI reference), so the tutor stops
  reminding me.
- As a parent, I open my receipt from the tutor's message and can save it as a PDF.
- As a parent, I can stop the tutor's Gurukool messages, or ask for my child's data to be deleted.
- As a tutor, I see claims, opt-outs and deletion requests on G14 and on the student's page, and Gurukool never
  messages a parent who opted out.

## Links

| Link | Opens | Token |
|---|---|---|
| `https://pay.anveshlabs.com/f/<payToken>` | P01 for one **student**: every open due (`due`, `partial`, `claimed`) up to the current IST month, totalled | `students.pay_token` |
| `https://pay.anveshlabs.com/r/<receiptToken>` | P03 for one payment | `payments.receipt_token` |

- Tokens are 12 random characters from `[A-Za-z0-9]` (~71 bits), made by the database. Unguessable; never a receipt
  number or a database id. One stable pay link per student means every reminder (single month or several) carries the
  same short link, and the page always shows the current amount.
- `payLink(token)` and `receiptLink(token)` in `packages/shared/src/rules/links.ts` replace the id-based ones. The app
  reads the tokens from `Student.payToken` and `Payment.receiptToken` (new, required contract fields; the mock and
  the seed generate them too).
- A token that doesn't exist, or whose tutor deleted their account, shows the **Not found** state. The pages send
  `Referrer-Policy: no-referrer` and `X-Robots-Tag: noindex`.

## Pages

All three: 360–430 px phone layout from the design canvas (P01–P03), Gurukool tokens' colours, Ubuntu + Mukta,
the tutor's class name and initials at the top, and a footer with **Stop messages · Delete my data** and, for a
free-plan tutor, **Made with Gurukool** (Pro: hidden, "unbranded receipts"). Language: the student's
`parentLocale`, else the tutor's message language, else English; a small **English · मराठी · हिंदी** switch in the
footer changes it for this visit. Amounts with `formatRupees`, dates in the page's language, IST.

**P01 — Pay** (`/f/<token>`)

| State | Shows |
|---|---|
| Loading | skeleton of the fee card |
| Open dues | "Tuition fee", student name · month(s) ("November 2026" or "October–November 2026"), the total still due, "Pay to <tutor name> · <UPI ID>"; **Pay ₹X with UPI app** (`upiIntent`, note "<student> <month(s)>"); "Opens GPay, PhonePe, Paytm or BHIM"; QR of the same UPI request ("or scan from another phone"); card **Already paid? — Let <tutor> know so she can confirm. [I've paid]** |
| Some claimed | claimed months show "You told <tutor> you paid · waiting for her to confirm"; the total and button cover only unclaimed money; all claimed → no pay button, just that line |
| Nothing due | "All paid — thank you!" and, when there is one, a link to the latest receipt |
| Tutor has no UPI ID | no pay button or QR: "Ask <tutor> how to pay"; "I've paid" stays |
| Not found | "This link isn't valid any more. Ask your tutor for a new one." |
| Offline / error | "Couldn't load. Check your connection." + Try again |

**P02 — Payment noted** (after **I've paid**): claims every open, unclaimed due on the page at once; "Thank you!
We've told <tutor>." "Once she confirms the ₹X, you'll get a receipt on WhatsApp."; optional field **UPI reference,
last 4 digits** (exactly 4 digits) + **Send** → "Sent." A second "I've paid" on the same dues changes nothing (101's
`claim_due` rule). Sending digits when the claim already has some leaves the first ones.

**P03 — Receipt** (`/r/<token>`): class name, town, **Paid** chip; receipt number; student, batch, month, paid on +
method, reference ••••1234 (when known), amount received; **Download PDF** (print stylesheet: the receipt card only, A4
or phone width); footer. A receipt for a payment that was part of a larger due still shows "Paid" for that payment.

**Stop messages** (footer): a confirm step — "Stop messages from <class>? You won't get fee reminders, holiday or
class updates from Gurukool for <student>." **Stop** → "Done. <tutor> can still contact you directly." with **Turn
messages back on**. Sets `students.parent_opted_out_at`; turning back on clears it. Each change adds a notification
for the tutor.

**Delete my data** (footer): a confirm step explaining that <tutor> will be asked to delete <student>'s details and fee
records from Gurukool. **Send request** → "Request sent to <tutor>." Sets `students.deletion_requested_at` (once) and
adds a notification. The tutor deletes from G19 (below).

## Database (`supabase/migrations/`)

- `students`: `pay_token text not null unique` (default: new token), `parent_opted_out_at timestamptz`,
  `deletion_requested_at timestamptz`. Existing rows get tokens. The app may not write these columns.
- `payments`: `receipt_token text not null unique` (default: new token).
- `notifications`: `kind` adds `opt_out`, `opt_in`, `deletion_request`; new `student_id` (composite FK with
  `tutor_id`); `due_id` is required only for `claim` and `payment`, `student_id` for the new kinds.
- `public.new_token()`: 12 characters of `[A-Za-z0-9]` from `gen_random_uuid()` bytes (no extension needed).

Functions for the pages — `security definer`, granted to **`anon`** (and `authenticated`), each takes a token and
returns only what its page shows (no phone numbers, no ids other than due ids for claiming):

| Function | Returns / does |
|---|---|
| `pay_page(token)` | `{ class, tutorName, town, upiVpa, branded, locale, student, optedOut, dues: [{id, period, amount, paid, status}], latestReceiptToken }` or null |
| `claim_by_token(token, utr_last4)` | claims the student's open, unclaimed dues up to the current IST month (101's claim rules); returns the page again |
| `add_claim_reference(token, utr_last4)` | sets `claim_utr_last4` on that student's claimed dues that have none |
| `receipt_page(token)` | `{ class, town, branded, locale, receiptNo, student, batch, period, receivedOn, method, utrLast4, amount }` or null |
| `set_messages(token, on boolean)` | sets / clears `parent_opted_out_at`; notification `opt_out` / `opt_in` when it changes |
| `request_deletion(token)` | sets `deletion_requested_at` if unset; notification `deletion_request` the first time |

For the tutor (`authenticated`, own students only): `delete_student(student_id)` removes the student with their
dues, payments and notifications (the parent's deletion request; nothing else in the app deletes a student).

Abuse: tokens can't be guessed; each function does one indexed lookup; requests from the page are limited by
Supabase's API limits. No function lists, searches or accepts anything but a token.

## App changes (`apps/mobile`)
- Contracts: `Student.payToken`, `Student.parentOptedOutAt?`, `Student.deletionRequestedAt?`,
  `Payment.receiptToken`, `AppNotification.kind` adds `opt_out | opt_in | deletion_request` with `studentId`
  (`dueId` optional). Mock adapters and the designed seed generate tokens.
- Messages: fee reminders, welcome messages and receipts use `payLink(student.payToken)` /
  `receiptLink(payment.receiptToken)`.
- **Opted out:** G10 lists the parent with a "Stopped messages" chip and no send button; the reminder count on G08 /
  G10 doesn't count them; G19 shows "Parent stopped Gurukool messages on <date>"; welcome messages (G17) aren't
  offered. (Spec 104 will skip them for automatic sends.)
- **Deletion requested:** G19 shows a banner "<parent> asked to delete <student>'s data" with **Delete student** →
  confirm → `students.delete(id)` (new repository method, mock and Supabase) → back to G16.
- G14: rows for the new kinds ("<parent> stopped messages", "…turned messages back on", "…asked to delete
  <student>'s data"), opening G19.

## Environment and deployment
- `apps/pay`: Vite + TypeScript, no UI framework; reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` at
  build time (publishable key only). Calls the functions with `fetch` to `/rest/v1/rpc/…`.
- Cloudflare Pages project `gurukool-pay` connected to the GitHub repo: build `npm run build -w @gurukool/pay`,
  output `apps/pay/dist`, `_redirects` (`/f/*` and `/r/*` → the app) and `_headers` (no-referrer, noindex, CSP).
  Custom domain `pay.anveshlabs.com`. Preview deployments for PRs.
- Until DNS is set, links in messages still say `pay.anveshlabs.com`; the Pages `*.pages.dev` URL is for testing.

## Acceptance criteria
- AC-102.1 Every student and payment has a unique 12-character token; the app's links use them, and no link carries an
  id or receipt number.
- AC-102.2 `pay_page` returns the student's open dues up to the current IST month with the tutor's class, name, town,
  UPI ID and branding, and nothing for an unknown token; it never returns phone numbers. `anon` can call only the six
  page functions, and none of them reaches another student's data.
- AC-102.3 P01 shows the right state for: open dues (one month and several), some claimed, all claimed, nothing due,
  no UPI ID, unknown token, network error.
- AC-102.4 The pay button and QR carry the UPI request for the unclaimed total to the tutor's UPI ID (`upiIntent`), and
  a UPI app on an Android phone opens with the amount filled in.
- AC-102.5 "I've paid" claims every open unclaimed due on the page, shows P02, and the claims appear on the tutor's
  Home and G14; a second tap changes nothing; the 4-digit reference is saved once.
- AC-102.6 P03 shows the receipt for its token (and "Not found" otherwise); Download PDF prints only the receipt.
- AC-102.7 Stop messages / turn back on set and clear the opt-out and notify the tutor; G10 never offers a send for an
  opted-out parent, and G19 shows it.
- AC-102.8 Delete my data notifies the tutor once; G19's Delete student removes the student, dues, payments and
  notifications, and the parent's links then show "Not found".
- AC-102.9 Pages work in en / mr / hi (parent's language by default; the switch works), at 360 px, with font scale
  1.3×, keyboard and screen reader (TalkBack): real buttons and labels, 4.5:1 contrast.
- AC-102.10 Pro tutors' pages and receipts show no "Made with Gurukool".
- AC-102.11 The site is live on Cloudflare Pages (preview per PR), with the no-referrer / noindex headers.
- AC-102.12 Mock mode, its tests and Expo Go are unchanged apart from the new link format and the opt-out / deletion
  UI, which also work on mock data (debug menu: "Parent stops messages", "Parent asks to delete").
