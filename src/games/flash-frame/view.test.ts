// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { AnswerKind, PlanStep, QuestionSpec } from '../../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { present } from './present';
import { renderFlashFrame } from './view';

const T0 = 1_000;
const base: QuestionSpec = {
  skill: 'k-see-to-5',
  stage: 'counters',
  itemKey: 'see:3/5',
  fact: { kind: 'see', count: 3, target: 5 },
  frame: 'five-frame',
  showCounters: true,
  flashMs: 1500,
  equation: 'none',
  expected: [3, 2],
  needsHearing: false,
  makeTen: null,
};
const QUESTIONS: QuestionSpec[] = [
  base,
  { ...base, stage: 'blank', showCounters: false, flashMs: null, expected: [2], needsHearing: true },
  { ...base, stage: 'missing', frame: null, showCounters: false, flashMs: null, equation: 'missing-part', expected: [2] },
  { ...base, stage: 'fast', flashMs: 500 },
];

function runner(question: QuestionSpec, kind: AnswerKind): RunnerState {
  const helped = kind === 'practice';
  const s: PlanStep = { type: 'question', question, meta: { kind, hints: helped, scored: true, droppedFrom: null } };
  return startSession({ game: 'flash-frame', steps: [s] }, T0);
}
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);

/** Everything the child could see or hear: the rendered DOM and the spoken prompt. */
function output(s: RunnerState): string {
  const p = present(s);
  return `${renderFlashFrame(document, p, { cheer: (d: Document) => d.createElement('span') }).outerHTML}\n${p.prompt ? utteranceText(p.prompt) : ''}`;
}

describe('a delayed check renders exactly like the equal practice question before the answer', () => {
  const before: RunnerEvent[][] = [[], [{ type: 'show' }], [{ type: 'show' }, { type: 'flashEnded', now: T0 }]];
  for (const q of QUESTIONS) {
    it(`${q.stage}`, () => {
      for (const events of before) {
        expect(output(drive(runner(q, 'check'), events))).toBe(output(drive(runner(q, 'practice'), events)));
      }
    });
  }
});

describe('Flash frame view', () => {
  it('draws a pad button for every number in the question’s range', () => {
    const s = drive(runner(base, 'practice'), [{ type: 'show' }, { type: 'flashEnded', now: T0 }]);
    const el = renderFlashFrame(document, present(s), { cheer: (d: Document) => d.createElement('span') });
    expect([...el.querySelectorAll('.num-btn')].map((b) => b.getAttribute('data-value'))).toEqual(['0', '1', '2', '3', '4', '5']);
  });

  it('a 0 to 20 pad is split into two rows', () => {
    const teen: QuestionSpec = {
      ...base,
      skill: 'k-teens',
      itemKey: 'teen:10+4',
      fact: { kind: 'teen', ones: 4 },
      frame: 'two-ten-frames',
      expected: [14],
    };
    const s = drive(runner(teen, 'practice'), [{ type: 'show' }, { type: 'flashEnded', now: T0 }]);
    const el = renderFlashFrame(document, present(s), { cheer: (d: Document) => d.createElement('span') });
    expect(el.querySelectorAll('.pad-row')).toHaveLength(2);
    expect(el.querySelectorAll('.num-btn')).toHaveLength(21);
  });

  it('keeps the pad’s place but hides it while nothing is asked', () => {
    const el = renderFlashFrame(document, present(runner(base, 'practice')), { cheer: (d: Document) => d.createElement('span') });
    expect(el.querySelector('.pad.off')).not.toBeNull();
    expect(el.querySelectorAll('.num-btn')).toHaveLength(0);
  });
});

