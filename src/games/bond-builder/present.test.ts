import { describe, expect, it } from 'vitest';
import { buildQuestion, type AnswerKind, type PlanStep, type QuestionSpec } from '../../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { SPLIT_MOVE_MS, canPresent, padFor, present, presentSteps, type Presentation } from './present';

const T0 = 5_000_000;

function bond(total: number, part: number, over: Partial<QuestionSpec> = {}): QuestionSpec {
  return {
    skill: total <= 5 ? 'k-split-to-5' : 'k-split-to-10',
    stage: 'counters',
    itemKey: `bond:${total}=${part}+?`,
    fact: { kind: 'bond', total, part },
    frame: total <= 5 ? 'five-frame' : 'ten-frame',
    showCounters: true,
    flashMs: null,
    equation: 'none',
    expected: [total - part],
    needsHearing: false,
    makeTen: null,
    ...over,
  };
}
const blank = (t: number, p: number) => bond(t, p, { stage: 'blank', showCounters: false, needsHearing: true });
const numerals = (t: number, p: number) => bond(t, p, { stage: 'numerals', frame: null, showCounters: false, equation: 'numerals' });
const missing = (t: number, p: number) => bond(t, p, { stage: 'missing', frame: null, showCounters: false, equation: 'missing-part' });
const fast = (t: number, p: number) => bond(t, p, { stage: 'fast', flashMs: 1000 });
const pairs = (t: number, p: number, over: Partial<QuestionSpec> = {}) => bond(t, p, { skill: 'g1-pairs-to-10', frame: 'ten-frame', ...over });

function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}
const runner = (q: QuestionSpec, kind: AnswerKind = 'practice') => startSession({ game: 'bond-builder', steps: [stepOf(q, kind)] }, T0, presentSteps);
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const presented: RunnerEvent = { type: 'presented', now: T0 };
const split: RunnerEvent[] = [presented, presented];
const flashed: RunnerEvent[] = [{ type: 'show' }, { type: 'flashEnded', now: T0 }];
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);

describe('Bond builder presentation: counters stage, predict then check', () => {
  it('shows all the counters and says the total; nothing is asked until the counters are tapped', () => {
    const p = present(runner(bond(5, 2)));
    expect(p.picture).toMatchObject({ state: { kind: 'whole', tap: true }, layout: { kind: 'five-frame', total: 5 } });
    expect(said(p)).toBe('Here are 5.');
    expect(p.pad).toBeNull();
  });

  it('on the tap, the part moves out as one group and the rest goes under the cover; then it asks', () => {
    const moving = present(drive(runner(bond(5, 2)), [presented]));
    expect(moving.picture).toMatchObject({ state: { kind: 'covered', moveMs: SPLIT_MOVE_MS }, layout: { total: 5, part: 2, rest: 3 } });
    expect(moving.prompt).toBeNull();
    expect(moving.pad).toBeNull();
    const asked = present(drive(runner(bond(5, 2)), split));
    expect(asked.picture).toMatchObject({ state: { kind: 'covered', moveMs: null } });
    expect(said(asked)).toBe(`The total is 5. One part is 2. What's the other part?`);
    expect(asked.pad).toEqual({ min: 0, max: 5 });
  });

  it('a celebration shows only the model and the maths restated, at every stage (as Flash frame does)', () => {
    for (const q of [numerals(8, 3), missing(8, 3), fast(4, 1)]) {
      const events = q.flashMs !== null ? [...flashed, tap(q.expected[0]!)] : [tap(q.expected[0]!)];
      const p = present(drive(runner(q), events));
      expect(p.celebration, q.stage).not.toBeNull();
      expect(p.picture, q.stage).toMatchObject({ state: { kind: 'uncovered' } });
      expect([p.bond, p.numerals], q.stage).toEqual([null, null]);
    }
  });

  it('right first try: the cover lifts and the celebration restates the maths', () => {
    const p = present(drive(runner(bond(5, 2)), [...split, tap(3)]));
    expect(p.picture).toMatchObject({ state: { kind: 'uncovered' } });
    expect(said(p)).toBe('2 and 3 make 5.');
    expect(p.celebration).toEqual([
      { kind: 'num', value: 2 },
      { kind: 'op', text: '+' },
      { kind: 'num', value: 3 },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 5 },
    ]);
    expect(p.pad).toBeNull();
  });

  it('wrong first try on a helped question: no "wrong"; the cover lifts and stays for the fix', () => {
    const p = present(drive(runner(bond(7, 2)), [...split, tap(4)]));
    expect(p.picture).toMatchObject({ state: { kind: 'uncovered' } });
    expect(said(p)).toBe("Let's look together. The total is 7. One part is 2. What's the other part?");
    expect(p.pad).toEqual({ min: 0, max: 10 });
    const shown = present(drive(runner(bond(7, 2)), [...split, tap(4), tap(6)]));
    expect(said(shown)).toBe("It's 5. 2 and 5 make 7.");
    expect(shown.picture).toMatchObject({ state: { kind: 'uncovered' } });
  });

  it('wrong first try unhelped: nothing is revealed, "Next one."', () => {
    const p = present(drive(runner(bond(7, 2), 'check'), [...split, tap(4)]));
    expect(p.picture).toMatchObject({ state: { kind: 'covered', moveMs: null } });
    expect(said(p)).toBe('Next one.');
    expect(p.celebration).toBeNull();
  });
});

