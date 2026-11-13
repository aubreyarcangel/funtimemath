// Rule book (docs/teaching/rules.md), held in this file: R36, R70: predict first: "What goes with 8 to make 10?" is asked before anything moves.
import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, type AnswerKind, type Fact, type PlanStep, type QuestionSpec, type Stage } from '../../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS, TENS_ONES, canPresent, padFor, partSteps, present, type Presentation } from './present';
import type { Token } from '../shared/view';

const T0 = 7_000_000;
const SKILL = 'g1-add-across-10';

/** The engine's own question for a + b at a stage. */
const add = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: SKILL, stage, fact: { kind: 'add', a, b }, flashMs: 3000 });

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

/** The work as plain values: the bond's total and parts, and each step as text. */
function workText(w: Presentation['work'] | Presentation['celebration']) {
  if (!w || Array.isArray(w)) return null;
  const work = w as NonNullable<Presentation['work']>;
  const cell = (c: (typeof work.bond.parts)[number]) => (c.kind === 'num' ? c.value : c.kind === 'unknown' ? '?' : '');
  const tok = (t: (typeof work.steps)[number][number]) => (t.kind === 'num' ? String(t.value) : t.kind === 'op' ? t.text : '☐');
  return { bond: [cell(work.bond.total), cell(work.bond.parts[0]), cell(work.bond.parts[1])], steps: work.steps.map((st) => st.map(tok).join(' ')) };
}

