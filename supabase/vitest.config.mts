import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Each file boots its own PGlite instance (~1 s); keep files isolated.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
