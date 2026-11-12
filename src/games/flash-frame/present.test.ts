// Rule book (docs/teaching/rules.md), held in this file: R35: visualise (the blank stage), then check against the real picture; R117: after a first miss the picture comes back and stays.
import { describe, expect, it } from 'vitest';
import type { AnswerKind, PlanStep, QuestionSpec } from '../../engine';
import { layoutFrame } from '../../pictures';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { canPresent, padFor, present, type Presentation } from './present';

const T0 = 5_000_000;

function spec(over: Partial<QuestionSpec>): QuestionSpec {
  return {
    skill: 'k-see-6-to-10',
    stage: 'counters',
    itemKey: 'see:7/10',
    fact: { kind: 'see', count: 7, target: 10 },
    frame: 'ten-frame',
    showCounters: true,
    flashMs: 2000,
    equation: 'none',
    expected: [7, 3],
    needsHearing: false,
    makeTen: null,
    ...over,
  };
}

const counters = spec({});
const blank = spec({ stage: 'blank', showCounters: false, flashMs: null, expected: [3], needsHearing: true });
const numerals = spec({ stage: 'numerals', frame: null, showCounters: false, flashMs: null, equation: 'numerals', expected: [3] });
const missing = spec({ stage: 'missing', frame: null, showCounters: false, flashMs: null, equation: 'missing-part', expected: [3] });
const teen = spec({
  skill: 'k-teens',
  itemKey: 'teen:10+4',
  fact: { kind: 'teen', ones: 4 },
  frame: 'two-ten-frames',
  expected: [14],
});
const teenMissing = spec({ ...teen, stage: 'missing', frame: null, showCounters: false, flashMs: null, equation: 'missing-part', expected: [4] });

function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}

const runner = (q: QuestionSpec, kind: AnswerKind = 'practice') =>
  startSession({ game: 'flash-frame', steps: [stepOf(q, kind)] }, T0);

function drive(s: RunnerState, events: RunnerEvent[]): RunnerState {
  return events.reduce((acc, e) => step(acc, e).state, s);
}
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const shownCells = (p: Presentation) =>
  p.picture && p.picture.counters === 'shown' ? p.picture.layout.frames.flat(2).filter((c) => c !== 'empty').length : 0;

