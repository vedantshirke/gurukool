import { CaretDown } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, space } from '@/theme/tokens';

import { Text } from './Text';

type Props = {
  label: string;
  value: string;
  onPress: () => void;
  icon?: React.ReactNode;
  helper?: string;
  /** Red border + message. A blank string (' ') marks the field invalid when the message is shown elsewhere. */
  error?: string;
};

/** Looks like a Field but opens a picker (time, date, list). The label + value are read as one button. */
export function SelectField({ label, value, onPress, icon, helper, error }: Props) {
  const message = error?.trim();
  return (
    <View style={styles.wrap}>
      <Text variant="label" color="ink2">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value}`}
        accessibilityHint={message || helper}
        onPress={onPress}
        style={({ pressed }) => [styles.box, error ? styles.boxError : null, pressed && { backgroundColor: colors.paper }]}>
        {icon}
        <Text variant="body" style={styles.value} numberOfLines={1}>
          {value}
        </Text>
        <CaretDown color={colors.muted} size={18} />
      </Pressable>
      {message ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : helper && !error ? (
        <Text variant="caption" color="muted">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2, flex: 1, minWidth: 140 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: 52,
    paddingHorizontal: space.md + 2,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
  },
  boxError: { borderColor: colors.danger, borderWidth: 2 },
  value: { flex: 1, fontSize: 16 },
});
