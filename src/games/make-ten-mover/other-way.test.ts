/**
 * Make-ten mover, adding across 10 the other way (`g1-add-across-10-other-way`, rules R72):
 * 9 + 6, the 9 broken and 4 of it moved to fill the 6's ten. The same stages,
 * help, work and wording as the first way (8 + 6), with the two numbers' parts
 * swapped: the ten filled is the second number's, the number broken the first.
 */
import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, type AnswerKind, type Fact, type PlanStep, type QuestionSpec, type Stage } from '../../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS, canPresent, padFor, partSteps, present, type Presentation } from './present';

const T0 = 7_000_000;
const SKILL = 'g1-add-across-10-other-way';
const STAGES = ['counters', 'blank', 'numerals', 'missing'] as const;

/** The engine's own question for a + b the other way, at a stage. */
const other = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: SKILL, stage, fact: { kind: 'add', a, b, split: 'first' }, flashMs: 3000 });
const first = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: 'g1-add-across-10', stage, fact: { kind: 'add', a, b }, flashMs: 3000 });

function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}
const runner = (q: QuestionSpec, kind: AnswerKind = 'practice') => startSession({ game: 'make-ten-mover', steps: [stepOf(q, kind)] }, T0, undefined, partSteps);
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const moved: RunnerEvent = { type: 'presented', now: T0 + 2 };
/** The group's highlight held, then its move: two steps (rules R49, R131). */
const past: RunnerEvent[] = [moved, moved];
const next: RunnerEvent = { type: 'next', now: T0 + 3 };
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const shown = (p: Presentation) => (p.picture?.kind === 'make-ten' ? p.picture.state : null);
const tokens = (p: Presentation) =>
  p.numerals?.map((t) => (t.kind === 'num' ? String(t.value) : t.kind === 'op' ? t.text : t.kind === 'box' ? '☐' : '→')).join(' ') ?? null;
const labels = (p: Presentation) => p.numerals?.map((t) => (t.kind === 'num' || t.kind === 'box' ? (t.label ?? null) : null)) ?? null;

/** The work as plain values: the bond's total and parts, and each step as text. */
function workText(w: Presentation['work'] | Presentation['celebration']) {
  if (!w || Array.isArray(w)) return null;
  const work = w as NonNullable<Presentation['work']>;
  const cell = (c: (typeof work.bond.parts)[number]) => (c.kind === 'num' ? c.value : c.kind === 'unknown' ? '?' : '');
  const tok = (t: (typeof work.steps)[number][number]) => (t.kind === 'num' ? String(t.value) : t.kind === 'op' ? t.text : '☐');
  return { bond: [cell(work.bond.total), cell(work.bond.parts[0]), cell(work.bond.parts[1])], steps: work.steps.map((st) => st.map(tok).join(' ')) };
}

