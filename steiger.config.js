import fsd from '@feature-sliced/steiger-plugin';
import { defineConfig } from 'steiger';

export default defineConfig([
  ...fsd.configs.recommended,
  { ignores: ['**/*.test.{ts,tsx}'] },
  // Only one page uses the order entity until slice 2. Turn this rule on again then.
  { rules: { 'fsd/insignificant-slice': 'off' } },
]);
