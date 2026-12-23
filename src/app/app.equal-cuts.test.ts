// @vitest-environment happy-dom
// Equal cuts in the running app: the child's lines last through the help and the naming of one question,
// and the next question starts uncut (GameModule.attach; app.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CUT_RESULT, buildQuestion, createMemoryStorage, serialize } from '../engine';
import { CUT_BOX, wholeFrame } from '../pictures';
import { stagesAt } from '../test-support';
import { click, mountApp, padButton, questionStep, sparkleWithMakeTenState } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const GAME = 'equal-cuts';
const SKILL = 'k-cut-bars';
const bar = (parts: 2 | 3) => buildQuestion({ skill: SKILL, stage: 'counters', fact: { kind: 'cut', shape: 'bar', parts, size: 3 }, flashMs: 3000 });

async function until(cond: () => boolean, limit = 15_000): Promise<void> {
  for (let t = 0; t < limit; t += 10) {
    if (cond()) return;
    await vi.advanceTimersByTimeAsync(10);
  }
  throw new Error('never happened');
}

describe('Equal cuts, in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: CUT_BOX.width, height: CUT_BOX.height, right: CUT_BOX.width, bottom: CUT_BOX.height, x: 0, y: 0 } as DOMRect);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('a miss, the help on the same lines, the fix, the name, then the next question uncut', async () => {
    const storage = createMemoryStorage();
    storage.setItem('funtimemath:profile:sparkle', serialize(stagesAt(sparkleWithMakeTenState(), SKILL, { kind: 'open' }, NOW, ['counters'])));
    const { root } = mountApp({ storage, lineMs: 300, games: ['flash-frame', GAME], plan: () => ({ game: GAME, steps: [bar(2), bar(3)].map((q) => questionStep(q, 'practice')) }) });
    click(root.querySelector('.card.sparkle'));
    await vi.advanceTimersByTimeAsync(3000);
    click(root.querySelector(`.tile[data-game="${GAME}"]`));
    const f = wholeFrame({ whole: 'bar', parts: 2, size: 3 });
    const point = (type: string, share: number) => root.querySelector('svg.cuts')!.dispatchEvent(new PointerEvent(type, { clientX: f.x + share * f.w, clientY: f.y + f.h / 2, pointerId: 1, bubbles: true, cancelable: true }));
    const mode = () => root.querySelector<HTMLElement>('.ec-board')?.dataset.mode;
    const lines = () => root.querySelectorAll('svg.cuts [data-cut]').length;
    const check = () => root.querySelector<HTMLButtonElement>('.ec-check')!;

    await until(() => mode() === 'cut');
    await vi.advanceTimersByTimeAsync(3000);
    point('pointerdown', 0.25);
    point('pointerup', 0.25);
    expect([lines(), check().dataset.value]).toEqual([1, String(CUT_RESULT.unequal)]);
    click(check());
    await until(() => mode() === 'help');
    await vi.advanceTimersByTimeAsync(3000);
    expect(lines()).toBe(1);
    point('pointerdown', 0.25);
    point('pointermove', 0.5);
    point('pointerup', 0.5);
    click(check());
    await until(() => mode() === 'parts' && padButton(root, 2) !== null);
    await vi.advanceTimersByTimeAsync(3000);
    click(padButton(root, 2));
    await until(() => mode() === 'cut');
    expect(root.querySelector<HTMLElement>('.ec-board')!.dataset.parts).toBe('3');
    expect(lines()).toBe(0);
  });
});