describe('the other way, counters stage: predict, then check', () => {
  it('9 in its place and 6 on the ten frame; asks what goes with the 6 to make 10, on the 0 to 10 pad', () => {
    const p = present(runner(other(9, 6)));
    expect(p.picture).toMatchObject({ kind: 'make-ten', layout: { a: 9, b: 6, split: 'first', toTen: 4, rest: 5 }, state: { kind: 'before', more: false } });
    expect(said(p)).toBe('Here are 9 and 6. What goes with 6 to make 10?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.room).toEqual({ min: 0, max: 20 });
    expect(p.numerals).toBeNull();
    expect(p.work).toBeNull();
  });

  it('a right first part: 4 of the 9 are highlighted for 500 ms, then move for 600 ms, with nothing asked and no pad; then "What\'s a 10 and a 5 called?" on 0 to 20', () => {
    const held = drive(runner(other(9, 6)), [tap(4)]);
    expect(currentPresentStep(held)).toEqual({ kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true });
    expect(shown(present(held))).toEqual({ kind: 'highlighted', ms: 600 });
    const moving = drive(held, [moved]);
    expect(currentPresentStep(moving)).toEqual({ kind: 'wait', ms: GROUP_MOVE_MS });
    expect(shown(present(moving))).toEqual({ kind: 'moving', ms: 600 });
    expect(present(moving).prompt).toBeNull();
    expect(present(moving).pad).toBeNull();
    const asked = present(drive(moving, [moved]));
    expect(shown(asked)).toEqual({ kind: 'made' });
    expect(said(asked)).toBe("What's a 10 and a 5 called?");
    expect(asked.pad).toEqual({ min: 0, max: 20 });
  });

  it('a right total: the celebration shows the work, the bond of the 9 as 4 and 5 and the two steps, and says them in order', () => {
    const p = present(drive(runner(other(9, 6)), [tap(4), ...past, tap(15)]));
    expect(shown(p)).toEqual({ kind: 'made' });
    expect(said(p)).toBe('6 plus 4 is 10. Then 10 plus 5 is 15. 9 plus 6 is 15.');
    expect(workText(p.celebration)).toEqual({ bond: [9, 4, 5], steps: ['6 + 4 = 10', '10 + 5 = 15'] });
    expect(p.pad).toBeNull();
  });

  it('a wrong first part, helped: the 6\'s empty boxes are outlined; a wrong fix says "It\'s 4. 6 and 4 make 10." and the group moves', () => {
    const helped = present(drive(runner(other(9, 6)), [tap(3)]));
    expect(shown(helped)).toEqual({ kind: 'before', more: true });
    expect(said(helped)).toBe('Look at the empty boxes. What goes with 6 to make 10?');
    expect(helped.work).toBeNull();
    const s = drive(runner(other(9, 6)), [tap(3), tap(5)]);
    expect(said(present(s))).toBe("It's 4. 6 and 4 make 10.");
    expect(present(s).pad).toBeNull();
    const held = drive(s, [next]);
    expect(shown(present(held))).toEqual({ kind: 'highlighted', ms: 600 });
    expect(shown(present(drive(held, [moved])))).toEqual({ kind: 'moving', ms: 600 });
    expect(said(present(drive(held, [...past])))).toBe("What's a 10 and a 5 called?");
  });

  it('a wrong total, helped: the moves said over the made ten and the work; a wrong fix names the teen', () => {
    const s = drive(runner(other(9, 6)), [tap(4), ...past, tap(14)]);
    expect(shown(present(s))).toEqual({ kind: 'made' });
    expect(said(present(s))).toBe("Let's look together. Break apart the 9 into 4 and 5. 4 goes with 6. That makes a 10. What's a 10 and a 5 called?");
    expect(workText(present(s).work)).toEqual({ bond: [9, 4, 5], steps: ['6 + 4 = 10', '10 + 5 = ☐'] });
    const wrong = present(drive(s, [tap(13)]));
    expect(said(wrong)).toBe("It's 15. A 10 and a 5 is called 15.");
    expect(workText(wrong.work)).toEqual({ bond: [9, 4, 5], steps: ['6 + 4 = 10', '10 + 5 = 15'] });
  });

  it('a delayed check: after a wrong first try on either part, "Next one."; nothing moves and nothing is revealed', () => {
    const one = present(drive(runner(other(9, 6), 'check'), [tap(3)]));
    expect(said(one)).toBe('Next one.');
    expect(shown(one)).toEqual({ kind: 'before', more: false });
    expect(one.work).toBeNull();
    const two = present(drive(runner(other(9, 6), 'check'), [tap(4), ...past, tap(14)]));
    expect(said(two)).toBe('Next one.');
    expect(shown(two)).toEqual({ kind: 'made' });
    expect(two.work).toBeNull();
  });
});

describe('the other way, the other stages', () => {
  it('blank: an empty place and an empty frame; both numbers only spoken; the total on 0 to 20', () => {
    const p = present(runner(other(9, 6, 'blank')));
    expect(p.picture).toMatchObject({ kind: 'make-ten', layout: { split: 'first' }, state: { kind: 'empty' } });
    expect(said(p)).toBe("Picture 9 and 6. What's 9 plus 6?");
    expect(p.pad).toEqual({ min: 0, max: 20 });
  });

  it('numerals: 9 + 6 = ☐, "What\'s 9 plus 6?"; the model\'s place kept, empty', () => {
    const p = present(runner(other(9, 6, 'numerals')));
    expect(p.picture).toBeNull();
    expect(tokens(p)).toBe('9 + 6 = ☐');
    expect(said(p)).toBe("What's 9 plus 6?");
    expect(p.modelPlace).toMatchObject({ kind: 'make-ten', layout: { split: 'first' }, state: { kind: 'empty' } });
    expect(p.pad).toEqual({ min: 0, max: 20 });
  });

  it('missing: ☐ + 6 = 15, labelled part, part, total; the number broken is the one asked, on 0 to 10', () => {
    const p = present(runner(other(9, 6, 'missing')));
    expect(tokens(p)).toBe('☐ + 6 = 15');
    expect(labels(p)).toEqual(['part', null, 'part', null, 'total']);
    expect(said(p)).toBe("The total is 15. One part is 6. What's the other part?");
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.room).toEqual({ min: 0, max: 10 });
  });

  it('after a wrong total at blank and numerals: the made ten and the rest, the moves said and the work', () => {
    for (const stage of ['blank', 'numerals'] as const) {
      const p = present(drive(runner(other(9, 6, stage)), [tap(14)]));
      expect(shown(p), stage).toEqual({ kind: 'made' });
      expect(said(p), stage).toBe("Let's look together. Break apart the 9 into 4 and 5. 4 goes with 6. That makes a 10. What's 9 plus 6?");
      expect(workText(p.work), stage).toEqual({ bond: [9, 4, 5], steps: ['6 + 4 = 10', '10 + 5 = ☐'] });
      expect(said(present(drive(runner(other(9, 6, stage)), [tap(14), tap(13)]))), stage).toBe("It's 15. A 10 and a 5 is called 15.");
    }
  });

  it('after a wrong missing number: the unsplit 9 and the 6, the work with the 9 a question mark; the moves are not said, they would give it away', () => {
    const p = present(drive(runner(other(9, 6, 'missing')), [tap(8)]));
    expect(shown(p)).toEqual({ kind: 'before', more: false });
    expect(said(p)).toBe("Let's look together. The total is 15. One part is 6. What's the other part?");
    expect(workText(p.work)).toEqual({ bond: ['?', 4, 5], steps: ['6 + 4 = 10', '10 + 5 = 15'] });
    expect(p.work!.bond.labels).toBe('parts');
    const wrong = present(drive(runner(other(9, 6, 'missing')), [tap(8), tap(7)]));
    expect(said(wrong)).toBe("It's 9. 9 and 6 make 15.");
    expect(workText(wrong.work)).toEqual({ bond: [9, 4, 5], steps: ['6 + 4 = 10', '10 + 5 = 15'] });
  });

  it('every stage celebrates the same way, the work unlabelled', () => {
    for (const stage of STAGES) {
      const q = other(9, 6, stage);
      const p = present(drive(runner(q), stage === 'counters' ? [tap(4), ...past, tap(15)] : [tap(q.expected[0]!)]));
      expect(said(p), stage).toBe('6 plus 4 is 10. Then 10 plus 5 is 15. 9 plus 6 is 15.');
      expect(workText(p.celebration), stage).toEqual({ bond: [9, 4, 5], steps: ['6 + 4 = 10', '10 + 5 = 15'] });
      expect((p.celebration as NonNullable<Presentation['work']>).bond.labels, stage).toBe('none');
      expect(shown(p), stage).toEqual({ kind: 'made' });
    }
  });

  it('a written question keeps the work\'s place, the same shape as the work, from the start', () => {
    for (const stage of ['numerals', 'missing'] as const) {
      for (const events of [[], [tap(1)], [tap(1), tap(2)]]) {
        const p = present(drive(runner(other(9, 6, stage)), events));
        expect(workText(p.workPlace), stage).toEqual({ bond: [9, 4, 5], steps: ['6 + 4 = 10', '10 + 5 = 15'] });
        expect(p.workPlace!.bond.labels, stage).toBe(stage === 'missing' ? 'parts' : 'none');
      }
    }
  });

  it('the group moves only at the counters stage, between its two parts', () => {
    expect(partSteps(other(9, 6), 1)).toEqual([{ kind: 'wait', ms: 500, still: true }, { kind: 'wait', ms: 600 }]);
    expect(partSteps(other(9, 6), 0)).toEqual([]);
    for (const stage of ['blank', 'numerals', 'missing'] as const) expect(partSteps(other(9, 6, stage), 1), stage).toEqual([]);
  });

  it('4 + 9, the smaller number first: 1 of the 4 fills the 9\'s ten', () => {
    const q = other(4, 9);
    expect(q.expected).toEqual([1, 13]);
    expect(said(present(runner(q)))).toBe('Here are 4 and 9. What goes with 9 to make 10?');
    const done = present(drive(runner(q), [tap(1), ...past, tap(13)]));
    expect(said(done)).toBe('9 plus 1 is 10. Then 10 plus 3 is 13. 4 plus 9 is 13.');
    expect(workText(done.celebration)).toEqual({ bond: [4, 1, 3], steps: ['9 + 1 = 10', '10 + 3 = 13'] });
  });
});