describe('Flash frame keeps the pad’s room the same size through a whole question', () => {
  const render = (s: RunnerState) => renderFlashFrame(document, present(s), { cheer: (d: Document) => d.createElement('span') });
  const sizes = (q: QuestionSpec, answers: readonly number[]) => {
    let s = runner(q, 'practice');
    const out: (string | null)[] = [];
    const see = () => out.push(render(s).querySelector('.pad')!.getAttribute('data-size'));
    see();
    if (s.phase.kind === 'ready') (s = drive(s, [{ type: 'show' }])), see();
    if (s.phase.kind === 'flash') (s = drive(s, [{ type: 'flashEnded', now: T0 }])), see();
    for (const value of answers) {
      s = drive(s, [{ type: 'tap', value, now: T0 }]);
      see();
    }
    return out;
  };
  const two: QuestionSpec = { ...base, skill: 'g1-see-to-20', itemKey: 'see:14/20', fact: { kind: 'see', count: 14, target: 20 }, frame: 'two-ten-frames', expected: [14, 6] };
  const ten: QuestionSpec = { ...base, skill: 'k-see-6-to-10', itemKey: 'see:7/10', fact: { kind: 'see', count: 7, target: 10 }, frame: 'ten-frame', expected: [7, 3] };
  const cases: [string, QuestionSpec, number][] = [
    ['five frame (0–5 pad)', base, 6],
    ['ten frame (0–10 pad)', ten, 11],
    ['two ten frames (0–20 pad)', two, 21],
    ['five frame, blank', QUESTIONS[1]!, 6],
    ['five frame, fast', QUESTIONS[3]!, 6],
  ];
  for (const [name, q, size] of cases) {
    it(`${name}: right answers to the celebration`, () => {
      const seen = sizes(q, q.expected);
      expect(seen.length).toBeGreaterThanOrEqual(2);
      expect(new Set(seen)).toEqual(new Set([String(size)]));
    });
    it(`${name}: a miss, a wrong fix, then the answer shown`, () => {
      const wrong = (q.expected[0]! + 1) % size;
      expect(new Set(sizes(q, [wrong, wrong]))).toEqual(new Set([String(size)]));
    });
  }
});

describe('Flash frame’s numerals and missing stages keep the model’s place', () => {
  const render = (s: RunnerState) => renderFlashFrame(document, present(s), { cheer: (d: Document) => d.createElement('span') });
  const two = { skill: 'g1-see-to-20', itemKey: 'see:14/20', fact: { kind: 'see', count: 14, target: 20 }, expected: [6] } as const;
  const cases: [string, QuestionSpec, number][] = [
    ['missing, five frame', QUESTIONS[2]!, 2],
    ['numerals, five frame', { ...QUESTIONS[2]!, stage: 'numerals', equation: 'numerals' }, 2],
    ['numerals, two ten frames', { ...QUESTIONS[2]!, ...two, stage: 'numerals', equation: 'numerals' }, 6],
  ];
  const slot = (s: RunnerState) => {
    const el = render(s);
    const pictures = el.querySelectorAll('.picture');
    expect(pictures).toHaveLength(1);
    const p = pictures[0]!;
    return { written: el.querySelector('.ff-stage')!.classList.contains('written'), viewBox: p.querySelector('svg')!.getAttribute('viewBox'), room: p.classList.contains('room'), counters: p.querySelectorAll('[data-cell]').length };
  };
  const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 });
  for (const [name, q, answer] of cases) {
    it(`${name}: asking, helped, the answer shown and the celebration all have the slot, the same size`, () => {
      const asking = runner(q, 'practice');
      const helped = drive(asking, [tap(answer + 1)]);
      const shown = drive(helped, [tap(answer + 1)]);
      const celebrating = drive(asking, [tap(answer)]);
      expect(helped.phase).toMatchObject({ kind: 'answer', helped: true });
      expect(shown.phase.kind).toBe('showAnswer');
      expect(celebrating.phase.kind).toBe('celebrate');
      const slots = [asking, helped, shown, celebrating].map(slot);
      expect(new Set(slots.map((s) => s.viewBox)).size).toBe(1);
      expect(slots.every((s) => s.written)).toBe(true);
      expect(slots[0]).toMatchObject({ room: true, counters: 0 });
      expect(slots[1]!.room).toBe(false);
      expect(slots[1]!.counters).toBeGreaterThan(0);
      expect(slots[3]!.room).toBe(false);
    });
  }

  it('a picture stage is not a written stage', () => {
    expect(render(runner(base, 'practice')).querySelector('.ff-stage')!.classList.contains('written')).toBe(false);
  });
});