describe('Make-ten mover: the counters stage, predict then check', () => {
  it('8 on the frame and 6 beside it; asks how many 8 needs to make 10, on the 0 to 10 pad', () => {
    const p = present(runner(add(8, 6)));
    expect(p.picture).toMatchObject({ layout: { a: 8, b: 6, toTen: 2, rest: 4 }, state: { kind: 'before', more: false } });
    expect(said(p)).toBe('Here are 8 and 6. What goes with 8 to make 10?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.numerals).toBeNull();
  });

  it('nothing moves before the first answer: the question is asked at once, with no steps before it', () => {
    expect(runner(add(8, 6)).phase).toEqual({ kind: 'answer', part: 0, helped: false });
  });

  it('a right first part: the group is highlighted for 500 ms, then moves for 600 ms, with nothing asked and no pad; only then the total, on the 0 to 20 pad', () => {
    const held = drive(runner(add(8, 6)), [tap(2)]);
    expect(currentPresentStep(held)).toEqual({ kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true });
    expect(shown(present(held))).toEqual({ kind: 'highlighted', ms: 600 });
    expect(present(held).prompt).toBeNull();
    expect(present(held).pad).toBeNull();
    const moving = drive(held, [moved]);
    expect(currentPresentStep(moving)).toEqual({ kind: 'wait', ms: GROUP_MOVE_MS });
    expect(GROUP_MOVE_MS).toBe(600);
    const p = present(moving);
    expect(shown(p)).toEqual({ kind: 'moving', ms: 600 });
    expect(p.prompt).toBeNull();
    expect(p.pad).toBeNull();
    const asked = present(drive(moving, [moved]));
    expect(shown(asked)).toEqual({ kind: 'made' });
    expect(said(asked)).toBe(`What's a 10 and a 4 called?`);
    expect(asked.pad).toEqual({ min: 0, max: 20 });
  });

  it('a right total: the celebration shows the work, the bond of 6 as 2 and 4 and the two steps, and says the steps in order (R56 to R58, R10)', () => {
    const p = present(drive(runner(add(8, 6)), [tap(2), ...past, tap(14)]));
    expect(shown(p)).toEqual({ kind: 'made' });
    // Was "8 and 6 make 14." with 8 + 6 = 14 on the card; the fact itself is said last (owner decision, 2026-11-11).
    expect(said(p)).toBe('8 plus 2 is 10. Then 10 plus 4 is 14. 8 plus 6 is 14.');
    expect(workText(p.celebration)).toEqual({ bond: [6, 2, 4], steps: ['8 + 2 = 10', '10 + 4 = 14'] });
    expect(p.pad).toBeNull();
  });

  it('a wrong first part, helped: no "wrong"; the empty boxes are outlined and the child fixes it', () => {
    const p = present(drive(runner(add(8, 6)), [tap(3)]));
    expect(shown(p)).toEqual({ kind: 'before', more: true });
    expect(said(p)).toBe('Look at the empty boxes. What goes with 8 to make 10?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    // A right fix: the group is highlighted, moves, then the total is asked.
    const fixed = drive(runner(add(8, 6)), [tap(3), tap(2)]);
    expect(shown(present(fixed))).toEqual({ kind: 'highlighted', ms: 600 });
    expect(shown(present(drive(fixed, [moved])))).toEqual({ kind: 'moving', ms: 600 });
    expect(said(present(drive(fixed, [...past])))).toBe(`What's a 10 and a 4 called?`);
  });

  it('a wrong fix on the first part: "It\'s 2. 8 and 2 make 10.", then the group moves and the total is asked', () => {
    const s = drive(runner(add(8, 6)), [tap(3), tap(5)]);
    const p = present(s);
    expect(said(p)).toBe("It's 2. 8 and 2 make 10.");
    expect(shown(p)).toEqual({ kind: 'before', more: true });
    expect(p.pad).toBeNull();
    const held = drive(s, [next]);
    expect(shown(present(held))).toEqual({ kind: 'highlighted', ms: 600 });
    expect(shown(present(drive(held, [moved])))).toEqual({ kind: 'moving', ms: 600 });
    expect(said(present(drive(held, [...past])))).toBe(`What's a 10 and a 4 called?`);
  });

  it('a wrong total, helped: the made ten and the rest stay in view for the fix; a wrong fix says "It\'s 14. A 10 and a 4 is called 14."', () => {
    const s = drive(runner(add(8, 6)), [tap(2), ...past, tap(13)]);
    expect(shown(present(s))).toEqual({ kind: 'made' });
    expect(said(present(s))).toBe("Let's look together. Break apart the 6 into 2 and 4. 2 goes with 8. That makes a 10. What's a 10 and a 4 called?");
    expect(present(s).pad).toEqual({ min: 0, max: 20 });
    const wrong = present(drive(s, [tap(12)]));
    expect(said(wrong)).toBe("It's 14. A 10 and a 4 is called 14.");
    expect(shown(wrong)).toEqual({ kind: 'made' });
  });

  it('a delayed check: after a wrong first try on either part, "Next one."; nothing moves and nothing is revealed', () => {
    const first = present(drive(runner(add(8, 6), 'check'), [tap(3)]));
    expect(said(first)).toBe('Next one.');
    expect(shown(first)).toEqual({ kind: 'before', more: false });
    expect(first.celebration).toBeNull();
    const second = present(drive(runner(add(8, 6), 'check'), [tap(2), ...past, tap(13)]));
    expect(said(second)).toBe('Next one.');
    // The ten was already made when the total was asked; it stays as it was.
    expect(shown(second)).toEqual({ kind: 'made' });
  });
});

describe('Make-ten mover: the other stages', () => {
  it('blank: an empty frame and an empty place; both numbers only spoken; the total on the 0 to 20 pad', () => {
    const p = present(runner(add(8, 6, 'blank')));
    expect(shown(p)).toEqual({ kind: 'empty' });
    expect(said(p)).toBe(`Picture 8 and 6. What's 8 plus 6?`);
    expect(p.pad).toEqual({ min: 0, max: 20 });
  });

  it(`numerals: 8 + 6 = ☐ only; "What's 8 plus 6?"`, () => {
    const p = present(runner(add(8, 6, 'numerals')));
    expect(p.picture).toBeNull();
    expect(tokens(p)).toBe('8 + 6 = ☐');
    expect(said(p)).toBe(`What's 8 plus 6?`);
    expect(p.pad).toEqual({ min: 0, max: 20 });
  });

  it('missing: 8 + ☐ = 14, labelled part, part, total; asked as a bond (R8, R55) on the 0 to 10 pad', () => {
    const p = present(runner(add(8, 6, 'missing')));
    expect(p.picture).toBeNull();
    expect(tokens(p)).toBe('8 + ☐ = 14');
    expect(p.numerals?.map((t) => (t.kind === 'num' || t.kind === 'box' ? t.label : null))).toEqual(['part', null, 'part', null, 'total']);
    expect(said(p)).toBe("The total is 14. One part is 8. What's the other part?");
    expect(p.work).toBeNull();
    expect(p.pad).toEqual({ min: 0, max: 10 });
  });

  it('after a wrong first try on a total, the made ten and the rest appear and stay', () => {
    for (const stage of ['blank', 'numerals'] as const) {
      const p = present(drive(runner(add(8, 6, stage)), [tap(13)]));
      expect(shown(p), stage).toEqual({ kind: 'made' });
      expect(said(p), stage).toBe("Let's look together. Break apart the 6 into 2 and 4. 2 goes with 8. That makes a 10. What's 8 plus 6?");
      expect(said(present(drive(runner(add(8, 6, stage)), [tap(13), tap(12)]))), stage).toBe("It's 14. A 10 and a 4 is called 14.");
      // The work comes with the model, the total asked still a box.
      expect(workText(present(drive(runner(add(8, 6, stage)), [tap(13)])).work), stage).toEqual({ bond: [6, 2, 4], steps: ['8 + 2 = 10', '10 + 4 = ☐'] });
      expect(workText(present(drive(runner(add(8, 6, stage)), [tap(13), tap(12)])).work), stage).toEqual({ bond: [6, 2, 4], steps: ['8 + 2 = 10', '10 + 4 = 14'] });
    }
    // Never while the question is first asked.
    for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) expect(present(runner(add(8, 6, stage))).work, stage).toBeNull();
    // Nor with how many fill the ten, which it would give away.
    expect(present(drive(runner(add(8, 6)), [tap(3)])).work).toBeNull();
    expect(tokens(present(drive(runner(add(8, 6, 'numerals')), [tap(13)])))).toBe('8 + 6 = ☐');
  });

  it('after a wrong first try on a missing number, the 8 and the unsplit 6 appear and stay', () => {
    const p = present(drive(runner(add(8, 6, 'missing')), [tap(5)]));
    expect(shown(p)).toEqual({ kind: 'before', more: false });
    expect(said(p)).toBe("Let's look together. The total is 14. One part is 8. What's the other part?");
    expect(tokens(p)).toBe('8 + ☐ = 14');
    // The 6 asked for stays a question mark in the bond.
    expect(workText(p.work)).toEqual({ bond: ['?', 2, 4], steps: ['8 + 2 = 10', '10 + 4 = 14'] });
    expect(said(present(drive(runner(add(8, 6, 'missing')), [tap(5), tap(7)])))).toBe("It's 6. 8 and 6 make 14.");
  });

  it('the work\'s bond labels its parts "part" wherever the question says those words: the missing stage, not in the celebration (R55); "total" only on the equation (owner decision)', () => {
    const labels = (p: Presentation) => (p.work ? p.work.bond.labels : null);
    const missing = add(8, 6, 'missing');
    expect(labels(present(drive(runner(missing), [tap(5)])))).toBe('parts');
    expect(labels(present(drive(runner(missing), [tap(5), tap(7)])))).toBe('parts');
    const celebrated = present(drive(runner(missing), [tap(6)])).celebration;
    expect(celebrated && !Array.isArray(celebrated) && (celebrated as NonNullable<Presentation['work']>).bond.labels).toBe('none');
    for (const stage of ['blank', 'numerals'] as const) expect(labels(present(drive(runner(add(8, 6, stage)), [tap(13)]))), stage).toBe('none');
    expect(labels(present(drive(runner(add(8, 6)), [tap(2), ...past, tap(13)])))).toBe('none');
  });

  it('a written adding question keeps the work\'s place from the start, the same shape as the work, so the equation never moves when it joins (none elsewhere)', () => {
    for (const stage of ['numerals', 'missing'] as const) {
      const q = add(8, 6, stage);
      // The celebration card takes the equation's place, so the work's place goes with it.
      expect(present(drive(runner(q), [tap(q.expected[0]!)])).workPlace, stage).toBeNull();
      for (const events of [[], [tap(1)], [tap(1), tap(2)]]) {
        const p = present(drive(runner(q), events));
        expect(workText(p.workPlace), stage).toEqual({ bond: [6, 2, 4], steps: ['8 + 2 = 10', '10 + 4 = 14'] });
        expect(p.workPlace!.bond.labels, stage).toBe(stage === 'missing' ? 'parts' : 'none');
        if (p.work) expect(p.work.bond.labels, stage).toBe(p.workPlace!.bond.labels);
      }
    }
    for (const stage of ['counters', 'blank'] as const) expect(present(runner(add(8, 6, stage))).workPlace, stage).toBeNull();
    expect(present(runner(buildQuestion({ skill: 'g1-next-ten', stage: 'numerals', fact: { kind: 'next-ten', n: 65 }, flashMs: 3000 }))).workPlace).toBeNull();
  });

  it('every stage celebrates the same way: the made ten, the work, and "8 plus 2 is 10. Then 10 plus 4 is 14. 8 plus 6 is 14."', () => {
    for (const stage of ['blank', 'numerals', 'missing'] as const) {
      const q = add(8, 6, stage);
      const p = present(drive(runner(q), [tap(q.expected[0]!)]));
      expect(shown(p), stage).toEqual({ kind: 'made' });
      expect(said(p), stage).toBe('8 plus 2 is 10. Then 10 plus 4 is 14. 8 plus 6 is 14.');
      expect(workText(p.celebration), stage).toEqual({ bond: [6, 2, 4], steps: ['8 + 2 = 10', '10 + 4 = 14'] });
      expect(p.numerals, stage).toBeNull();
    }
  });

  it('the group moves only at the counters stage, between its two parts', () => {
    for (const stage of ['blank', 'numerals', 'missing'] as const) {
      expect(partSteps(add(8, 6, stage), 1), stage).toEqual([]);
    }
    expect(partSteps(add(8, 6), 1)).toEqual([{ kind: 'wait', ms: 500, still: true }, { kind: 'wait', ms: 600 }]);
    expect(partSteps(add(8, 6), 0)).toEqual([]);
  });
});

describe('Make-ten mover: the same place for everything, all question long', () => {
  it('the pad’s place is kept at the largest pad the question answers on, so nothing above it moves', () => {
    for (const [stage, max] of [['counters', 20], ['blank', 20], ['numerals', 20], ['missing', 10]] as const) {
      const q = add(8, 6, stage);
      for (const p of [present(runner(q)), present(drive(runner(q), [tap(q.expected[0]!)]))]) expect(p.room, stage).toEqual({ min: 0, max });
    }
    // While the group moves no pad is shown, but its place is kept.
    expect(present(drive(runner(add(8, 6)), [tap(2)])).room).toEqual({ min: 0, max: 20 });
  });

  it('a written question keeps the model’s place in every state of it', () => {
    for (const stage of ['numerals', 'missing'] as const) {
      const q = add(8, 6, stage);
      for (const events of [[], [tap(1)], [tap(1), tap(2)], [tap(q.expected[0]!)]]) {
        const p = present(drive(runner(q), events));
        expect(p.written, stage).toBe(true);
        expect(p.modelPlace, stage).toMatchObject({ kind: 'make-ten', layout: { a: 8, b: 6 }, state: { kind: 'empty' } });
      }
    }
    expect(present(runner(add(8, 6))).written).toBe(false);
    expect(present(runner(add(8, 6))).modelPlace).toBeNull();
  });

  it('the pad never narrows to hint: the same pad for every fact of a part', () => {
    const facts = factsForSkill(SKILL) as readonly Extract<Fact, { kind: 'add' }>[];
    for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
      const pads = new Set(facts.flatMap((f) => add(f.a, f.b, stage).expected.map((_, part) => JSON.stringify(padFor(add(f.a, f.b, stage), part)))));
      expect(pads.size, stage).toBe(stage === 'counters' ? 2 : 1);
    }
  });
});

