/**
 * For heavy tests: tests that draw and query many pages in happy-dom (docs/agents/testing.md). Not used by the app.
 */

/**
 * Lets the current task end. happy-dom keeps each query's result behind a WeakRef, and a WeakRef keeps what it
 * holds alive until the task that made it ends: a test that draws and searches thousands of pages in one task
 * keeps every one of them. A heavy test awaits this in its loop, so the pages drawn before it can be let go.
 */
export const nextTask = (): Promise<void> => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** A heavy test's time limit: thousands of pages drawn, seconds alone, more under a loaded full run. */
export const HEAVY_MS = 60_000;
