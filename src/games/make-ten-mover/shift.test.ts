// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R19 and R85: 43 is 40 and 3, then a ten shifted, 30 and 13,
// within 50; R6 and R8: "What are the two parts?", then the other part asked as a missing part; R20: the celebration
// says "is the same as".
/**
 * Shifting a ten in Make-ten mover (issue #11 part A, issue #49; docs/teaching/make-ten-mover.md): at every
 * stage the child gives both parts of each bond. "Here are 43. What are the two parts?" (40 on the tens
 * pad), "One part is 40. What's the other part?" (3 on 0 to 10); then "Shift a ten. What are the two parts
 * now?" (30 on the tens pad), "One part is 30. What's the other part?" (13 on 0 to 20). The ten is written
 * over in place (owner decision, 2026-11-12, option A); both parts asked with the one asked now ringed is
 * picture option C of issue #49.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, getSkill, type AnswerKind, type PlanStep, type QuestionSpec, type Stage } from '../../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { GROUP_MOVE_MS, TENS_PAD, canPresent, mathsShown, padFor, partSteps, present, presentSteps, type Presentation } from './present';
import { renderMakeTenMover } from './view';

const T0 = 7_000_000;
const SKILL = 'g1-shift-a-ten';
const STAGES = ['counters', 'blank', 'numerals', 'missing'] as const;
const shift = (n: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: SKILL, stage, fact: { kind: 'shift-ten', n }, flashMs: 3000 });
function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}
const runner = (q: QuestionSpec, kind: AnswerKind = 'practice') => startSession({ game: 'make-ten-mover', steps: [stepOf(q, kind)] }, T0, presentSteps, partSteps);
/** Taps in turn; a group's move or a shown answer between them is walked through. */
function drive(s: RunnerState, taps: number[]): RunnerState {
  let r = s;
  for (const v of taps) {
    if (r.phase.kind === 'showAnswer') r = step(r, { type: 'next', now: T0 + 1 }).state;
    while (r.phase.kind === 'present') r = step(r, moved).state;
    r = step(r, { type: 'tap', value: v, now: T0 + 1 }).state;
  }
  return r;
}
const moved: RunnerEvent = { type: 'presented', now: T0 + 2 };
/** Through the ten's move, if it is moving. */
const settle = (s: RunnerState) => (s.phase.kind === 'present' ? step(s, moved).state : s);
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const pic = (p: Presentation) => (p.picture?.kind === 'shift-ten' ? { state: p.picture.state.kind, counters: p.picture.counters, total: p.picture.layout.total } : p.picture);
const tokens = (p: Presentation) =>
  p.numerals
    ?.map((t) => (t.kind === 'num' ? `${t.was != null ? `(${t.was})` : ''}${t.value}` : t.kind === 'op' ? t.text : t.kind === 'box' ? `${t.was != null ? `(${t.was})` : ''}${t.asking ? '[☐]' : '☐'}` : '→'))
    .join(' ') ?? null;
const render = (s: RunnerState) => renderMakeTenMover(document, present(s), { cheer: (d: Document) => d.createElement('span') });
const parts = (n: number) => [n - (n % 10), n % 10, n - (n % 10) - 10, (n % 10) + 10];

describe('shifting a ten: what can be presented', () => {
  it('every fact at every stage', () => {
    for (const stage of getSkill(SKILL).stages) for (const f of factsForSkill(SKILL)) expect(canPresent(buildQuestion({ skill: SKILL, stage, fact: f, flashMs: 3000 })), `${stage} ${f.kind}`).toBe(true);
  });

  it('nothing outside 21 to 49, a multiple of ten, or answers that are not the four parts', () => {
    expect(canPresent(shift(53))).toBe(false);
    expect(canPresent({ ...shift(43), fact: { kind: 'shift-ten', n: 40 }, itemKey: 'shift-ten:40', expected: [40, 0, 30, 10] })).toBe(false);
    // The two-answer form of part A is no longer asked.
    expect(canPresent({ ...shift(43), expected: [3, 13] })).toBe(false);
    expect(canPresent({ ...shift(43), skill: 'g1-next-ten' })).toBe(false);
  });

  it('the pads: each tens part on the tens pad (10 to 90), the ones on 0 to 10, the ones after the shift on 0 to 20; the 0 to 20 pad\'s place is kept', () => {
    expect(TENS_PAD).toEqual({ min: 10, max: 90, step: 10 });
    for (const stage of getSkill(SKILL).stages) {
      const q = shift(43, stage);
      expect([0, 1, 2, 3].map((part) => padFor(q, part)), stage).toEqual([TENS_PAD, { min: 0, max: 10 }, TENS_PAD, { min: 0, max: 20 }]);
      expect(present(runner(q)).room, stage).toEqual({ min: 0, max: 20 });
    }
  });

  it('the tens pad is drawn as one row of nine keys, 10 to 90, in the 0 to 20 pad\'s kept place', () => {
    const el = render(runner(shift(43)));
    const pad = el.querySelector('.pad-slot .pad.tens-pad')!;
    expect(pad.getAttribute('data-size')).toBe('9');
    expect([...pad.querySelectorAll('.num-btn')].map((b) => Number(b.getAttribute('data-value')))).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]);
    expect(el.querySelector('.pad-slot > .pad.off')!.getAttribute('data-size')).toBe('21');
  });
});

