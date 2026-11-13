// @vitest-environment happy-dom
// Make-ten mover in the running app: adding across 10 the other way (9 + 6, the 9 broken to fill the
// 6's ten), played through, and a hidden picture that gives nothing away.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, deserialize, serialize, type AnswerKind, type QuestionSpec } from '../engine';
import { GROUP_MOVE_MS } from '../games/make-ten-mover';
import { click, mountApp, padButton, questionStep, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const GAME = 'make-ten-mover';
const SKILL = 'g1-add-across-10-other-way';

const other = (a: number, b: number, stage: QuestionSpec['stage'] = 'counters') => buildQuestion({ skill: SKILL, stage, fact: { kind: 'add', a, b, split: 'first' }, flashMs: 3000 });

/** Sparkle with the other way open at counters (the first way open too, so the game is in the hub). */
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
const moving = (root: HTMLElement) => root.querySelector('.make-ten .moving') !== null;
/**
 * The whole page as markup, with only the copy number the theme art's ids carry taken out (it counts
 * the copies drawn in this document so far, so two runs in one test differ there and nowhere else).
 */
const pageMarkup = (root: HTMLElement) => root.outerHTML.replace(/(\bid="[^"]+?)-\d+"/g, '$1"').replace(/(url\(#[^)]+?)-\d+\)/g, '$1)');

