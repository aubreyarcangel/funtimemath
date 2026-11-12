/**
 * Make-ten mover, adding across 10 with five and five (`g1-add-across-10-five-and-five`, rules R73):
 * 9 + 6 on two ten frames. Nothing moves: the ten is the two top rows, and what is left is in the two
 * bottom rows (4 and 1). The work is two bonds beside three steps (owner decision, 2026-11-11):
 * 9 as 5 and 4, 6 as 5 and 1; 5 + 5 = 10, 4 + 1 = 5, then 10 + 5 = 15.
 */
import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, type AnswerKind, type Fact, type PlanStep, type QuestionSpec, type Stage } from '../../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { canPresent, mathsShown, padFor, partSteps, present, type Presentation } from './present';

const T0 = 7_000_000;
const SKILL = 'g1-add-across-10-five-and-five';
const STAGES = ['counters', 'blank', 'numerals', 'missing'] as const;

const fives = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: SKILL, stage, fact: { kind: 'add', a, b, split: 'fives' }, flashMs: 3000 });
const other = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: 'g1-add-across-10-other-way', stage, fact: { kind: 'add', a, b, split: 'first' }, flashMs: 3000 });
const first = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: 'g1-add-across-10', stage, fact: { kind: 'add', a, b }, flashMs: 3000 });

function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}
const runner = (q: QuestionSpec, kind: AnswerKind = 'practice') => startSession({ game: 'make-ten-mover', steps: [stepOf(q, kind)] }, T0, undefined, partSteps);
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const next: RunnerEvent = { type: 'next', now: T0 + 3 };
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const shown = (p: Presentation) => (p.picture?.kind === 'five-and-five' ? p.picture.state : null);
const tokens = (p: Presentation) =>
  p.numerals?.map((t) => (t.kind === 'num' ? String(t.value) : t.kind === 'op' ? t.text : t.kind === 'box' ? '☐' : '→')).join(' ') ?? null;
const labels = (p: Presentation) => p.numerals?.map((t) => (t.kind === 'num' || t.kind === 'box' ? (t.label ?? null) : null)) ?? null;

/** The work as plain values: each bond's total and parts, and each step as text. */
function workText(w: Presentation['work'] | Presentation['celebration']) {
  if (!w || Array.isArray(w)) return null;
  const work = w as NonNullable<Presentation['work']>;
  type Cell = (typeof work.bond.parts)[number];
  const cell = (c: Cell) => (c.kind === 'num' ? c.value : c.kind === 'unknown' ? '?' : '');
  const bond = (b: typeof work.bond) => [cell(b.total), cell(b.parts[0]), cell(b.parts[1])];
  const tok = (t: (typeof work.steps)[number][number]) => (t.kind === 'num' ? String(t.value) : t.kind === 'op' ? t.text : '☐');
  return { bonds: [work.bond, ...(work.secondBond ? [work.secondBond] : [])].map(bond), steps: work.steps.map((st) => st.map(tok).join(' ')) };
}
const NINE_SIX = [[9, 5, 4], [6, 5, 1]];
const STEPS = ['5 + 5 = 10', '4 + 1 = 5', '10 + 5 = 15'];

