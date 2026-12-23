import { defineConfig } from 'vitest/config';

import base from './vite.config';

// Stryker does not need projects: it only runs the unit tests.
export default defineConfig({
  resolve: { alias: base.resolve?.alias ?? {} },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['src/**/*.integration.test.{ts,tsx}'],
  },
});
