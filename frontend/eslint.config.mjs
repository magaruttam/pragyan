import tsParser from '@typescript-eslint/parser';

export default [
  { ignores: ['dist/**', '.angular/**', 'test-results/**', 'playwright-report/**'] },
  {
    files: ['**/*.{js,mjs,ts}'],
    rules: {
      'no-debugger': 'error',
      'no-dupe-else-if': 'error',
      'no-duplicate-case': 'error',
      'no-unreachable': 'error',
      'use-isnan': 'error',
    },
  },
  { files: ['**/*.ts'], languageOptions: { parser: tsParser } },
];