describe('Bond builder presentation: the other stages', () => {
  it('blank: an empty frame; the total and the part are only spoken', () => {
    const p = present(runner(blank(5, 2)));
    // An empty frame: the whole's place, with nothing drawn in it.
    expect(p.picture).toMatchObject({ state: { kind: 'empty' }, layout: { kind: 'five-frame' } });
    expect(said(p)).toBe(`Picture 5 counters. The total is 5. One part is 2. What's the other part?`);
    expect(p.pad).toEqual({ min: 0, max: 5 });
  });

  it('numerals: the number bond, labelled: the total above, the given part and a question mark below (R52 to R55)', () => {
    const p = present(runner(numerals(8, 3)));
    expect(p.picture).toBeNull();
    expect(p.bond).toEqual({ total: { kind: 'num', value: 8 }, parts: [{ kind: 'num', value: 3 }, { kind: 'unknown' }], labels: 'total-and-parts' });
    expect(p.numerals).toBeNull();
    expect(said(p)).toBe(`The total is 8. One part is 3. What's the other part?`);
  });

  it('missing: an equation with a missing part, its numbers labelled part, part, total, asked as a bond (R8, R55)', () => {
    const p = present(runner(missing(8, 3)));
    expect(p.numerals).toEqual([
      { kind: 'num', value: 3, label: 'part' },
      { kind: 'op', text: '+' },
      { kind: 'box', label: 'part' },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 8, label: 'total' },
    ]);
    expect(p.bond).toBeNull();
    expect(said(p)).toBe(`The total is 8. One part is 3. What's the other part?`);
  });

  it('fast: "Look!", then the already-split picture flashes and hides, then it asks; no tap to split', () => {
    expect(presentSteps(fast(5, 2))).toEqual([]);
    let s = runner(fast(5, 2));
    const ready = present(s);
    expect(said(ready)).toBe('Look!');
    expect(ready.picture).toMatchObject({ state: { kind: 'hidden' } });
    // The total is written, in the labelled bond (where the written total stood before).
    expect(ready.bond).toEqual({ total: { kind: 'num', value: 5 }, parts: [{ kind: 'num', value: 2 }, { kind: 'unknown' }], labels: 'total-and-parts' });
    s = drive(s, [{ type: 'show' }]);
    expect(present(s).picture).toMatchObject({ state: { kind: 'covered', moveMs: null } });
    s = drive(s, [{ type: 'flashEnded', now: T0 }]);
    const asked = present(s);
    expect(asked.picture).toMatchObject({ state: { kind: 'hidden' } });
    expect(said(asked)).toBe(`The total is 5. One part is 2. What's the other part?`);
    expect(asked.pad).toEqual({ min: 0, max: 5 });
  });

  it('a helped wrong first try at blank, numerals, missing or fast brings in the counters model, nothing covered', () => {
    for (const [q, events, again] of [
      [blank(5, 2), [], `The total is 5. One part is 2. What's the other part?`],
      [numerals(5, 2), [], `The total is 5. One part is 2. What's the other part?`],
      [missing(5, 2), [], `The total is 5. One part is 2. What's the other part?`],
      [fast(5, 2), flashed, `The total is 5. One part is 2. What's the other part?`],
    ] as const) {
      const p = present(drive(runner(q), [...events, tap(1)]));
      expect(p.picture, q.stage).toMatchObject({ state: { kind: 'uncovered' }, layout: { total: 5, part: 2 } });
      expect(said(p), q.stage).toBe(`Let's look together. ${again}`);
    }
  });
});