describe('five and five, counters stage: predict, then check, and nothing moves', () => {
  it('9 and 6 each on a ten frame, fives first; asks how many are in the bottom rows, on the 0 to 10 pad', () => {
    const p = present(runner(fives(9, 6)));
    expect(p.picture).toMatchObject({ kind: 'five-and-five', layout: { a: 9, b: 6, left: 5 }, state: { kind: 'before', bottom: false } });
    expect(said(p)).toBe('Here are 9 and 6. The top rows make 10. How many are in the bottom rows?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.room).toEqual({ min: 0, max: 20 });
    expect(p.numerals).toBeNull();
    expect(p.work).toBeNull();
  });

  it('a right first part: no move and no wait; the two top rows turn the tens colour, then "What\'s a 10 and a 5 called?" on 0 to 20', () => {
    expect(partSteps(fives(9, 6), 1)).toEqual([]);
    const asked = present(drive(runner(fives(9, 6)), [tap(5)]));
    expect(shown(asked)).toEqual({ kind: 'made' });
    expect(said(asked)).toBe("What's a 10 and a 5 called?");
    expect(asked.pad).toEqual({ min: 0, max: 20 });
    expect(asked.work).toBeNull();
  });

  it('a right total: the celebration shows the two bonds and three steps, and says the steps in order, then the fact', () => {
    const p = present(drive(runner(fives(9, 6)), [tap(5), tap(15)]));
    expect(shown(p)).toEqual({ kind: 'made' });
    expect(said(p)).toBe('5 plus 5 is 10. 4 plus 1 is 5. Then 10 plus 5 is 15. 9 plus 6 is 15.');
    expect(workText(p.celebration)).toEqual({ bonds: NINE_SIX, steps: STEPS });
    // Two bonds and three steps: five pieces of maths, so the card stays longer.
    expect(mathsShown(p)).toBe(5);
  });

  it('a wrong first part, helped: the bottom rows outlined, "Look at the bottom rows."; a wrong fix "It\'s 5. 4 and 1 make 5." and the ten is shown', () => {
    const helped = present(drive(runner(fives(9, 6)), [tap(3)]));
    expect(shown(helped)).toEqual({ kind: 'before', bottom: true });
    expect(said(helped)).toBe('Look at the bottom rows. How many are in the bottom rows?');
    expect(helped.work).toBeNull();
    const s = drive(runner(fives(9, 6)), [tap(3), tap(4)]);
    expect(said(present(s))).toBe("It's 5. 4 and 1 make 5.");
    expect(present(s).work).toBeNull();
    const after = present(drive(s, [next]));
    expect(shown(after)).toEqual({ kind: 'made' });
    expect(said(after)).toBe("What's a 10 and a 5 called?");
  });

  it('a wrong total, helped: both numbers broken at 5 said over the ten and the work; a wrong fix names the teen', () => {
    const s = drive(runner(fives(9, 6)), [tap(5), tap(14)]);
    expect(shown(present(s))).toEqual({ kind: 'made' });
    expect(said(present(s))).toBe("Let's look together. 9 is 5 and 4. 6 is 5 and 1. 5 and 5 make 10. 4 and 1 make 5. What's a 10 and a 5 called?");
    expect(workText(present(s).work)).toEqual({ bonds: NINE_SIX, steps: ['5 + 5 = 10', '4 + 1 = 5', '10 + 5 = ☐'] });
    const wrong = present(drive(s, [tap(13)]));
    expect(said(wrong)).toBe("It's 15. A 10 and a 5 is called 15.");
    expect(workText(wrong.work)).toEqual({ bonds: NINE_SIX, steps: STEPS });
  });

  it('a delayed check: after a wrong first try on either part, "Next one."; nothing is revealed', () => {
    const one = present(drive(runner(fives(9, 6), 'check'), [tap(3)]));
    expect(said(one)).toBe('Next one.');
    expect(shown(one)).toEqual({ kind: 'before', bottom: false });
    expect(one.work).toBeNull();
    const two = present(drive(runner(fives(9, 6), 'check'), [tap(5), tap(14)]));
    expect(said(two)).toBe('Next one.');
    expect(shown(two)).toEqual({ kind: 'made' });
    expect(two.work).toBeNull();
  });
});

describe('five and five, the other stages', () => {
  it('blank: two empty ten frames; both numbers only spoken; the total on 0 to 20', () => {
    const p = present(runner(fives(9, 6, 'blank')));
    expect(p.picture).toMatchObject({ kind: 'five-and-five', state: { kind: 'empty' } });
    expect(said(p)).toBe("Picture 9 and 6. What's 9 plus 6?");
    expect(p.pad).toEqual({ min: 0, max: 20 });
  });

  it('numerals: 9 + 6 = ☐, "What\'s 9 plus 6?"; the model\'s place kept, empty', () => {
    const p = present(runner(fives(9, 6, 'numerals')));
    expect(p.picture).toBeNull();
    expect(tokens(p)).toBe('9 + 6 = ☐');
    expect(said(p)).toBe("What's 9 plus 6?");
    expect(p.modelPlace).toMatchObject({ kind: 'five-and-five', state: { kind: 'empty' } });
    expect(p.pad).toEqual({ min: 0, max: 20 });
  });

  it('missing: 9 + ☐ = 15, labelled part, part, total, on 0 to 10', () => {
    const p = present(runner(fives(9, 6, 'missing')));
    expect(tokens(p)).toBe('9 + ☐ = 15');
    expect(labels(p)).toEqual(['part', null, 'part', null, 'total']);
    expect(said(p)).toBe("The total is 15. One part is 9. What's the other part?");
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.room).toEqual({ min: 0, max: 10 });
  });

  it('after a wrong total at blank and numerals: the ten in the top rows, the breaks said, and the work', () => {
    for (const stage of ['blank', 'numerals'] as const) {
      const p = present(drive(runner(fives(9, 6, stage)), [tap(14)]));
      expect(shown(p), stage).toEqual({ kind: 'made' });
      expect(said(p), stage).toBe("Let's look together. 9 is 5 and 4. 6 is 5 and 1. 5 and 5 make 10. 4 and 1 make 5. What's 9 plus 6?");
      expect(workText(p.work), stage).toEqual({ bonds: NINE_SIX, steps: ['5 + 5 = 10', '4 + 1 = 5', '10 + 5 = ☐'] });
      expect(said(present(drive(runner(fives(9, 6, stage)), [tap(14), tap(13)]))), stage).toBe("It's 15. A 10 and a 5 is called 15.");
    }
  });

  it('after a wrong missing number: 9 and 6 on the frames, the work with the 6 a question mark, its parts labelled; the breaks are not said', () => {
    const p = present(drive(runner(fives(9, 6, 'missing')), [tap(5)]));
    expect(shown(p)).toEqual({ kind: 'before', bottom: false });
    expect(said(p)).toBe("Let's look together. The total is 15. One part is 9. What's the other part?");
    expect(workText(p.work)).toEqual({ bonds: [[9, 5, 4], ['?', 5, 1]], steps: STEPS });
    expect(p.work!.bond.labels).toBe('parts');
    expect(p.work!.secondBond!.labels).toBe('parts');
    const wrong = present(drive(runner(fives(9, 6, 'missing')), [tap(5), tap(7)]));
    expect(said(wrong)).toBe("It's 6. 9 and 6 make 15.");
    expect(workText(wrong.work)).toEqual({ bonds: NINE_SIX, steps: STEPS });
  });

  it('every stage celebrates the same way, the work unlabelled', () => {
    for (const stage of STAGES) {
      const q = fives(9, 6, stage);
      const p = present(drive(runner(q), q.expected.map(tap)));
      expect(said(p), stage).toBe('5 plus 5 is 10. 4 plus 1 is 5. Then 10 plus 5 is 15. 9 plus 6 is 15.');
      expect(workText(p.celebration), stage).toEqual({ bonds: NINE_SIX, steps: STEPS });
      const w = p.celebration as NonNullable<Presentation['work']>;
      expect([w.bond.labels, w.secondBond!.labels], stage).toEqual(['none', 'none']);
      expect(shown(p), stage).toEqual({ kind: 'made' });
    }
  });

  it('a written question keeps the work\'s place, the same shape as the work, from the start', () => {
    for (const stage of ['numerals', 'missing'] as const) {
      for (const events of [[], [tap(1)], [tap(1), tap(2)]]) {
        const p = present(drive(runner(fives(9, 6, stage)), events));
        expect(workText(p.workPlace), stage).toEqual({ bonds: NINE_SIX, steps: STEPS });
      }
    }
  });

  it('6 + 6, a double: 1 and 1 in the bottom rows, 10 + 2 = 12', () => {
    const q = fives(6, 6);
    expect(q.expected).toEqual([2, 12]);
    const done = present(drive(runner(q), [tap(2), tap(12)]));
    expect(said(done)).toBe('5 plus 5 is 10. 1 plus 1 is 2. Then 10 plus 2 is 12. 6 plus 6 is 12.');
    expect(workText(done.celebration)).toEqual({ bonds: [[6, 5, 1], [6, 5, 1]], steps: ['5 + 5 = 10', '1 + 1 = 2', '10 + 2 = 12'] });
  });
});

