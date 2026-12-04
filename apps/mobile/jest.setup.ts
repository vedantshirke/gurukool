/* Jest setup: native animation/gesture modules have no Node implementation, so they are mocked here. */
import 'react-native-gesture-handler/jestSetup';

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));

/**
 * Minimal Reanimated mock covering the APIs this app uses. (Reanimated 4's own mock initialises the native
 * CSS runtime, which throws under JSReanimated in Jest.) Animations resolve instantly to their target value.
 */
jest.mock('react-native-reanimated', () => {
  const RN = require('react-native');
  const identity = (v: unknown) => v;
  const sharedValue = (initial: unknown) => {
    const sv = { value: initial, get: () => sv.value, set: (v: unknown) => void (sv.value = v) };
    return sv;
  };
  const layoutAnim = { duration: () => layoutAnim, delay: () => layoutAnim, springify: () => layoutAnim };
  const Animated = {
    View: RN.View,
    Text: RN.Text,
    ScrollView: RN.ScrollView,
    Image: RN.Image,
    createAnimatedComponent: identity,
  };
  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    useSharedValue: (v: unknown) => sharedValue(v),
    useAnimatedStyle: (fn: () => unknown) => fn(),
    useDerivedValue: (fn: () => unknown) => sharedValue(fn()),
    withTiming: (v: unknown, _c?: unknown, cb?: (f: boolean) => void) => {
      cb?.(true);
      return v;
    },
    withSpring: identity,
    withDelay: (_d: number, v: unknown) => v,
    withRepeat: identity,
    withSequence: (...vs: unknown[]) => vs[vs.length - 1],
    cancelAnimation: () => undefined,
    runOnJS: (fn: (...a: unknown[]) => unknown) => fn,
    useEvent: () => () => undefined,
    useHandler: () => ({ context: {}, doDependenciesDiffer: false, useWeb: false }),
    isSharedValue: (v: unknown) => typeof v === 'object' && v !== null && 'value' in v,
    useReducedMotion: () => false,
    runOnUI: (fn: (...a: unknown[]) => unknown) => fn,
    Easing: { linear: identity, ease: identity, out: identity, in: identity, inOut: identity, bezier: () => identity },
    FadeIn: layoutAnim,
    FadeOut: layoutAnim,
    FadeInUp: layoutAnim,
    FadeOutUp: layoutAnim,
    FadeInDown: layoutAnim,
    FadeOutDown: layoutAnim,
    ZoomIn: layoutAnim,
    LinearTransition: layoutAnim,
  };
});

// Safe-area insets without a provider in component tests.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
