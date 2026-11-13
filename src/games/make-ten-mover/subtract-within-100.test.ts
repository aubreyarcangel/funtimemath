/**
 * Subtracting a single digit across a ten within 100 (issue #12), 25 − 6 by taking to the ten:
 * the 5 ones leave, a ten comes down to the working frame, the 1 leaves from under the cover.
 * See docs/teaching/make-ten-mover.md, "Subtracting within 100".
 */
import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, type AnswerKind, type PlanStep, type QuestionSpec, type Stage } from '../../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import type { Token, Work } from '../shared/view';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS, TENS_ONES, canPresent, mathsShown, partSteps, present, presentSteps, type Presentation } from './present';

const T0 = 9_000_000;
const SKILL = 'g1-subtract-within-100';
const STAGES: readonly Stage[] = ['counters', 'blank', 'numerals', 'missing'];
const sub = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: SKILL, stage, fact: { kind: 'subtract-across', a, b }, flashMs: 3000 });
const stepOf = (question: QuestionSpec, kind: AnswerKind): PlanStep => ({ type: 'question', question, meta: { kind, hints: kind === 'practice', scored: true, droppedFrom: null } });
const runner = (q: QuestionSpec, kind: AnswerKind = 'practice') => startSession({ game: 'make-ten-mover', steps: [stepOf(q, kind)] }, T0, presentSteps, partSteps);
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const done: RunnerEvent = { type: 'presented', now: T0 + 2 };
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const shown = (p: Presentation) => (p.picture?.kind === 'take-within-100' ? p.picture.state : null);
const tapped = (p: Presentation) => (p.picture?.kind === 'take-within-100' ? p.picture.tap : null);
const tok = (t: Token) => (t.kind === 'num' ? String(t.value) : t.kind === 'op' ? t.text : t.kind === 'box' ? '☐' : '→');
const tokens = (list: readonly Token[] | null) => (list ? list.map(tok).join(' ') : null);
const work = (w: Work | readonly Token[] | null) => {
  if (!w || Array.isArray(w)) return null;
  const x = w as Work;
  const cell = (c: Work['bond']['total']) => (c.kind === 'num' ? String(c.value) : c.kind === 'unknown' ? '?' : '_');
  return `${cell(x.bond.total)} as ${cell(x.bond.parts[0])} and ${cell(x.bond.parts[1])}; ${x.steps.map((s) => s.map(tok).join(' ')).join('; ')}`;
};
const asked = (q: QuestionSpec, kind: AnswerKind = 'practice') => drive(runner(q, kind), Array<RunnerEvent>(presentSteps(q).length).fill(done));

