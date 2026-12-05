// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const HEX_COLOR = '/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/';

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*'],
  },
  {
    // CLAUDE.md rule 1: screens/components never touch adapters directly (AC-000.4).
    // Tests may seed a mock store directly; they still render screens through useRepositories().
    files: ['src/features/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}', 'src/app/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/repositories/mock', '**/repositories/mock/**', '**/repositories/supabase', '**/repositories/supabase/**'],
              message: 'Use useRepositories() — never import an adapter directly.',
            },
          ],
        },
      ],
    },
  },
  {
    // UI rule: tokens only — no raw hex colours outside theme/tokens.ts (AC-000.5).
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/theme/tokens.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `Literal[value=${HEX_COLOR}]`,
          message: 'Raw hex colour — use a token from src/theme/tokens.ts.',
        },
        {
          selector: `TemplateElement[value.raw=${HEX_COLOR}]`,
          message: 'Raw hex colour — use a token from src/theme/tokens.ts.',
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'Use clock.now() from services/clock (CLAUDE.md rule 7).',
        },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'Use clock.now() from services/clock (CLAUDE.md rule 7).' },
      ],
    },
  },
]);
