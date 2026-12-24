/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  // pnpm keeps packages apart, so Stryker cannot find its plugins alone.
  plugins: ['@stryker-mutator/vitest-runner'],
  testRunner: 'vitest',
  // Only unit tests: integration tests are slower and cover the same logic from further away.
  vitest: { configFile: 'vitest.mutation.config.ts' },
  // Pure logic where a silent mistake would show wrong data or repeat a request.
  mutate: [
    'src/shared/api/errors.ts',
    'src/shared/api/sse.ts',
    'src/shared/lib/backoff.ts',
    'src/entities/order/model/merge-order.ts',
    'src/entities/order/model/follow-order.ts',
    'src/entities/seat/model/seats.ts',
    'src/entities/seat/model/move-focus.ts',
    'src/entities/session/model/access.ts',
    'src/features/book-seat/model/attempts.ts',
    'src/features/book-seat/model/submit-booking.ts',
    'src/features/create-event/model/event-form.ts',
    'src/features/run-experiment/model/guests.ts',
    'src/features/run-experiment/model/plan.ts',
    'src/features/run-experiment/model/judge.ts',
  ],
  coverageAnalysis: 'perTest',
  concurrency: 4,
  // Later local runs repeat only what changed. CI starts from scratch.
  incremental: true,
  incrementalFile: 'reports/mutation/incremental.json',
  reporters: ['clear-text', 'progress', 'html', 'json'],
  htmlReporter: { fileName: 'reports/mutation/index.html' },
  jsonReporter: { fileName: 'reports/mutation/mutation.json' },
  thresholds: { high: 95, low: 90, break: 90 },
};
