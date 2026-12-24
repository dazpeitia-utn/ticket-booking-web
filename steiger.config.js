import fsd from '@feature-sliced/steiger-plugin';
import { defineConfig } from 'steiger';

export default defineConfig([
  ...fsd.configs.recommended,
  { ignores: ['**/*.test.{ts,tsx}'] },
  // A user action is a feature even if one page uses it. It keeps its rules apart from the page.
  {
    files: ['./src/features/*', './src/features/**'],
    rules: { 'fsd/insignificant-slice': 'off' },
  },
  // The rule does not see the features above, and one of them uses this slice too.
  { files: ['./src/entities/dead-letter/**'], rules: { 'fsd/insignificant-slice': 'off' } },
]);
