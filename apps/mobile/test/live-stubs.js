/**
 * Native-module stubs for the live Supabase tests (jest.live.config.js). Those run in plain Node, where Expo's
 * runtime doesn't replace `fetch`, so supabase-js talks to the real stack.
 */
module.exports = {
  AppState: { addEventListener: () => ({ remove: () => undefined }) },
  Platform: { OS: 'test', select: (o) => o.default },
};
