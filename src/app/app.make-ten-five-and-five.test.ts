// @vitest-environment happy-dom
// Make-ten mover in the running app: adding across 10 with five and five (9 + 6, the ten in the two
// top rows; issue #18), played through, its work of two bonds and three steps, a hidden picture that
// gives nothing away, and the grown-up's try-out reaching it.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, deserialize, type AnswerKind, type QuestionSpec } from '../engine';
import { click, mountApp, padButton, pageMarkup, questionStep, sparkleWithMakeTen } from './test-support';
import { GROWN_UP_HOLD_MS } from './tryout';

const NOW = new Date(2026, 10, 12, 10).getTime();
const GAME = 'make-ten-mover';
const SKILL = 'g1-add-across-10-five-and-five';

const fives = (a: number, b: number, stage: QuestionSpec['stage'] = 'counters') => buildQuestion({ skill: SKILL, stage, fact: { kind: 'add', a, b, split: 'fives' }, flashMs: 3000 });

/** Sparkle with five and five open at counters (the first way open too, so the game is in the hub). */
function sparkle() {
  const storage = createMemoryStorage();
  const raw = JSON.parse(sparkleWithMakeTen());
  raw.skills[SKILL].stages.counters = { ...raw.skills[SKILL].stages.counters, status: 'practice' };
  storage.setItem('funtimemath:profile:sparkle', JSON.stringify(raw));
  return storage;
}

async function open(questions: QuestionSpec[], kind: AnswerKind = 'practice') {
  const storage = sparkle();
  const app = mountApp({ storage, lineMs: 400, games: ['flash-frame', 'bond-builder', GAME], plan: () => ({ game: GAME, steps: questions.map((q) => questionStep(q, kind)) }) });
  click(app.root.querySelector('.card.sparkle'));
  await vi.advanceTimersByTimeAsync(3000);
  const before = app.speech.log.length;
  click(app.root.querySelector(`.tile[data-game="${GAME}"]`));
  const said = () => app.speech.log.slice(before).map((l) => l.text).filter((t) => t !== '');
  return { ...app, storage, said };
}

const keys = (root: HTMLElement) => [...root.querySelectorAll('.num-btn')].map((b) => Number(b.getAttribute('data-value')));

