// @vitest-environment happy-dom
// Make-ten mover in the running app: the next ten, adding across it on the tens and ones pad, the
// moments around the group move (leaving, hiding, speech), and the guard against a repeat tap.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, deserialize, serialize, type AnswerKind, type QuestionSpec, type SkillId } from '../engine';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS } from '../games/make-ten-mover';
import { PAD_GUARD_MS } from './pad-guard';
import { addQuestion, click, mountApp, padButton, pageMarkup, passCounters, planOf, questionStep, seeQuestion, setHidden, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const GAME = 'make-ten-mover';

const nextTen = (n: number, stage: QuestionSpec['stage'] = 'counters') => buildQuestion({ skill: 'g1-next-ten', stage, fact: { kind: 'next-ten', n }, flashMs: 3000 });
/** Five and five (9 + 6): nothing moves between its parts. */
const fives = (a: number, b: number) => buildQuestion({ skill: 'g1-add-across-10-five-and-five', stage: 'counters', fact: { kind: 'add', a, b, split: 'fives' }, flashMs: 3000 });
const across = (a: number, b: number, stage: QuestionSpec['stage'] = 'counters') =>
  buildQuestion({ skill: 'g1-add-across-next-ten', stage, fact: { kind: 'add-across', a, b }, flashMs: 3000 });

/** Sparkle with Make-ten mover unlocked, and these skills' stages open for practice (counters passed for `passed`). */
function sparkle(open: SkillId[] = [], passed: SkillId[] = []) {
  const storage = createMemoryStorage();
  let state = deserialize(sparkleWithMakeTen());
  for (const skill of passed) state = passCounters(state, skill, NOW);
  const raw = JSON.parse(serialize(state));
  for (const skill of open) {
    const counters = raw.skills[skill].stages.counters;
    raw.skills[skill].stages.counters = { ...counters, status: 'practice' };
  }
  storage.setItem('funtimemath:profile:sparkle', JSON.stringify(raw));
  return storage;
}
const saved = (storage: ReturnType<typeof createMemoryStorage>) => deserialize(storage.getItem('funtimemath:profile:sparkle')!);

async function open(questions: QuestionSpec[], options: { kind?: AnswerKind; reducedMotion?: boolean; storage?: ReturnType<typeof createMemoryStorage>; lineMs?: number; game?: string } = {}) {
  const storage = options.storage ?? sparkle(['g1-next-ten', 'g1-add-across-next-ten']);
  const game = GAME;
  const app = mountApp({
    storage,
    lineMs: options.lineMs ?? 400,
    reducedMotion: options.reducedMotion ?? false,
    games: ['flash-frame', 'bond-builder', GAME],
    plan: () => ({ game, steps: questions.map((q) => questionStep(q, options.kind ?? 'practice')) }),
  });
  click(app.root.querySelector('.card.sparkle'));
  await vi.advanceTimersByTimeAsync(3000);
  const before = app.speech.log.length;
  click(app.root.querySelector(`.tile[data-game="${game}"]`));
  const said = () => app.speech.log.slice(before).map((l) => l.text).filter((t) => t !== '');
  const lines = () => app.speech.log.slice(before).filter((l) => l.text !== '');
  return { ...app, storage, said, lines };
}

const keys = (root: HTMLElement) => [...root.querySelectorAll('.num-btn[data-value]')].map((b) => Number(b.getAttribute('data-value')));
/** A group under way: highlighted before its move (R49, R131), or moving. */
const moving = (root: HTMLElement) => root.querySelector('.make-ten .moving, .make-ten .held') !== null;
const tensKey = (root: HTMLElement, row: 'tens' | 'ones', v: number) => root.querySelector<HTMLElement>(`.tens-ones-pad [data-row="${row}"][data-key="${v}"]`);
const picked = (root: HTMLElement) => [...root.querySelectorAll('.tens-ones-pad [aria-pressed="true"]')].map((b) => `${b.getAttribute('data-row')}:${b.getAttribute('data-key')}`);

async function until(cond: () => boolean, limit = 5000): Promise<number> {
  for (let t = 0; t < limit; t++) {
    if (cond()) return t;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('never happened');
}

/** A real finger tap: down, up, then the click, as a browser sends them. */
function tap(el: Element | null, pointerId = 1) {
  if (!el) throw new Error('nothing to tap');
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId }));
  el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId }));
  (el as HTMLElement).click();
}

