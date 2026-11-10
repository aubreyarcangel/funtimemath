// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage, deserialize } from '../engine';
import { click, mountApp, padButton, planOf, qstep, seeQuestion } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

/** Answer one flashed question right, then measure how long its celebration stays on screen. */
async function celebrationMs(lineMs: number): Promise<number> {
  const { root } = mountApp({ lineMs, plan: () => planOf(qstep(seeQuestion({ count: 3, flashMs: 500 })), qstep(seeQuestion({ count: 1, flashMs: 500 }))) });
  click(root.querySelector('.card.rex'));
  await vi.advanceTimersByTimeAsync(5000);
  click(root.querySelector('.tile'));
  for (const value of [3, 2]) {
    for (let i = 0; i < 400 && !padButton(root, value); i++) await vi.advanceTimersByTimeAsync(10);
    click(padButton(root, value));
  }
  expect(root.querySelector('.celebrate')).not.toBeNull();
  for (let t = 0; t < 10_000; t += 10) {
    if (!root.querySelector('.celebrate')) return t;
    await vi.advanceTimersByTimeAsync(10);
  }
  throw new Error('the celebration never ended');
}

describe('celebration timing (an open owner question: see docs/app.md)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('with a short spoken line, the celebration stays 1.8 seconds, under 2', async () => {
    const ms = await celebrationMs(300);
    expect(ms).toBeGreaterThanOrEqual(1800);
    expect(ms).toBeLessThan(2000);
  });

  it('with a long spoken line, the next question waits for the line to end, past 2 seconds', async () => {
    const ms = await celebrationMs(2600);
    expect(ms).toBeGreaterThanOrEqual(2600);
    expect(ms).toBeLessThan(2700);
  });
});

describe('app flow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('a session that finishes at once still moves the skill model on', async () => {
    const storage = createMemoryStorage();
    const { root } = mountApp({ storage, plan: () => planOf() });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(20_000);
    click(root.querySelector('.rest-actions .big-btn'));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(deserialize(storage.getItem('funtimemath:profile:rex')!).sessionsFinished).toBe(2);
    expect(JSON.parse(storage.getItem('funtimemath:collection:rex')!).hatchlings).toHaveLength(2);
  });
});
