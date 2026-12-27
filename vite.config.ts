import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The flight's chunk (src/flight, Three.js) is about 620 kB, 165 kB gzipped: over Vite's 500 kB warning, and loaded
  // only with import() once a session is under way, never by the picker, hub or questions (docs/adr/0012).
  build: { chunkSizeWarningLimit: 700 },
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.{js,ts}'],
    environment: 'node',
    // Calendar-day rules are local-time rules; pin a zone with daylight saving so tests are stable.
    env: { TZ: 'America/New_York' },
    // Vitest's default is one worker per core less one: 3 on a 4-core container. Agents often run
    // the suite two or three at a time on one machine; at 3 workers each, three runs at once timed
    // out a 5 s test, and at half the cores (2 here) they passed in the same total time. CI runs
    // the suite alone on its runner, where the default would leave one of a private repository's two
    // cores idle, so it takes them all. Timings are in issue #88's pull request.
    maxWorkers: process.env.CI ? '100%' : '50%',
    // CI's runners differ in speed: on 2026-12-27 the suite took 125, 147 and 194 s on three of them, and tests that
    // take 3 to 4 s on the first passed the default 5 s on the last. A test that hangs still fails, a little later.
    testTimeout: process.env.CI ? 15_000 : 5_000,
    // Most of a heavy test's time was the garbage collector's, clearing the pages happy-dom draws: more room for
    // what is young, so a page is dropped before it is ever moved (a quarter less time in the heaviest files).
    execArgv: ['--max-semi-space-size=64'],
  },
});
