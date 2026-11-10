// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, countersVisible, mountApp, planOf, qstep, seeQuestion, setHidden } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();
const FLASH_MS = 3000;

async function startFlashQuestion() {
  const app = mountApp({ lineMs: 300, plan: () => planOf(qstep(seeQuestion({ count: 3, flashMs: FLASH_MS }))) });
  click(app.root.querySelector('.card.rex'));
  await vi.advanceTimersByTimeAsync(2000);
  click(app.root.querySelector('.tile'));
  return app;
}

/** Step the clock in 10 ms ticks and measure how long the counters stay on screen from the next time they appear. */
async function measureFlash(root: HTMLElement): Promise<number> {
  let shownAt: number | null = null;
  for (let t = 0; t < 10_000; t += 10) {
    const visible = countersVisible(root);
    if (shownAt === null && visible) shownAt = t;
    if (shownAt !== null && !visible) return t - shownAt;
    await vi.advanceTimersByTimeAsync(10);
  }
  throw new Error('the flash never ended');
}

const looks = (texts: string[]) => texts.filter((t) => t === 'Look!').length;

describe('effects of the session screen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  it('a flash shows the counters for flashMs', async () => {
    const { root } = await startFlashQuestion();
    const shown = await measureFlash(root);
    expect(shown).toBeGreaterThanOrEqual(FLASH_MS);
    expect(shown).toBeLessThanOrEqual(FLASH_MS + 50);
  });

  it('hidden during the flash: the question is presented again once, and the new flash lasts the full flashMs', async () => {
    const { root, speech } = await startFlashQuestion();
    await vi.advanceTimersByTimeAsync(400);
    expect(countersVisible(root)).toBe(true);
    await vi.advanceTimersByTimeAsync(1000);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(500);
    const before = looks(speech.texts());
    setHidden(false);
    const shown = await measureFlash(root);
    expect(looks(speech.texts()) - before).toBe(1);
    expect(shown).toBeGreaterThanOrEqual(FLASH_MS);
    expect(shown).toBeLessThanOrEqual(FLASH_MS + 50);
  });

  it('hidden before the flash: one "Look!" after coming back, then the full flash', async () => {
    const { root, speech } = await startFlashQuestion();
    await vi.advanceTimersByTimeAsync(100);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(countersVisible(root)).toBe(false);
    const before = looks(speech.texts());
    setHidden(false);
    const shown = await measureFlash(root);
    expect(looks(speech.texts()) - before).toBe(1);
    expect(shown).toBeGreaterThanOrEqual(FLASH_MS);
    expect(shown).toBeLessThanOrEqual(FLASH_MS + 50);
  });

  it('nothing from a session keeps running after leaving it', async () => {
    const { root, speech } = await startFlashQuestion();
    await vi.advanceTimersByTimeAsync(400);
    click(root.querySelector('.session .topbar .icon-btn'));
    const before = speech.texts().length;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(root.querySelector('.hub')).not.toBeNull();
    // Only the hub prompt was said; no flash ending, no question prompt.
    expect(speech.texts().slice(before)).toEqual([]);
    expect(speech.texts().at(-1)).toBe('Pick a game!');
  });
});
