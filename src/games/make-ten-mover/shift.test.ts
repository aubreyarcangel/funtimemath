// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R19 and R85: 43 is 40 and 3, then a ten shifted, 30 and 13,
// within 50; R6 and R8: "What are the two parts?", then the other part asked as a missing part; R20: the celebration
// says "is the same as".
/**
 * Shifting a ten in Make-ten mover (issue #11 part A, issue #49; docs/teaching/make-ten-mover.md). 43 is 40
 * and 3, then a ten is shifted and the child gives both parts of the new bond: "Shift a ten. What are the two
 * parts now?" (30 on the tens pad), "One part is 30. What's the other part?" (13 on 0 to 20). The first step
 * asks the ones as a missing part ("Here are 43. One part is 40. What's the other part?", 3 on 0 to 10), or,
 * with `SHIFT_FIRST_STEP_BOTH_PARTS`, both its parts too. Every test here reads the parts from `shiftParts`,
 * so it holds with that switch either way; one test per setting pins the parts. The ten is written over in
 * place (owner decision, 2026-11-12, option A); the parts asked, the one asked now ringed, is picture option C
 * of issue #49.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SHIFT_FIRST_STEP_BOTH_PARTS, buildQuestion, factsForSkill, getSkill, shiftParts, type AnswerKind, type PlanStep, type QuestionSpec, type ShiftPart, type Stage } from '../../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { allSampleUtterances, utteranceText } from '../../voice';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS, TENS_PAD, canPresent, mathsShown, padFor, partSteps, present, presentSteps, type Presentation } from './present';
import { renderMakeTenMover } from './view';

const T0 = 7_000_000;
const SKILL = 'g1-shift-a-ten';
const STAGES = ['counters', 'blank', 'numerals', 'missing'] as const;
type Shape = (typeof STAGES)[number];
const shift = (n: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: SKILL, stage, fact: { kind: 'shift-ten', n }, flashMs: 3000 });
function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}
const runner = (q: QuestionSpec, kind: AnswerKind = 'practice') => startSession({ game: 'make-ten-mover', steps: [stepOf(q, kind)] }, T0, presentSteps, partSteps);
const moved: RunnerEvent = { type: 'presented', now: T0 + 2 };
/** Taps in turn; a group's move or a shown answer between them is walked through, and so is a move left at the end. */
function drive(s: RunnerState, taps: number[]): RunnerState {
  let r = s;
  for (const v of taps) {
    if (r.phase.kind === 'showAnswer') r = step(r, { type: 'next', now: T0 + 1 }).state;
    while (r.phase.kind === 'present') r = step(r, moved).state;
    r = step(r, { type: 'tap', value: v, now: T0 + 1 }).state;
  }
  return r;
}
/** Through any steps left: the ten's highlight and its move (R49, R131). */
function settle(s: RunnerState): RunnerState {
  let r = s;
  while (r.phase.kind === 'present') r = step(r, moved).state;
  return r;
}
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const pic = (p: Presentation) => (p.picture?.kind === 'shift-ten' ? { state: p.picture.state.kind, counters: p.picture.counters, total: p.picture.layout.total } : p.picture);
const tokens = (p: Presentation) =>
  p.numerals
    ?.map((t) => (t.kind === 'num' ? `${t.was != null ? `(${t.was})` : ''}${t.value}` : t.kind === 'op' ? t.text : t.kind === 'box' ? `${t.was != null ? `(${t.was})` : ''}${t.asking ? '[☐]' : '☐'}` : '→'))
    .join(' ') ?? null;
const render = (s: RunnerState) => renderMakeTenMover(document, present(s), { cheer: (d: Document) => d.createElement('span') });

/** The parts asked of n, in order, and their values. */
const PARTS = shiftParts(43);
const values = (n: number) => shiftParts(n).map((p) => p.value);
/** The index of the first part after the shift, where the ten moves. */
const STEP_TWO = PARTS.findIndex((p) => p.step === 1);
/** Every part given right up to (not including) part `i`, then settled: the moment part `i` is asked. */
const before = (n: number, stage: Stage, i: number, kind: AnswerKind = 'practice') => settle(drive(runner(shift(n, stage), kind), values(n).slice(0, i)));
/** A wrong answer to part `i`, on that part's pad. */
function wrong(n: number, i: number): number {
  const p = shiftParts(n)[i]!;
  return p.role === 'tens' ? (p.value === 90 ? 80 : p.value + 10) : p.value === 0 ? 1 : p.value - 1;
}

