// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage, deserialize, type AnswerKind, type QuestionSpec } from '../engine';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS } from '../games/make-ten-mover';
import { addQuestion, click, mountApp, padButton, planOf, questionStep, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const GAME = 'make-ten-mover';

function sparkle() {
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:sparkle', sparkleWithMakeTen());
  return storage;
}

async function openMakeTen(questions: QuestionSpec[], kind: AnswerKind = 'practice', options: { reducedMotion?: boolean } = {}) {
  const storage = sparkle();
  const app = mountApp({ storage, lineMs: 400, games: ['flash-frame', 'bond-builder', GAME], plan: () => ({ game: GAME, steps: questions.map((q) => questionStep(q, kind)) }), ...options });
  click(app.root.querySelector('.card.sparkle'));
  await vi.advanceTimersByTimeAsync(3000);
  const before = app.speech.log.length;
  click(app.root.querySelector(`.tile[data-game="${GAME}"]`));
  const said = () => app.speech.log.slice(before).map((l) => l.text).filter((t) => t !== '');
  return { ...app, said };
}

const keys = (root: HTMLElement) => [...root.querySelectorAll('.num-btn')].map((b) => Number(b.getAttribute('data-value')));
const moving = (root: HTMLElement) => root.querySelector('.make-ten .moving') !== null;
/** The group highlighted before it moves (R49, R131): its counters on gold tiles, held still. */
const held = (root: HTMLElement) => root.querySelector('.make-ten .held') !== null;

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

  it('is in the real hub once unlocked, for a grade 1 profile (all four skills are built; app.make-ten-hub.test.ts)', async () => {
    expect(deserialize(sparkleWithMakeTen()).skills['g1-add-across-10']!.stages.counters!.status).toBe('practice');
    const { root } = mountApp({ storage: sparkle() });
    click(root.querySelector('.card.sparkle'));
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(root.querySelector(`.tile[data-game="${GAME}"]`)).not.toBeNull();
  });

  it('a right counters question: how many fill the ten, the group moves with nothing to tap, then the total', async () => {
    const { root, said, storage } = await openMakeTen([addQuestion(8, 6)]);
    await until(() => padButton(root, 0) !== null);
    expect(keys(root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(moving(root)).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(said()).toContain('Here are 8 and 6. What goes with 8 to make 10?');
    click(padButton(root, 2));
    // First the 2 are highlighted, held still with nothing said and nothing to tap (R49, R131).
    expect(held(root)).toBe(true);
    expect(root.querySelectorAll('.held [data-highlight]')).toHaveLength(2);
    expect(moving(root)).toBe(false);
    expect(keys(root)).toEqual([]);
    const hold = await until(() => moving(root));
    expect(hold).toBeGreaterThanOrEqual(HIGHLIGHT_HOLD_MS);
    expect(hold).toBeLessThan(HIGHLIGHT_HOLD_MS + 100);
    expect(held(root)).toBe(false);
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
    expect(said().at(-1)).toBe(`What's a 10 and a 4 called?`);
    click(padButton(root, 14));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('8 plus 2 is 10. Then 10 plus 4 is 14. 8 plus 6 is 14.');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(root.querySelector('.rest')).not.toBeNull();
    const saved = deserialize(storage.getItem('funtimemath:profile:sparkle')!);
    expect(saved.skills['g1-add-across-10']!.stages.counters!.window).toEqual([true]);
  });

  it('"break apart" is said after a wrong total, and never shown: no visible text or accessible name in any state carries it', async () => {
    const { root, said } = await openMakeTen([addQuestion(8, 6), addQuestion(8, 6, 'numerals')]);
    const readable = () =>
      [
        root.textContent ?? '',
        ...[...root.querySelectorAll('*')].flatMap((e) => ['aria-label', 'title', 'alt', 'data-label'].map((a) => e.getAttribute(a) ?? '')),
        ...[...root.querySelectorAll('title, desc')].map((e) => e.textContent ?? ''),
      ].join(' ');
    const seen: string[] = [];
    const look = () => seen.push(readable());
    await until(() => padButton(root, 0) !== null);
    look();
    click(padButton(root, 2));
    await until(() => keys(root).length === 21);
    look();
    click(padButton(root, 13));
    await vi.advanceTimersByTimeAsync(10);
    look();
    expect(said().at(-1)).toMatch(/^Let's look together\. Break apart the 6 into 2 and 4\./);
    click(padButton(root, 12));
    await vi.advanceTimersByTimeAsync(10);
    look();
    await until(() => root.querySelector('.numerals') !== null && padButton(root, 0) !== null, 20_000);
    look();
    click(padButton(root, 13));
    await vi.advanceTimersByTimeAsync(10);
    look();
    expect(said().filter((t) => /Break apart/.test(t))).toHaveLength(2);
    click(padButton(root, 14));
    await vi.advanceTimersByTimeAsync(10);
    look();
    for (const text of seen) expect(text).not.toMatch(/break[\s_-]*apart/i);
  });

  it('with reduced motion nothing slides: the 2 are highlighted, still, for the hold, then the made ten appears and the total is asked at once', async () => {
    const { root } = await openMakeTen([addQuestion(8, 6)], 'practice', { reducedMotion: true });
    await until(() => padButton(root, 0) !== null);
    click(padButton(root, 2));
    expect(held(root)).toBe(true);
    const waited = await until(() => keys(root).length === 21);
    // The hold is a still picture, kept with reduced motion (R49, R131); the move is not.
    expect(waited).toBeGreaterThanOrEqual(HIGHLIGHT_HOLD_MS);
    expect(waited).toBeLessThan(HIGHLIGHT_HOLD_MS + 100);
    expect(root.querySelectorAll('[data-cell="ten"]')).toHaveLength(10);
  });

  it('a wrong first part, then a wrong fix: the boxes are outlined, "It\'s 2. 8 and 2 make 10.", then the move and the total', async () => {
    const { root, said, storage } = await openMakeTen([addQuestion(8, 6)]);
    await until(() => padButton(root, 0) !== null);
    click(padButton(root, 3));
    expect(root.querySelectorAll('[data-cell="more"]')).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('Look at the empty boxes. What goes with 8 to make 10?');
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
    // The equation's own tokens (the work's hidden place stands beside them).
    expect([...root.querySelectorAll('.numerals > .tok')].map((t) => t.textContent).join('')).toBe('9+4=');
    click(padButton(root, 13));
    // The celebration of the work stays for its line, then its hold (issue #33): about 6 s.
    await until(() => keys(root).length === 11, 10_000);
    expect([...root.querySelectorAll('.numerals > .tok')].map((t) => t.textContent).join('')).toBe('9+=13');
    click(padButton(root, 2));
    expect(root.querySelector('.picture.make-ten:not(.room)')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe("Let's look together. The total is 13. One part is 9. What's the other part?");
    click(padButton(root, 4));
    expect(root.querySelector('.celebrate')).not.toBeNull();
  });
});