describe('Bond builder presentation: equal groups and zero parts', () => {
  it('equal parts are celebrated as the card shows them, then as groups (R6, R14), with no other change', () => {
    const p = present(drive(runner(bond(6, 3)), [...split, tap(3)]));
    expect(said(p)).toBe('3 and 3 make 6. Two groups of 3 is 6.');
    expect(p.celebration).toEqual([
      { kind: 'num', value: 3 },
      { kind: 'op', text: '+' },
      { kind: 'num', value: 3 },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 6 },
    ]);
    expect(said(present(drive(runner(bond(6, 3)), split)))).toBe(`The total is 6. One part is 3. What's the other part?`);
  });

  it('a part of 0 is an empty group; a covered part of 0 is nothing under the cover', () => {
    const none = present(drive(runner(pairs(6, 0)), split));
    expect(none.picture).toMatchObject({ state: { kind: 'covered', moveMs: null }, layout: { part: 0, rest: 6 } });
    expect(said(none)).toBe(`The total is 6. One part is 0. What's the other part?`);
    expect(said(present(drive(runner(pairs(6, 0)), [...split, tap(6)])))).toBe('0 and 6 make 6.');
    const all = present(drive(runner(pairs(6, 6)), split));
    expect(all.picture).toMatchObject({ state: { kind: 'covered', moveMs: null }, layout: { part: 6, rest: 0 } });
    expect(said(all)).toBe(`The total is 6. One part is 6. What's the other part?`);
    expect(said(present(drive(runner(pairs(6, 6)), [...split, tap(0)])))).toBe('6 and 0 make 6.');
    expect(said(present(runner(pairs(1, 0, { stage: 'blank', showCounters: false, needsHearing: true }))))).toBe(`Picture 1 counter. The total is 1. One part is 0. What's the other part?`);
  });

  it('the pad goes from 0 to the skill’s largest total', () => {
    expect(padFor(bond(3, 1))).toEqual({ min: 0, max: 5 });
    expect(padFor(missing(3, 1))).toEqual({ min: 0, max: 5 });
    expect(padFor(bond(7, 1))).toEqual({ min: 0, max: 10 });
    expect(padFor(pairs(2, 1))).toEqual({ min: 0, max: 10 });
  });

  it('refuses a question shape it cannot play', () => {
    expect(canPresent(bond(5, 2))).toBe(true);
    expect(canPresent(bond(5, 2, { expected: [2] }))).toBe(false);
    expect(canPresent(bond(5, 2, { frame: 'two-ten-frames' }))).toBe(false);
    expect(canPresent(bond(5, 2, { fact: { kind: 'see', count: 2, target: 5 } }))).toBe(false);
    expect(canPresent(bond(6, 2, { skill: 'k-split-to-5' }))).toBe(false);
    expect(() => present(runner(bond(5, 2, { expected: [2] })))).toThrow();
  });
});