describe('which questions it presents', () => {
  it('every fact of the skill at every stage, and nothing of another skill dressed as it', () => {
    for (const f of factsForSkill(SKILL)) {
      for (const stage of STAGES) expect(canPresent(buildQuestion({ skill: SKILL, stage, fact: f, flashMs: 3000 })), `${stage} ${JSON.stringify(f)}`).toBe(true);
    }
    // A within-20 take under this skill, or this skill's fact under the within-20 skill, is refused.
    expect(canPresent(buildQuestion({ skill: SKILL, stage: 'counters', fact: { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' }, flashMs: 3000 }))).toBe(false);
    expect(canPresent(buildQuestion({ skill: 'g1-subtract-across-10', stage: 'counters', fact: { kind: 'subtract-across', a: 25, b: 6 }, flashMs: 3000 }))).toBe(false);
    // Outside the owner's range: no ten crossed, a multiple of ten, past 100.
    for (const [a, b] of [[27, 4], [30, 6], [103, 8]]) expect(canPresent(sub(a!, b!)), `${a} − ${b}`).toBe(false);
    // An answer key the game would not say: the number taken where the difference is asked, and back.
    expect(canPresent({ ...sub(25, 6), expected: [6] })).toBe(false);
    expect(canPresent({ ...sub(25, 6, 'missing'), expected: [19] })).toBe(false);
  });
});

describe('the counters stage: predict, then check, as subtracting within 20', () => {
  it('25 is shown and named and waits for an untimed tap; nothing is asked and no pad is shown', () => {
    const s = runner(sub(25, 6));
    expect(currentPresentStep(s)).toEqual({ kind: 'tap' });
    const p = present(s);
    expect(shown(p)).toEqual({ kind: 'before' });
    expect(tapped(p)).toBe(true);
    expect(said(p)).toBe('Here are 25.');
    expect(p.pad).toBeNull();
    expect(p.picture).toMatchObject({ layout: { a: 25, b: 6, ones: 5, second: 1, difference: 19 } });
  });

  it('the tap starts three moves, each highlighted for 500 ms and moved in 600 ms with nothing said: the 5 ones, the ten coming down, the 1; then "25 take away 6. How many are left?"', () => {
    const q = sub(25, 6);
    expect(presentSteps(q)).toEqual([{ kind: 'tap' }, { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true }, { kind: 'wait', ms: GROUP_MOVE_MS }, { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true }, { kind: 'wait', ms: GROUP_MOVE_MS }, { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true }, { kind: 'wait', ms: GROUP_MOVE_MS }]);
    for (const g of [0, 1, 2])
      for (const held of [true, false]) {
        const p = present(drive(runner(q), Array<RunnerEvent>(2 * g + (held ? 1 : 2)).fill(done)));
        expect(shown(p)).toEqual({ kind: held ? 'highlighted' : 'moving', group: g, ms: GROUP_MOVE_MS });
        expect(p.prompt).toBeNull();
        expect(p.pad).toBeNull();
        expect(tapped(p)).toBe(false);
      }
    const a = present(asked(q));
    expect(shown(a)).toEqual({ kind: 'covered' });
    expect(said(a)).toBe('25 take away 6. How many are left?');
    expect(a.pad).toBe(TENS_ONES);
    expect(a.work).toBeNull();
  });

  it('every answer is tapped on the tens and ones pad, a teen difference too (21 − 6 = 15), so the pad never hints at the answer', () => {
    expect(present(asked(sub(21, 6))).pad).toBe(TENS_ONES);
    expect(present(asked(sub(84, 9))).pad).toBe(TENS_ONES);
    expect(present(asked(sub(21, 6))).room).toEqual({ min: 0, max: 20 });
  });

  it('a right answer: the cover lifts; the card shows the work (6 as 5 and 1, 25 − 5 = 20, 20 − 1 = 19) and the steps are said, then the fact', () => {
    const p = present(drive(asked(sub(25, 6)), [tap(19)]));
    expect(shown(p)).toEqual({ kind: 'uncovered' });
    expect(work(p.celebration)).toBe('6 as 5 and 1; 25 − 5 = 20; 20 − 1 = 19');
    expect(said(p)).toBe('25 take away 5 is 20. Then 20 take away 1 is 19. 25 take away 6 is 19.');
    expect(p.pad).toBeNull();
    // Three pieces of maths on the card: the celebration holds longer than for one fact (issue #33).
    expect(mathsShown(p)).toBe(3);
  });

  it('84 − 9: 4, then 5 from the ten', () => {
    const p = present(drive(asked(sub(84, 9)), [tap(75)]));
    expect(work(p.celebration)).toBe('9 as 4 and 5; 84 − 4 = 80; 80 − 5 = 75');
    expect(said(p)).toBe('84 take away 4 is 80. Then 80 take away 5 is 75. 84 take away 9 is 75.');
  });

  it('a wrong first try, helped: no "wrong"; the cover lifts, the work comes with the answer as a box, and the question again', () => {
    const s = drive(asked(sub(25, 6)), [tap(21)]);
    const p = present(s);
    expect(shown(p)).toEqual({ kind: 'uncovered' });
    expect(work(p.work)).toBe('6 as 5 and 1; 25 − 5 = 20; 20 − 1 = ☐');
    expect(said(p)).toBe("Let's look together. 25 take away 6. How many are left?");
    expect(p.pad).toBe(TENS_ONES);
    const wrong = present(drive(s, [tap(29)]));
    expect(said(wrong)).toBe("It's 19. 6 and 19 make 25.");
    expect(shown(wrong)).toEqual({ kind: 'uncovered' });
    expect(work(wrong.work)).toBe('6 as 5 and 1; 25 − 5 = 20; 20 − 1 = 19');
  });

  it('a delayed check: the same tap and moves; after a wrong first try "Next one." and nothing is revealed', () => {
    const p = present(drive(asked(sub(25, 6), 'check'), [tap(21)]));
    expect(said(p)).toBe('Next one.');
    expect(shown(p)).toEqual({ kind: 'covered' });
    expect(p.work).toBeNull();
  });

  it('a check looks and sounds exactly like practice in every state up to the answer, at every stage', () => {
    for (const stage of STAGES) {
      const q = sub(25, 6, stage);
      for (let k = 0; k <= presentSteps(q).length; k++) {
        const events = Array<RunnerEvent>(k).fill(done);
        expect(present(drive(runner(q, 'check'), events)), `${stage} ${k}`).toEqual(present(drive(runner(q, 'practice'), events)));
      }
    }
  });

  it('nothing moves while a question is asked; only the counters stage has steps, and none between parts', () => {
    for (const stage of STAGES) {
      expect(partSteps(sub(25, 6, stage), 1)).toEqual([]);
      if (stage !== 'counters') expect(presentSteps(sub(25, 6, stage)), stage).toEqual([]);
    }
  });
});

describe('the other stages', () => {
  it('blank: the empty working frame and place, the same for every fact; "Picture 25." and the question', () => {
    const p = present(runner(sub(25, 6, 'blank')));
    expect(shown(p)).toEqual({ kind: 'empty' });
    expect(tapped(p)).toBe(false);
    expect(said(p)).toBe('Picture 25. 25 take away 6. How many are left?');
    expect(p.pad).toBe(TENS_ONES);
    const helped = present(drive(runner(sub(25, 6, 'blank')), [tap(21)]));
    expect(shown(helped)).toEqual({ kind: 'uncovered' });
    expect(said(helped)).toBe("Let's look together. 25 take away 6. How many are left?");
  });

  it('numerals: 25 − 6 = ☐, the model\'s place kept empty and the work\'s place kept hidden beside the equation', () => {
    const p = present(runner(sub(25, 6, 'numerals')));
    expect(tokens(p.numerals)).toBe('25 − 6 = ☐');
    expect(p.picture).toBeNull();
    expect(p.modelPlace).toMatchObject({ kind: 'take-within-100', state: { kind: 'empty' } });
    expect(work(p.workPlace)).toBe('6 as 5 and 1; 25 − 5 = 20; 20 − 1 = 19');
    expect(p.work).toBeNull();
    expect(said(p)).toBe('25 take away 6. How many are left?');
    expect(p.pad).toBe(TENS_ONES);
  });

  it('missing: 25 − ☐ = 19 labelled total, part, part; the number taken on 0 to 10; help shows the bond with ? for it', () => {
    const p = present(runner(sub(25, 6, 'missing')));
    expect(tokens(p.numerals)).toBe('25 − ☐ = 19');
    expect(p.numerals!.map((t) => ('label' in t ? t.label : undefined)).filter(Boolean)).toEqual(['total', 'part', 'part']);
    expect(said(p)).toBe("The total is 25. One part is 19. What's the other part?");
    expect(p.pad).toEqual({ min: 0, max: 10 });
    const helped = present(drive(runner(sub(25, 6, 'missing')), [tap(5)]));
    expect(work(helped.work)).toBe('? as 5 and 1; 25 − 5 = 20; 20 − 1 = 19');
    expect(helped.work!.bond.labels).toBe('parts');
    expect(shown(helped)).toEqual({ kind: 'uncovered' });
    const right = present(drive(runner(sub(25, 6, 'missing')), [tap(6)]));
    expect(said(right)).toBe('25 take away 5 is 20. Then 20 take away 1 is 19. 25 take away 6 is 19.');
    expect(right.celebration && !Array.isArray(right.celebration) ? (right.celebration as Work).bond.labels : null).toBe('none');
  });

  it('a hidden picture holds no answer: before the model shows, the picture (or its kept place) is the same for every fact', () => {
    for (const stage of ['blank', 'numerals', 'missing'] as const) {
      const pic = (a: number, b: number) => {
        const p = present(runner(sub(a, b, stage)));
        return JSON.stringify((p.picture ?? p.modelPlace)!.kind === 'take-within-100' ? { ...(p.picture ?? p.modelPlace)!, layout: null } : null);
      };
      expect(pic(25, 6), stage).toBe(pic(84, 9));
    }
  });
});
