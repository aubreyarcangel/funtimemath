import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, type AnswerKind, type Fact, type PlanStep, type QuestionSpec, type Stage } from '../../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { GROUP_MOVE_MS, canPresent, padFor, partSteps, present, type Presentation } from './present';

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
const next: RunnerEvent = { type: 'next', now: T0 + 3 };
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const shown = (p: Presentation) => p.picture?.state ?? null;
const tokens = (p: Presentation) =>
  p.numerals?.map((t) => (t.kind === 'num' ? String(t.value) : t.kind === 'op' ? t.text : t.kind === 'box' ? '☐' : '→')).join(' ') ?? null;

describe('Make-ten mover: the counters stage, predict then check', () => {
  it('8 on the frame and 6 beside it; asks how many 8 needs to make 10, on the 0 to 10 pad', () => {
    const p = present(runner(add(8, 6)));
    expect(p.picture).toMatchObject({ layout: { a: 8, b: 6, toTen: 2, rest: 4 }, state: { kind: 'before', more: false } });
    expect(said(p)).toBe('Here are 8 and 6. 8 needs how many to make 10?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.numerals).toBeNull();
  });

  it('nothing moves before the first answer: the question is asked at once, with no steps before it', () => {
    expect(runner(add(8, 6)).phase).toEqual({ kind: 'answer', part: 0, helped: false });
  });

  it('a right first part: the group moves for 600 ms with nothing asked and no pad; only then the total, on the 0 to 20 pad', () => {
    const moving = drive(runner(add(8, 6)), [tap(2)]);
    expect(currentPresentStep(moving)).toEqual({ kind: 'wait', ms: GROUP_MOVE_MS });
    expect(GROUP_MOVE_MS).toBe(600);
    const p = present(moving);
    expect(shown(p)).toEqual({ kind: 'moving', ms: 600 });
    expect(p.prompt).toBeNull();
    expect(p.pad).toBeNull();
    const asked = present(drive(moving, [moved]));
    expect(shown(asked)).toEqual({ kind: 'made' });
    expect(said(asked)).toBe('10 and 4 make how many?');
    expect(asked.pad).toEqual({ min: 0, max: 20 });
  });

  it('a right total: the celebration restates the maths with the made ten in view', () => {
    const p = present(drive(runner(add(8, 6)), [tap(2), moved, tap(14)]));
    expect(shown(p)).toEqual({ kind: 'made' });
    expect(said(p)).toBe('8 and 6 make 14.');
    expect(p.celebration?.map((t) => (t.kind === 'num' ? t.value : t.kind === 'op' ? t.text : '?'))).toEqual([8, '+', 6, '=', 14]);
    expect(p.pad).toBeNull();
  });

  it('a wrong first part, helped: no "wrong"; the empty boxes are outlined and the child fixes it', () => {
    const p = present(drive(runner(add(8, 6)), [tap(3)]));
    expect(shown(p)).toEqual({ kind: 'before', more: true });
    expect(said(p)).toBe('Look at the empty boxes. 8 needs how many to make 10?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    // A right fix: the group moves, then the total is asked.
    const fixed = drive(runner(add(8, 6)), [tap(3), tap(2)]);
    expect(shown(present(fixed))).toEqual({ kind: 'moving', ms: 600 });
    expect(said(present(drive(fixed, [moved])))).toBe('10 and 4 make how many?');
  });

  it('a wrong fix on the first part: "It\'s 2. 8 and 2 make 10.", then the group moves and the total is asked', () => {
    const s = drive(runner(add(8, 6)), [tap(3), tap(5)]);
    const p = present(s);
    expect(said(p)).toBe("It's 2. 8 and 2 make 10.");
    expect(shown(p)).toEqual({ kind: 'before', more: true });
    expect(p.pad).toBeNull();
    const moving = drive(s, [next]);
    expect(shown(present(moving))).toEqual({ kind: 'moving', ms: 600 });
    expect(said(present(drive(moving, [moved])))).toBe('10 and 4 make how many?');
  });

  it('a wrong total, helped: the made ten and the rest stay in view for the fix; a wrong fix says "It\'s 14. 10 and 4 make 14."', () => {
    const s = drive(runner(add(8, 6)), [tap(2), moved, tap(13)]);
    expect(shown(present(s))).toEqual({ kind: 'made' });
    expect(said(present(s))).toBe("Let's look together. 10 and 4 make how many?");
    expect(present(s).pad).toEqual({ min: 0, max: 20 });
    const wrong = present(drive(s, [tap(12)]));
    expect(said(wrong)).toBe("It's 14. 10 and 4 make 14.");
    expect(shown(wrong)).toEqual({ kind: 'made' });
  });

  it('a delayed check: after a wrong first try on either part, "Next one."; nothing moves and nothing is revealed', () => {
    const first = present(drive(runner(add(8, 6), 'check'), [tap(3)]));
    expect(said(first)).toBe('Next one.');
    expect(shown(first)).toEqual({ kind: 'before', more: false });
    expect(first.celebration).toBeNull();
    const second = present(drive(runner(add(8, 6), 'check'), [tap(2), moved, tap(13)]));
    expect(said(second)).toBe('Next one.');
    // The ten was already made when the total was asked; it stays as it was.
    expect(shown(second)).toEqual({ kind: 'made' });
  });
});

describe('Make-ten mover: the other stages', () => {
  it('blank: an empty frame and an empty place; both numbers only spoken; the total on the 0 to 20 pad', () => {
    const p = present(runner(add(8, 6, 'blank')));
    expect(shown(p)).toEqual({ kind: 'empty' });
    expect(said(p)).toBe('Picture 8 and 6. 8 and 6 make how many?');
    expect(p.pad).toEqual({ min: 0, max: 20 });
  });

  it('numerals: 8 + 6 = ☐ only; "8 and 6 make how many?"', () => {
    const p = present(runner(add(8, 6, 'numerals')));
    expect(p.picture).toBeNull();
    expect(tokens(p)).toBe('8 + 6 = ☐');
    expect(said(p)).toBe('8 and 6 make how many?');
    expect(p.pad).toEqual({ min: 0, max: 20 });
  });

  it('missing: 8 + ☐ = 14; "8 and what make 14?" on the 0 to 10 pad', () => {
    const p = present(runner(add(8, 6, 'missing')));
    expect(p.picture).toBeNull();
    expect(tokens(p)).toBe('8 + ☐ = 14');
    expect(said(p)).toBe('8 and what make 14?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
  });

  it('after a wrong first try on a total, the made ten and the rest appear and stay', () => {
    for (const stage of ['blank', 'numerals'] as const) {
      const p = present(drive(runner(add(8, 6, stage)), [tap(13)]));
      expect(shown(p), stage).toEqual({ kind: 'made' });
      expect(said(p), stage).toBe("Let's look together. 8 and 6 make how many?");
      expect(said(present(drive(runner(add(8, 6, stage)), [tap(13), tap(12)]))), stage).toBe("It's 14. 10 and 4 make 14.");
    }
    expect(tokens(present(drive(runner(add(8, 6, 'numerals')), [tap(13)])))).toBe('8 + 6 = ☐');
  });

  it('after a wrong first try on a missing number, the 8 and the unsplit 6 appear and stay', () => {
    const p = present(drive(runner(add(8, 6, 'missing')), [tap(5)]));
    expect(shown(p)).toEqual({ kind: 'before', more: false });
    expect(said(p)).toBe("Let's look together. 8 and what make 14?");
    expect(tokens(p)).toBe('8 + ☐ = 14');
    expect(said(present(drive(runner(add(8, 6, 'missing')), [tap(5), tap(7)])))).toBe("It's 6. 8 and 6 make 14.");
  });

  it('every stage celebrates the same way: the made ten, and "8 and 6 make 14."', () => {
    for (const stage of ['blank', 'numerals', 'missing'] as const) {
      const q = add(8, 6, stage);
      const p = present(drive(runner(q), [tap(q.expected[0]!)]));
      expect(shown(p), stage).toEqual({ kind: 'made' });
      expect(said(p), stage).toBe('8 and 6 make 14.');
      expect(p.numerals, stage).toBeNull();
    }
  });

  it('the group moves only at the counters stage, between its two parts', () => {
    for (const stage of ['blank', 'numerals', 'missing'] as const) {
      expect(partSteps(add(8, 6, stage), 1), stage).toEqual([]);
    }
    expect(partSteps(add(8, 6), 1)).toEqual([{ kind: 'wait', ms: 600 }]);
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
        expect(p.modelPlace, stage).toMatchObject({ a: 8, b: 6 });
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
      const events = stage === 'counters' ? [[], [tap(3)], [tap(3), moved]] : [[]];
      for (const e of events) expect(present(drive(runner(q, 'check'), e)), stage).toEqual(present(drive(runner(q, 'practice'), e)));
    }
  });
});

describe('Make-ten mover: what it can present', () => {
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

  it('nothing else: not its other three skills (not built yet), not another game’s question, not a wrong answer key', () => {
    const others = ['g1-subtract-across-10', 'g1-next-ten', 'g1-add-across-next-ten'] as const;
    for (const skill of others) {
      for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
        expect(canPresent(buildQuestion({ skill, stage, fact: factsForSkill(skill)[0]!, flashMs: 3000 })), `${skill} ${stage}`).toBe(false);
      }
    }
    expect(canPresent(buildQuestion({ skill: 'k-split-to-10', stage: 'counters', fact: { kind: 'bond', total: 7, part: 2 }, flashMs: 3000 }))).toBe(false);
    expect(canPresent({ ...add(8, 6), expected: [14] })).toBe(false);
    expect(canPresent({ ...add(8, 6, 'missing'), expected: [14] })).toBe(false);
    expect(canPresent({ ...add(8, 6), flashMs: 1000 })).toBe(false);
    expect(canPresent({ ...add(8, 6), fact: { kind: 'add', a: 4, b: 5 }, expected: [6, 9] })).toBe(false);
    expect(() => present(runner({ ...add(8, 6), expected: [14] }))).toThrow();
  });
});
