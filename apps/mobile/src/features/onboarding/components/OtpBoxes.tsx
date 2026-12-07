import type { ComponentRef, RefObject } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, radius, space } from '@/theme/tokens';

export type TextInputRef = ComponentRef<typeof TextInput>;

type Props = { inputRef: RefObject<TextInputRef | null>; value: string; onChange: (v: string) => void; label: string; length?: number; disabled?: boolean; error?: boolean };

/**
 * Six code boxes over one real TextInput, so SMS autofill (oneTimeCode / sms-otp) and paste work. Tapping any
 * box focuses the input. The input is transparent and covers the boxes.
 */
export function OtpBoxes({ inputRef, value, onChange, label, length = 6, disabled, error }: Props) {
  const active = Math.min(value.length, length - 1);
  return (
    <Pressable onPress={() => inputRef.current?.focus()} style={styles.row} accessible={false}>
      {Array.from({ length }, (_, i) => {
        const on = i === active && !disabled;
        return (
          <View
            key={i}
            style={[styles.box, { borderColor: error ? colors.danger : on ? colors.ink : colors.line, borderWidth: on || error ? 2 : 1 }]}>
            <Text variant="title" style={styles.digit}>
              {value[i] ?? ''}
            </Text>
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, length))}
        editable={!disabled}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        autoFocus
        caretHidden
        accessibilityLabel={label}
        style={styles.input}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, alignSelf: 'stretch' },
  // 48 pt each, shrinking only when six don't fit (320 pt = 360 screen − 2 × 20 margin). `flex: 1` + maxWidth
  // collapsed the boxes to their borders on native Android, so grow from a fixed basis instead.
  box: { width: 48, flexShrink: 1, minWidth: 0, height: 56, borderRadius: radius.md, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'] },
  input: { ...StyleSheet.absoluteFill, opacity: 0.02, color: 'transparent' },
});
