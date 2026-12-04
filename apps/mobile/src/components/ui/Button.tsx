import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, space, type ColorToken } from '@/theme/tokens';

import { Text } from './Text';

type Kind = 'primary' | 'secondary' | 'ghost' | 'whatsapp' | 'accent';

const KIND: Record<Kind, { bg: ColorToken | null; fg: ColorToken; border?: ColorToken }> = {
  primary: { bg: 'ink', fg: 'onInk' },
  secondary: { bg: 'surface', fg: 'ink', border: 'line' },
  ghost: { bg: null, fg: 'accentText' },
  whatsapp: { bg: 'whatsapp', fg: 'onInk' },
  accent: { bg: 'accent', fg: 'onInk' },
};

type Props = {
  label: string;
  onPress?: () => void;
  kind?: Kind;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
};

/** Figma "Button": pill, height 48, full width by default. */
export function Button({ label, onPress, kind = 'primary', icon, disabled, loading }: Props) {
  const k = KIND[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: k.bg ? colors[k.bg] : 'transparent', opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        k.border && { borderWidth: 1, borderColor: colors[k.border] },
      ]}>
      {loading ? (
        <ActivityIndicator color={colors[k.fg]} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text variant="bodyStrong" color={k.fg}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, borderRadius: radius.pill, paddingHorizontal: space.xl, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
