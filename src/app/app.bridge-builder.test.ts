// @vitest-environment happy-dom
// Bridge builder in the running app: the child's planks last through the help, the first way through the second, and
// the next question starts with an empty gap (GameModule.attach; app.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, serialize } from '../engine';
import { stagesAt } from '../test-support';
import { click, mountApp, questionStep, sparkleWithMakeTenState } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const GAME = 'bridge-builder';
const SKILL = 'k-bridge-to-10';
const gap = (n: number) => buildQuestion({ skill: SKILL, stage: 'counters', fact: { kind: 'bridge', gap: n, most: 2 }, flashMs: 3000 });

async function until(cond: () => boolean, limit = 15_000): Promise<void> {
  for (let t = 0; t < limit; t += 10) {
    if (cond()) return;
    await vi.advanceTimersByTimeAsync(10);
  }
  throw new Error('never happened');
}

describe('Bridge builder, in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('a miss, the help on the same planks, the fix, the crossing, another way, then the next gap empty', async () => {
    const storage = createMemoryStorage();
    storage.setItem('funtimemath:profile:sparkle', serialize(stagesAt(sparkleWithMakeTenState(), SKILL, { kind: 'open' }, NOW, ['counters'])));
    const { root } = mountApp({ storage, lineMs: 300, games: ['flash-frame', GAME], plan: () => ({ game: GAME, steps: [gap(8), gap(6)].map((q) => questionStep(q, 'practice')) }) });
    click(root.querySelector('.card.sparkle'));
    await vi.advanceTimersByTimeAsync(3000);
    click(root.querySelector(`.tile[data-game="${GAME}"]`));
    const board = () => root.querySelector<HTMLElement>('.br-board');
    const mode = () => board()?.dataset.mode;
    const planks = () => [...root.querySelectorAll('[data-plank]')].map((p) => Number(p.textContent));
    const ways = () => [...root.querySelectorAll('[data-way]')].map((p) => p.textContent);
    const lay = (...ns: number[]) => ns.forEach((n) => click(root.querySelector(`[data-lay="${n}"]`)));
    const undo = () => click(root.querySelector('[data-tool="undo"]'));
    const check = () => click(root.querySelector('.br-check'));

    await until(() => mode() === 'build');
    await vi.advanceTimersByTimeAsync(3000);
    lay(6, 1);
    check();
    await until(() => mode() === 'help');
    await vi.advanceTimersByTimeAsync(3000);
    expect(planks()).toEqual([6, 1]);
    undo();
    lay(2);
    check();
    await until(() => mode() === 'cross');
    expect(planks()).toEqual([6, 2]);
    await until(() => mode() === 'build');
    await vi.advanceTimersByTimeAsync(3000);
    expect([board()!.dataset.ways, ways(), planks()]).toEqual(['1', ['6 + 2 = 8'], []]);
    lay(5, 3);
    check();
    await until(() => board()!.dataset.gap === '6');
    expect([ways(), planks()]).toEqual([[], []]);
  });
});
