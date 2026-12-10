import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, radius, space, type as typeTokens } from '@/theme/tokens';

import { Text } from './Text';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  helper?: string;
  /** Shown instead of the helper, in red, with a red border. */
  error?: string;
  /** Text before the value, e.g. "+91" or "₹". */
  prefix?: string;
  icon?: React.ReactNode;
};

/** Text field: label above, 52-pt box, helper or error below. The label is the accessible name. */
export function Field({ label, helper, error, prefix, icon, editable = true, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  const border = error ? colors.danger : focused ? colors.ink : colors.line;
  return (
    <View style={styles.wrap}>
      <Text variant="label" color="ink2">
        {label}
      </Text>
      <View style={[styles.box, { borderColor: border, borderWidth: focused || error ? 2 : 1 }, !editable && styles.readOnly]}>
        {icon}
        {prefix ? (
          <Text variant="label" color="muted">
            {prefix}
          </Text>
        ) : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error ?? helper}
          editable={editable}
          placeholderTextColor={colors.placeholder}
          maxFontSizeMultiplier={1.3}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={styles.input}
          {...input}
        />
      </View>
      {error ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : helper ? (
        <Text variant="caption" color="muted">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2, alignSelf: 'stretch' },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    minHeight: 52,
    paddingHorizontal: space.md + 2,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
  readOnly: { backgroundColor: colors.paper },
  input: { flex: 1, minHeight: 48, ...typeTokens.body, fontSize: 16, color: colors.ink, paddingVertical: 0 },
});
