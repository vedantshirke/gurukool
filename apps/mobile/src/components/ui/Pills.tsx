import { Check } from 'phosphor-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, space } from '@/theme/tokens';

import { Text } from './Text';

export type PillOption<V extends string = string> = { value: V; label: string };

type Props<V extends string> = {
  options: PillOption<V>[];
  selected: V[];
  onChange: (selected: V[]) => void;
  /** Many can be on at once (batches, weekdays); otherwise behaves like radio buttons. */
  multi?: boolean;
};

/** Wrapping row of 36-pt pills with a 48-pt touch area. Selected = ink fill; multi-select shows a tick. */
export function Pills<V extends string>({ options, selected, onChange, multi }: Props<V>) {
  const toggle = (v: V) => {
    if (!multi) return onChange([v]);
    onChange(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v]);
  };
  return (
    <View style={styles.wrap} accessibilityRole={multi ? undefined : 'radiogroup'}>
      {options.map((o) => {
        const on = selected.includes(o.value);
        return (
          <Pressable
            key={o.value}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityLabel={o.label}
            accessibilityState={{ checked: on }}
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={() => toggle(o.value)}
            style={[styles.pill, on ? styles.on : styles.off]}>
            {on && multi ? <Check color={colors.onInk} size={14} weight="bold" /> : null}
            <Text variant="label" color={on ? 'onInk' : 'ink2'}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pill: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: 36, paddingHorizontal: space.md + 2, borderRadius: radius.pill },
  on: { backgroundColor: colors.ink },
  off: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
});
