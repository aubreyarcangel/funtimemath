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
