import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.js'],
    environment: 'node',
    // Calendar-day rules are local-time rules; pin a zone with daylight saving so tests are stable.
    env: { TZ: 'America/New_York' },
  },
});