/** The bond of each step: 43 is 40 and 3, then 30 and 13. */
const bondOf = (n: number, s: 0 | 1) => (s === 0 ? { tens: n - (n % 10), ones: n % 10 } : { tens: n - (n % 10) - 10, ones: (n % 10) + 10 });
/** What part `p` (the `i`th) is asked with: the spec, written once for every setting. */
function askFor(n: number, stage: Shape, i: number): string {
  const p = shiftParts(n)[i]!;
  const firstOfStep = shiftParts(n).findIndex((x) => x.step === p.step) === i;
  const b = bondOf(n, p.step);
  const opening = stage === 'counters' ? `Here are ${n}.` : stage === 'blank' ? `Picture ${n}.` : `The total is ${n}.`;
  const other = `One part is ${b.tens}. What's the other part?`;
  if (p.step === 1) return firstOfStep ? 'Shift a ten. What are the two parts now?' : other;
  if (p.role === 'tens') return `${opening} What are the two parts?`;
  return firstOfStep ? `${opening} ${other}` : other;
}
function helpFor(n: number, stage: Shape, i: number): string {
  const p = shiftParts(n)[i]!;
  if (p.step === 0) return `Let's look together. ${askFor(n, stage, i)}`;
  return `Let's look together. Cross out a ten and move it over. ${p.role === 'tens' ? 'What are the two parts now?' : `One part is ${bondOf(n, 1).tens}. What's the other part?`}`;
}
function fixFor(n: number, i: number): string {
  const p = shiftParts(n)[i]!;
  const b = bondOf(n, p.step);
  return p.role === 'tens' ? `It's ${b.tens}.` : `It's ${b.ones}. ${n} is ${b.tens} and ${b.ones}.`;
}
const padOf = (p: ShiftPart) => (p.role === 'tens' ? TENS_PAD : p.step === 0 ? { min: 0, max: 10 } : { min: 0, max: 20 });

describe('shifting a ten: the parts asked, for the switch as it is set', () => {
  it.runIf(!SHIFT_FIRST_STEP_BOTH_PARTS)('three parts (as built): 3, then 30 and 13', () => {
    expect(shift(43).expected).toEqual([3, 30, 13]);
    expect(PARTS.map((p) => p.value)).toEqual([3, 30, 13]);
  });
  it.runIf(SHIFT_FIRST_STEP_BOTH_PARTS)('four parts: 40 and 3, then 30 and 13', () => {
    expect(shift(43).expected).toEqual([40, 3, 30, 13]);
    expect(PARTS.map((p) => p.value)).toEqual([40, 3, 30, 13]);
  });
});

describe('shifting a ten: what can be presented', () => {
  it('every fact at every stage', () => {
    for (const stage of getSkill(SKILL).stages) for (const f of factsForSkill(SKILL)) expect(canPresent(buildQuestion({ skill: SKILL, stage, fact: f, flashMs: 3000 })), `${stage} ${f.kind}`).toBe(true);
  });

  it('nothing outside 21 to 49, a multiple of ten, or answers that are not the parts', () => {
    expect(canPresent(shift(53))).toBe(false);
    expect(canPresent({ ...shift(43), fact: { kind: 'shift-ten', n: 40 }, itemKey: 'shift-ten:40', expected: values(40) })).toBe(false);
    // The two-answer form of part A is no longer asked.
    expect(canPresent({ ...shift(43), expected: [3, 13] })).toBe(false);
    expect(canPresent({ ...shift(43), expected: values(43).slice(1) })).toBe(false);
    expect(canPresent({ ...shift(43), skill: 'g1-next-ten' })).toBe(false);
  });

  it('the pads: a tens part on the tens pad (10 to 90), the first ones on 0 to 10, the ones after the shift on 0 to 20; the 0 to 20 pad\'s place is kept', () => {
    expect(TENS_PAD).toEqual({ min: 10, max: 90, step: 10 });
    for (const stage of getSkill(SKILL).stages) {
      const q = shift(43, stage);
      expect(PARTS.map((_, i) => padFor(q, i)), stage).toEqual(PARTS.map(padOf));
      expect(present(runner(q)).room, stage).toEqual({ min: 0, max: 20 });
    }
  });

  it('the tens pad is drawn as one row of nine keys, 10 to 90, in the 0 to 20 pad\'s kept place', () => {
    const el = render(before(43, 'counters', STEP_TWO));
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
    expect(answerOf(values(43))).toMatchObject({ answer: { firstTryCorrect: true }, phase: 'celebrate' });
    for (let i = 0; i < PARTS.length; i++) {
      const taps = values(43).flatMap((v, j) => (j === i ? [wrong(43, i), v] : [v]));
      expect(answerOf(taps), `part ${i}`).toMatchObject({ answer: { firstTryCorrect: false, secondTryCorrect: true }, phase: 'celebrate' });
    }
  });
});