describe('Make-ten mover in the running app: within 100, and around the move', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  describe('the next ten', () => {
    it('a counters question right first time: 65 shown, how many more make 70 on the 0 to 10 pad, then the working frame filled', async () => {
      const { root, said, storage } = await open([nextTen(65)]);
      await until(() => padButton(root, 0) !== null);
      expect(keys(root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(root.querySelectorAll('.tens-and-ones [data-small-ten]')).toHaveLength(6);
      await vi.advanceTimersByTimeAsync(1500);
      expect(said()).toEqual(['Here are 65. How many more make 70?']);
      click(padButton(root, 5));
      expect(moving(root)).toBe(false);
      expect(root.querySelector('.celebrate .maths')!.textContent).toBe('65+5=70');
      expect(root.querySelectorAll('.tens-and-ones [data-working] ~ [data-counters] [data-cell="one"]')).toHaveLength(10);
      await vi.advanceTimersByTimeAsync(10);
      expect(said().at(-1)).toBe('65 and 5 make 70.');
      expect(saved(storage).skills['g1-next-ten']!.stages.counters!.window).toEqual([true]);
    });

    it('a helped wrong first try: the boxes that make 70 are outlined; a right fix is celebrated but not right first time', async () => {
      const { root, said, storage } = await open([nextTen(65)]);
      await until(() => padButton(root, 0) !== null);
      click(padButton(root, 4));
      expect(root.querySelectorAll('[data-cell="more"]')).toHaveLength(5);
      await vi.advanceTimersByTimeAsync(10);
      expect(said().at(-1)).toBe('Look at the empty boxes. How many more make 70?');
      click(padButton(root, 5));
      // A right fix is celebrated, but the question was not right first time.
      expect(root.querySelector('.celebrate .maths')!.textContent).toBe('65+5=70');
      expect(saved(storage).skills['g1-next-ten']!.stages.counters!.window).toEqual([false]);
    });
  });

  describe('the next ten: a hidden picture gives nothing away', () => {
    /**
     * Every distinct state of the whole page, from the tile's tap until the question has been asked
     * and heard, then (`answer`) just after a tap on that key. At each one, no hidden counters group
     * holds anything.
     */
    async function pages(q: QuestionSpec, kind: AnswerKind, answer: number | null) {
      const { root, said } = await open([q], { kind });
      const seen: string[] = [];
      const look = () => {
        expect(root.querySelectorAll('[data-counters][visibility="hidden"] *')).toHaveLength(0);
        expect(root.querySelectorAll('.picture.room [data-cell], .picture.room [data-small-ten]')).toHaveLength(0);
        const html = pageMarkup(root);
        if (seen.at(-1) !== html) seen.push(html);
      };
      look();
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
        // An unhelped miss: "Next one.", with nothing revealed.
        expect(said().at(-1)).toBe('Next one.');
      }
      return seen;
    }

    // 62 and 67: the same tens, different ones, so different answers (8 and 3).
    it('blank stage: before the answer the whole page is the same for 62 and 67, with no counter in it', async () => {
      const a = await pages(nextTen(62, 'blank'), 'practice', null);
      const b = await pages(nextTen(67, 'blank'), 'practice', null);
      expect(a).toEqual(b);
      expect(a.at(-1)).toContain('num-btn');
      for (const html of a) expect(html).not.toMatch(/data-cell|data-small-ten/);
    });

    it('blank stage, unhelped: through a wrong answer and "Next one." the page is the same for 62 and 67', async () => {
      const a = await pages(nextTen(62, 'blank'), 'check', 0);
      const b = await pages(nextTen(67, 'blank'), 'check', 0);
      expect(a).toEqual(b);
      for (const html of a) expect(html).not.toMatch(/data-cell|data-small-ten/);
    });

    it('blank stage: a different number of tens does not show either', async () => {
      expect(await pages(nextTen(27, 'blank'), 'check', 0)).toEqual(await pages(nextTen(87, 'blank'), 'check', 0));
    });

    it('numerals and missing stages: the model\'s kept place holds no counter', async () => {
      for (const stage of ['numerals', 'missing'] as const) {
        const seen = await pages(nextTen(65, stage), 'check', 0);
        for (const html of seen) expect(html).toContain('picture tens-and-ones room');
      }
    });

    it('the helped wrong try, the answer and the celebration still show the counters', async () => {
      const { root } = await open([nextTen(62, 'blank'), nextTen(67, 'blank')]);
      await until(() => padButton(root, 0) !== null);
      click(padButton(root, 0));
      expect(root.querySelector('[data-counters]')!.getAttribute('visibility')).toBe('visible');
      expect(root.querySelectorAll('[data-small-ten]')).toHaveLength(6);
      expect(root.querySelectorAll('[data-cell="one"]')).toHaveLength(2);
      expect(root.querySelectorAll('[data-cell="ten"]')).toHaveLength(60);
      expect(root.querySelectorAll('[data-cell="more"]')).toHaveLength(8);
      await vi.advanceTimersByTimeAsync(10);
      click(padButton(root, 1));
      // A wrong fix: the answer, with the model.
      expect(root.querySelectorAll('[data-cell="more"]')).toHaveLength(8);
      // The next question, asked with its picture hidden.
      await until(() => root.querySelector('[data-counters]')?.getAttribute('visibility') === 'hidden');
      await until(() => padButton(root, 0) !== null);
      click(padButton(root, 3));
      // The celebration: the working frame filled.
      expect(root.querySelector('.celebrate')).not.toBeNull();
      expect(root.querySelectorAll('[data-working] ~ [data-counters] [data-cell="one"]')).toHaveLength(10);
    });
  });

  describe('adding across the next ten, on the tens and ones pad', () => {
    it('87 + 7: 3 fill the ten and move as one group, then 90 and 4 is tapped as tens and ones; the celebration', async () => {
      const { root, said, storage } = await open([across(87, 7)]);
      await until(() => padButton(root, 0) !== null);
      await vi.advanceTimersByTimeAsync(1500);
      expect(said()).toEqual(['Here are 87 and 7. What goes with 87 to make 90?']);
      click(padButton(root, 3));
      expect(moving(root)).toBe(true);
      expect(root.querySelector('.pad.off')?.getAttribute('data-size')).toBe('21');
      const waited = await until(() => root.querySelector('.tens-ones-pad:not(.off)') !== null);
      expect(waited).toBeGreaterThanOrEqual(GROUP_MOVE_MS);
      expect(root.querySelectorAll('[data-small-ten]')).toHaveLength(9);
      // Nothing is picked and the readout is empty: it never hints.
      expect(picked(root)).toEqual([]);
      expect(root.querySelector('.tens-ones-readout')!.textContent).toBe('andmake');
      expect(keys(root)).toEqual([]);
      click(tensKey(root, 'tens', 90));
      expect(picked(root)).toEqual(['tens:90']);
      // The prompt is heard meanwhile (the screen is drawn again): the pick stays.
      await vi.advanceTimersByTimeAsync(1500);
      expect(said().at(-1)).toBe(`What's 90 plus 4?`);
      expect(picked(root)).toEqual(['tens:90']);
      click(tensKey(root, 'ones', 4));
      expect([...root.querySelectorAll('.celebrate .work-steps .step')].map((e) => e.textContent)).toEqual(['87+3=90', '90+4=94']);
      await vi.advanceTimersByTimeAsync(10);
      expect(said().at(-1)).toBe('87 plus 3 is 90. Then 90 plus 4 is 94. 87 plus 7 is 94.');
      expect(saved(storage).skills['g1-add-across-next-ten']!.stages.counters!.window).toEqual([true]);
    });

    it('a helped wrong total: the pad starts again with nothing picked for the fix; a wrong fix says the maths', async () => {
      const { root, said, storage } = await open([across(87, 7)]);
      await until(() => padButton(root, 0) !== null);
      click(padButton(root, 3));
      await until(() => root.querySelector('.tens-ones-pad:not(.off)') !== null);
      click(tensKey(root, 'ones', 3));
      click(tensKey(root, 'tens', 90));
      expect(picked(root)).toEqual([]);
      await vi.advanceTimersByTimeAsync(10);
      expect(said().at(-1)).toBe("Let's look together. Break apart the 7 into 3 and 4. 3 goes with 87. That makes 90. What's 90 plus 4?");
      click(tensKey(root, 'tens', 80));
      click(tensKey(root, 'ones', 4));
      await vi.advanceTimersByTimeAsync(10);
      expect(said().at(-1)).toBe("It's 94. 90 and 4 make 94.");
      expect(root.querySelector('.tens-ones-pad:not(.off)')).toBeNull();
      expect(saved(storage).skills['g1-add-across-next-ten']!.stages.counters!.window).toEqual([false]);
    });

    it('the next question starts the pad afresh', async () => {
      const { root } = await open([across(87, 7, 'numerals'), across(65, 8, 'numerals')]);
      await until(() => root.querySelector('.tens-ones-pad:not(.off)') !== null);
      click(tensKey(root, 'tens', 90));
      click(tensKey(root, 'ones', 4));
      // The celebration of the work stays for its line, then its hold (issue #33): about 7 s.
      await until(() => [...root.querySelectorAll('.numerals > .tok')].map((t) => t.textContent).join('') === '65+8=', 10_000);
      await until(() => root.querySelector('.tens-ones-pad:not(.off)') !== null);
      expect(picked(root)).toEqual([]);
      click(tensKey(root, 'ones', 3));
      expect(picked(root)).toEqual(['ones:3']);
    });
  });

  describe('around the move', () => {
    it('leaving through the home button mid-move leaves no timer or line behind, and nothing is asked', async () => {
      async function leave(during: boolean) {
        const { root, speech } = await open([addQuestion(8, 6)]);
        await until(() => padButton(root, 0) !== null);
        await vi.advanceTimersByTimeAsync(1500);
        if (during) {
          click(padButton(root, 2));
          await vi.advanceTimersByTimeAsync(200);
          expect(moving(root)).toBe(true);
        }
        click(root.querySelector('[aria-label="Back to the games"]'));
        const pending = vi.getTimerCount();
        const left = speech.log.length;
        await vi.advanceTimersByTimeAsync(20_000);
        expect(root.querySelector('.hub')).not.toBeNull();
        expect(speech.log.slice(left).map((l) => `${l.text}:${l.outcome}`)).toEqual(['Pick a game!:ended']);
        expect(vi.getTimerCount()).toBe(0);
        return pending;
      }
      expect(await leave(true)).toBe(await leave(false));
    });

    it('the page hidden mid-move: nothing is asked while hidden; on return the move runs again in full, then the total is asked once', async () => {
      const { root, said } = await open([addQuestion(8, 6)]);
      await until(() => padButton(root, 0) !== null);
      await vi.advanceTimersByTimeAsync(1500);
      click(padButton(root, 2));
      await vi.advanceTimersByTimeAsync(300);
      setHidden(true);
      await vi.advanceTimersByTimeAsync(3000);
      expect(keys(root)).toEqual([]);
      setHidden(false);
      expect(moving(root)).toBe(true);
      const waited = await until(() => keys(root).length > 0);
      expect(waited).toBeGreaterThanOrEqual(GROUP_MOVE_MS);
      await vi.advanceTimersByTimeAsync(2000);
      expect(said()).toEqual(['Here are 8 and 6. What goes with 8 to make 10?', `What's a 10 and a 4 called?`]);
    });

    it('answered while its line is still being said: the line stops as the move starts, and nothing talks over the move', async () => {
      const { root, lines } = await open([addQuestion(8, 6)], { lineMs: 3000 });
      await until(() => padButton(root, 0) !== null);
      await vi.advanceTimersByTimeAsync(500);
      expect(lines().at(-1)!.outcome).toBe('speaking');
      click(padButton(root, 2));
      expect(moving(root)).toBe(true);
      expect(lines().map((l) => `${l.text}:${l.outcome}`)).toEqual(['Here are 8 and 6. What goes with 8 to make 10?:cancelled']);
      await until(() => keys(root).length > 0);
      expect(lines().at(-1)!.text).toBe(`What's a 10 and a 4 called?`);
    });

    it('a muted prompt at the blank stage (the voice gate): the answer does not count; heard, it does', async () => {
      for (const failing of [true, false]) {
        const storage = sparkle([], ['g1-add-across-10']);
        expect(saved(storage).skills['g1-add-across-10']!.stages.blank!.status).toBe('practice');
        const { root, speech } = await open([addQuestion(8, 6, 'blank')], { storage });
        if (failing) {
          speech.setFailing(true);
          click(root.querySelector('.repeat'));
        }
        await vi.advanceTimersByTimeAsync(1500);
        click(padButton(root, 14));
        expect(saved(storage).skills['g1-add-across-10']!.stages.blank!.scoredAnswers, `failing ${failing}`).toBe(failing ? 0 : 1);
      }
    });
  });

  describe('a repeat tap cannot answer the next part', () => {
    it('with reduced motion, a double tap on the first part’s key does not answer the total; a deliberate tap does', async () => {
      // Five and five: nothing moves between its parts, so with reduced motion the 0 to 20 pad replaces the 0 to 10
      // pad at once, under the finger. (Where a group moves it is highlighted first, with no pad: below.)
      const { root, said } = await open([fives(9, 6)], { reducedMotion: true });
      await until(() => padButton(root, 0) !== null);
      await vi.advanceTimersByTimeAsync(1500);
      tap(padButton(root, 5));
      await vi.advanceTimersByTimeAsync(1);
      expect(keys(root)).toHaveLength(21);
      // The second tap of a double tap lands on the new pad, under the same finger.
      await vi.advanceTimersByTimeAsync(150);
      tap(padButton(root, 13));
      expect(keys(root)).toHaveLength(21);
      await vi.advanceTimersByTimeAsync(1500);
      expect(said().some((t) => t.startsWith("Let's look together."))).toBe(false);
      // Answers are untimed: once the guard has passed, a tap answers as usual, however long it takes.
      tap(padButton(root, 15));
      expect(root.querySelector('.celebrate')).not.toBeNull();
    });

    it('with reduced motion, where a group moves: a double tap meets no pad, as the group is highlighted first (R49, R131); the total is answered on the pad after it', async () => {
      const { root, said } = await open([addQuestion(8, 6)], { reducedMotion: true });
      await until(() => padButton(root, 0) !== null);
      await vi.advanceTimersByTimeAsync(1500);
      tap(padButton(root, 2));
      await vi.advanceTimersByTimeAsync(150);
      expect(root.querySelector('.held')).not.toBeNull();
      expect(keys(root)).toEqual([]);
      await until(() => keys(root).length === 21);
      await vi.advanceTimersByTimeAsync(1500);
      expect(said().some((t) => t.startsWith("Let's look together."))).toBe(false);
      tap(padButton(root, 14));
      expect(root.querySelector('.celebrate')).not.toBeNull();
    });

    it('a finger still down when it answered holds the next pad until it is lifted, then for the guard', async () => {
      const { root } = await open([fives(9, 6)], { reducedMotion: true });
      await until(() => padButton(root, 0) !== null);
      const key = padButton(root, 5)!;
      key.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 }));
      key.click();
      await vi.advanceTimersByTimeAsync(1);
      expect(keys(root)).toHaveLength(21);
      await vi.advanceTimersByTimeAsync(2000);
      click(padButton(root, 15));
      expect(root.querySelector('.celebrate')).toBeNull();
      document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 }));
      await vi.advanceTimersByTimeAsync(PAD_GUARD_MS);
      click(padButton(root, 15));
      expect(root.querySelector('.celebrate')).not.toBeNull();
    });

    it('a double tap on the 0 to 10 pad does not pick on the tens and ones pad that follows: the 3 are highlighted first, with no pad (R49, R131)', async () => {
      const { root } = await open([across(87, 7)], { reducedMotion: true });
      await until(() => padButton(root, 0) !== null);
      tap(padButton(root, 3));
      await vi.advanceTimersByTimeAsync(120);
      expect(root.querySelector('.held')).not.toBeNull();
      expect(root.querySelector('.tens-ones-pad:not(.off)')).toBeNull();
      expect(keys(root)).toEqual([]);
      await until(() => root.querySelector('.tens-ones-pad:not(.off)') !== null);
      expect(picked(root)).toEqual([]);
      await vi.advanceTimersByTimeAsync(PAD_GUARD_MS);
      tap(tensKey(root, 'tens', 90));
      tap(tensKey(root, 'ones', 4));
      expect(root.querySelector('.celebrate')).not.toBeNull();
    });

    it('Flash frame: a double tap on "how many" does not answer "how many more"', async () => {
      const storage = createMemoryStorage();
      const app = mountApp({ storage, lineMs: 300, plan: () => planOf(questionStep(seeQuestion({ count: 3, flashMs: 1000 }))) });
      click(app.root.querySelector('.card.rex'));
      await vi.advanceTimersByTimeAsync(3000);
      click(app.root.querySelector('.tile[data-game="flash-frame"]'));
      await until(() => padButton(app.root, 0) !== null, 10_000);
      tap(padButton(app.root, 3));
      await vi.advanceTimersByTimeAsync(150);
      tap(padButton(app.root, 3));
      expect(app.root.querySelector('[data-cell="more"]')).toBeNull();
      await vi.advanceTimersByTimeAsync(1000);
      tap(padButton(app.root, 2));
      expect(app.root.querySelector('.celebrate')).not.toBeNull();
      expect(deserialize(storage.getItem('funtimemath:profile:rex')!).skills['k-see-to-5']!.stages.counters!.window).toEqual([true]);
    });
  });
});
