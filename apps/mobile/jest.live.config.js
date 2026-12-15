/**
 * Live adapter tests against a real Supabase stack (CI job "supabase"; README → Backend). Plain Node environment:
 * jest-expo's environment swaps `fetch` for Expo's native fetch, which has no implementation under Jest.
 */
const stubs = '<rootDir>/test/live-stubs.js';

module.exports = {
  testEnvironment: 'node',
  globals: { __DEV__: true },
  testMatch: ['<rootDir>/src/**/*.live.test.ts'],
  transform: { '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }] },
  transformIgnorePatterns: ['node_modules/(?!(@gurukool/.*|expo/virtual/))'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^react-native$': stubs,
    '^expo-sqlite/localStorage/install$': stubs,
  },
};
