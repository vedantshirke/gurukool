import { Check } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

type Props = { name: string; sub: string; state: 'sent' | 'next' | 'waiting'; labels: { sent: string; next: string; waiting: string }; a11y: string };

/** G10 queue row: who, parent · amount, and whether it's sent / next / waiting. */
export function QueueRow({ name, sub, state, labels, a11y }: Props) {
  return (
    <View style={[styles.row, state === 'next' && styles.next]} accessible accessibilityLabel={a11y}>
      <View style={styles.text}>
        <Text variant="bodyStrong">{name}</Text>
        <Text variant="caption" color="muted">
          {sub}
        </Text>
      </View>
      {state === 'sent' ? (
        <View style={styles.sent}>
          <Check color={colors.success} size={16} weight="bold" />
          <Text variant="label" color="success">
            {labels.sent}
          </Text>
        </View>
      ) : (
        <Text variant="label" color={state === 'next' ? 'accentText' : 'muted'}>
          {state === 'next' ? labels.next : labels.waiting}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.md, paddingHorizontal: space.lg, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: 'transparent' },
  next: { borderColor: colors.accent },
  text: { flex: 1, gap: 2 },
  sent: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
