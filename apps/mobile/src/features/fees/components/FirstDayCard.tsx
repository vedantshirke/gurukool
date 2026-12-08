import { Check, Wallet } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

type Step = { label: string; state: 'done' | 'now' | 'todo' };

/** G15: three-step checklist and an empty block, shown on Home until the first student is added. */
export function FirstDayCard({ month, hasBatch, onAddStudents }: { month: string; hasBatch: boolean; onAddStudents: () => void }) {
  const { t } = useTranslation();
  const steps: Step[] = [
    { label: t('fees.home.firstDay.stepBatch'), state: hasBatch ? 'done' : 'now' },
    { label: t('fees.home.firstDay.stepStudents'), state: hasBatch ? 'now' : 'todo' },
    { label: t('fees.home.firstDay.stepRemind'), state: 'todo' },
  ];
  return (
    <>
      <View style={styles.card}>
        <Text variant="subtitle">{t('fees.home.firstDay.card', { month })}</Text>
        <Text variant="body" color="muted">
          {t('fees.home.firstDay.cardBody')}
        </Text>
        <View style={styles.steps}>
          {steps.map((s, i) => (
            <View key={s.label} style={styles.step} accessible accessibilityLabel={`${i + 1}. ${s.label}${s.state === 'done' ? ' ✓' : ''}`}>
              {s.state === 'done' ? (
                <View style={[styles.dot, styles.done]}>
                  <Check color={colors.onInk} size={14} weight="bold" />
                </View>
              ) : (
                <View style={[styles.dot, { borderColor: s.state === 'now' ? colors.accent : colors.line }]}>
                  <Text variant="label" color={s.state === 'now' ? 'accentText' : 'muted'}>
                    {i + 1}
                  </Text>
                </View>
              )}
              <Text variant={s.state === 'now' ? 'bodyStrong' : 'body'} color={s.state === 'now' ? 'ink' : 'muted'} style={s.state === 'done' ? styles.strike : undefined}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>
        <Button label={t('fees.home.firstDay.cta')} onPress={onAddStudents} />
      </View>
      <View style={styles.empty}>
        <View style={styles.emptyIcon}>
          <Wallet color={colors.muted} size={28} />
        </View>
        <Text variant="bodyStrong" style={styles.center}>
          {t('fees.home.firstDay.emptyTitle')}
        </Text>
        <Text variant="body" color="muted" style={styles.center}>
          {t('fees.home.firstDay.emptyBody')}
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.xl, gap: space.md },
  steps: { gap: space.md, paddingTop: space.xs },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  done: { backgroundColor: colors.success, borderWidth: 0 },
  strike: { textDecorationLine: 'line-through' },
  empty: { alignItems: 'center', gap: space.sm, padding: space.xxl },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
