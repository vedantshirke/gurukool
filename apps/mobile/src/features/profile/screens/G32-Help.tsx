import { CaretDown, CaretUp, EnvelopeSimple, WhatsappLogo } from 'phosphor-react-native';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Screen, SearchField, Text, TopBar } from '@/components/ui';
import { share } from '@/services/share';
import { showToast } from '@/stores/toast';
import { colors, radius, space } from '@/theme/tokens';

import { HELP_TOPICS, type HelpTopic } from '../lib/help';
import { SUPPORT_EMAIL, supportWhatsApp } from '../lib/support';

/** G32 — Help: searchable common questions (one open at a time) and a way to reach us. */
export function HelpScreen() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<HelpTopic | null>(null);
  const q = query.trim().toLowerCase();
  const topics = HELP_TOPICS.filter((k) => !q || `${t(`help.q.${k}`)} ${t(`help.a.${k}`)}`.toLowerCase().includes(q));
  const phone = supportWhatsApp();

  return (
    <Screen header={<TopBar title={t('help.title')} />}>
      <SearchField value={query} onChangeText={setQuery} placeholder={t('help.search')} clearLabel={t('common.cancel')} />
      <View style={styles.list}>
        <Text variant="overline" color="muted" accessibilityRole="header" style={styles.head}>
          {t('help.common')}
        </Text>
        {topics.length === 0 ? (
          <Text color="muted" style={styles.empty}>
            {t('help.noMatch')}
          </Text>
        ) : (
          topics.map((k) => {
            const expanded = open === k;
            return (
              <View key={k} style={styles.item}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(expanded ? null : k)} style={styles.q}>
                  <Text variant="bodyStrong" style={styles.flex}>
                    {t(`help.q.${k}`)}
                  </Text>
                  {expanded ? <CaretUp color={colors.muted} size={18} /> : <CaretDown color={colors.muted} size={18} />}
                </Pressable>
                {expanded ? (
                  <Text color="ink2" style={styles.a}>
                    {t(`help.a.${k}`)}
                  </Text>
                ) : null}
              </View>
            );
          })
        )}
      </View>
      <View style={styles.card}>
        <Text variant="title">{t('help.stuck')}</Text>
        {phone ? (
          <>
            <Text color="ink2">{t('help.stuckBody')}</Text>
            <Button
              kind="whatsapp"
              icon={<WhatsappLogo color={colors.onInk} size={20} />}
              label={t('help.chat')}
              onPress={() => void share.openWhatsApp(phone, t('help.chatText')).catch(() => showToast({ message: t('fees.reminders.whatsappMissing'), tone: 'danger' }))}
            />
          </>
        ) : (
          <>
            <Text color="ink2">{t('help.emailBody', { email: SUPPORT_EMAIL })}</Text>
            <Button kind="secondary" icon={<EnvelopeSimple color={colors.ink} size={20} />} label={t('help.email')} onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  head: { paddingHorizontal: space.lg, paddingTop: 14, paddingBottom: space.sm },
  empty: { paddingHorizontal: space.lg, paddingBottom: space.lg },
  item: { borderTopWidth: 1, borderTopColor: colors.line },
  q: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.lg, paddingVertical: space.sm },
  a: { paddingHorizontal: space.lg, paddingBottom: space.lg },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md },
});
