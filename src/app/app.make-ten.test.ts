// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage, deserialize, type AnswerKind, type QuestionSpec } from '../engine';
import { GROUP_MOVE_MS } from '../games/make-ten-mover';
import { addQuestion, click, mountApp, padButton, planOf, qstep, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const GAME = 'make-ten-mover';

function sparkle() {
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:sparkle', sparkleWithMakeTen());
  return storage;
}

async function openMakeTen(questions: QuestionSpec[], kind: AnswerKind = 'practice', options: { reducedMotion?: boolean } = {}) {
  const storage = sparkle();
  const app = mountApp({ storage, lineMs: 400, games: ['flash-frame', 'bond-builder', GAME], plan: () => ({ game: GAME, steps: questions.map((q) => qstep(q, kind)) }), ...options });
  click(app.root.querySelector('.card.sparkle'));
  await vi.advanceTimersByTimeAsync(3000);
  const before = app.speech.log.length;
  click(app.root.querySelector(`.tile[data-game="${GAME}"]`));
  const said = () => app.speech.log.slice(before).map((l) => l.text).filter((t) => t !== '');
  return { ...app, said };
}

const keys = (root: HTMLElement) => [...root.querySelectorAll('.num-btn')].map((b) => Number(b.getAttribute('data-value')));
const moving = (root: HTMLElement) => root.querySelector('.make-ten .moving') !== null;

async function until(cond: () => boolean, limit = 5000): Promise<number> {
  for (let t = 0; t < limit; t++) {
    if (cond()) return t;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('never happened');
}

describe('Make-ten mover in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('is not in the hub, even unlocked: it is still being built', async () => {
    expect(deserialize(sparkleWithMakeTen()).skills['g1-add-across-10']!.stages.counters!.status).toBe('practice');
    const { root } = mountApp({ storage: sparkle() });
    click(root.querySelector('.card.sparkle'));
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(root.querySelector(`.tile[data-game="${GAME}"]`)).toBeNull();
    // A test can reach it: the hub shows it once it is allowed.
    const allowed = mountApp({ storage: sparkle(), games: [GAME] });
    click(allowed.root.querySelector('.card.sparkle'));
    expect(allowed.root.querySelector(`.tile[data-game="${GAME}"]`)).not.toBeNull();
  });

  it('a right counters question: how many fill the ten, the group moves with nothing to tap, then the total', async () => {
    const { root, said, storage } = await openMakeTen([addQuestion(8, 6)]);
    await until(() => padButton(root, 0) !== null);
    expect(keys(root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(moving(root)).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(said()).toContain('Here are 8 and 6. 8 needs how many to make 10?');
    click(padButton(root, 2));
    expect(moving(root)).toBe(true);
    expect(keys(root)).toEqual([]);
    // The pad's place is kept while the group moves.
    expect(root.querySelector('.pad.off')?.getAttribute('data-size')).toBe('21');
    const waited = await until(() => keys(root).length > 0);
    expect(waited).toBeGreaterThanOrEqual(GROUP_MOVE_MS);
    expect(waited).toBeLessThan(GROUP_MOVE_MS + 100);
    expect(moving(root)).toBe(false);
    expect(keys(root)).toEqual(Array.from({ length: 21 }, (_, i) => i));
    expect(root.querySelectorAll('[data-cell="ten"]')).toHaveLength(10);
    await vi.advanceTimersByTimeAsync(500);
    expect(said().at(-1)).toBe('10 and 4 make how many?');
    click(padButton(root, 14));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('8 and 6 make 14.');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(root.querySelector('.rest')).not.toBeNull();
    const saved = deserialize(storage.getItem('funtimemath:profile:sparkle')!);
    expect(saved.skills['g1-add-across-10']!.stages.counters!.window).toEqual([true]);
  });

  it('with reduced motion nothing slides: the made ten appears and the total is asked at once', async () => {
    const { root } = await openMakeTen([addQuestion(8, 6)], 'practice', { reducedMotion: true });
    await until(() => padButton(root, 0) !== null);
    click(padButton(root, 2));
    const waited = await until(() => keys(root).length === 21);
    expect(waited).toBeLessThan(5);
    expect(root.querySelectorAll('[data-cell="ten"]')).toHaveLength(10);
  });

  it('a wrong first part, then a wrong fix: the boxes are outlined, "It\'s 2. 8 and 2 make 10.", then the move and the total', async () => {
    const { root, said, storage } = await openMakeTen([addQuestion(8, 6)]);
    await until(() => padButton(root, 0) !== null);
    click(padButton(root, 3));
    expect(root.querySelectorAll('[data-cell="more"]')).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('Look at the empty boxes. 8 needs how many to make 10?');
    click(padButton(root, 5));
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe("It's 2. 8 and 2 make 10.");
    expect(keys(root)).toEqual([]);
    await until(() => moving(root));
    expect(keys(root)).toEqual([]);
    await until(() => keys(root).length === 21);
    click(padButton(root, 14));
    // A fix was wrong, so the question ends without a celebration (Interpretation 1), the made ten still in view.
    expect(root.querySelector('.celebrate')).toBeNull();
    expect(root.querySelectorAll('[data-cell="ten"]')).toHaveLength(10);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('Next one.');
    const saved = deserialize(storage.getItem('funtimemath:profile:sparkle')!);
    // Wrong on the first part's first try: the question is not right first time.
    expect(saved.skills['g1-add-across-10']!.stages.counters!.window).toEqual([false]);
  });

  it('a delayed check that misses the first part moves on: "Next one.", nothing moves', async () => {
    const { root, said } = await openMakeTen([addQuestion(8, 6)], 'check');
    await until(() => padButton(root, 0) !== null);
    click(padButton(root, 3));
    expect(moving(root)).toBe(false);
    expect(root.querySelectorAll('[data-cell="more"]')).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('Next one.');
    for (let t = 0; t < 3000; t += 10) {
      expect(moving(root)).toBe(false);
      await vi.advanceTimersByTimeAsync(10);
    }
  });

  describe('a check looks and sounds exactly like practice, through the first part and the move', () => {
    async function trace(q: QuestionSpec, kind: AnswerKind, tapAt: number, value: number): Promise<string[]> {
      const { root, speech } = await openMakeTen([q], kind);
      const from = speech.log.length - 1;
      const frames: string[] = [];
      for (let t = 0; t < 6000; t += 20) {
        if (t === tapAt && value >= 0) click(padButton(root, value));
        const frame = `${root.innerHTML}\n${speech.log
          .slice(from)
          .map((l) => `${l.text}:${l.outcome}`)
          .join('|')}`;
        if (frames.at(-1) !== frame) frames.push(frame);
        await vi.advanceTimersByTimeAsync(20);
      }
      return frames;
    }
    for (const [name, q, value] of [
      ['counters', addQuestion(7, 5), 3],
      ['blank', addQuestion(7, 5, 'blank'), -1],
      ['numerals', addQuestion(7, 5, 'numerals'), -1],
      ['missing', addQuestion(7, 5, 'missing'), -1],
    ] as const) {
      it(name, async () => {
        const practice = await trace(q, 'practice', 2000, value);
        expect(practice.at(-1)).toContain('num-btn');
        expect(await trace(q, 'check', 2000, value)).toEqual(practice);
        expect(await trace(q, 'placement', 2000, value)).toEqual(practice);
      });
    }
  });

  it('numerals and missing questions play through', async () => {
    const { root, said } = await openMakeTen([addQuestion(9, 4, 'numerals'), addQuestion(9, 4, 'missing')]);
    await until(() => padButton(root, 20) !== null);
    expect(root.querySelector('.numerals')!.textContent).toBe('9+4=');
    click(padButton(root, 13));
    await until(() => keys(root).length === 11);
    expect(root.querySelector('.numerals')!.textContent).toBe('9+=13');
    click(padButton(root, 2));
    expect(root.querySelector('.picture.make-ten:not(.room)')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe("Let's look together. 9 and what make 13?");
    click(padButton(root, 4));
    expect(root.querySelector('.celebrate')).not.toBeNull();
  });
});
