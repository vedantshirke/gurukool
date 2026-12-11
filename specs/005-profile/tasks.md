# 005 — Tasks

- [x] T-1 Shared: Tutor fields, renderMessage overrides, messageLocaleOf, template rules, manualReminderKind with
      settings (+tests); message builders and G10 use them — AC-005.3–.6
- [x] T-2 G27 Profile: identity, plan line, rows with values, log out with confirm, version; LocaleSync — AC-005.1, .2, .6
- [x] T-3 G28 Edit profile (+ receipt address on G12) — AC-005.3
- [x] T-4 G29 Reminder settings: switches, send time, optimistic save — AC-005.4
- [x] T-5 G30 Templates: list by language, editor with chips, live check, preview, save, reset — AC-005.5
- [x] T-6 G31 Language: app language + default message language — AC-005.6
- [x] T-7 G32 Help: search, accordion, support chat / email fallback; `.env.example` + README — AC-005.7
- [ ] T-8 Web pass at 360×800 (en/mr) and device check in Expo Go — AC-005.8 *(web pass done; device check open)*

## Notes
- T-1: templates, message language and receipt address live on `Tutor` (every message builder already receives the
  tutor). `reminderQueue` and `manualReminderKind` take the reminder settings: with the final reminder off (the
  default), 10+ days late now uses the follow-up wording — spec 002 updated, G10 tests adjusted.
- T-2: `LocaleSync` (in `providers/`, also in the test wrapper) applies `tutor.locale` to i18n. The version line
  shows only when the app config has a version (not in Jest). The paywall route is still the 006 stub.
- T-4: the due-day line names the due day most batches use. The send time has no 7 am–9 pm limit in the picker
  (TimeField has no min/max); the server clamps it in spec 104.
- T-5: `app/settings/templates.tsx` moved to `templates/index.tsx`, with the editor at `templates/[kind].tsx`
  (`?locale=`). Chips append the word at the end (cursor insertion is unreliable on Android). Saving the default
  text, or Reset, stores no override for that message.
- T-6: changing the app language also saves the current message language explicitly, so messages don't switch
  language as a side effect (an unset `messageLocale` used to follow the app language).
- T-7: support number from `EXPO_PUBLIC_SUPPORT_WHATSAPP` (root `.env.example` and README updated); unset or
  invalid → the email card (support@anveshlabs.com). Seven questions (two more than the design: "a parent says they
  paid" and "reminders don't open WhatsApp").
- T-8 web pass (11 Dec 2026, 360×800, en + mr): G27 → G28 → G29 → G30 (list, Fee due editor) → G31 → G32, after
  switching the app to Marathi on G31. Found and fixed: **`app/settings/help.tsx` was missing** (G32 opened
  "Unmatched Route"; the tests passed because the test router has its own map), and the debug jump for G32 pointed
  at `/help`. New guard test `test-utils/__tests__/routes.test.ts`: every test route and every debug-menu jump must
  resolve to a real route file. After switching the app to Marathi, messages stay in English (as designed) and the
  Language row reads "मराठी · मेसेज इंग्रजी मध्ये".
  Still to do in Expo Go on a phone: the time picker on G29, typing Devanagari in the template editor, the language
  surviving an app restart, Hindi, 1.3× font, TalkBack.
