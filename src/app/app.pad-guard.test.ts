// @vitest-environment happy-dom
// The pad guard in the running app, in all three games: a lost release never locks the pads, and after a
// wrong first try a quick tap on another key answers the fix (app.md, "Pad guard"; pad-guard.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createChildState, createMemoryStorage, deserialize, serialize, type QuestionSpec, type SkillId } from '../engine';
import { GUARD_AT_MOST_MS, PAD_GUARD_MS } from './pad-guard';
import { bondQuestion, click, mountApp, padButton, passCounters, planOf, questionStep, seeQuestion, setHidden, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();

async function until(cond: () => boolean, limit = 10_000): Promise<void> {
  for (let t = 0; t < limit; t++) {
    if (cond()) return;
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

/** A tap whose release never arrives: the finger went down and the click came, but no pointerup or pointercancel. */
function tapLosingRelease(el: Element | null, pointerId = 7) {
  if (!el) throw new Error('nothing to tap');
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId }));
  (el as HTMLElement).click();
}

type Game = 'flash-frame' | 'bond-builder' | 'make-ten-mover';

function storageFor(game: Game) {
  const storage = createMemoryStorage();
  if (game === 'make-ten-mover') {
    storage.setItem('funtimemath:profile:sparkle', sparkleWithMakeTen());
  } else {
    const skills: SkillId[] = game === 'bond-builder' ? ['k-see-to-5'] : [];
    storage.setItem('funtimemath:profile:rex', serialize(skills.reduce((s, skill) => passCounters(s, skill, NOW), createChildState('rex'))));
  }
  return storage;
}

/** Opens `game` on these questions and waits until the first pad is up (tapping Bond builder's split when asked). */
async function open(game: Game, questions: QuestionSpec[]) {
  const storage = storageFor(game);
  const who = game === 'make-ten-mover' ? 'sparkle' : 'rex';
  const app = mountApp({
    storage,
    lineMs: 300,
    reducedMotion: true,
    games: ['flash-frame', 'bond-builder', 'make-ten-mover'],
    plan: () => planOf(...questions.map((q) => questionStep(q))),
  });
  click(app.root.querySelector(`.card.${who}`));
  await vi.advanceTimersByTimeAsync(3000);
  const before = app.speech.log.length;
  click(app.root.querySelector(`.tile[data-game="${game}"]`));
  const said = () => app.speech.log.slice(before).map((l) => l.text).filter((t) => t !== '');
  const window_ = () => deserialize(storage.getItem(`funtimemath:profile:${who}`)!);
  return { ...app, said, saved: window_ };
}

/** Waits for a pad (tapping Bond builder's split once its line has finished), then for the question's line. */
async function untilPad(root: HTMLElement) {
  await until(() => {
    const split = root.querySelector('[data-present]');
    if (split) click(split);
    return root.querySelector('.num-btn') !== null;
  });
  await vi.advanceTimersByTimeAsync(1500);
}

/** Five and five (9 + 6): nothing moves between its parts. */
const fives = (a: number, b: number) => buildQuestion({ skill: 'g1-add-across-10-five-and-five', stage: 'counters', fact: { kind: 'add', a, b, split: 'fives' }, flashMs: 3000 });

const celebrating = (root: HTMLElement) => root.querySelector('.celebrate') !== null;

/** Each game's question, its first part's right answer, and how to reach a pad after that answer. */
const GAMES: Record<Game, { readonly questions: () => QuestionSpec[]; readonly right: number; readonly wrong: number; readonly last: number }> = {
  // Flash frame: "how many" (3), then "how many more" (2) on a pad of the same size.
  'flash-frame': { questions: () => [seeQuestion({ count: 3, flashMs: 1000 })], right: 3, wrong: 4, last: 2 },
  // Bond builder: one part; its fix is asked on the same pad.
  'bond-builder': { questions: () => [bondQuestion({ total: 5, part: 2 })], right: 3, wrong: 4, last: 3 },
  // Make-ten mover by five and five: how many are in the bottom rows (5), then the total (15) on the 0 to 20 pad,
  // straight after. (Where a group moves, it is first highlighted for a moment (R49, R131), with no pad, so the
  // next pad never comes under the answering finger there.)
  'make-ten-mover': { questions: () => [fives(9, 6)], right: 5, wrong: 6, last: 15 },
};