describe('one way at a time', () => {
  it('9 + 6 by the other two ways is unchanged, and five and five never says their moves', () => {
    expect(said(present(runner(first(9, 6))))).toBe('Here are 9 and 6. What goes with 9 to make 10?');
    expect(said(present(runner(other(9, 6))))).toBe('Here are 9 and 6. What goes with 6 to make 10?');
    for (const f of factsForSkill(SKILL) as readonly Extract<Fact, { kind: 'add' }>[]) {
      for (const stage of STAGES) {
        const q = fives(f.a, f.b, stage);
        const off = (v: number) => (v === 0 ? 1 : v - 1);
        const runs: RunnerEvent[][] = [q.expected.map(tap), q.expected.flatMap((v) => [tap(off(v)), tap(off(v)), next])];
        for (const events of runs) {
          let s = runner(q);
          const seen = [present(s)];
          for (const e of events) {
            s = step(s, e).state;
            seen.push(present(s));
          }
          for (const p of seen) {
            const t = said(p) ?? '';
            expect(t, `${q.itemKey} ${stage}`).not.toMatch(/goes with|Break apart/);
            for (const w of [p.work, p.celebration, p.workPlace]) {
              const wt = workText(w);
              if (wt) expect(wt.steps[0], `${q.itemKey} ${stage}`).toBe('5 + 5 = 10');
            }
            if (p.picture) expect(p.picture.kind).toBe('five-and-five');
            if (p.modelPlace) expect(p.modelPlace.kind).toBe('five-and-five');
          }
        }
      }
    }
  });
});

