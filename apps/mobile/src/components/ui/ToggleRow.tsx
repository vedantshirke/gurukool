import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { colors, space } from '@/theme/tokens';

import { Text } from './Text';

type Props = { title: string; sub?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean };

/** Figma "Toggle row": title + helper on the left, switch on the right. The whole row toggles. */
export function ToggleRow({ title, sub, value, onChange, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={sub ? `${title}. ${sub}` : title}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[styles.row, disabled && styles.disabled]}>
      <View style={styles.main}>
        <Text variant="bodyStrong">{title}</Text>
        {sub ? (
          <Text variant="caption" color="muted">
            {sub}
          </Text>
        ) : null}
      </View>
      {/* The row is the switch for TalkBack; hide the inner native Switch so it isn't read twice, unlabelled. */}
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch
          value={value}
          disabled={disabled}
          onValueChange={onChange}
          trackColor={{ true: colors.accent, false: colors.line }}
          thumbColor={colors.surface}
          ios_backgroundColor={colors.line}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 56, paddingVertical: space.md, paddingHorizontal: space.lg },
  main: { flex: 1, gap: 2 },
  disabled: { opacity: 0.5 },
});
