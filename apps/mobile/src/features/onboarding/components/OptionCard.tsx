import { CaretRight, type Icon } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { StatusChip, Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

type Props = { icon: Icon; title: string; sub: string; onPress: () => void; badge?: string; highlighted?: boolean; disabled?: boolean };

/** G07 option row: icon tile, title (+ optional badge), sub, chevron. The recommended one has an accent border. */
export function OptionCard({ icon: IconC, title, sub, onPress, badge, highlighted, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${title}, ${badge}. ${sub}` : `${title}. ${sub}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.card, highlighted && styles.highlight, pressed && { opacity: 0.85 }]}>
      <View style={[styles.icon, { backgroundColor: highlighted ? colors.accentSoft : colors.paper }]}>
        <IconC color={highlighted ? colors.accentText : colors.ink} size={22} />
      </View>
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <Text variant="subtitle">{title}</Text>
          {badge ? <StatusChip status="claimed" label={badge} /> : null}
        </View>
        <Text variant="label" color="muted">
          {sub}
        </Text>
      </View>
      <CaretRight color={colors.muted} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: space.lg, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: 'transparent' },
  highlight: { borderColor: colors.accent },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
});