describe('shifting a ten: the counters stage', () => {
  it('each part asked in turn, on its pad, with the picture as it is at that step', () => {
    for (let i = 0; i < PARTS.length; i++) {
      const p = present(before(43, 'counters', i));
      expect(said(p), `part ${i}`).toBe(askFor(43, 'counters', i));
      expect(p.pad, `part ${i}`).toEqual(padOf(PARTS[i]!));
      expect(pic(p), `part ${i}`).toEqual({ state: PARTS[i]!.step === 0 ? 'before' : 'shifted', counters: 'shown', total: 43 });
      expect(p.numerals).toBeNull();
      expect(p.shiftBond).toBeNull();
    }
    expect(said(present(runner(shift(43))))).toBe(SHIFT_FIRST_STEP_BOTH_PARTS ? 'Here are 43. What are the two parts?' : "Here are 43. One part is 40. What's the other part?");
  });

  it('the first bond given: the ten is highlighted, then moves over as one group, with nothing asked, and only then', () => {
    const held = drive(runner(shift(43)), values(43).slice(0, STEP_TWO));
    expect(currentPresentStep(held)).toEqual({ kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true });
    expect(present(held).picture).toMatchObject({ kind: 'shift-ten', state: { kind: 'highlighted', ms: GROUP_MOVE_MS } });
    expect(present(held).prompt).toBeNull();
    expect(present(held).pad).toBeNull();
    const moving = step(held, moved).state;
    expect(currentPresentStep(moving)).toEqual({ kind: 'wait', ms: GROUP_MOVE_MS });
    const p = present(moving);
    expect(p.picture).toMatchObject({ kind: 'shift-ten', state: { kind: 'moving', ms: GROUP_MOVE_MS } });
    expect(p.prompt).toBeNull();
    expect(p.pad).toBeNull();
    for (let i = 0; i < PARTS.length; i++) expect(partSteps(shift(43), i), `part ${i}`).toEqual(i === STEP_TWO ? [{ kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true }, { kind: 'wait', ms: GROUP_MOVE_MS }] : []);
    expect(said(present(settle(moving)))).toBe('Shift a ten. What are the two parts now?');
  });

  it('every part right: the celebration says the two bonds are the same (R20), and its card shows the bond and both ways of writing 43', () => {
    const p = present(drive(runner(shift(43)), values(43)));
    expect(said(p)).toBe('40 and 3 is the same as 30 and 13.');
    expect(pic(p)).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
    const c = p.celebration as unknown as { bond: { total: unknown; parts: unknown[] }; steps: { kind: string; value?: number; text?: string }[][] };
    expect(c.bond).toMatchObject({ total: { kind: 'num', value: 43 }, parts: [{ kind: 'num', value: 30 }, { kind: 'num', value: 13 }] });
    expect(c.steps.map((s) => s.map((t) => t.value ?? t.text).join(' '))).toEqual(['43 = 40 + 3', '43 = 30 + 13']);
    expect(mathsShown(p)).toBe(3);
  });

  it('help after a wrong part, on each part: no "wrong", the step\'s picture as the model, the question again on the same pad', () => {
    for (let i = 0; i < PARTS.length; i++) {
      const p = present(drive(before(43, 'counters', i), [wrong(43, i)]));
      expect(said(p), `part ${i}`).toBe(helpFor(43, 'counters', i));
      expect([pic(p), p.pad], `part ${i}`).toEqual([{ state: PARTS[i]!.step === 0 ? 'before' : 'shifted', counters: 'shown', total: 43 }, padOf(PARTS[i]!)]);
    }
    expect(helpFor(43, 'counters', STEP_TWO)).toBe("Let's look together. Cross out a ten and move it over. What are the two parts now?");
  });

  it('a wrong fix says the answer: a tens part alone ("It\'s 30."), a ones part with its bond ("It\'s 13. 43 is 30 and 13."); then the question goes on', () => {
    for (let i = 0; i < PARTS.length; i++) {
      const s = drive(before(43, 'counters', i), [wrong(43, i), wrong(43, i)]);
      expect(said(present(s)), `part ${i}`).toBe(fixFor(43, i));
      if (i + 1 < PARTS.length) expect(said(present(settle(step(s, { type: 'next', now: T0 + 3 }).state))), `after part ${i}`).toBe(askFor(43, 'counters', i + 1));
    }
    expect(fixFor(43, STEP_TWO)).toBe("It's 30.");
    expect(fixFor(43, PARTS.length - 1)).toBe("It's 13. 43 is 30 and 13.");
  });

  it('an unhelped miss (a check) on any part reveals nothing and moves nothing: "Next one."', () => {
    for (let i = 0; i < PARTS.length; i++) {
      const p = present(drive(before(43, 'counters', i, 'check'), [wrong(43, i)]));
      expect(said(p), `part ${i}`).toBe('Next one.');
      expect(pic(p), `part ${i}`).toEqual({ state: PARTS[i]!.step === 0 ? 'before' : 'shifted', counters: 'shown', total: 43 });
    }
  });
});