describe('the pad guard in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    setHidden(false);
  });

  for (const game of Object.keys(GAMES) as Game[]) {
    const { questions, right, wrong, last } = GAMES[game];
    /** Answers the first try with a release that is lost; leaves the app on the pad the child answers next. */
    async function lostRelease(root: HTMLElement) {
      if (game === 'bond-builder') {
        tapLosingRelease(padButton(root, wrong));
        await vi.advanceTimersByTimeAsync(1);
        expect(root.querySelector('.num-btn')).not.toBeNull();
      } else {
        tapLosingRelease(padButton(root, right));
        await until(() => padButton(root, last) !== null);
      }
    }

    describe(game, () => {
      it('a release lost, then the page hidden and shown: the pad still answers', async () => {
        const { root } = await open(game, questions());
        await untilPad(root);
        await lostRelease(root);
        setHidden(true);
        await vi.advanceTimersByTimeAsync(2000);
        setHidden(false);
        await untilPad(root);
        tap(padButton(root, last));
        expect(celebrating(root)).toBe(true);
      });

      it('a release lost with no event at all: a new tap once the guard has passed answers', async () => {
        const { root } = await open(game, questions());
        await untilPad(root);
        await lostRelease(root);
        await vi.advanceTimersByTimeAsync(PAD_GUARD_MS + 1000);
        tap(padButton(root, last), 2);
        expect(celebrating(root)).toBe(true);
      });

      it('a release lost, then the window blurred: even a click with no press behind it answers', async () => {
        const { root } = await open(game, questions());
        await untilPad(root);
        await lostRelease(root);
        await vi.advanceTimersByTimeAsync(PAD_GUARD_MS + 1000);
        window.dispatchEvent(new Event('blur'));
        click(padButton(root, last));
        expect(celebrating(root)).toBe(true);
      });

      it('a release lost, then pagehide, or the pointer capture lost, or nothing until the press is forgotten: a click answers', async () => {
        for (const end of ['pagehide', 'lostpointercapture', 'pointercancel', 'forgotten'] as const) {
          const { root } = await open(game, questions());
          await untilPad(root);
          await lostRelease(root);
          if (end === 'pagehide') window.dispatchEvent(new Event('pagehide'));
          if (end === 'lostpointercapture' || end === 'pointercancel') document.dispatchEvent(new PointerEvent(end, { bubbles: true, pointerId: 7 }));
          await vi.advanceTimersByTimeAsync(end === 'forgotten' ? GUARD_AT_MOST_MS + 1 : PAD_GUARD_MS + 1000);
          click(padButton(root, last));
          expect(celebrating(root), end).toBe(true);
        }
      });

      it('a resting second finger (its release lost) does not stop a tap with another', async () => {
        const { root } = await open(game, questions());
        await untilPad(root);
        root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9 }));
        tap(padButton(root, game === 'bond-builder' ? wrong : right));
        await until(() => padButton(root, last) !== null);
        await vi.advanceTimersByTimeAsync(PAD_GUARD_MS + 500);
        tap(padButton(root, last), 3);
        expect(celebrating(root)).toBe(true);
      });

      it('after a wrong first try a quick tap on another key answers the fix; a quick repeat on the same key does not', async () => {
        layOutKeys();
        for (const repeat of [true, false]) {
          const { root, said } = await open(game, questions());
          await untilPad(root);
          tap(padButton(root, wrong));
          await vi.advanceTimersByTimeAsync(1);
          expect(said().at(-1), game).toMatch(/^(Let's look together|Look at the empty boxes|Look at the bottom rows)\./);
          const lines = said().length;
          await vi.advanceTimersByTimeAsync(120);
          if (repeat) {
            // The second tap of a double tap, on the same key: it does not answer the fix.
            tap(padButton(root, wrong));
            await vi.advanceTimersByTimeAsync(PAD_GUARD_MS);
            expect(said().length).toBe(lines);
            expect(said().some((l) => l.startsWith("It's"))).toBe(false);
            expect(root.querySelector('.num-btn')).not.toBeNull();
          }
          // A child correcting at once, on another key, is not ignored.
          tap(padButton(root, right));
          if (game === 'bond-builder') expect(celebrating(root), `${game} repeat ${repeat}`).toBe(true);
          await vi.advanceTimersByTimeAsync(2000);
          expect(said().length, `${game} repeat ${repeat}`).toBeGreaterThan(lines);
          expect(said().some((l) => l.startsWith("It's"))).toBe(false);
        }
      });

      it('Tab, Alt or Shift down with no keyup never arms the guard: the pads answer, this question and the next', async () => {
        const { root, said } = await open(game, [...questions(), ...questions()]);
        await untilPad(root);
        for (const [code, key] of [
          ['Tab', 'Tab'],
          ['AltLeft', 'Alt'],
          ['ShiftLeft', 'Shift'],
        ] as const) {
          document.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true }));
        }
        tap(padButton(root, game === 'bond-builder' ? wrong : right));
        await until(() => padButton(root, last) !== null);
        await vi.advanceTimersByTimeAsync(PAD_GUARD_MS + 500);
        // A click with no press behind it (as an assistive click is), then a real tap: both are answers.
        click(padButton(root, last));
        expect(celebrating(root)).toBe(true);
        // The next question: still answering, the keys still "down" (the guard is one for the whole app).
        await until(() => !celebrating(root), 20_000);
        await untilPad(root);
        const lines = said().length;
        click(padButton(root, game === 'bond-builder' ? wrong : right));
        await vi.advanceTimersByTimeAsync(1);
        expect(said().length, game).toBeGreaterThan(lines);
      });
    });
  }

  describe('a quick tap on a different spot is an answer, not a repeat', () => {
    it('a child who knows both numbers: a second tap 150 ms after the first, on another key, answers the next part', async () => {
      layOutKeys();
      const { root } = await open('make-ten-mover', [fives(9, 6)]);
      await untilPad(root);
      tap(padButton(root, 5));
      await until(() => padButton(root, 15) !== null);
      await vi.advanceTimersByTimeAsync(150);
      tap(padButton(root, 15));
      expect(celebrating(root)).toBe(true);
    });

    it('the same spot on the next pad (a different key under the same finger) is held back', async () => {
      layOutKeys();
      const { root, said } = await open('make-ten-mover', [fives(9, 6)]);
      await untilPad(root);
      tap(padButton(root, 5));
      await until(() => padButton(root, 15) !== null);
      await vi.advanceTimersByTimeAsync(150);
      // Laid out by place, so the 0 to 20 pad's 5 is where the 0 to 10 pad's 5 was.
      tap(padButton(root, 5));
      await vi.advanceTimersByTimeAsync(1000);
      expect(said().some((l) => l.startsWith("Let's look together"))).toBe(false);
      tap(padButton(root, 15));
      expect(celebrating(root)).toBe(true);
    });
  });
});

/**
 * Gives every pad key a place on the screen (happy-dom lays nothing out): a key's place depends only on its
 * value (or its row and key), so the same value on two pads is the same spot and different values are not.
 */
function layOutKeys() {
  const original = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (!this.classList.contains('num-btn')) return original.call(this);
    const n = Number(this.dataset.value ?? this.dataset.key) + (this.dataset.row === 'tens' ? 200 : 0);
    return { left: n * 100, top: 0, right: n * 100 + 80, bottom: 80, width: 80, height: 80, x: n * 100, y: 0, toJSON: () => ({}) } as DOMRect;
  });
}