describe('shifting a ten: right first time on every part, and only then (R19, R85)', () => {
  it('the question is right first time only if every part is', () => {
    const answerOf = (taps: number[]) => {
      let r = runner(shift(43));
      let out = null;
      for (const v of taps) {
        if (r.phase.kind === 'showAnswer') r = step(r, { type: 'next', now: T0 + 1 }).state;
        while (r.phase.kind === 'present') r = step(r, moved).state;
        const res = step(r, { type: 'tap', value: v, now: T0 + 1 });
        r = res.state;
        out = res.answer ?? out;
      }
      return { answer: out, phase: r.phase.kind };
    };
    expect(answerOf([40, 3, 30, 13])).toMatchObject({ answer: { firstTryCorrect: true }, phase: 'celebrate' });
    for (let i = 0; i < 4; i++) {
      const taps = parts(43).flatMap((v, j) => (j === i ? [v === 10 ? 20 : v + 10 > 90 ? 10 : v === 3 || v === 13 ? v + 1 : v + 10, v] : [v]));
      expect(answerOf(taps), `part ${i}`).toMatchObject({ answer: { firstTryCorrect: false, secondTryCorrect: true }, phase: 'celebrate' });
    }
  });
});

describe('shifting a ten: the counters stage', () => {
  it('43 as tens and ones; "Here are 43. What are the two parts?" on the tens pad, then "One part is 40. What\'s the other part?" on 0 to 10', () => {
    const p = present(runner(shift(43)));
    expect(pic(p)).toEqual({ state: 'before', counters: 'shown', total: 43 });
    expect(said(p)).toBe('Here are 43. What are the two parts?');
    expect(p.pad).toEqual(TENS_PAD);
    expect(p.numerals).toBeNull();
    expect(p.shiftBond).toBeNull();
    const second = present(drive(runner(shift(43)), [40]));
    expect(said(second)).toBe("One part is 40. What's the other part?");
    expect(second.pad).toEqual({ min: 0, max: 10 });
    expect(pic(second)).toEqual({ state: 'before', counters: 'shown', total: 43 });
  });

  it('the first bond given: the ten moves over as one group, with nothing asked; then "Shift a ten. What are the two parts now?" on the tens pad, and "One part is 30. What\'s the other part?" on 0 to 20', () => {
    const moving = drive(runner(shift(43)), [40, 3]);
    expect(currentPresentStep(moving)).toEqual({ kind: 'wait', ms: GROUP_MOVE_MS });
    const p = present(moving);
    expect(p.picture).toMatchObject({ kind: 'shift-ten', state: { kind: 'moving', ms: GROUP_MOVE_MS } });
    expect(p.prompt).toBeNull();
    expect(p.pad).toBeNull();
    // Nothing moves between the two parts of a step.
    expect(currentPresentStep(drive(runner(shift(43)), [40]))).toBeNull();
    expect(partSteps(shift(43), 1)).toEqual([]);
    expect(partSteps(shift(43), 2)).toEqual([{ kind: 'wait', ms: GROUP_MOVE_MS }]);
    expect(partSteps(shift(43), 3)).toEqual([]);
    const asked = present(settle(moving));
    expect(pic(asked)).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
    expect(said(asked)).toBe('Shift a ten. What are the two parts now?');
    expect(asked.pad).toEqual(TENS_PAD);
    const last = present(drive(runner(shift(43)), [40, 3, 30]));
    expect(said(last)).toBe("One part is 30. What's the other part?");
    expect(last.pad).toEqual({ min: 0, max: 20 });
  });

  it('every part right: the celebration says the two bonds are the same (R20), and its card shows the bond and both ways of writing 43', () => {
    const p = present(drive(runner(shift(43)), [40, 3, 30, 13]));
    expect(said(p)).toBe('40 and 3 is the same as 30 and 13.');
    expect(pic(p)).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
    const c = p.celebration as unknown as { bond: { total: unknown; parts: unknown[] }; steps: { kind: string; value?: number; text?: string }[][] };
    expect(c.bond).toMatchObject({ total: { kind: 'num', value: 43 }, parts: [{ kind: 'num', value: 30 }, { kind: 'num', value: 13 }] });
    expect(c.steps.map((s) => s.map((t) => t.value ?? t.text).join(' '))).toEqual(['43 = 40 + 3', '43 = 30 + 13']);
    expect(mathsShown(p)).toBe(3);
  });

  it('help after a wrong part, on each part: no "wrong", the step\'s picture as the model, the question again on the same pad', () => {
    const helped = (taps: number[]) => present(drive(runner(shift(43)), taps));
    let p = helped([50]);
    expect(said(p)).toBe("Let's look together. Here are 43. What are the two parts?");
    expect([pic(p), p.pad]).toEqual([{ state: 'before', counters: 'shown', total: 43 }, TENS_PAD]);
    p = helped([40, 4]);
    expect(said(p)).toBe("Let's look together. One part is 40. What's the other part?");
    expect([pic(p), p.pad]).toEqual([{ state: 'before', counters: 'shown', total: 43 }, { min: 0, max: 10 }]);
    p = helped([40, 3, 40]);
    expect(said(p)).toBe("Let's look together. Cross out a ten and move it over. What are the two parts now?");
    expect([pic(p), p.pad]).toEqual([{ state: 'shifted', counters: 'shown', total: 43 }, TENS_PAD]);
    p = helped([40, 3, 30, 3]);
    expect(said(p)).toBe("Let's look together. Cross out a ten and move it over. One part is 30. What's the other part?");
    expect([pic(p), p.pad]).toEqual([{ state: 'shifted', counters: 'shown', total: 43 }, { min: 0, max: 20 }]);
  });

  it('a wrong fix says the answer: a tens part alone ("It\'s 40."), a ones part with its bond ("It\'s 13. 43 is 30 and 13.")', () => {
    const fixed = (taps: number[]) => said(present(drive(runner(shift(43)), taps)));
    expect(fixed([50, 60])).toBe("It's 40.");
    expect(fixed([40, 4, 5])).toBe("It's 3. 43 is 40 and 3.");
    expect(fixed([40, 3, 40, 20])).toBe("It's 30.");
    expect(fixed([40, 3, 30, 3, 12])).toBe("It's 13. 43 is 30 and 13.");
    // After a shown answer the question goes on to the next part.
    expect(said(present(drive(runner(shift(43)), [50, 60, 4])))).toBe("Let's look together. One part is 40. What's the other part?");
  });

  it('an unhelped miss (a check) on any part reveals nothing and moves nothing: "Next one."', () => {
    const misses: [number[], string][] = [
      [[50], 'before'],
      [[40, 4], 'before'],
      [[40, 3, 40], 'shifted'],
      [[40, 3, 30, 3], 'shifted'],
    ];
    for (const [taps, state] of misses) {
      const p = present(drive(runner(shift(43), 'check'), taps));
      expect(said(p), taps.join()).toBe('Next one.');
      expect(pic(p), taps.join()).toEqual({ state, counters: 'shown', total: 43 });
    }
  });
});

