import { MagnifyingGlass, X } from 'phosphor-react-native';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors, radius, space, type as typeTokens } from '@/theme/tokens';

/** Pill search box. The placeholder is the accessible name; a clear button appears with text. */
export function SearchField({ value, onChangeText, placeholder, clearLabel }: { value: string; onChangeText: (v: string) => void; placeholder: string; clearLabel: string }) {
  return (
    <View style={styles.box}>
      <MagnifyingGlass color={colors.muted} size={20} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        returnKeyType="search"
        maxFontSizeMultiplier={1.3}
        style={styles.input}
      />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel={clearLabel} onPress={() => onChangeText('')} style={styles.clear}>
          <X color={colors.muted} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2, minHeight: 48, paddingLeft: space.lg, paddingRight: space.xs, backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  input: { flex: 1, minHeight: 46, ...typeTokens.body, color: colors.ink, paddingVertical: 0 },
  clear: { width: 48, height: 48, marginVertical: -1, alignItems: 'center', justifyContent: 'center' }, // inside the 1 px border
});