describe('checks and placement look exactly like practice until the child answers', () => {
  const kinds: AnswerKind[] = ['check', 'placement'];
  const cases: [QuestionSpec, RunnerEvent[][]][] = [
    [bond(5, 2), [[], [presented], split]],
    [pairs(4, 0), [[], [presented], split]],
    [blank(5, 2), [[]]],
    [numerals(9, 4), [[]]],
    [missing(9, 4), [[]]],
    [fast(4, 2), [[], [{ type: 'show' }], flashed]],
  ];
  for (const [q, befores] of cases) {
    for (const kind of kinds) {
      it(`${q.stage} ${q.itemKey}: ${kind}`, () => {
        for (const events of befores) {
          expect(present(drive(runner(q, kind), events))).toEqual(present(drive(runner(q, 'practice'), events)));
        }
      });
    }
  }
});

describe('Bond builder presentation: two parts to the total, asked first (rules R103 to R105)', () => {
  const join = (a: number, b: number, stage: QuestionSpec['stage'] = 'counters') =>
    buildQuestion({ skill: a + b <= 5 ? 'k-join-to-5' : 'k-join-to-10', stage, fact: { kind: 'join', a, b }, flashMs: 1000 });
  const B = (c: { kind: string; value?: number }) => (c.kind === 'num' ? c.value : c.kind === 'unknown' ? '?' : '');

  it('counters: both parts in view at once, nothing to tap or cover; the bond asks for its total', () => {
    const q = join(2, 3);
    expect(presentSteps(q)).toEqual([]);
    const p = present(runner(q));
    expect(p.picture).toMatchObject({ state: { kind: 'uncovered' }, layout: { total: 5, part: 2, rest: 3 } });
    expect(said(p)).toBe("One part is 2. The other part is 3. What's the total?");
    expect([p.bond!.total, ...p.bond!.parts].map(B)).toEqual(['?', 2, 3]);
    expect(p.bond!.labels).toBe('total-and-parts');
    expect(p.pad).toEqual({ min: 0, max: 5 });
  });

  it('blank: the parts only said, the bond with no numbers; missing: 2 + 3 = ☐ labelled part, part, total', () => {
    const b = present(runner(join(4, 3, 'blank')));
    expect(said(b)).toBe("Picture 4 counters and 3 counters. One part is 4. The other part is 3. What's the total?");
    expect([b.bond!.total, ...b.bond!.parts].map(B)).toEqual(['?', '', '']);
    const m = present(runner(join(2, 3, 'missing')));
    expect(m.numerals).toEqual([
      { kind: 'num', value: 2, label: 'part' },
      { kind: 'op', text: '+' },
      { kind: 'num', value: 3, label: 'part' },
      { kind: 'op', text: '=' },
      { kind: 'box', label: 'total' },
    ]);
    expect(m.bond).toBeNull();
  });

  it('right: "2 and 3 make 5."; equal parts as groups; wrong: help with the model, then the answer', () => {
    const p = present(drive(runner(join(2, 3)), [tap(5)]));
    expect(said(p)).toBe('2 and 3 make 5.');
    expect(said(present(drive(runner(join(3, 3, 'numerals')), [tap(6)])))).toBe('3 and 3 make 6. Two groups of 3 is 6.');
    const helped = present(drive(runner(join(2, 3, 'numerals')), [tap(4)]));
    expect(said(helped)).toBe("Let's look together. One part is 2. The other part is 3. What's the total?");
    expect(helped.picture).toMatchObject({ state: { kind: 'uncovered' } });
    const shown = present(drive(runner(join(2, 3, 'numerals')), [tap(4), tap(4)]));
    expect(said(shown)).toBe("It's 5. 2 and 3 make 5.");
    expect([shown.bond!.total, ...shown.bond!.parts].map(B)).toEqual([5, 2, 3]);
  });
});