describe('Make-ten mover: a check looks and sounds like practice', () => {
  it('in every state up to the answer, and through a right first part and the move', () => {
    for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
      const q = add(7, 5, stage);
      const events = stage === 'counters' ? [[], [tap(3)], [tap(3), ...past]] : [[]];
      for (const e of events) expect(present(drive(runner(q, 'check'), e)), stage).toEqual(present(drive(runner(q, 'practice'), e)));
    }
  });
});

describe('Make-ten mover: what it can present', () => {
  it('a fact its picture cannot lay out is refused at every stage, never accepted and then thrown on (issue #69)', () => {
    // 13 − 3 does not cross 10, so it has no take-from-ten picture; at the missing stage too.
    const q = buildQuestion({ skill: 'g1-subtract-from-ten', stage: 'missing', fact: { kind: 'subtract', total: 13, take: 3, method: 'take-from-ten' }, flashMs: 3000 });
    expect(q.expected).toEqual([3]);
    expect(canPresent(q)).toBe(false);
    // Hand-made facts in and just outside each kind's range, under each skill that asks that kind, at every stage.
    const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    const near: [string, Fact[]][] = [
      ...(['g1-add-across-10', 'g1-add-across-10-other-way', 'g1-add-across-10-five-and-five'] as const).map((skill): [string, Fact[]] => [
        skill,
        range(0, 11).flatMap((a) => range(0, 11).flatMap((b) => [{ kind: 'add', a, b } as const, { kind: 'add', a, b, split: 'first' } as const, { kind: 'add', a, b, split: 'fives' } as const])),
      ]),
      ['g1-add-across-next-ten', range(15, 99).flatMap((a) => range(0, 11).map((b) => ({ kind: 'add-across', a, b }) as const))],
      ...(['g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-subtract-missing-part'] as const).map((skill): [string, Fact[]] => [
        skill,
        range(8, 21).flatMap((total) => range(0, 12).flatMap((take) => (['take-to-ten', 'take-from-ten', 'missing-part'] as const).map((method) => ({ kind: 'subtract', total, take, method }) as const))),
      ]),
      ['g1-subtract-within-100', range(15, 105).flatMap((a) => range(0, 11).map((b) => ({ kind: 'subtract-across', a, b }) as const))],
      ['g1-next-ten', range(15, 105).map((n) => ({ kind: 'next-ten', n }) as const)],
      ['g1-shift-a-ten', range(15, 105).map((n) => ({ kind: 'shift-ten', n }) as const)],
    ];
    const thrown: string[] = [];
    for (const [skill, facts] of near) {
      for (const fact of facts) {
        for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
          const q = buildQuestion({ skill: skill as QuestionSpec['skill'], stage, fact, flashMs: 3000 });
          if (!canPresent(q)) continue;
          try {
            present(runner(q));
          } catch {
            thrown.push(`${skill} ${stage} ${q.itemKey}`);
          }
        }
      }
    }
    expect(thrown.slice(0, 10), `${thrown.length} accepted, then thrown on`).toEqual([]);
  });

  it('a question shown as its stage: a frame with counters (counters), an empty frame (blank), an equation and no frame (numerals, missing)', () => {
    for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) expect(canPresent(add(8, 6, stage)), stage).toBe(true);
    const mixed: [string, QuestionSpec][] = [
      ['counters with no frame', { ...add(8, 6), frame: null }],
      ['counters with no counters', { ...add(8, 6), showCounters: false }],
      ['counters with an equation', { ...add(8, 6), equation: 'numerals' }],
      ['blank with counters', { ...add(8, 6, 'blank'), showCounters: true }],
      ['blank with no frame', { ...add(8, 6, 'blank'), frame: null }],
      ['blank with an equation', { ...add(8, 6, 'blank'), equation: 'missing-part' }],
      ['numerals with a frame', { ...add(8, 6, 'numerals'), frame: 'two-ten-frames' }],
      ['numerals with counters', { ...add(8, 6, 'numerals'), showCounters: true }],
      ['numerals with no equation', { ...add(8, 6, 'numerals'), equation: 'none' }],
      ['numerals as a missing part', { ...add(8, 6, 'numerals'), equation: 'missing-part' }],
      ['missing with a frame', { ...add(8, 6, 'missing'), frame: 'two-ten-frames' }],
      ['missing with counters', { ...add(8, 6, 'missing'), showCounters: true }],
      ['missing as numerals', { ...add(8, 6, 'missing'), equation: 'numerals' }],
    ];
    for (const [what, q] of mixed) expect(canPresent(q), what).toBe(false);
  });

  it('every fact of adding across 10, at every stage the engine builds', () => {
    const facts = factsForSkill(SKILL);
    expect(facts).toHaveLength(36);
    for (const f of facts) {
      for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
        const q = buildQuestion({ skill: SKILL, stage, fact: f, flashMs: 3000 });
        expect(canPresent(q), `${q.itemKey} ${stage}`).toBe(true);
      }
    }
  });

  it('nothing else: not another game’s question, not a wrong answer key (subtracting across 10: subtract.test.ts)', () => {
    expect(canPresent(buildQuestion({ skill: 'k-split-to-10', stage: 'counters', fact: { kind: 'bond', total: 7, part: 2 }, flashMs: 3000 }))).toBe(false);
    expect(canPresent({ ...add(8, 6), expected: [14] })).toBe(false);
    expect(canPresent({ ...add(8, 6, 'missing'), expected: [14] })).toBe(false);
    expect(canPresent({ ...add(8, 6), flashMs: 1000 })).toBe(false);
    expect(canPresent({ ...add(8, 6), fact: { kind: 'add', a: 4, b: 5 }, expected: [6, 9] })).toBe(false);
    expect(() => present(runner({ ...add(8, 6), expected: [14] }))).toThrow();
    // A fact of one skill under another's name, or a first number outside the skill's range.
    expect(canPresent({ ...across(87, 7), skill: 'g1-add-across-10' })).toBe(false);
    expect(canPresent({ ...add(8, 6), skill: 'g1-add-across-next-ten', frame: 'tens-and-ones' })).toBe(false);
    expect(canPresent({ ...across(87, 7), fact: { kind: 'add-across', a: 8, b: 6 }, expected: [2, 14] })).toBe(false);
    expect(canPresent({ ...nextTen(65), fact: { kind: 'next-ten', n: 70 }, expected: [0] })).toBe(false);
    expect(canPresent({ ...nextTen(65), expected: [5, 70] })).toBe(false);
    // Adding across the next ten, at the counters stage, asks how many fill the ten and then the total.
    expect(canPresent({ ...across(87, 7), expected: [3] })).toBe(false);
    expect(canPresent({ ...across(87, 7), expected: [3, 95] })).toBe(false);
    expect(canPresent({ ...nextTen(65), frame: 'two-ten-frames' })).toBe(false);
  });

  it('every fact of the next ten and of adding across it, at every stage the engine builds', () => {
    for (const skill of ['g1-next-ten', 'g1-add-across-next-ten'] as const) {
      const facts = factsForSkill(skill);
      expect(facts.length, skill).toBeGreaterThan(0);
      for (const f of facts) {
        for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
          const q = buildQuestion({ skill, stage, fact: f, flashMs: 3000 });
          expect(canPresent(q), `${q.itemKey} ${stage}`).toBe(true);
          // And every state up to the answer can be drawn.
          expect(() => present(runner(q)), `${q.itemKey} ${stage}`).not.toThrow();
        }
      }
    }
  });
});