async function until(cond: () => boolean, limit = 5000): Promise<number> {
  for (let t = 0; t < limit; t++) {
    if (cond()) return t;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('never happened');
}

describe('Make-ten mover the other way, in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('9 + 6 at the counters stage: what goes with 6, the 9\'s four move to the 6\'s frame, the total, the celebration; saved under its own skill', async () => {
    const { root, said, storage } = await open([other(9, 6)]);
    await until(() => padButton(root, 0) !== null);
    expect(keys(root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(said()).toContain('Here are 9 and 6. What goes with 6 to make 10?');
    // 9 in its place, 6 on the frame.
    expect(root.querySelectorAll('[data-group="place"] [data-cell="one"]')).toHaveLength(9);
    expect(root.querySelectorAll('[data-group="frame"] [data-cell="one"]')).toHaveLength(6);
    const box = root.querySelector('.picture.make-ten svg')!.getAttribute('viewBox');
    click(padButton(root, 4));
    // The 4 are highlighted first, on four gold tiles (R49, R131), then move.
    expect(root.querySelectorAll('.held [data-cell="one"]')).toHaveLength(4);
    expect(root.querySelectorAll('.held [data-highlight]')).toHaveLength(4);
    await until(() => moving(root));
    expect(root.querySelectorAll('.moving [data-cell="one"]')).toHaveLength(4);
    expect(keys(root)).toEqual([]);
    const waited = await until(() => keys(root).length > 0);
    expect(waited).toBeGreaterThanOrEqual(GROUP_MOVE_MS);
    expect(root.querySelectorAll('[data-group="frame"] [data-cell="ten"]')).toHaveLength(10);
    expect(root.querySelectorAll('[data-group="place"] [data-cell="one"]')).toHaveLength(5);
    // The picture keeps its box through the move.
    expect(root.querySelector('.picture.make-ten svg')!.getAttribute('viewBox')).toBe(box);
    await vi.advanceTimersByTimeAsync(500);
    expect(said().at(-1)).toBe("What's a 10 and a 5 called?");
    click(padButton(root, 15));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('6 plus 4 is 10. Then 10 plus 5 is 15. 9 plus 6 is 15.');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(root.querySelector('.rest')).not.toBeNull();
    const s = deserialize(storage.getItem('funtimemath:profile:sparkle')!);
    expect(s.skills[SKILL]!.stages.counters!.window).toEqual([true]);
    expect(s.skills['g1-add-across-10']!.stages.counters!.window).toEqual([]);
  });

  it('a helped wrong first part outlines the 6\'s four empty boxes; a wrong total brings the work', async () => {
    const { root, said } = await open([other(9, 6)]);
    await until(() => padButton(root, 0) !== null);
    click(padButton(root, 3));
    expect(root.querySelectorAll('[data-cell="more"]')).toHaveLength(4);
    await vi.advanceTimersByTimeAsync(3000);
    expect(said().at(-1)).toBe('Look at the empty boxes. What goes with 6 to make 10?');
    click(padButton(root, 4));
    await until(() => keys(root).length === 21);
    await vi.advanceTimersByTimeAsync(10);
    click(padButton(root, 14));
    expect(root.querySelector('.work')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(said().at(-1)).toBe("Let's look together. Break apart the 9 into 4 and 5. 4 goes with 6. That makes a 10. What's a 10 and a 5 called?");
  });

  describe('a hidden picture gives nothing away', () => {
    /** Every distinct state of the page from the tile's tap until the question is asked, then (`answer`) after a tap on that key. */
    async function pages(q: QuestionSpec, kind: AnswerKind, answer: number | null) {
      const { root, said } = await open([q], kind);
      const seen: string[] = [];
      const look = () => {
        expect(root.querySelectorAll('.picture.room [data-cell]')).toHaveLength(0);
        const html = pageMarkup(root);
        if (seen.at(-1) !== html) seen.push(html);
      };
      for (let t = 0; t < 2000 || padButton(root, 0) === null; t += 10) {
        look();
        await vi.advanceTimersByTimeAsync(10);
      }
      look();
      if (answer !== null) {
        click(padButton(root, answer));
        look();
        await vi.advanceTimersByTimeAsync(10);
        look();
        expect(said().at(-1)).toBe('Next one.');
      }
      return seen;
    }

    it('blank stage: the whole page is the same for 9 + 6, 4 + 9 and 7 + 5, with no counter in it, asked and through an unhelped miss', async () => {
      const a = await pages(other(9, 6, 'blank'), 'check', 0);
      expect(a.some((html) => html.includes('num-btn'))).toBe(true);
      for (const html of a) expect(html).not.toMatch(/data-cell/);
      expect(await pages(other(4, 9, 'blank'), 'check', 0)).toEqual(a);
      expect(await pages(other(7, 5, 'blank'), 'check', 0)).toEqual(a);
    });

    /** Every distinct markup of the picture (its kept place at a written stage), asked and through an unhelped miss. */
    async function pictures(q: QuestionSpec) {
      const { root, said } = await open([q], 'check');
      const seen: string[] = [];
      const look = () => {
        const pics = [...root.querySelectorAll('.mtm-stage .picture')];
        for (const p of pics) expect(p.querySelectorAll('[data-cell]'), q.itemKey).toHaveLength(0);
        const html = pics.map((p) => pageMarkup(p as HTMLElement)).join('');
        if (seen.at(-1) !== html) seen.push(html);
      };
      for (let t = 0; t < 2000 || padButton(root, 0) === null; t += 10) {
        look();
        await vi.advanceTimersByTimeAsync(10);
      }
      look();
      // 0 is wrong for every fact and stage (no total and no first number is 0).
      click(padButton(root, 0));
      look();
      await vi.advanceTimersByTimeAsync(10);
      look();
      expect(said().at(-1)).toBe('Next one.');
      return seen;
    }

    it('blank, numerals and missing: the picture\'s markup is the same for 9 + 6, 4 + 9, 7 + 5, 6 + 5 and 2 + 9, asked and after an unhelped miss, with no counter', async () => {
      for (const stage of ['blank', 'numerals', 'missing'] as const) {
        const first = await pictures(other(9, 6, stage));
        expect(first.length, stage).toBeGreaterThan(0);
        expect(first.every((html) => html.includes('picture make-ten')), stage).toBe(true);
        for (const [a, b] of [[4, 9], [7, 5], [6, 5], [2, 9]] as const) expect(await pictures(other(a, b, stage)), `${a} + ${b} ${stage}`).toEqual(first);
      }
    });

    it('numerals and missing stages: the model\'s kept place holds no counter', async () => {
      for (const stage of ['numerals', 'missing'] as const) {
        const seen = await pages(other(9, 6, stage), 'check', 0);
        for (const html of seen) expect(html, stage).toContain('picture make-ten room');
      }
    });
  });

  it('a save from before the other way existed still opens, and Make-ten mover is in the hub', async () => {
    const storage = createMemoryStorage();
    const raw = JSON.parse(sparkleWithMakeTen());
    delete raw.skills[SKILL];
    storage.setItem('funtimemath:profile:sparkle', JSON.stringify(raw));
    const { root } = mountApp({ storage });
    click(root.querySelector('.card.sparkle'));
    expect(root.querySelector(`.tile[data-game="${GAME}"]`)).not.toBeNull();
    expect(deserialize(serialize(deserialize(storage.getItem('funtimemath:profile:sparkle')!))).skills[SKILL]).toBeDefined();
  });
});
