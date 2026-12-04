import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { colors } from '@/theme/tokens';

import { useLaunchRoute } from '../hooks/useOnboarding';

/** G00 — launch router: signed out → G01, onboarding unfinished → that step, onboarded → Home (spec 001 → Flow). */
export function LaunchRouter() {
  const route = useLaunchRoute();
  if (!route) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return <Redirect href={route} />;
}