describe('shifting a ten: the blank stage', () => {
  it('the empty working frame only, in every part; the numbers are only spoken', () => {
    const q = shift(43, 'blank');
    expect(q.needsHearing).toBe(true);
    const first = present(runner(q));
    expect(pic(first)).toEqual({ state: 'before', counters: 'hidden', total: 43 });
    expect(said(first)).toBe('Picture 43. What are the two parts?');
    expect(said(present(drive(runner(q), [40])))).toBe("One part is 40. What's the other part?");
    // Nothing to watch move: the second step is asked at once.
    const second = drive(runner(q), [40, 3]);
    expect(currentPresentStep(second)).toBeNull();
    expect(pic(present(second))).toEqual({ state: 'shifted', counters: 'hidden', total: 43 });
    expect(said(present(second))).toBe('Shift a ten. What are the two parts now?');
  });

  it('a helped wrong part shows the picture as the model', () => {
    expect(pic(present(drive(runner(shift(43, 'blank')), [40, 4])))).toEqual({ state: 'before', counters: 'shown', total: 43 });
    expect(pic(present(drive(runner(shift(43, 'blank')), [40, 3, 30, 4])))).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
  });
});

describe('shifting a ten: the numerals stage shows the bond, written over in place (owner decision, 2026-11-12)', () => {
  const q = () => shift(43, 'numerals');
  it('43 over two question marks, the tens part ringed; then 40 written and the ones part ringed', () => {
    const first = present(runner(q()));
    expect(first.shiftBond).toEqual({ total: 43, tens: { kind: 'unknown' }, ones: { kind: 'unknown' }, asking: 'tens' });
    expect(first.picture).toBeNull();
    expect(first.modelPlace).toMatchObject({ kind: 'shift-ten', counters: 'hidden' });
    expect(first.written).toBe(true);
    expect(said(first)).toBe('The total is 43. What are the two parts?');
    const second = present(drive(runner(q()), [40]));
    expect(second.shiftBond).toEqual({ total: 43, tens: { kind: 'num', value: 40 }, ones: { kind: 'unknown' }, asking: 'ones' });
    expect(said(second)).toBe("One part is 40. What's the other part?");
  });

  it('after the shift: two question marks, the 40 and the 3 crossed out, the tens part ringed; then 30 written and the ones part ringed', () => {
    const third = present(drive(runner(q()), [40, 3]));
    expect(third.shiftBond).toEqual({ total: 43, tens: { kind: 'unknown' }, ones: { kind: 'unknown' }, was: { tens: 40, ones: 3 }, asking: 'tens' });
    expect(said(third)).toBe('Shift a ten. What are the two parts now?');
    expect(mathsShown(third)).toBe(1);
    const fourth = present(drive(runner(q()), [40, 3, 30]));
    expect(fourth.shiftBond).toEqual({ total: 43, tens: { kind: 'num', value: 30 }, ones: { kind: 'unknown' }, was: { tens: 40, ones: 3 }, asking: 'ones' });
    expect(said(fourth)).toBe("One part is 30. What's the other part?");
  });

  it('a shown answer is written in, unringed; help shows the tens and ones picture beside the bond', () => {
    const shown = present(drive(runner(q()), [40, 3, 20, 20]));
    expect(shown.shiftBond).toEqual({ total: 43, tens: { kind: 'num', value: 30 }, ones: { kind: 'unknown' }, was: { tens: 40, ones: 3 } });
    const p = present(drive(runner(q()), [40, 3, 30, 4]));
    expect(pic(p)).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
    expect(p.shiftBond).not.toBeNull();
  });
});

