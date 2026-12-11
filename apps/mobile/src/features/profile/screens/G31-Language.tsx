import { messageLocaleOf, type Locale } from '@gurukool/shared';
import { Check } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Screen, Skeleton, Text, TopBar } from '@/components/ui';
import { useTutor } from '@/features/shared/hooks/useCore';
import i18n from '@/i18n';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { useUpdateTutor } from '../hooks/useProfile';

const LOCALES: Locale[] = ['en', 'mr', 'hi'];

/** G31 — Language: the app's language (saved on the account) and the default language of messages to parents. */
export function LanguageScreen() {
  const { t } = useTranslation();
  const tutor = useTutor();
  const save = useUpdateTutor();
  const header = <TopBar title={t('settings.language.title')} />;
  if (tutor.isPending || !tutor.data) {
    return (
      <Screen header={header}>
        <Skeleton height={300} />
      </Screen>
    );
  }
  const me = tutor.data;
  const failed = () => showToast({ message: t('common.errorGeneric'), tone: 'danger' });

  const setApp = (l: Locale) => {
    if (l === me.locale) return;
    // Keep the message language as it was: it used to follow the app language when unset.
    save.mutate(
      { locale: l, messageLocale: messageLocaleOf(me) },
      { onSuccess: () => void i18n.changeLanguage(l).then(() => showToast({ message: i18n.t('settings.language.saved') })), onError: failed },
    );
  };
  const setMessages = (l: Locale) => {
    if (l === messageLocaleOf(me)) return;
    save.mutate({ messageLocale: l }, { onSuccess: () => showToast({ message: t('settings.language.saved') }), onError: failed });
  };

  return (
    <Screen header={header}>
      <Group title={t('settings.language.app')} value={me.locale} onPick={setApp} />
      <Group title={t('settings.language.messages')} label={t('settings.language.messagesLabel')} value={messageLocaleOf(me)} onPick={setMessages} />
      <Text variant="caption" color="muted">
        {t('settings.language.messagesNote')}
      </Text>
    </Screen>
  );
}

function Group({ title, label, value, onPick }: { title: string; label?: string; value: Locale; onPick: (l: Locale) => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.group}>
      <Text variant="overline" color="muted" accessibilityRole="header">
        {title}
      </Text>
      {label ? <Text variant="label" color="ink2">{label}</Text> : null}
      <View style={styles.card} accessibilityRole="radiogroup">
        {LOCALES.map((l, i) => {
          const on = l === value;
          return (
            <Pressable
              key={l}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${t(`settings.language.name.${l}`)}, ${t(`settings.language.sub.${l}`)}`}
              onPress={() => onPick(l)}
              style={[styles.row, i > 0 && styles.border]}>
              <View style={styles.flex}>
                <Text variant="bodyStrong">{t(`settings.language.name.${l}`)}</Text>
                <Text variant="caption" color="muted">
                  {t(`settings.language.sub.${l}`)}
                </Text>
              </View>
              {on ? <Check color={colors.accent} size={22} weight="bold" /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: space.sm },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingHorizontal: space.lg, paddingVertical: space.sm },
  border: { borderTopWidth: 1, borderTopColor: colors.line },
});
