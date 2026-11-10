// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage, deserialize } from '../engine';
import { click, mountApp, planOf } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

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