async function until(cond: () => boolean, limit = 5000): Promise<number> {
  for (let t = 0; t < limit; t++) {
    if (cond()) return t;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('never happened');
}

describe('Make-ten mover with five and five, in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('9 + 6 at the counters stage: the bottom rows, the top rows turn the tens colour with nothing moving, the total, the celebration; saved under its own skill', async () => {
    const { root, said, storage } = await open([fives(9, 6)]);
    await until(() => padButton(root, 0) !== null);
    expect(keys(root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(said()).toContain('Here are 9 and 6. The top rows make 10. How many are in the bottom rows?');
    expect(root.querySelectorAll('.picture.five-and-five [data-frame="a"] [data-cell="one"]')).toHaveLength(9);
    expect(root.querySelectorAll('.picture.five-and-five [data-frame="b"] [data-cell="one"]')).toHaveLength(6);
    const box = root.querySelector('.picture.five-and-five svg')!.getAttribute('viewBox');
    click(padButton(root, 5));
    // Nothing moves: the total is asked at once, the two top rows in the tens colour.
    expect(root.querySelector('.moving')).toBeNull();
    expect(keys(root)).toHaveLength(21);
    expect(root.querySelectorAll('[data-cell="ten"]')).toHaveLength(10);
    expect(root.querySelectorAll('[data-cell="one"]')).toHaveLength(5);
    expect(root.querySelector('.picture.five-and-five svg')!.getAttribute('viewBox')).toBe(box);
    await vi.advanceTimersByTimeAsync(500);
    expect(said().at(-1)).toBe("What's a 10 and a 5 called?");
    click(padButton(root, 15));
    const card = root.querySelector('.celebrate')!;
    expect(card).not.toBeNull();
    // The card: two bonds beside three steps.
    expect(card.querySelectorAll('.work-bond svg.bond')).toHaveLength(2);
    expect(card.querySelector('.work')!.getAttribute('data-bonds')).toBe('side-by-side');
    expect([...card.querySelectorAll('.step')].map((s) => s.textContent)).toEqual(['5+5=10', '4+1=5', '10+5=15']);
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('5 plus 5 is 10. 4 plus 1 is 5. Then 10 plus 5 is 15. 9 plus 6 is 15.');
    await vi.advanceTimersByTimeAsync(25_000);
    expect(root.querySelector('.rest')).not.toBeNull();
    const s = deserialize(storage.getItem('funtimemath:profile:sparkle')!);
    expect(s.skills[SKILL]!.stages.counters!.window).toEqual([true]);
    expect(s.skills['g1-add-across-10-other-way']!.stages.counters!.window).toEqual([]);
  });

  it('a helped wrong first part rings the five counters of the bottom rows; a wrong total brings the work with both bonds', async () => {
    const { root, said } = await open([fives(9, 6)]);
    await until(() => padButton(root, 0) !== null);
    click(padButton(root, 3));
    expect(root.querySelectorAll('[data-outline]')).toHaveLength(5);
    await vi.advanceTimersByTimeAsync(3000);
    expect(said().at(-1)).toBe('Look at the bottom rows. How many are in the bottom rows?');
    click(padButton(root, 5));
    await until(() => keys(root).length === 21);
    await vi.advanceTimersByTimeAsync(10);
    click(padButton(root, 14));
    const work = root.querySelector('.numerals .work')!;
    expect(work.querySelectorAll('.work-bond svg.bond')).toHaveLength(2);
    expect([...work.querySelectorAll('.step')].map((s) => s.textContent)).toEqual(['5+5=10', '4+1=5', '10+5=']);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(said().at(-1)).toBe("Let's look together. 9 is 5 and 4. 6 is 5 and 1. 5 and 5 make 10. 4 and 1 make 5. What's a 10 and a 5 called?");
  });

  describe('a hidden picture gives nothing away', () => {
    /** Every distinct markup of the picture, and of the work's kept place, asked and through an unhelped miss. */
    async function hidden(q: QuestionSpec) {
      const { root, said } = await open([q], 'check');
      const seen: string[] = [];
      const look = () => {
        const parts = [...root.querySelectorAll('.mtm-stage .picture, .mtm-stage .work.place')];
        for (const p of parts) expect(p.querySelectorAll('[data-cell]'), q.itemKey).toHaveLength(0);
        for (const p of root.querySelectorAll('.work.place')) expect(p.textContent, q.itemKey).not.toMatch(/\d/);
        const html = parts.map((p) => pageMarkup(p as HTMLElement)).join('');
        if (seen.at(-1) !== html) seen.push(html);
      };
      for (let t = 0; t < 2000 || padButton(root, 0) === null; t += 10) {
        look();
        await vi.advanceTimersByTimeAsync(10);
      }
      look();
      click(padButton(root, 0));
      look();
      await vi.advanceTimersByTimeAsync(10);
      look();
      expect(said().at(-1)).toBe('Next one.');
      return seen;
    }

    it('blank, numerals and missing: the same markup for 9 + 6, 6 + 9, 7 + 7 and 8 + 6, with no counter and no digit of the work', async () => {
      for (const stage of ['blank', 'numerals', 'missing'] as const) {
        const first = await hidden(fives(9, 6, stage));
        expect(first.length, stage).toBeGreaterThan(0);
        expect(first.every((html) => html.includes('picture five-and-five')), stage).toBe(true);
        for (const [a, b] of [[6, 9], [7, 7], [8, 6]] as const) expect(await hidden(fives(a, b, stage)), `${a} + ${b} ${stage}`).toEqual(first);
      }
    });
  });

  it('the grown-up\'s try-out reaches it: every stage has a button, and Counters plays five and five', async () => {
    const { root, speech } = mountApp({ storage: sparkle() });
    void speech;
    click(root.querySelector('.card.sparkle'));
    await vi.advanceTimersByTimeAsync(3000);
    root.querySelector('.hub .topbar .who')!.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true, cancelable: true }));
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS);
    click(root.querySelector('.gu-menu [data-go="tryout"]'));
    const buttons = [...root.querySelectorAll<HTMLElement>(`.tryouts button[data-skill="${SKILL}"]`)].map((b) => b.dataset.stage);
    expect(buttons).toEqual(['counters', 'blank', 'numerals', 'missing']);
    click(root.querySelector(`.tryouts button[data-skill="${SKILL}"][data-stage="counters"]`));
    await until(() => padButton(root, 0) !== null);
    expect(root.querySelector('.tryout-mark')).not.toBeNull();
    expect(root.querySelectorAll('.picture.five-and-five [data-frame]')).toHaveLength(2);
  });
});
