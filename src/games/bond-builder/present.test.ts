import { describe, expect, it } from 'vitest';
import type { AnswerKind, PlanStep, QuestionSpec } from '../../engine';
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
    expect(p.picture).toMatchObject({ kind: 'split', arrangement: 'whole', tap: true, counters: 'shown', layout: { kind: 'five-frame', total: 5 } });
    expect(said(p)).toBe('Here are 5.');
    expect(p.pad).toBeNull();
  });

  it('on the tap, the part moves out as one group and the rest goes under the cover; then it asks', () => {
    const moving = present(drive(runner(bond(5, 2)), [presented]));
    expect(moving.picture).toMatchObject({ kind: 'split', arrangement: 'split', tap: false, cover: 'on', counters: 'shown', moveMs: SPLIT_MOVE_MS, layout: { total: 5, part: 2, rest: 3 } });
    expect(moving.prompt).toBeNull();
    expect(moving.pad).toBeNull();
    const asked = present(drive(runner(bond(5, 2)), split));
    expect(asked.picture).toMatchObject({ kind: 'split', cover: 'on', counters: 'shown', moveMs: null });
    expect(said(asked)).toBe('5 is 2 and how many?');
    expect(asked.pad).toEqual({ min: 0, max: 5 });
  });

  it('a celebration shows only the model and the maths restated, at every stage (as Flash frame does)', () => {
    for (const q of [numerals(8, 3), missing(8, 3), fast(4, 1)]) {
      const events = q.flashMs !== null ? [...flashed, tap(q.expected[0]!)] : [tap(q.expected[0]!)];
      const p = present(drive(runner(q), events));
      expect(p.celebration, q.stage).not.toBeNull();
      expect(p.picture, q.stage).toMatchObject({ kind: 'split', cover: 'off', counters: 'shown' });
      expect([p.bond, p.numerals, p.total], q.stage).toEqual([null, null, null]);
    }
  });

  it('right first try: the cover lifts and the celebration restates the maths', () => {
    const p = present(drive(runner(bond(5, 2)), [...split, tap(3)]));
    expect(p.picture).toMatchObject({ kind: 'split', cover: 'off' });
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
    expect(p.picture).toMatchObject({ kind: 'split', cover: 'off', counters: 'shown' });
    expect(said(p)).toBe("Let's look together. 7 is 2 and how many?");
    expect(p.pad).toEqual({ min: 0, max: 10 });
    const shown = present(drive(runner(bond(7, 2)), [...split, tap(4), tap(6)]));
    expect(said(shown)).toBe("It's 5. 2 and 5 make 7.");
    expect(shown.picture).toMatchObject({ kind: 'split', cover: 'off' });
  });

  it('wrong first try unhelped: nothing is revealed, "Next one."', () => {
    const p = present(drive(runner(bond(7, 2), 'check'), [...split, tap(4)]));
    expect(p.picture).toMatchObject({ kind: 'split', cover: 'on' });
    expect(said(p)).toBe('Next one.');
    expect(p.celebration).toBeNull();
  });
});

describe('Bond builder presentation: the other stages', () => {
  it('blank: an empty frame; the total and the part are only spoken', () => {
    const p = present(runner(blank(5, 2)));
    // An empty frame: the whole's place, with nothing drawn in it.
    expect(p.picture).toMatchObject({ kind: 'split', arrangement: 'whole', counters: 'hidden', tap: false, layout: { kind: 'five-frame' } });
    expect(said(p)).toBe('Picture 5 counters. 5 is 2 and how many?');
    expect(p.pad).toEqual({ min: 0, max: 5 });
  });

  it('numerals: the total above, the given part and an empty box below', () => {
    const p = present(runner(numerals(8, 3)));
    expect(p.picture).toBeNull();
    expect(p.bond).toEqual({ total: 8, part: 3 });
    expect(p.numerals).toBeNull();
    expect(said(p)).toBe('8 is 3 and how many?');
  });

  it('missing: an equation with a missing part', () => {
    const p = present(runner(missing(8, 3)));
    expect(p.numerals).toEqual([
      { kind: 'num', value: 3 },
      { kind: 'op', text: '+' },
      { kind: 'box' },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 8 },
    ]);
    // An equation with a box is read as Flash frame reads one.
    expect(said(p)).toBe('3 and what make 8?');
  });

  it('fast: "Look!", then the already-split picture flashes and hides, then it asks; no tap to split', () => {
    expect(presentSteps(fast(5, 2))).toEqual([]);
    let s = runner(fast(5, 2));
    const ready = present(s);
    expect(said(ready)).toBe('Look!');
    expect(ready.picture).toMatchObject({ kind: 'split', counters: 'hidden' });
    expect(ready.total).toBe(5);
    s = drive(s, [{ type: 'show' }]);
    expect(present(s).picture).toMatchObject({ kind: 'split', counters: 'shown', cover: 'on', moveMs: null });
    s = drive(s, [{ type: 'flashEnded', now: T0 }]);
    const asked = present(s);
    expect(asked.picture).toMatchObject({ kind: 'split', counters: 'hidden' });
    expect(said(asked)).toBe('5 is 2 and how many?');
    expect(asked.pad).toEqual({ min: 0, max: 5 });
  });

  it('a helped wrong first try at blank, numerals, missing or fast brings in the counters model, nothing covered', () => {
    for (const [q, events, again] of [
      [blank(5, 2), [], '5 is 2 and how many?'],
      [numerals(5, 2), [], '5 is 2 and how many?'],
      [missing(5, 2), [], '2 and what make 5?'],
      [fast(5, 2), flashed, '5 is 2 and how many?'],
    ] as const) {
      const p = present(drive(runner(q), [...events, tap(1)]));
      expect(p.picture, q.stage).toMatchObject({ kind: 'split', counters: 'shown', cover: 'off', layout: { total: 5, part: 2 } });
      expect(said(p), q.stage).toBe(`Let's look together. ${again}`);
    }
  });
});

describe('Bond builder presentation: equal groups and zero parts', () => {
  it('equal parts are celebrated as groups, with no other change', () => {
    const p = present(drive(runner(bond(6, 3)), [...split, tap(3)]));
    expect(said(p)).toBe('Two groups of 3 make 6.');
    expect(p.celebration).toEqual([
      { kind: 'num', value: 3 },
      { kind: 'op', text: '+' },
      { kind: 'num', value: 3 },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 6 },
    ]);
    expect(said(present(drive(runner(bond(6, 3)), split)))).toBe('6 is 3 and how many?');
  });

  it('a part of 0 is an empty group; a covered part of 0 is nothing under the cover', () => {
    const none = present(drive(runner(pairs(6, 0)), split));
    expect(none.picture).toMatchObject({ kind: 'split', cover: 'on', layout: { part: 0, rest: 6 } });
    expect(said(none)).toBe('6 is 0 and how many?');
    expect(said(present(drive(runner(pairs(6, 0)), [...split, tap(6)])))).toBe('0 and 6 make 6.');
    const all = present(drive(runner(pairs(6, 6)), split));
    expect(all.picture).toMatchObject({ kind: 'split', cover: 'on', layout: { part: 6, rest: 0 } });
    expect(said(all)).toBe('6 is 6 and how many?');
    expect(said(present(drive(runner(pairs(6, 6)), [...split, tap(0)])))).toBe('6 and 0 make 6.');
    expect(said(present(runner(pairs(1, 0, { stage: 'blank', showCounters: false, needsHearing: true }))))).toBe('Picture 1 counter. 1 is 0 and how many?');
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
