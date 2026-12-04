import { Mukta_400Regular, Mukta_500Medium } from '@expo-google-fonts/mukta';
import { Ubuntu_400Regular, Ubuntu_500Medium, Ubuntu_700Bold, useFonts } from '@expo-google-fonts/ubuntu';

import { fonts } from './tokens';

/** Loads Ubuntu (Latin) and Mukta (Devanagari) under the family names used by `type` tokens. */
export function useAppFonts(): { loaded: boolean; error: Error | null } {
  const [loaded, error] = useFonts({
    [fonts.regular]: Ubuntu_400Regular,
    [fonts.medium]: Ubuntu_500Medium,
    [fonts.bold]: Ubuntu_700Bold,
    [fonts.deva]: Mukta_500Medium,
    [fonts.devaRegular]: Mukta_400Regular,
  });
  return { loaded, error };
}
