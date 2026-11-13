import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.js'],
    environment: 'node',
    // Calendar-day rules are local-time rules; pin a zone with daylight saving so tests are stable.
    env: { TZ: 'America/New_York' },
    // Vitest's default is one worker per core less one: 3 on a 4-core container. Agents often run
    // the suite two or three at a time on one machine; at 3 workers each, three runs at once timed
    // out a 5 s test, and at half the cores (2 here) they passed in the same total time. CI runs
    // the suite alone on its runner, so it keeps the default. Timings are in issue #88's pull request.
    ...(process.env.CI ? {} : { maxWorkers: '50%' }),
  },
});
