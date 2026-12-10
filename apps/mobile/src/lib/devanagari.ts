const DEVANAGARI = /[ऀ-ॿ]/;

/** True when the string has any Devanagari letter (Marathi, Hindi). */
export const hasDevanagari = (s: string) => DEVANAGARI.test(s);

/**
 * Android lays complex-script text (Devanagari) out with StaticLayout at exactly its measured width; after the
 * view is snapped to physical pixels the box can come out a fraction narrower, so the last word wraps onto a
 * line the measured height doesn't show ("सब देखें" draws as "सब"). A trailing thin space adds ~2 dp to the
 * measured width but hangs past the edge when lines break, which absorbs the rounding.
 * Device check on spec 002 (React Native 0.88, Expo Go and the dev build alike).
 */
export const padForAndroidLayout = (s: string) => (hasDevanagari(s) ? `${s} ` : s);