describe('Flash frame presentation', () => {
  it('flashes the counters after "Look!", then hides them and asks how many', () => {
    let s = runner(counters);
    let p = present(s);
    expect(said(p)).toBe('Look!');
    expect(p.picture?.counters).toBe('hidden');
    expect(p.pad).toBeNull();
    s = drive(s, [{ type: 'show' }]);
    p = present(s);
    expect(p.picture).toMatchObject({ counters: 'shown', layout: { kind: 'ten-frame', count: 7 } });
    s = drive(s, [{ type: 'flashEnded', now: T0 }]);
    p = present(s);
    expect(p.picture?.counters).toBe('hidden');
    expect(said(p)).toBe('How many?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
  });

  it('hidden, the picture is its frame laid out empty: no counter is drawn to read', () => {
    let s = runner(counters);
    const before = present(s).picture;
    s = drive(s, [{ type: 'show' }, { type: 'flashEnded', now: T0 }]);
    const after = present(s).picture;
    for (const p of [before, after]) expect(p).toEqual({ counters: 'hidden', layout: layoutFrame('ten-frame', 0) });
  });

  it('after the flash, a wrong first try on a helped question shows the counters again', () => {
    const p = present(drive(runner(counters), [{ type: 'show' }, { type: 'flashEnded', now: T0 }, tap(6)]));
    expect(p.picture).toMatchObject({ counters: 'shown', layout: { kind: 'ten-frame', count: 7, more: 0 } });
    expect(said(p)).toBe("Let's look together. How many?");
  });

  it('after a right count, the counters come back for "how many more"', () => {
    const p = present(drive(runner(counters), [{ type: 'show' }, { type: 'flashEnded', now: T0 }, tap(7)]));
    expect(p.picture).toMatchObject({ counters: 'shown', layout: { count: 7, more: 0 } });
    expect(said(p)).toBe('How many more make 10?');
  });

  it('the blank stage shows an empty frame and only says the amount', () => {
    const p = present(runner(blank));
    expect(p.picture).toMatchObject({ layout: { kind: 'ten-frame', count: 0 } });
    expect(shownCells(p)).toBe(0);
    expect(p.numerals).toBeNull();
    expect(said(p)).toBe('Picture 7 counters. How many more make 10?');
  });

  it('the numerals and missing stages show numerals only', () => {
    const n = present(runner(numerals));
    expect(n.picture).toBeNull();
    expect(n.numerals).toEqual([{ kind: 'num', value: 7 }, { kind: 'to' }, { kind: 'num', value: 10 }]);
    expect(said(n)).toBe('You have 7. How many more make 10?');
    const m = present(runner(missing));
    expect(m.numerals).toEqual([
      { kind: 'num', value: 7 },
      { kind: 'op', text: '+' },
      { kind: 'box' },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 10 },
    ]);
    // R2: "What goes with 7 to make 10?", not "7 and what make 10?".
    expect(said(m)).toBe('What goes with 7 to make 10?');
  });

  it('teens: two ten frames, the first full in tens; missing asks for the ones as a bond, its numbers labelled (R8, R55)', () => {
    const p = present(drive(runner(teen), [{ type: 'show' }]));
    expect(p.picture?.layout.frames[0]!.flat()).toEqual(Array(10).fill('ten'));
    const m = present(runner(teenMissing));
    expect(m.numerals).toEqual([
      { kind: 'num', value: 10, label: 'part' },
      { kind: 'op', text: '+' },
      { kind: 'box', label: 'part' },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 14, label: 'total' },
    ]);
    expect(said(m)).toBe("The total is 14. One part is 10. What's the other part?");
    expect(padFor(teen, 0)).toEqual({ min: 0, max: 20 });
    expect(padFor(teenMissing, 0)).toEqual({ min: 0, max: 10 });
  });

  it('after a wrong first try on a helped question, the model appears and stays, with no "wrong"', () => {
    const s = drive(runner(numerals), [tap(5)]);
    const p = present(s);
    expect(p.picture).toMatchObject({ counters: 'shown', layout: { kind: 'ten-frame', count: 7 } });
    expect(said(p)).toBe('Look at the empty boxes. How many more make 10?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
  });

  it('after a second miss, shows the answer with the model', () => {
    const p = present(drive(runner(blank), [tap(5), tap(4)]));
    expect(p.picture).toMatchObject({ counters: 'shown', layout: { count: 7, more: 3 } });
    expect(said(p)).toBe("It's 3. 7 and 3 make 10.");
    expect(p.pad).toBeNull();
  });

  it('celebrates by restating the maths with the full picture', () => {
    const p = present(drive(runner(counters), [{ type: 'show' }, { type: 'flashEnded', now: T0 }, tap(7), tap(3)]));
    expect(said(p)).toBe('7 and 3 make 10.');
    expect(p.celebration).toEqual([
      { kind: 'num', value: 7 },
      { kind: 'op', text: '+' },
      { kind: 'num', value: 3 },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 10 },
    ]);
    expect(p.picture).toMatchObject({ counters: 'shown', layout: { count: 7, more: 3 } });
    expect(p.pad).toBeNull();
    expect(said(present(drive(runner(teenMissing), [tap(4)])))).toBe('A 10 and a 4 is called 14.');
  });

  it('an unhelped miss moves on neutrally, without revealing the counters', () => {
    const p = present(drive(runner(counters, 'check'), [{ type: 'show' }, { type: 'flashEnded', now: T0 }, tap(6)]));
    expect(said(p)).toBe('Next one.');
    expect(shownCells(p)).toBe(0);
    expect(p.celebration).toBeNull();
  });

  it('refuses a question shape it cannot play', () => {
    expect(canPresent(counters)).toBe(true);
    expect(canPresent(spec({ frame: 'tens-and-ones' }))).toBe(false);
    expect(canPresent(spec({ fact: { kind: 'add', a: 8, b: 6 }, expected: [14] }))).toBe(false);
    expect(canPresent(spec({ expected: [7, 3, 1] }))).toBe(false);
    expect(() => present(runner(spec({ frame: 'tens-and-ones' })))).toThrow();
  });
});

describe('checks look exactly like practice until the child answers', () => {
  const kinds: AnswerKind[] = ['check', 'placement'];
  const preAnswer: RunnerEvent[][] = [[], [{ type: 'show' }], [{ type: 'show' }, { type: 'flashEnded', now: T0 }]];
  for (const q of [counters, blank, numerals, missing, teen, teenMissing]) {
    for (const kind of kinds) {
      it(`${q.stage} ${q.fact.kind}: ${kind}`, () => {
        for (const events of preAnswer) {
          expect(present(drive(runner(q, kind), events))).toEqual(present(drive(runner(q, 'practice'), events)));
        }
        // A right first part keeps them identical for the next part too.
        const right = [...preAnswer[2]!, tap(q.expected[0]!)];
        if (q.expected.length > 1) {
          expect(present(drive(runner(q, kind), right))).toEqual(present(drive(runner(q, 'practice'), right)));
        }
      });
    }
  }
});