const nextTen = (n: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: 'g1-next-ten', stage, fact: { kind: 'next-ten', n }, flashMs: 3000 });
const across = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec =>
  buildQuestion({ skill: 'g1-add-across-next-ten', stage, fact: { kind: 'add-across', a, b }, flashMs: 3000 });
/** What the tens and ones picture shows: its layout's total, more and working frame, and whether its counters show. */
const tens = (p: Presentation) => (p.picture?.kind === 'tens-and-ones' ? { total: p.picture.layout.total, more: p.picture.layout.more, counters: p.picture.counters, working: p.picture.layout.working.flat().join('') } : null);

describe('Make-ten mover: the next ten (65 → 70)', () => {
  it('counters: six small tens and 5 on the working frame; "Here are 65. How many more make 70?" on the 0 to 10 pad; one answer', () => {
    const q = nextTen(65);
    expect(q.expected).toEqual([5]);
    const p = present(runner(q));
    expect(tens(p)).toMatchObject({ total: 65, more: 0, counters: 'shown' });
    expect(said(p)).toBe('Here are 65. How many more make 70?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.room).toEqual({ min: 0, max: 10 });
    expect(p.numerals).toBeNull();
    // One part: no steps, nothing moves.
    expect(partSteps(q, 1)).toEqual([]);
    expect(partSteps(q, 0)).toEqual([]);
  });

  it('a right answer: the working frame filled, "65 and 5 make 70."', () => {
    const p = present(drive(runner(nextTen(65)), [tap(5)]));
    expect(tens(p)).toMatchObject({ total: 65, more: 5, counters: 'shown', working: 'one'.repeat(10) });
    expect(said(p)).toBe('65 and 5 make 70.');
    expect((p.celebration as readonly Token[] | null)?.map((t) => (t.kind === 'num' ? t.value : t.kind === 'op' ? t.text : '?'))).toEqual([65, '+', 5, '=', 70]);
    expect(p.pad).toBeNull();
  });

  it('a wrong first try, helped: the boxes that make 70 are outlined; a wrong fix says "It\'s 5. 65 and 5 make 70."', () => {
    const helped = present(drive(runner(nextTen(65)), [tap(4)]));
    expect(tens(helped)).toMatchObject({ total: 65, more: 5, counters: 'shown' });
    expect(said(helped)).toBe('Look at the empty boxes. How many more make 70?');
    expect(helped.pad).toEqual({ min: 0, max: 10 });
    const wrong = present(drive(runner(nextTen(65)), [tap(4), tap(6)]));
    expect(said(wrong)).toBe("It's 5. 65 and 5 make 70.");
    expect(tens(wrong)).toMatchObject({ more: 5 });
    expect(wrong.pad).toBeNull();
  });

  it('a delayed check that misses: "Next one."; nothing is revealed', () => {
    const p = present(drive(runner(nextTen(65), 'check'), [tap(4)]));
    expect(said(p)).toBe('Next one.');
    expect(tens(p)).toMatchObject({ total: 65, more: 0 });
  });

  it('blank: only the empty working frame; "Picture 65. How many more make 70?"', () => {
    const p = present(runner(nextTen(65, 'blank')));
    expect(tens(p)).toMatchObject({ counters: 'hidden' });
    expect(said(p)).toBe('Picture 65. How many more make 70?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
  });

  it('numerals: 65 → 70, "You have 65. How many more make 70?"; missing: 65 + ☐ = 70, "What goes with 65 to make 70?"', () => {
    const n = present(runner(nextTen(65, 'numerals')));
    expect(tokens(n)).toBe('65 → 70');
    expect(said(n)).toBe('You have 65. How many more make 70?');
    expect(n.picture).toBeNull();
    expect(n.modelPlace).toMatchObject({ kind: 'tens-and-ones', counters: 'hidden', layout: { total: 65, more: 0 } });
    const m = present(runner(nextTen(65, 'missing')));
    expect(tokens(m)).toBe('65 + ☐ = 70');
    expect(said(m)).toBe('What goes with 65 to make 70?');
    expect(m.pad).toEqual({ min: 0, max: 10 });
    // Helped: the model appears with the boxes outlined, and stays.
    const helped = present(drive(runner(nextTen(65, 'missing')), [tap(3)]));
    expect(tens(helped)).toMatchObject({ total: 65, more: 5, counters: 'shown' });
    expect(tokens(helped)).toBe('65 + ☐ = 70');
  });

  it('the pad never narrows to hint: 0 to 10 for every fact at every stage', () => {
    for (const f of factsForSkill('g1-next-ten')) {
      if (f.kind !== 'next-ten') throw new Error('wrong fact kind');
      for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) expect(padFor(nextTen(f.n, stage), 0)).toEqual({ min: 0, max: 10 });
    }
  });
});

describe('Make-ten mover: adding across the next ten (87 + 7)', () => {
  it('counters: "Here are 87 and 7. What goes with 87 to make 90?" on the 0 to 10 pad, in the 0 to 20 pad’s kept place', () => {
    const p = present(runner(across(87, 7)));
    expect(p.picture).toMatchObject({ kind: 'make-ten', layout: { a: 87, b: 7, tens: 8, toTen: 3, nextTen: 90 }, state: { kind: 'before', more: false } });
    expect(said(p)).toBe('Here are 87 and 7. What goes with 87 to make 90?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.room).toEqual({ min: 0, max: 20 });
  });

  it(`a right first part: the 3 are highlighted, then move for 600 ms; then "What's 90 plus 4?" on the tens and ones pad`, () => {
    const held = drive(runner(across(87, 7)), [tap(3)]);
    expect(shown(present(held))).toEqual({ kind: 'highlighted', ms: 600 });
    const moving = drive(held, [moved]);
    expect(currentPresentStep(moving)).toEqual({ kind: 'wait', ms: GROUP_MOVE_MS });
    expect(shown(present(moving))).toEqual({ kind: 'moving', ms: 600 });
    expect(present(moving).pad).toBeNull();
    const asked = present(drive(moving, [moved]));
    expect(shown(asked)).toEqual({ kind: 'made' });
    expect(said(asked)).toBe(`What's 90 plus 4?`);
    expect(asked.pad).toBe(TENS_ONES);
    expect(asked.room).toEqual({ min: 0, max: 20 });
    const done = present(drive(moving, [moved, tap(94)]));
    expect(said(done)).toBe('87 plus 3 is 90. Then 90 plus 4 is 94. 87 plus 7 is 94.');
    expect(workText(done.celebration)).toEqual({ bond: [7, 3, 4], steps: ['87 + 3 = 90', '90 + 4 = 94'] });
    expect(shown(done)).toEqual({ kind: 'made' });
  });

  it('help on each part, as adding across 10: the empty boxes, then the made ten; wrong fixes say the maths', () => {
    expect(said(present(drive(runner(across(87, 7)), [tap(4)])))).toBe('Look at the empty boxes. What goes with 87 to make 90?');
    expect(shown(present(drive(runner(across(87, 7)), [tap(4)])))).toEqual({ kind: 'before', more: true });
    expect(said(present(drive(runner(across(87, 7)), [tap(4), tap(5)])))).toBe("It's 3. 87 and 3 make 90.");
    const total = drive(runner(across(87, 7)), [tap(3), ...past, tap(93)]);
    expect(said(present(total))).toBe("Let's look together. Break apart the 7 into 3 and 4. 3 goes with 87. That makes 90. What's 90 plus 4?");
    expect(present(total).pad).toBe(TENS_ONES);
    expect(said(present(drive(total, [tap(95)])))).toBe("It's 94. 90 and 4 make 94.");
  });

  it('blank, numerals and missing: as adding across 10; a total above 20 on the tens and ones pad, the missing number on 0 to 10', () => {
    const b = present(runner(across(87, 7, 'blank')));
    expect(said(b)).toBe(`Picture 87 and 7. What's 87 plus 7?`);
    expect(shown(b)).toEqual({ kind: 'empty' });
    expect(b.pad).toBe(TENS_ONES);
    const n = present(runner(across(87, 7, 'numerals')));
    expect(tokens(n)).toBe('87 + 7 = ☐');
    expect(said(n)).toBe(`What's 87 plus 7?`);
    expect(n.pad).toBe(TENS_ONES);
    expect(n.room).toEqual({ min: 0, max: 20 });
    const m = present(runner(across(87, 7, 'missing')));
    expect(tokens(m)).toBe('87 + ☐ = 94');
    expect(said(m)).toBe("The total is 94. One part is 87. What's the other part?");
    expect(m.pad).toEqual({ min: 0, max: 10 });
    expect(m.room).toEqual({ min: 0, max: 10 });
    expect(said(present(drive(runner(across(87, 7, 'numerals')), [tap(93)])))).toBe("Let's look together. Break apart the 7 into 3 and 4. 3 goes with 87. That makes 90. What's 87 plus 7?");
    expect(said(present(drive(runner(across(87, 7, 'numerals')), [tap(93), tap(84)])))).toBe("It's 94. 90 and 4 make 94.");
    expect(said(present(drive(runner(across(87, 7, 'missing')), [tap(6), tap(8)])))).toBe("It's 7. 87 and 7 make 94.");
  });

  it('every total is above 20, so every total is tapped as tens and ones; every other part on 0 to 10', () => {
    for (const f of factsForSkill('g1-add-across-next-ten')) {
      if (f.kind !== 'add-across') throw new Error('wrong fact kind');
      expect(f.a + f.b).toBeGreaterThan(20);
      for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
        const q = across(f.a, f.b, stage);
        const pads = q.expected.map((_, part) => padFor(q, part));
        expect(pads, `${q.itemKey} ${stage}`).toEqual(stage === 'counters' ? [{ min: 0, max: 10 }, TENS_ONES] : stage === 'missing' ? [{ min: 0, max: 10 }] : [TENS_ONES]);
      }
    }
  });

  it('a check looks and sounds like practice, through the first part and the move', () => {
    for (const q of [across(87, 7), nextTen(65), across(87, 7, 'blank'), nextTen(65, 'missing')]) {
      const events = q.stage === 'counters' && q.expected.length === 2 ? [[], [tap(3)], [tap(3), ...past]] : [[]];
      for (const e of events) expect(present(drive(runner(q, 'check'), e))).toEqual(present(drive(runner(q, 'practice'), e)));
    }
  });
});