describe('shifting a ten: the blank stage', () => {
  it('the empty working frame only, in every part; the numbers are only spoken; nothing to watch move', () => {
    expect(shift(43, 'blank').needsHearing).toBe(true);
    for (let i = 0; i < PARTS.length; i++) {
      const p = present(before(43, 'blank', i));
      expect(pic(p), `part ${i}`).toEqual({ state: PARTS[i]!.step === 0 ? 'before' : 'shifted', counters: 'hidden', total: 43 });
      expect(said(p), `part ${i}`).toBe(askFor(43, 'blank', i));
    }
    expect(currentPresentStep(drive(runner(shift(43, 'blank')), values(43).slice(0, STEP_TWO)))).toBeNull();
  });

  it('a helped wrong part shows the picture as the model', () => {
    for (let i = 0; i < PARTS.length; i++) {
      expect(pic(present(drive(before(43, 'blank', i), [wrong(43, i)]))), `part ${i}`).toEqual({ state: PARTS[i]!.step === 0 ? 'before' : 'shifted', counters: 'shown', total: 43 });
    }
  });
});

/** The bond or equation as part `i` is asked: the parts given so far written in, the rest unknown, the one asked marked. */
function expectedWritten(n: number, i: number) {
  const parts = shiftParts(n);
  const s = parts[i]!.step;
  const b = bondOf(n, s);
  const known = (role: 'tens' | 'ones') => {
    const k = parts.findIndex((p) => p.step === s && p.role === role);
    return k === -1 || k < i;
  };
  return { step: s, b, known, asking: parts[i]!.role };
}

describe('shifting a ten: the numerals stage shows the bond, written over in place (owner decision, 2026-11-12)', () => {
  it('each part: the bond with the parts given so far, the rest question marks, the part asked ringed; after the shift the 40 and the 3 crossed out', () => {
    for (let i = 0; i < PARTS.length; i++) {
      const p = present(before(43, 'numerals', i));
      const { step: s, b, known, asking } = expectedWritten(43, i);
      const cell = (role: 'tens' | 'ones') => (known(role) ? { kind: 'num', value: b[role] } : { kind: 'unknown' });
      expect(p.shiftBond, `part ${i}`).toEqual({ total: 43, tens: cell('tens'), ones: cell('ones'), ...(s === 1 ? { was: { tens: 40, ones: 3 } } : {}), asking });
      expect(said(p), `part ${i}`).toBe(askFor(43, 'numerals', i));
      expect(p.picture).toBeNull();
      expect(p.modelPlace).toMatchObject({ kind: 'shift-ten', counters: 'hidden' });
      expect(p.written).toBe(true);
      expect(mathsShown(p)).toBe(1);
    }
    // After the shift, before 30 is given: two question marks.
    expect(present(before(43, 'numerals', STEP_TWO)).shiftBond).toEqual({ total: 43, tens: { kind: 'unknown' }, ones: { kind: 'unknown' }, was: { tens: 40, ones: 3 }, asking: 'tens' });
  });

  it('a shown answer is written in, unringed; help shows the tens and ones picture beside the bond', () => {
    const shown = present(drive(before(43, 'numerals', STEP_TWO), [20, 20]));
    expect(shown.shiftBond).toEqual({ total: 43, tens: { kind: 'num', value: 30 }, ones: { kind: 'unknown' }, was: { tens: 40, ones: 3 } });
    const p = present(drive(before(43, 'numerals', PARTS.length - 1), [12]));
    expect(pic(p)).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
    expect(p.shiftBond).not.toBeNull();
  });
});

