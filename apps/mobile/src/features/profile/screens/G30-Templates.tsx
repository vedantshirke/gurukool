import { DEFAULT_TEMPLATES, EDITABLE_TEMPLATES, messageLocaleOf, renderMessage, sampleVars, type EditableTemplate, type Locale } from '@gurukool/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Pills, Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { useTutor } from '@/features/shared/hooks/useCore';
import { colors, radius, space } from '@/theme/tokens';

const LOCALES: Locale[] = ['en', 'mr', 'hi'];

/** G30 — Message templates: the six editable messages in one language, as parents will read them. */
export function TemplatesScreen() {
  const { t } = useTranslation();
  const tutor = useTutor();
  const [picked, setPicked] = useState<Locale | null>(null);
  const header = <TopBar title={t('settings.templates.title')} />;
  if (tutor.isPending || !tutor.data) {
    return (
      <Screen header={header}>
        <Skeleton height={400} />
      </Screen>
    );
  }
  const me = tutor.data;
  const locale = picked ?? messageLocaleOf(me);
  const sample = sampleVars(locale, me.className);

  return (
    <Screen header={header}>
      <Text color="ink2">{t('settings.templates.intro')}</Text>
      <View style={styles.gap}>
        <Text variant="label" color="ink2">
          {t('settings.templates.languageFor')}
        </Text>
        <Pills options={LOCALES.map((l) => ({ value: l, label: t(`settings.language.name.${l}`) }))} selected={[locale]} onChange={([v]) => v && setPicked(v as Locale)} />
      </View>
      {EDITABLE_TEMPLATES.map((kind) => (
        <TemplateCard
          key={kind}
          kind={kind}
          title={t(`settings.templates.kind.${kind}`)}
          when={t(`settings.templates.when.${kind}`)}
          text={renderMessage(kind, locale, sample, me.templates)}
          edited={!!me.templates?.[locale]?.[kind] && me.templates[locale]![kind] !== DEFAULT_TEMPLATES[locale][kind]}
          editedLabel={t('settings.templates.edited')}
          onPress={() => router.push({ pathname: '/settings/templates/[kind]', params: { kind, locale } })}
        />
      ))}
    </Screen>
  );
}

function TemplateCard({ title, when, text, edited, editedLabel, onPress }: { kind: EditableTemplate; title: string; when: string; text: string; edited: boolean; editedLabel: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}${edited ? `, ${editedLabel}` : ''}. ${when}`} onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <Text variant="bodyStrong" style={styles.flex}>
          {title}
        </Text>
        {edited ? (
          <View style={styles.chip}>
            <Text variant="label" color="accentText">
              {editedLabel}
            </Text>
          </View>
        ) : null}
      </View>
      <Text variant="body" color="ink2" numberOfLines={3}>
        {text}
      </Text>
      <Text variant="caption" color="muted">
        {when}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: space.sm },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  chip: { backgroundColor: colors.accentSoft, borderRadius: radius.pill, paddingHorizontal: space.sm + 2, paddingVertical: 2 },
});
