// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, type AnswerKind, type QuestionSpec, type Stage, type SubtractMethod } from '../engine';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS } from '../games/make-ten-mover';
import { click, mountApp, padButton, questionStep, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const GAME = 'make-ten-mover';

const sub = (total: number, take: number, method: SubtractMethod, stage: Stage = 'counters'): QuestionSpec =>
  buildQuestion({ skill: (({ 'take-to-ten': 'g1-subtract-across-10', 'take-from-ten': 'g1-subtract-from-ten', 'missing-part': 'g1-subtract-missing-part' }) as const)[method], stage, fact: { kind: 'subtract', total, take, method }, flashMs: 3000 });

async function openSubtract(questions: QuestionSpec[], kind: AnswerKind = 'practice', options: { reducedMotion?: boolean } = {}) {
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:sparkle', sparkleWithMakeTen());
  const app = mountApp({ storage, lineMs: 400, plan: () => ({ game: GAME, steps: questions.map((q) => questionStep(q, kind)) }), ...options });
  click(app.root.querySelector('.card.sparkle'));
  await vi.advanceTimersByTimeAsync(3000);
  const before = app.speech.log.length;
  click(app.root.querySelector(`.tile[data-game="${GAME}"]`));
  const said = () => app.speech.log.slice(before).map((l) => l.text).filter((t) => t !== '');
  return { ...app, said };
}

const keys = (root: HTMLElement) => [...root.querySelectorAll('.num-btn')].map((b) => Number(b.getAttribute('data-value')));
/** Where the group under way comes from: highlighted before its move (R49, R131), or moving. */
const moving = (root: HTMLElement) => root.querySelector('.take-across-ten .moving, .take-across-ten .held')?.getAttribute('data-from') ?? null;
const target = (root: HTMLElement) => root.querySelector<HTMLElement>('[data-present]');
const covers = (root: HTMLElement) => root.querySelectorAll('.picture.take-across-ten [data-cover]').length;

async function until(cond: () => boolean, limit = 5000): Promise<number> {
  for (let t = 0; t < limit; t++) {
    if (cond()) return t;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('never happened');
}

describe('Subtracting across 10 in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('take to ten: "Here are 14.", an untimed tap, the two groups in turn, then the question and the pad; the cover lifts after the answer', async () => {
    const { root, said } = await openSubtract([sub(14, 6, 'take-to-ten')]);
    await until(() => target(root) !== null);
    expect(covers(root)).toBe(0);
    expect(keys(root)).toEqual([]);
    // Untimed: nothing happens however long the child waits.
    await vi.advanceTimersByTimeAsync(20_000);
    expect(said()).toContain('Here are 14.');
    expect(target(root)).not.toBeNull();
    expect(moving(root)).toBeNull();
    expect(keys(root)).toEqual([]);
    click(target(root));
    // The covers go on at the tap, and the ones leave first: highlighted on gold tiles (R49, R131), then moving.
    expect(moving(root)).toBe('second');
    expect(root.querySelectorAll('.held [data-highlight]')).toHaveLength(4);
    expect(covers(root)).toBe(1);
    expect(keys(root)).toEqual([]);
    const lifted = await until(() => root.querySelector('.moving') !== null);
    expect(lifted).toBeGreaterThanOrEqual(HIGHLIGHT_HOLD_MS - 20);
    expect(lifted).toBeLessThan(HIGHLIGHT_HOLD_MS + 100);
    const first = await until(() => moving(root) === 'first');
    expect(first).toBeGreaterThanOrEqual(GROUP_MOVE_MS - 20);
    // The 2 from the ten, highlighted where they stand over the cover; nothing else under the cover is marked.
    expect(root.querySelectorAll('.held [data-highlight]')).toHaveLength(2);
    expect(keys(root)).toEqual([]);
    const second = await until(() => keys(root).length > 0);
    expect(second).toBeGreaterThanOrEqual(HIGHLIGHT_HOLD_MS + GROUP_MOVE_MS - 20);
    expect(second).toBeLessThan(HIGHLIGHT_HOLD_MS + GROUP_MOVE_MS + 100);
    expect(moving(root)).toBeNull();
    expect(keys(root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('14 take away 6. How many are left?');
    expect(covers(root)).toBe(1);
    click(padButton(root, 8));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    expect(covers(root)).toBe(0);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('14 take away 6 is 8.');
    expect(root.querySelector('.celebrate .maths')!.textContent).toBe('14−6=8');
  });

  it('missing part: the tap only puts the covers on and the question is asked at once', async () => {
    const { root, said } = await openSubtract([sub(14, 6, 'missing-part')]);
    await until(() => target(root) !== null);
    await vi.advanceTimersByTimeAsync(1000);
    click(target(root));
    expect(moving(root)).toBeNull();
    expect(covers(root)).toBe(2);
    expect(keys(root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe(`The total is 14. One part is 6. What's the other part?`);
  });

  it('a tap during "Here are 14." does nothing; after the line it starts the move', async () => {
    const { root } = await openSubtract([sub(14, 6, 'take-from-ten')]);
    await until(() => target(root) !== null);
    click(target(root));
    expect(moving(root)).toBeNull();
    expect(target(root)).not.toBeNull();
    await vi.advanceTimersByTimeAsync(1000);
    click(target(root));
    expect(moving(root)).toBe('first');
  });

  it('with reduced motion nothing slides: after the tap each group is highlighted, still, for the hold, and the covered picture and the question come straight after', async () => {
    const { root, said } = await openSubtract([sub(14, 6, 'take-to-ten')], 'practice', { reducedMotion: true });
    await until(() => target(root) !== null);
    await vi.advanceTimersByTimeAsync(1000);
    click(target(root));
    expect(root.querySelectorAll('.held [data-highlight]')).toHaveLength(4);
    const waited = await until(() => keys(root).length > 0);
    // Two holds (R49, R131), kept with reduced motion as still pictures; the moves themselves take no time.
    expect(waited).toBeGreaterThanOrEqual(2 * HIGHLIGHT_HOLD_MS);
    expect(waited).toBeLessThan(2 * HIGHLIGHT_HOLD_MS + 150);
    expect(moving(root)).toBeNull();
    expect(covers(root)).toBe(1);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('14 take away 6. How many are left?');
  });

  it('a helped wrong first try: no "wrong", the cover lifts, and the child fixes it', async () => {
    const { root, said } = await openSubtract([sub(14, 6, 'take-from-ten')]);
    await until(() => target(root) !== null);
    await vi.advanceTimersByTimeAsync(1000);
    click(target(root));
    await until(() => keys(root).length > 0);
    await vi.advanceTimersByTimeAsync(1500);
    click(padButton(root, 7));
    expect(covers(root)).toBe(0);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe("Let's look together. 14 take away 6. How many are left?");
    expect(said().join(' ')).not.toMatch(/\bwrong\b|\bno\b/i);
    await vi.advanceTimersByTimeAsync(2000);
    click(padButton(root, 8));
    expect(root.querySelector('.celebrate')).not.toBeNull();
  });
});
