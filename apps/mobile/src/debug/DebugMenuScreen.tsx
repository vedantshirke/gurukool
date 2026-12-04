import { Link, type Href } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, space } from '@/theme/tokens';

import screens from './screens.json';

/**
 * G99 — debug menu (dev/QA builds only). For now: jump to any screen by ID. Spec 000 adds state controls
 * (advance the IST day, switch Free/Pro, seed overdue fees, empty account).
 */
export function DebugMenuScreen() {
  return (
    <Screen>
      <Text variant="display">Debug menu</Text>
      <Link href="/debug/gallery" style={styles.row}>
        <Text variant="bodyStrong">Component gallery</Text>
      </Link>
      {screens
        .filter((s) => !s.route.includes('['))
        .map((s) => (
          <Link key={s.id} href={s.route as Href} style={styles.row}>
            <Text variant="bodyStrong">
              {s.id} · {s.title}
            </Text>
          </Link>
        ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.lg },
});
