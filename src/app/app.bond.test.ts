// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChildState, createMemoryStorage, deserialize, serialize, suggestedGame, type AnswerKind, type QuestionSpec, type SkillId } from '../engine';
import { SPLIT_MOVE_MS } from '../games/bond-builder/present';
import { bondQuestion, click, mountApp, padButton, passCounters, planOf, questionStep, setHidden, splitVisible } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

/** Rex with Bond builder open (k-see-to-5 counters passed), plus any skills given passed at counters. */
function rexWithBond(...passed: SkillId[]) {
  const storage = createMemoryStorage();
  // Bond builder's split skills open once the join before them passes counters (rules R105).
  const state = (['k-see-to-5', 'k-join-to-5', ...passed] as SkillId[]).reduce((s, skill) => passCounters(s, skill, NOW), createChildState('rex'));
  storage.setItem('funtimemath:profile:rex', serialize(state));
  return storage;
}

async function openBond(question: QuestionSpec, kind: AnswerKind = 'practice', options: { lineMs?: number; storage?: ReturnType<typeof createMemoryStorage> } = {}) {
  const storage = options.storage ?? rexWithBond();
  const app = mountApp({ storage, lineMs: options.lineMs ?? 400, plan: () => planOf(questionStep(question, kind)) });
  click(app.root.querySelector('.card.rex'));
  await vi.advanceTimersByTimeAsync(3000);
  const before = app.speech.log.length;
  click(app.root.querySelector('.tile[data-game="bond-builder"]'));
  const lines = () => app.speech.log.slice(before).filter((l) => l.text !== '');
  return { ...app, lines, said: () => lines().map((l) => l.text) };
}

const splitTarget = (root: HTMLElement) => root.querySelector('[data-present]');
const coverOn = (root: HTMLElement) => root.querySelector('[data-cover]')?.getAttribute('visibility') === 'visible';

