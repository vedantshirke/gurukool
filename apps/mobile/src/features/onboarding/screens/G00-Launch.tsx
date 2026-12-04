import { Redirect } from 'expo-router';

/** G00 — launch router. Until auth exists (spec 001) it always starts onboarding; the debug menu can skip to Home. */
export function LaunchRouter() {
  return <Redirect href="/(onboarding)/welcome" />;
}
