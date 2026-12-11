# 005 — Plan

## Files
```
packages/shared/src/contracts/index.ts       Tutor.messageLocale, receiptAddress, templates; EditableTemplate
packages/shared/src/rules/messages.ts        renderMessage overrides, messageLocaleOf, EDITABLE_TEMPLATES,
                                             templatePlaceholders, checkTemplate, SAMPLE_VARS (+tests)
packages/shared/src/rules/reminders.ts       manualReminderKind(due, today, settings)
apps/mobile/src/
  features/{fees,students,attendance,calendar}/lib/message.ts   pass messageLocaleOf + tutor.templates
  features/fees/hooks/useReminders.ts, useFees.ts               read reminder settings for the 10+ day wording
  features/fees/screens/G12-Receipt.tsx                         receipt address
  providers/RootLayout.tsx (or a LocaleSync component)          apply tutor.locale to i18n when it loads
  features/profile/
    hooks/useProfile.ts          useUpdateTutor, useReminderSettings / useSetReminderSettings, useSignOut
    components/SettingsRow.tsx   icon, title, value line, chevron (48+ pt)
    lib/help.ts                  FAQ keys (copy in locales)
    lib/support.ts               support WhatsApp / email from EXPO_PUBLIC_SUPPORT_WHATSAPP
    screens/G27-Profile.tsx, G28-EditProfile.tsx, G29-ReminderSettings.tsx, G30-Templates.tsx,
            G30-TemplateEditor.tsx, G31-Language.tsx, G32-Help.tsx
    __tests__/profile.test.tsx, edit.test.tsx, reminders.test.tsx, templates.test.tsx, language.test.tsx, help.test.tsx
  app/settings/templates/index.tsx + [kind].tsx (templates.tsx moves into a folder)
.env.example, README.md                       EXPO_PUBLIC_SUPPORT_WHATSAPP
```

## Dependencies
None new (`expo-constants` for the version line is already installed).

## Notes
- Query keys: tutor (`qk.tutor`), `['settings', 'reminders']`. `useUpdateTutor` updates the tutor cache from the
  result so every screen (messages, receipts, pay links) sees the change immediately.
- Sign out: `auth.signOut()`, `queryClient.clear()`, `router.replace('/')` (G00 routes to G01).
- Language sync: a small `LocaleSync` inside the providers watches `useTutor()` and calls `i18n.changeLanguage`
  when `tutor.locale` differs. G31 updates the tutor first, then changes i18n (so the sync doesn't flip it back).
- Template editor state is local; the field inserts chips at the end (React Native's selection API is unreliable
  on Android for inserting at the cursor).
- Optimistic reminder switches: `setQueryData` before the mutation, roll back `onError`.

## Risks
- Tutors writing very long or promotional templates: 600-character cap; the intro asks to keep to fees and classes.
  WhatsApp Cloud API utility templates (spec 104) will need approved fixed text for Pro auto-sends — custom
  templates then apply to free manual sends only. Noted for 104.
- i18n language switch re-renders the whole tree: fine (settings screens are light).