/** Step until the pad appears; returns how long that took. */
async function untilPad(root: HTMLElement, limit = 5000): Promise<number> {
  for (let t = 0; t < limit; t++) {
    if (root.querySelector('.num-btn')) return t;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('the pad never appeared');
}

describe('Bond builder in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  describe('a check or placement question looks and sounds exactly like practice until the answer', () => {
    /** Everything seen or heard up to the first answer, tick by tick; counters are tapped at `tapAt`. */
    async function trace(q: QuestionSpec, kind: AnswerKind, tapAt: readonly number[]): Promise<string[]> {
      const { root, speech } = await openBond(q, kind);
      const from = speech.log.length - 1; // includes the unlock line, the same for every run
      const frames: string[] = [];
      for (let t = 0; t < 8000; t += 20) {
        if (tapAt.includes(t)) click(splitTarget(root));
        const frame = `${root.innerHTML}\n${speech.log
          .slice(from)
          .map((l) => `${l.text}:${l.outcome}`)
          .join('|')}`;
        if (frames.at(-1) !== frame) frames.push(frame);
        await vi.advanceTimersByTimeAsync(20);
      }
      return frames;
    }
    const cases: Record<string, [QuestionSpec, number[]]> = {
      // The first tap comes during "Here are 5." and does nothing; the second splits.
      counters: [bondQuestion({ total: 5, part: 2 }), [200, 1000]],
      'counters, a part of 0': [bondQuestion({ total: 4, part: 0, skill: 'g1-pairs-to-10', frame: 'ten-frame' }), [1000]],
      blank: [bondQuestion({ total: 5, part: 2, stage: 'blank', showCounters: false, needsHearing: true }), []],
      numerals: [bondQuestion({ total: 8, part: 3, stage: 'numerals', frame: null, showCounters: false, equation: 'numerals' }), []],
      missing: [bondQuestion({ total: 8, part: 3, stage: 'missing', frame: null, showCounters: false, equation: 'missing-part' }), []],
      fast: [bondQuestion({ total: 4, part: 1, stage: 'fast', flashMs: 1000 }), []],
    };
    for (const [name, [q, tapAt]] of Object.entries(cases)) {
      it(name, async () => {
        const practice = await trace(q, 'practice', tapAt);
        expect(practice.length).toBeGreaterThan(1);
        expect(practice.at(-1)).toContain('num-btn');
        expect(await trace(q, 'check', tapAt)).toEqual(practice);
        expect(await trace(q, 'placement', tapAt)).toEqual(practice);
      });
    }
  });

  describe('nothing on the page gives the covered part away before the answer', () => {
    /** The page, tick by tick, from `from` ms after the session starts until the pad is up; the written total (in the bond) is left out. */
    async function pageTrace(q: QuestionSpec, tapAt: number | null, until = 4000): Promise<string[]> {
      const { root } = await openBond(q);
      const frames: string[] = [];
      for (let t = 0; t < until; t += 10) {
        if (t === tapAt) click(splitTarget(root));
        // The written total (in the bond's top circle and its description) may differ; nothing else may.
        const page = root.innerHTML.replace(/(data-value="total"[^>]*>)\d+</g, '$1N<').replace(/number bond: total \d+/g, 'number bond: total N');
        if (t > (tapAt ?? -1) && frames.at(-1) !== page) frames.push(page);
        await vi.advanceTimersByTimeAsync(10);
      }
      return frames;
    }

    it('counters stage: from the split to the answer, 9 = 2 + ? and 7 = 2 + ? look the same', async () => {
      const seven = await pageTrace(bondQuestion({ total: 7, part: 2 }), 1000);
      expect(seven.at(-1)).toContain('num-btn');
      expect(seven.join('')).not.toMatch(/data-group="rest"[^>]*>\s*<circle/);
      expect(await pageTrace(bondQuestion({ total: 9, part: 2 }), 1000)).toEqual(seven);
    });

    it('fast stage: before, during and after the flash, 5 = 1 + ? and 4 = 1 + ? differ only in the written total', async () => {
      const fast = (total: number) => bondQuestion({ total, part: 1, stage: 'fast', flashMs: 1000 });
      const four = await pageTrace(fast(4), null);
      expect(four.length).toBeGreaterThan(2);
      expect(four.at(-1)).toContain('num-btn');
      expect(await pageTrace(fast(5), null)).toEqual(four);
    });
  });

  describe('the tap to split waits for "Here are N." to finish', () => {
    it('a tap during the line does nothing and does not cut it off; after it, the tap splits', async () => {
      const { root, lines } = await openBond(bondQuestion({ total: 5, part: 2 }), 'practice', { lineMs: 1000 });
      await vi.advanceTimersByTimeAsync(300);
      click(splitTarget(root));
      expect(root.querySelector('.moving')).toBeNull();
      expect(splitTarget(root)).not.toBeNull();
      await vi.advanceTimersByTimeAsync(800);
      expect(lines().map((l) => `${l.text}:${l.outcome}`)).toEqual(['Here are 5.:ended']);
      click(splitTarget(root));
      expect(root.querySelectorAll('.moving')).toHaveLength(1);
    });

    it('when speech fails, the tap is open at once', async () => {
      const storage = rexWithBond();
      const app = mountApp({ storage, lineMs: 1000, plan: () => planOf(questionStep(bondQuestion({ total: 5, part: 2 }))) });
      click(app.root.querySelector('.card.rex'));
      await vi.advanceTimersByTimeAsync(3000);
      app.speech.setFailing(true);
      click(app.root.querySelector('.tile[data-game="bond-builder"]'));
      await vi.advanceTimersByTimeAsync(20);
      click(splitTarget(app.root));
      expect(app.root.querySelectorAll('.moving')).toHaveLength(1);
    });

    it('after hide and return the line is said again, and the tap waits for it again', async () => {
      const { root, lines } = await openBond(bondQuestion({ total: 5, part: 2 }), 'practice', { lineMs: 1000 });
      await vi.advanceTimersByTimeAsync(1100); // heard once: the tap is open
      setHidden(true);
      await vi.advanceTimersByTimeAsync(500);
      setHidden(false);
      await vi.advanceTimersByTimeAsync(300);
      click(splitTarget(root));
      expect(root.querySelector('.moving')).toBeNull();
      await vi.advanceTimersByTimeAsync(800);
      expect(lines().map((l) => `${l.text}:${l.outcome}`)).toEqual(['Here are 5.:ended', 'Here are 5.:ended']);
      click(splitTarget(root));
      expect(root.querySelectorAll('.moving')).toHaveLength(1);
    });
  });

  describe('the tap to split', () => {
    it('nothing is asked before the tap, and taps anywhere but the counters do nothing', async () => {
      const { root, said } = await openBond(bondQuestion({ total: 5, part: 2 }));
      await vi.advanceTimersByTimeAsync(5000);
      expect(said()).toEqual(['Here are 5.']);
      expect(root.querySelectorAll('.pad.off')).toHaveLength(1);
      expect(root.querySelector('.num-btn')).toBeNull();
      click(root.querySelector('.pad'));
      click(root.querySelector('.bb-stage'));
      await vi.advanceTimersByTimeAsync(2000);
      expect(splitTarget(root)).not.toBeNull();
      expect(root.querySelector('.moving, [data-cover]')).toBeNull();
      expect(said()).toEqual(['Here are 5.']);
    });

    it('the part moves out as one group and the rest is covered; then the question is asked and the pad appears', async () => {
      const { root, said } = await openBond(bondQuestion({ total: 5, part: 2 }));
      await vi.advanceTimersByTimeAsync(1000);
      click(splitTarget(root));
      expect(splitTarget(root)).toBeNull();
      const moving = root.querySelectorAll('.moving');
      expect(moving).toHaveLength(1);
      expect(moving[0]!.getAttribute('data-group')).toBe('part');
      expect(moving[0]!.querySelectorAll('[data-cell]')).toHaveLength(2);
      expect(coverOn(root)).toBe(true);
      expect(root.querySelector('.num-btn')).toBeNull();
      const waited = await untilPad(root);
      expect(waited).toBeGreaterThanOrEqual(SPLIT_MOVE_MS);
      expect(waited).toBeLessThan(SPLIT_MOVE_MS + 50);
      expect(root.querySelector('.moving')).toBeNull();
      expect(coverOn(root)).toBe(true);
      expect(said()).toEqual(['Here are 5.', `The total is 5. One part is 2. What's the other part?`]);
    });

    it('with reduced motion the split appears in place and the question is asked at once', async () => {
      const storage = rexWithBond();
      const app = mountApp({ storage, lineMs: 400, reducedMotion: true, plan: () => planOf(questionStep(bondQuestion({ total: 5, part: 2 }))) });
      click(app.root.querySelector('.card.rex'));
      await vi.advanceTimersByTimeAsync(3000);
      const before = app.speech.log.length;
      click(app.root.querySelector('.tile[data-game="bond-builder"]'));
      await vi.advanceTimersByTimeAsync(1000);
      click(splitTarget(app.root));
      const waited = await untilPad(app.root);
      expect(waited).toBeLessThan(5);
      expect(coverOn(app.root)).toBe(true);
      expect(app.speech.log.slice(before).map((l) => l.text)).toEqual(['Here are 5.', `The total is 5. One part is 2. What's the other part?`]);
      await vi.advanceTimersByTimeAsync(1000);
      click(padButton(app.root, 3));
      // The question was asked at the tap: the answer is timed from there.
      expect(deserialize(storage.getItem('funtimemath:profile:rex')!).skills['k-split-to-5']!.stages.counters!.recentResponseMs).toEqual([waited + 1000]);
    });

    it('records the answer, timed from when the question was asked', async () => {
      const storage = rexWithBond();
      const { root } = await openBond(bondQuestion({ total: 5, part: 2 }), 'practice', { storage });
      await vi.advanceTimersByTimeAsync(4000); // the tap is untimed: waiting here does not count
      click(splitTarget(root));
      await untilPad(root);
      await vi.advanceTimersByTimeAsync(2000);
      click(padButton(root, 3));
      const counters = deserialize(storage.getItem('funtimemath:profile:rex')!).skills['k-split-to-5']!.stages.counters!;
      expect(counters.window).toEqual([true]);
      expect(counters.recentResponseMs).toEqual([2000]);
      // Right first try: the cover lifts and the celebration restates the maths.
      expect(root.querySelector('[data-cover]')).toBeNull();
      expect(root.querySelector('.celebrate .maths')!.textContent).toBe('2+3=5');
    });

    it('hidden before the tap: "Here are 5." is said again on return, and still nothing is asked', async () => {
      const { root, lines } = await openBond(bondQuestion({ total: 5, part: 2 }), 'practice', { lineMs: 1000 });
      await vi.advanceTimersByTimeAsync(300);
      setHidden(true);
      await vi.advanceTimersByTimeAsync(2000);
      setHidden(false);
      await vi.advanceTimersByTimeAsync(3000);
      expect(lines().map((l) => `${l.text}:${l.outcome}`)).toEqual(['Here are 5.:cancelled', 'Here are 5.:ended']);
      expect(root.querySelector('.num-btn')).toBeNull();
      click(splitTarget(root));
      await untilPad(root);
      expect(lines().at(-1)!.text).toBe(`The total is 5. One part is 2. What's the other part?`);
    });

    it('hidden while the part moves out: on return the move runs again in full, then the question is asked once', async () => {
      const { root, said } = await openBond(bondQuestion({ total: 5, part: 2 }));
      await vi.advanceTimersByTimeAsync(1000);
      click(splitTarget(root));
      await vi.advanceTimersByTimeAsync(200);
      setHidden(true);
      await vi.advanceTimersByTimeAsync(3000);
      expect(root.querySelector('.num-btn')).toBeNull();
      setHidden(false);
      expect(root.querySelectorAll('.moving')).toHaveLength(1);
      const waited = await untilPad(root);
      expect(waited).toBeGreaterThanOrEqual(SPLIT_MOVE_MS);
      await vi.advanceTimersByTimeAsync(2000);
      expect(said()).toEqual(['Here are 5.', `The total is 5. One part is 2. What's the other part?`]);
    });

    it('a helped wrong first try lifts the cover for the fix; no buzzer and no "wrong"', async () => {
      const { root, said } = await openBond(bondQuestion({ total: 7, part: 2 }));
      await vi.advanceTimersByTimeAsync(1000);
      click(splitTarget(root));
      await untilPad(root);
      click(padButton(root, 4));
      expect(root.querySelector('[data-cover]')).toBeNull();
      expect(splitVisible(root)).toBe(true);
      expect(root.querySelector('[data-group="rest"]')!.querySelectorAll('[data-cell]')).toHaveLength(5);
      await vi.advanceTimersByTimeAsync(2000);
      expect(said().at(-1)).toBe("Let's look together. The total is 7. One part is 2. What's the other part?");
    });

    it('a wrong fix shows the answer with the model, and is saved as a second miss', async () => {
      const storage = rexWithBond('k-split-to-5', 'k-see-6-to-10', 'k-join-to-10', 'k-split-to-10');
      const blank = bondQuestion({ total: 7, part: 2, stage: 'blank', showCounters: false, needsHearing: true });
      const { root, said } = await openBond(blank, 'practice', { storage });
      await vi.advanceTimersByTimeAsync(1500);
      click(padButton(root, 4));
      await vi.advanceTimersByTimeAsync(1500);
      click(padButton(root, 1));
      expect(root.querySelector('.num-btn')).toBeNull();
      expect(root.querySelector('[data-cover]')).toBeNull();
      expect(root.querySelectorAll('[data-group="rest"] [data-cell]')).toHaveLength(5);
      await vi.advanceTimersByTimeAsync(1000);
      expect(said().at(-1)).toBe("It's 5. 2 and 5 make 7.");
      // The engine keeps a second miss (secondTryCorrect: false) as the item shown one stage lower.
      const saved = deserialize(storage.getItem('funtimemath:profile:rex')!);
      expect(saved.skills['k-split-to-10']!.stages.blank!.window).toEqual([false]);
      expect(saved.itemDrops).toEqual([{ skill: 'k-split-to-10', itemKey: 'bond:7=2+?', fact: { kind: 'bond', total: 7, part: 2 }, homeStage: 'blank', shownAt: 'counters' }]);
    });

    it('leaving the session while the part moves out leaves no timer or speech behind', async () => {
      /** Leave from the session (after splitting, or not); returns the timers pending at once, and what is said after. */
      async function leave(split: boolean) {
        const { root, speech } = await openBond(bondQuestion({ total: 5, part: 2 }));
        await vi.advanceTimersByTimeAsync(1000);
        if (split) click(splitTarget(root));
        await vi.advanceTimersByTimeAsync(100);
        if (split) expect(root.querySelectorAll('.moving')).toHaveLength(1);
        click(root.querySelector('[aria-label="Back to the games"]'));
        const pending = vi.getTimerCount();
        const left = speech.log.length;
        // Long enough for the speaker's own per-line safety timeouts to run out too.
        await vi.advanceTimersByTimeAsync(20_000);
        expect(root.querySelector('.hub')).not.toBeNull();
        expect(speech.log.slice(left).map((l) => `${l.text}:${l.outcome}`)).toEqual(['Pick a game!:ended']);
        expect(vi.getTimerCount()).toBe(0);
        return pending;
      }
      // Leaving mid-move keeps nothing more pending than leaving before the tap (only speech's own timers).
      expect(await leave(true)).toBe(await leave(false));
    });

    it('an unhelped wrong first try reveals nothing: "Next one."', async () => {
      const { root, said } = await openBond(bondQuestion({ total: 7, part: 2 }), 'check');
      await vi.advanceTimersByTimeAsync(1000);
      click(splitTarget(root));
      await untilPad(root);
      click(padButton(root, 4));
      expect(coverOn(root)).toBe(true);
      await vi.advanceTimersByTimeAsync(300);
      expect(said().at(-1)).toBe('Next one.');
    });
  });

  describe('the fast stage', () => {
    // Animation frames every 16 ms, so the paint before the flash is timed (two frames: 32 ms).
    const PAINT_MS = 32;
    beforeEach(() => {
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 16) as unknown as number);
      vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
    });
    afterEach(() => void vi.unstubAllGlobals());
    /** Step the clock in 1 ms ticks and measure how long the split picture shows from the next time it appears. */
    async function measureFlash(root: HTMLElement): Promise<number> {
      let shownAt: number | null = null;
      for (let t = 0; t < 10_000; t++) {
        const visible = splitVisible(root);
        if (shownAt === null && visible) shownAt = t;
        if (shownAt !== null && !visible) return t - shownAt;
        await vi.advanceTimersByTimeAsync(1);
      }
      throw new Error('the flash never ended');
    }
    const fast = bondQuestion({ total: 4, part: 1, stage: 'fast', flashMs: 1000 });

    it('says "Look!", then the already-split picture shows for flashMs (timed from when it is painted), then asks', async () => {
      const { root, said } = await openBond(fast, 'practice', { lineMs: 300 });
      expect(splitTarget(root)).toBeNull();
      // The flash is timed from when the picture is painted, so it is on screen for the paint plus exactly flashMs.
      expect(await measureFlash(root)).toBe(PAINT_MS + fast.flashMs!);
      expect(said()).toEqual(['Look!', `The total is 4. One part is 1. What's the other part?`]);
      expect(root.querySelector('.bond-numerals [data-value="total"]')!.textContent).toBe('4');
      const other = await openBond({ ...fast, flashMs: 500 }, 'practice', { lineMs: 300 });
      expect(await measureFlash(other.root)).toBe(PAINT_MS + 500);
    });

    it('hidden during the flash: presented again once, with a full-length flash', async () => {
      const { root, said } = await openBond(fast, 'practice', { lineMs: 300 });
      await vi.advanceTimersByTimeAsync(700); // "Look!" has ended; the picture is showing
      expect(splitVisible(root)).toBe(true);
      setHidden(true);
      await vi.advanceTimersByTimeAsync(500);
      setHidden(false);
      expect(await measureFlash(root)).toBe(PAINT_MS + fast.flashMs!);
      expect(said().filter((t) => t === 'Look!')).toHaveLength(2);
    });
  });

  it('the voice gate applies at the blank stage: muted, the answer does not count', async () => {
    const storage = rexWithBond('k-split-to-5');
    const blank = bondQuestion({ total: 5, part: 2, stage: 'blank', showCounters: false, needsHearing: true });
    const { root, speech } = await openBond(blank, 'practice', { storage });
    speech.setFailing(true);
    click(root.querySelector('.repeat'));
    await vi.advanceTimersByTimeAsync(500);
    click(padButton(root, 3));
    const stage = () => deserialize(storage.getItem('funtimemath:profile:rex')!).skills['k-split-to-5']!.stages.blank!;
    expect(stage().scoredAnswers).toBe(0);
  });

  it('the blank stage, heard, is scored', async () => {
    const storage = rexWithBond('k-split-to-5');
    const blank = bondQuestion({ total: 5, part: 2, stage: 'blank', showCounters: false, needsHearing: true });
    const { root, said } = await openBond(blank, 'practice', { storage });
    await vi.advanceTimersByTimeAsync(1500);
    expect(said()).toEqual([`Picture 5 counters. The total is 5. One part is 2. What's the other part?`]);
    click(padButton(root, 3));
    expect(deserialize(storage.getItem('funtimemath:profile:rex')!).skills['k-split-to-5']!.stages.blank!.scoredAnswers).toBe(1);
  });

  it('equal parts are celebrated as two groups', async () => {
    const { root, said } = await openBond(bondQuestion({ total: 6, part: 3 }));
    await vi.advanceTimersByTimeAsync(1000);
    click(splitTarget(root));
    await untilPad(root);
    await vi.advanceTimersByTimeAsync(1000);
    click(padButton(root, 3));
    await vi.advanceTimersByTimeAsync(1000);
    expect(said()).toEqual(['Here are 6.', `The total is 6. One part is 3. What's the other part?`, '3 and 3 make 6. Two groups of 3 is 6.']);
    expect(root.querySelector('.celebrate .maths')!.textContent).toBe('3+3=6');
  });

  it('zero parts: an empty group, or nothing under the cover', async () => {
    const pairs = { skill: 'g1-pairs-to-10', frame: 'ten-frame' } as const;
    const none = await openBond(bondQuestion({ total: 6, part: 0, ...pairs }));
    await vi.advanceTimersByTimeAsync(1000);
    click(splitTarget(none.root));
    await untilPad(none.root);
    expect(none.root.querySelectorAll('[data-group="part"] [data-cell]')).toHaveLength(0);
    expect(none.root.querySelectorAll('[data-tray="part"]')).toHaveLength(1);
    click(padButton(none.root, 6));
    await vi.advanceTimersByTimeAsync(1000);
    expect(none.said()).toEqual(['Here are 6.', `The total is 6. One part is 0. What's the other part?`, '0 and 6 make 6.']);

    const all = await openBond(bondQuestion({ total: 6, part: 6, ...pairs }));
    await vi.advanceTimersByTimeAsync(1000);
    click(splitTarget(all.root));
    await untilPad(all.root);
    expect(all.root.querySelectorAll('[data-group="rest"] [data-cell]')).toHaveLength(0);
    expect(coverOn(all.root)).toBe(true);
    click(padButton(all.root, 0));
    await vi.advanceTimersByTimeAsync(1000);
    expect(all.root.querySelector('[data-cover]')).toBeNull();
    expect(all.said()).toEqual(['Here are 6.', `The total is 6. One part is 6. What's the other part?`, '6 and 0 make 6.']);
  });
});