describe('shifting a ten: the missing stage, numerals only', () => {
  it('43 = ☐ + ☐, filled in turn; then 43 = ☐ + ☐ with the 40 and the 3 small and crossed out above, filled in turn', () => {
    const q = () => shift(43, 'missing');
    const at = (taps: number[]) => present(drive(runner(q()), taps));
    expect(tokens(at([]))).toBe('43 = [☐] + ☐');
    expect(at([]).shiftBond).toBeNull();
    expect(said(at([]))).toBe('The total is 43. What are the two parts?');
    expect(tokens(at([40]))).toBe('43 = 40 + [☐]');
    expect(tokens(at([40, 3]))).toBe('43 = (40)[☐] + (3)☐');
    expect(said(at([40, 3]))).toBe('Shift a ten. What are the two parts now?');
    expect(tokens(at([40, 3, 30]))).toBe('43 = (40)30 + (3)[☐]');
    expect(said(at([40, 3, 30]))).toBe("One part is 30. What's the other part?");
  });
});

describe('shifting a ten, missing stage: the panel is the same in every part', () => {
  it('every part\'s equation has the same tokens, the written-over room kept (empty) from the first step', () => {
    const shape = (el: Element) => [...el.querySelectorAll('.numerals > .tok')].map((t) => `${t.className.includes('op') ? 'op' : 'part'}|${t.classList.contains('has-was') ? 'was' : ''}`);
    for (const n of [21, 43, 49]) {
      const pages = [0, 1, 2, 3].map((k) => render(drive(runner(shift(n, 'missing')), parts(n).slice(0, k))));
      for (const page of pages) expect(shape(page), String(n)).toEqual(shape(pages[0]!));
      expect(pages[0]!.querySelectorAll('.numerals .tok.has-was'), String(n)).toHaveLength(2);
      expect([...pages[0]!.querySelectorAll('.numerals .was')].map((w) => [w.className, w.textContent]), String(n)).toEqual([
        ['was room', ''],
        ['was room', ''],
      ]);
      expect(pages[2]!.querySelectorAll('.numerals .was.room'), String(n)).toHaveLength(0);
      expect(pages.map((p) => p.querySelectorAll('.numerals .tok.box.asking').length)).toEqual([1, 1, 1, 1]);
    }
  });

  it('the stylesheet hides the kept room, gives the panel its room above whenever a token has it, makes a number and a box one width, and edges the box asked', () => {
    const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');
    expect(css).toMatch(/\.numerals:has\(\.tok\.has-was\) \{ padding-top: 0\.5em; font-variant-numeric: tabular-nums; \}/);
    expect(css).toMatch(/\.tok \.was\.room \{ visibility: hidden; \}/);
    expect(css).toMatch(/\.numerals:has\(\.tok\.has-was\) \.tok\.has-was \{ min-width: 1\.4em; text-align: center; \}/);
    expect(css).toMatch(/\.tok\.box\.asking \{ border-color: var\(--pop\);/);
  });
});
