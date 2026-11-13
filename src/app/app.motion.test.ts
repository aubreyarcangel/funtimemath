// @vitest-environment happy-dom
// With no reducedMotion given (as src/main.ts gives none), the app reads the device's prefers-reduced-motion
// setting itself, each time it presents something, so the stylesheet and the app's waits agree; and a
// browser with no matchMedia at all is played with full motion, not a crash.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage } from '../engine';
import { createApp } from './app';
import { click, fakeSpeech, questionStep, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const question = buildQuestion({ skill: 'g1-subtract-across-10', stage: 'counters', fact: { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' }, flashMs: 3000 });

/** The app as src/main.ts mounts it: no reducedMotion of its own. */
async function open() {
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.querySelector<HTMLElement>('#app')!;
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:sparkle', sparkleWithMakeTen());
  const speech = fakeSpeech(300);
  createApp({
    doc: document,
    root,
    storage: () => storage,
    speaker: speech.speaker,
    now: () => Date.now(),
    rng: Math.random,
    plan: () => ({ game: 'make-ten-mover', steps: [questionStep(question)] }),
  });
  click(root.querySelector('.card.sparkle'));
  await vi.advanceTimersByTimeAsync(3000);
  click(root.querySelector('.tile[data-game="make-ten-mover"]'));
  await vi.advanceTimersByTimeAsync(1000);
  return root;
}
/**
 * After the tap, how long until the pad shows: two groups, each highlighted for 500 ms and then moved in 600 ms with
 * full motion; with reduced motion the two highlights are still held (still pictures, R49, R131) and the moves are not.
 */
async function padAfterTap(root: HTMLElement): Promise<number> {
  click(root.querySelector('[data-present]'));
  for (let t = 0; t < 5000; t++) {
    if (root.querySelector('.num-btn')) return t;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('no pad');
}

describe('reduced motion from the device setting', () => {
  let reduce = false;
  const original = window.matchMedia;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    window.matchMedia = ((query: string) => ({ matches: query.includes('reduce') && reduce, media: query }) as MediaQueryList) as typeof window.matchMedia;
  });
  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = original;
  });

  it('the setting on: no moves, only the two highlights held, then the question, as the stylesheet shows it', async () => {
    reduce = true;
    const root = await open();
    expect(root.querySelector('.session')!.getAttribute('data-motion')).toBe('reduced');
    const t = await padAfterTap(root);
    expect(t).toBeGreaterThanOrEqual(1000);
    expect(t).toBeLessThan(1100);
  });

  it('the setting off: the two highlights, 500 ms each, and the two moves, 600 ms each', async () => {
    reduce = false;
    const root = await open();
    expect(await padAfterTap(root)).toBeGreaterThanOrEqual(2200);
  });

  it('the setting changed while playing is read at the next presentation', async () => {
    reduce = false;
    const root = await open();
    reduce = true;
    expect(await padAfterTap(root)).toBeLessThan(1100);
  });

  it('no matchMedia at all: full motion, no error', async () => {
    (window as { matchMedia?: unknown }).matchMedia = undefined;
    const root = await open();
    expect(await padAfterTap(root)).toBeGreaterThanOrEqual(1100);
  });
});