describe('the hub and placement with Bond builder', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('shows every game he has unlocked (Match maker opens with Bond builder), each with its own place in his world', async () => {
    const storage = rexWithBond();
    const { root } = mountApp({ storage });
    click(root.querySelector('.card.rex'));
    const tiles = [...root.querySelectorAll<HTMLElement>('.tile')];
    expect(tiles.map((t) => t.dataset.game)).toEqual(['flash-frame', 'bond-builder', 'match-maker', 'many-ways']);
    // Each tile is named for its game, for a screen reader; the name written on it is hidden from one, so it is said once.
    expect(tiles.map((t) => t.getAttribute('aria-label'))).toEqual(['Flash frame', 'Bond builder', 'Match maker', 'Many ways']);
    expect(tiles.map((t) => t.textContent)).toEqual(['Flash frame', 'Bond builder', 'Match maker', 'Many ways']);
    expect(tiles.map((t) => t.querySelector('.tile-name')!.getAttribute('aria-hidden'))).toEqual(['true', 'true', 'true', 'true']);
    // Each picture is a different place in Rex's world (the dinosaurs theme's art).
    expect(tiles.map((t) => t.querySelector('.tile-place > svg')!.getAttribute('data-place'))).toEqual(['peeking-cave', 'log-bridge', 'footprint-flat', 'fossil-slabs']);
    // The highlight rule is unchanged: the engine's suggestion, which is shown.
    const state = deserialize(storage.getItem('funtimemath:profile:rex')!);
    expect(root.querySelectorAll('.tile.highlighted')).toHaveLength(1);
    expect(root.querySelector('.tile.highlighted')!.getAttribute('data-game')).toBe(suggestedGame(state, NOW));
  });

  it('a new Rex sees only Flash frame', () => {
    const { root } = mountApp();
    click(root.querySelector('.card.rex'));
    expect([...root.querySelectorAll<HTMLElement>('.tile')].map((t) => t.dataset.game)).toEqual(['flash-frame']);
  });

  it('Sparkle plays her Bond builder placement sets through the app', async () => {
    const storage = createMemoryStorage();
    const { root } = mountApp({ storage });
    click(root.querySelector('.card.sparkle'));
    await vi.advanceTimersByTimeAsync(3000);
    expect([...root.querySelectorAll<HTMLElement>('.tile')].map((t) => t.dataset.game)).toEqual(['flash-frame', 'bond-builder', 'match-maker', 'steady-scale', 'many-ways', 'story-boxes', 'equal-cuts', 'bridge-builder']);
    click(root.querySelector('.tile[data-game="bond-builder"]'));
    let splits = 0;
    for (let i = 0; i < 800 && !root.querySelector('.rest'); i++) {
      await vi.advanceTimersByTimeAsync(250);
      const target = splitTarget(root);
      if (target) {
        splits++;
        click(target);
        continue;
      }
      const pad = root.querySelector('.num-btn');
      if (pad) click(pad);
      const go = root.querySelector('.continue');
      if (go) click(go);
    }
    expect(root.querySelector('.rest')).not.toBeNull();
    // Four kindergarten skills are placed here now, joins first (rules R105): 16 questions, so one
    // session (12 to 15 questions) decides the first three; a split is tapped in each split question.
    expect(splits).toBeGreaterThanOrEqual(4);
    const saved = deserialize(storage.getItem('funtimemath:profile:sparkle')!);
    for (const skill of ['k-join-to-5', 'k-split-to-5', 'k-join-to-10'] as const) {
      expect(saved.skills[skill]!.placement!.status, skill).not.toBe('pending');
    }
    expect(saved.skills['k-split-to-10']!.placement!.results.length).toBeLessThanOrEqual(3);
    expect(saved.sessionsFinished).toBe(1);
  });
});