describe('five and five: the same place for everything, all question long', () => {
  it('the pad never narrows to hint: the same pad for every fact of a part', () => {
    const facts = factsForSkill(SKILL) as readonly Extract<Fact, { kind: 'add' }>[];
    for (const stage of STAGES) {
      const pads = new Set(facts.flatMap((f) => fives(f.a, f.b, stage).expected.map((_, part) => JSON.stringify(padFor(fives(f.a, f.b, stage), part)))));
      expect(pads.size, stage).toBe(stage === 'counters' ? 2 : 1);
    }
  });

  it('a check looks and sounds like practice up to the answer', () => {
    for (const stage of STAGES) {
      const events = stage === 'counters' ? [[], [tap(5)]] : [[]];
      for (const e of events) expect(present(drive(runner(fives(9, 6, stage), 'check'), e)), stage).toEqual(present(drive(runner(fives(9, 6, stage), 'practice'), e)));
    }
  });
});

describe('five and five: what it can present', () => {
  it('every fact, at every stage the engine builds', () => {
    for (const f of factsForSkill(SKILL)) {
      for (const stage of STAGES) {
        const q = buildQuestion({ skill: SKILL, stage, fact: f, flashMs: 3000 });
        expect(canPresent(q), `${q.itemKey} ${stage}`).toBe(true);
        expect(() => present(runner(q))).not.toThrow();
        // Nothing moves: no part fills a ten, so no step comes between the parts.
        for (const part of q.expected.keys()) expect(partSteps(q, part), `${q.itemKey} ${stage} ${part}`).toEqual([]);
      }
    }
  });

  it('nothing else: not another way\'s fact under its name, not a 5, not a wrong answer key', () => {
    expect(canPresent({ ...first(9, 6), skill: SKILL })).toBe(false);
    expect(canPresent({ ...other(9, 6), skill: SKILL })).toBe(false);
    expect(canPresent({ ...fives(9, 6), skill: 'g1-add-across-10' })).toBe(false);
    expect(canPresent({ ...fives(9, 6), skill: 'g1-add-across-10-other-way' })).toBe(false);
    expect(canPresent({ ...fives(9, 6), fact: { kind: 'add', a: 5, b: 7, split: 'fives' }, itemKey: 'add:5+7:fives', expected: [2, 12] })).toBe(false);
    expect(canPresent({ ...fives(9, 6), expected: [4, 15] })).toBe(false);
    expect(canPresent({ ...fives(9, 6, 'missing'), expected: [9] })).toBe(false);
    expect(canPresent({ ...fives(9, 6), flashMs: 1000 })).toBe(false);
  });
});