describe('one way at a time: the other way never asks the first way\'s move, nor the first way the other\'s', () => {
  it('9 + 6 the first way still breaks the 6 and fills the 9\'s ten', () => {
    const p = present(drive(runner(first(9, 6)), [tap(1), ...past, tap(15)]));
    expect(said(present(runner(first(9, 6))))).toBe('Here are 9 and 6. What goes with 9 to make 10?');
    expect(said(p)).toBe('9 plus 1 is 10. Then 10 plus 5 is 15. 9 plus 6 is 15.');
    expect(p.picture).toMatchObject({ layout: { split: 'second' } });
  });

  it('for every fact, at every stage, through every state: every spoken "goes with", "break apart" and work is the other way\'s', () => {
    for (const f of factsForSkill(SKILL) as readonly Extract<Fact, { kind: 'add' }>[]) {
      const { a, b } = f;
      const toTen = 10 - b;
      const rest = a - toTen;
      for (const stage of STAGES) {
        const q = other(a, b, stage);
        const off = (v: number) => (v === 0 ? 1 : v - 1);
        const runs: RunnerEvent[][] = stage === 'counters' ? [[tap(toTen), ...past, tap(a + b)], [tap(off(toTen)), tap(off(toTen)), next, ...past, tap(off(a + b)), tap(off(a + b))]] : [[tap(q.expected[0]!)], [tap(off(q.expected[0]!)), tap(off(q.expected[0]!))]];
        for (const events of runs) {
          let s = runner(q);
          const seen = [present(s)];
          for (const e of events) {
            s = step(s, e).state;
            seen.push(present(s));
          }
          for (const p of seen) {
            const t = said(p) ?? '';
            for (const m of t.matchAll(/What goes with (\d+) to make 10/g)) expect(Number(m[1]), t).toBe(b);
            for (const m of t.matchAll(/Break apart the (\d+) into (\d+) and (\d+)/g)) expect([Number(m[1]), Number(m[2]), Number(m[3])], t).toEqual([a, toTen, rest]);
            for (const m of t.matchAll(/(\d+) goes with (\d+)\./g)) expect([Number(m[1]), Number(m[2])], t).toEqual([toTen, b]);
            for (const w of [p.work, p.celebration, p.workPlace]) {
              const wt = workText(w);
              if (wt) expect(wt.steps[0], `${a} + ${b} ${stage}`).toBe(`${b} + ${toTen} = 10`);
            }
            if (p.picture?.kind === 'make-ten') expect(p.picture.layout.split).toBe('first');
          }
        }
      }
    }
  });
});