describe('shifting a ten: the missing stage, numerals only', () => {
  it('43 = ? + ? as each part is asked: given parts written, the rest boxes, the box asked marked; after the shift the 40 and the 3 small above', () => {
    for (let i = 0; i < PARTS.length; i++) {
      const p = present(before(43, 'missing', i));
      const { step: s, b, known, asking } = expectedWritten(43, i);
      const tok = (role: 'tens' | 'ones') => `${s === 1 ? `(${role === 'tens' ? 40 : 3})` : ''}${known(role) ? b[role] : asking === role ? '[☐]' : '☐'}`;
      expect(tokens(p), `part ${i}`).toBe(`43 = ${tok('tens')} + ${tok('ones')}`);
      expect(p.shiftBond).toBeNull();
      expect(said(p), `part ${i}`).toBe(askFor(43, 'missing', i));
    }
    expect(tokens(present(before(43, 'missing', STEP_TWO)))).toBe('43 = (40)[☐] + (3)☐');
  });

  it('the box asked is said "asked now" to a screen reader, never with a value', () => {
    const el = render(before(43, 'missing', STEP_TWO));
    expect([...el.querySelectorAll('.numerals .tok.box')].map((b) => b.getAttribute('aria-label'))).toEqual(['missing number, asked now', 'missing number']);
  });
});

describe('shifting a ten, missing stage: the panel is the same in every part', () => {
  it('every part\'s equation has the same tokens, the written-over room kept (empty) from the first step', () => {
    const shape = (el: Element) => [...el.querySelectorAll('.numerals > .tok')].map((t) => `${t.className.includes('op') ? 'op' : 'part'}|${t.classList.contains('has-was') ? 'was' : ''}`);
    for (const n of [21, 43, 49]) {
      const pages = shiftParts(n).map((_, i) => render(before(n, 'missing', i)));
      for (const page of pages) expect(shape(page), String(n)).toEqual(shape(pages[0]!));
      expect(pages[0]!.querySelectorAll('.numerals .tok.has-was'), String(n)).toHaveLength(2);
      expect([...pages[0]!.querySelectorAll('.numerals .was')].map((w) => [w.className, w.textContent]), String(n)).toEqual([
        ['was room', ''],
        ['was room', ''],
      ]);
      expect(pages[STEP_TWO]!.querySelectorAll('.numerals .was.room'), String(n)).toHaveLength(0);
      expect(pages.map((p) => p.querySelectorAll('.numerals .tok.box.asking').length)).toEqual(pages.map(() => 1));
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

describe('the voice catalogue’s sample covers every line shifting a ten says', () => {
  /** Every prompt, walking every fact and stage: every part right, and on each part a helped wrong then right, a wrong fix, and an unhelped miss. */
  function everyLine(): Set<string> {
    const lines = new Set<string>();
    const walk = (s0: RunnerState, taps: number[]) => {
      let s = s0;
      const queue = [...taps];
      for (let k = 0; k < 40 && s.step !== null; k++) {
        const p = present(s);
        if (p.prompt) lines.add(utteranceText(p.prompt));
        const ph = s.phase.kind;
        if (ph === 'present') s = step(s, moved).state;
        else if (ph === 'answer') {
          const v = queue.shift();
          if (v === undefined) break;
          s = step(s, { type: 'tap', value: v, now: T0 + 1 }).state;
        } else if (ph === 'showAnswer') s = step(s, { type: 'next', now: T0 + 1 }).state;
        else break;
      }
    };
    for (const f of factsForSkill(SKILL)) {
      const n = f.kind === 'shift-ten' ? f.n : NaN;
      const right = values(n);
      for (const stage of STAGES) {
        walk(runner(shift(n, stage)), right);
        for (let i = 0; i < right.length; i++) {
          walk(runner(shift(n, stage)), right.flatMap((v, j) => (j === i ? [wrong(n, i), v] : [v])));
          walk(runner(shift(n, stage)), right.flatMap((v, j) => (j === i ? [wrong(n, i), wrong(n, i)] : [v])));
          walk(runner(shift(n, stage), 'check'), [...right.slice(0, i), wrong(n, i)]);
        }
      }
    }
    return lines;
  }

  it('each spoken utterance, at every fact, stage and path, is one of allSampleUtterances', () => {
    const sample = new Set(allSampleUtterances().map(utteranceText));
    const lines = everyLine();
    expect(lines.size).toBeGreaterThan(100);
    expect([...lines].filter((l) => !sample.has(l))).toEqual([]);
  });
});
