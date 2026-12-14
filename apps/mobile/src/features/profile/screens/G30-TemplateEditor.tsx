import { checkTemplate, DEFAULT_TEMPLATES, EditableTemplate, renderTemplate, sampleVars, TEMPLATE_MAX, templatePlaceholders, type Locale, type Tutor } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { WhatsAppBubble } from '@/features/shared/components/WhatsAppBubble';
import { useTutor } from '@/features/shared/hooks/useCore';
import { showToast } from '@/stores/toast';
import { colors, radius, space, type as typeTokens } from '@/theme/tokens';

import { useUpdateTutor } from '../hooks/useProfile';

const isLocale = (v: unknown): v is Locale => v === 'en' || v === 'mr' || v === 'hi';

/** G30 editor — one message in one language: live check, placeholder chips, preview, save, reset. */
export function TemplateEditorScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ kind: string; locale?: string }>();
  const tutor = useTutor();
  const kind = EditableTemplate.safeParse(params.kind);
  const header = <TopBar title={kind.success ? t(`settings.templates.kind.${kind.data}`) : t('settings.templates.title')} />;
  if (tutor.isPending || !tutor.data) {
    return (
      <Screen header={header}>
        <Skeleton height={300} />
      </Screen>
    );
  }
  if (!kind.success) {
    return (
      <Screen header={header}>
        <Text>{t('common.notFound')}</Text>
      </Screen>
    );
  }
  const locale = isLocale(params.locale) ? params.locale : tutor.data.locale;
  return <Editor key={`${kind.data}-${locale}`} kind={kind.data} locale={locale} tutor={tutor.data} header={header} />;
}

function Editor({ kind, locale, tutor, header }: { kind: EditableTemplate; locale: Locale; tutor: Tutor; header: React.ReactNode }) {
  const { t } = useTranslation();
  const save = useUpdateTutor();
  const fallback = DEFAULT_TEMPLATES[locale][kind];
  const saved = tutor.templates?.[locale]?.[kind];
  const [text, setText] = useState(saved ?? fallback);
  const check = checkTemplate(kind, text);
  const words = templatePlaceholders(kind);
  const changed = text !== (saved ?? fallback);
  const problems = [
    check.empty ? t('settings.templates.empty') : null,
    ...check.unknown.map((w) => t('settings.templates.unknown', { word: w })),
    check.missingLink ? t('settings.templates.needsLink') : null,
    check.tooLong ? t('settings.templates.tooLong', { max: TEMPLATE_MAX }) : null,
  ].filter((p): p is string => !!p);

  /** Writes this language's override; the default text itself is stored as "no override". */
  const write = (next: string | undefined, toast: string) => {
    const forLocale = { ...(tutor.templates?.[locale] ?? {}) };
    if (next === undefined || next === fallback) delete forLocale[kind];
    else forLocale[kind] = next;
    save.mutate(
      { templates: { ...(tutor.templates ?? {}), [locale]: forLocale } },
      {
        onSuccess: () => {
          router.back();
          showToast({ message: toast });
        },
        onError: () => showToast({ message: t('common.errorGeneric'), tone: 'danger' }),
      },
    );
  };

  return (
    <Screen
      header={header}
      footer={
        <View style={styles.footer}>
          <Button label={t('settings.templates.save')} disabled={!check.ok || !changed} loading={save.isPending} onPress={() => write(text, t('settings.templates.saved'))} />
          {saved && saved !== fallback ? (
            <Pressable accessibilityRole="button" onPress={() => write(undefined, t('settings.templates.resetDone'))} style={styles.textBtn}>
              <Text variant="bodyStrong" color="accentText">
                {t('settings.templates.reset')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      }>
      <Text variant="caption" color="muted">
        {`${t(`settings.language.name.${locale}`)} · ${t(`settings.templates.when.${kind}`)}`}
      </Text>
      <View style={styles.gap}>
        <Text variant="label" color="ink2">
          {t('settings.templates.field')}
        </Text>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          textAlignVertical="top"
          accessibilityLabel={t('settings.templates.field')}
          maxFontSizeMultiplier={1.3}
          style={[styles.input, problems.length ? styles.inputError : null]}
        />
        <Text variant="caption" color={check.tooLong ? 'danger' : 'muted'} style={styles.count}>
          {t('settings.templates.count', { n: text.length, max: TEMPLATE_MAX })}
        </Text>
        {problems.map((p) => (
          <Text key={p} variant="caption" color="danger" accessibilityLiveRegion="polite">
            {p}
          </Text>
        ))}
      </View>
      <View style={styles.gap}>
        <Text variant="caption" color="muted">
          {t('settings.templates.insert')}
        </Text>
        <View style={styles.chips}>
          {words.map((w) => (
            <Pressable
              key={w}
              accessibilityRole="button"
              accessibilityLabel={t('settings.templates.insertA11y', { word: `{${w}}` })}
              onPress={() => setText((cur) => `${cur}${cur.endsWith(' ') || cur.endsWith('\n') || !cur ? '' : ' '}{${w}}`)}
              hitSlop={6}
              style={styles.chip}>
              <Text variant="label">{`{${w}}`}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.gap}>
        <Text variant="overline" color="muted">
          {t('settings.templates.preview')}
        </Text>
        <WhatsAppBubble text={renderTemplate(text, sampleVars(locale, tutor.className))} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space.sm },
  footer: { gap: space.xs },
  textBtn: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  input: { ...typeTokens.body, minHeight: 150, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: space.lg, color: colors.ink },
  inputError: { borderColor: colors.danger },
  count: { textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
});