describe('the other way: the same place for everything, all question long', () => {
  it('the pad never narrows to hint: the same pad for every fact of a part', () => {
    const facts = factsForSkill(SKILL) as readonly Extract<Fact, { kind: 'add' }>[];
    for (const stage of STAGES) {
      const pads = new Set(facts.flatMap((f) => other(f.a, f.b, stage).expected.map((_, part) => JSON.stringify(padFor(other(f.a, f.b, stage), part)))));
      expect(pads.size, stage).toBe(stage === 'counters' ? 2 : 1);
    }
  });

  it('a check looks and sounds like practice up to the answer, through the first part and the move', () => {
    for (const stage of STAGES) {
      const events = stage === 'counters' ? [[], [tap(4)], [tap(4), ...past]] : [[]];
      for (const e of events) expect(present(drive(runner(other(9, 6, stage), 'check'), e)), stage).toEqual(present(drive(runner(other(9, 6, stage), 'practice'), e)));
    }
  });
});

describe('the other way: what it can present', () => {
  it('every fact, at every stage the engine builds', () => {
    for (const f of factsForSkill(SKILL)) {
      for (const stage of STAGES) {
        const q = buildQuestion({ skill: SKILL, stage, fact: f, flashMs: 3000 });
        expect(canPresent(q), `${q.itemKey} ${stage}`).toBe(true);
        expect(() => present(runner(q))).not.toThrow();
      }
    }
  });

  it('the cap\'s edge: a part of exactly 5 (9 + 5, 6 + 5) is asked and presentable at every stage', () => {
    for (const [a, b] of [[9, 5], [6, 5]] as const) {
      expect(factsForSkill(SKILL).some((f) => f.kind === 'add' && f.a === a && f.b === b), `${a} + ${b}`).toBe(true);
      for (const stage of STAGES) {
        const q = other(a, b, stage);
        expect(canPresent(q), `${a} + ${b} ${stage}`).toBe(true);
        expect(() => present(runner(q)), `${a} + ${b} ${stage}`).not.toThrow();
      }
    }
    expect(other(9, 5).expected).toEqual([5, 14]);
  });

  it('nothing else: not one way\'s fact under the other\'s name, not a double, not a wrong answer key', () => {
    expect(canPresent({ ...first(9, 6), skill: SKILL })).toBe(false);
    expect(canPresent({ ...other(9, 6), skill: 'g1-add-across-10' })).toBe(false);
    expect(canPresent({ ...other(9, 6), fact: { kind: 'add', a: 7, b: 7, split: 'first' }, expected: [3, 14] })).toBe(false);
    // A part of 6 or more is not this skill's (owner decision, 2026-11-11), at any stage, even with its right answer key.
    for (const [a, b] of [[7, 4], [8, 4], [9, 4], [8, 3], [9, 3], [9, 2]] as const) {
      for (const stage of STAGES) {
        const q = buildQuestion({ skill: 'g1-add-across-10', stage, fact: { kind: 'add', a, b }, flashMs: 3000 });
        const expected = stage === 'counters' ? [10 - b, a + b] : stage === 'missing' ? [a] : [a + b];
        expect(canPresent({ ...q, skill: SKILL, itemKey: `add:${a}+${b}:split-first`, fact: { kind: 'add', a, b, split: 'first' }, expected }), `${a} + ${b} ${stage}`).toBe(false);
      }
    }
    expect(canPresent({ ...other(9, 6), expected: [1, 15] })).toBe(false);
    expect(canPresent({ ...other(9, 6, 'missing'), expected: [6] })).toBe(false);
    expect(canPresent({ ...other(9, 6), flashMs: 1000 })).toBe(false);
  });
});
