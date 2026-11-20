import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

// Pages built besides the app. Throwaway prototypes (issue 122) each have a page of their own, opened by its
// address and never linked from the hub; a branch preview serves each at /src/prototypes/<name>/.
const pages = {
  main: resolve(import.meta.dirname, 'index.html'),
  balance: resolve(import.meta.dirname, 'src/prototypes/balance/index.html'),
  'same-number': resolve(import.meta.dirname, 'src/prototypes/same-number/index.html'),
};

export default defineConfig({
  // The flight's chunk (src/flight, Three.js) is about 620 kB, 165 kB gzipped: over Vite's 500 kB warning, and loaded
  // only with import() once a session is under way, never by the picker, hub or questions (docs/adr/0012).
  build: { chunkSizeWarningLimit: 700, rolldownOptions: { input: pages } },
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
