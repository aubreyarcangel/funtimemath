// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { PlanStep, QuestionSpec } from '../../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { present, presentSteps } from './present';
import { renderBondBuilder } from './view';

const T0 = 1_000;
const base: QuestionSpec = {
  skill: 'k-split-to-10',
  stage: 'counters',
  itemKey: 'bond:7=2+?',
  fact: { kind: 'bond', total: 7, part: 2 },
  frame: 'ten-frame',
  showCounters: true,
  flashMs: null,
  equation: 'none',
  expected: [5],
  needsHearing: false,
  makeTen: null,
};

function runner(question: QuestionSpec): RunnerState {
  const s: PlanStep = { type: 'question', question, meta: { kind: 'practice', hints: true, scored: true, droppedFrom: null } };
  return startSession({ game: 'bond-builder', steps: [s] }, T0, presentSteps);
}
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);
const render = (s: RunnerState) => renderBondBuilder(document, present(s), { cheer: (d: Document) => d.createElement('span') });
const presented: RunnerEvent = { type: 'presented', now: T0 };

describe('Bond builder view', () => {
  it('before the split, the counters are the tap target and the pad keeps its place, empty', () => {
    const el = render(runner(base));
    const target = el.querySelectorAll('[data-present]');
    expect(target).toHaveLength(1);
    expect(target[0]!.tagName).toBe('BUTTON');
    expect(target[0]!.querySelectorAll('[data-cell="one"]')).toHaveLength(7);
    expect(el.querySelector('.pad.off')).not.toBeNull();
    expect(el.querySelectorAll('.num-btn')).toHaveLength(0);
  });

  it('while the part moves out, nothing can be tapped; then the pad appears', () => {
    const moving = render(drive(runner(base), [presented]));
    expect(moving.querySelector('[data-present]')).toBeNull();
    expect(moving.querySelectorAll('.moving')).toHaveLength(1);
    expect(moving.querySelector('[data-cover]')).not.toBeNull();
    expect(moving.querySelectorAll('.num-btn')).toHaveLength(0);
    const asked = render(drive(runner(base), [presented, presented]));
    expect(asked.querySelector('.moving')).toBeNull();
    expect([...asked.querySelectorAll('.num-btn')].map((b) => b.getAttribute('data-value'))).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
  });

  it('the numerals stage draws the total above the given part and an empty box', () => {
    const el = render(runner({ ...base, stage: 'numerals', frame: null, showCounters: false, equation: 'numerals' }));
    expect(el.querySelector('.bond-numerals .whole')!.textContent).toBe('7');
    const parts = [...el.querySelectorAll('.bond-numerals .parts > *')];
    expect(parts.map((p) => p.className)).toEqual(['tok num', 'tok box']);
    expect(parts[0]!.textContent).toBe('2');
  });

  it('the fast stage writes the total with the split picture', () => {
    const el = render(runner({ ...base, skill: 'k-split-to-5', itemKey: 'bond:4=1+?', fact: { kind: 'bond', total: 4, part: 1 }, frame: 'five-frame', expected: [3], stage: 'fast', flashMs: 500 }));
    expect(el.querySelector('.bb-total')!.textContent).toBe('4');
    expect(el.querySelector('svg.split')).not.toBeNull();
  });
});

describe('Bond builder keeps the pad’s room the same size through a whole question', () => {
  /** The pad's size at every state from the first look to the celebration, and on a miss. */
  const sizes = (question: QuestionSpec, answers: number[]) => {
    const out: (string | null)[] = [];
    let s = runner(question);
    const see = () => out.push(render(s).querySelector('.pad')!.getAttribute('data-size'));
    see();
    // Walk the presentation steps, the look and the flash, whichever the question has.
    for (let i = 0; i < 6 && s.phase.kind !== 'answer'; i++) {
      const next: RunnerEvent = s.phase.kind === 'present' ? presented : s.phase.kind === 'ready' ? { type: 'show' } : { type: 'flashEnded', now: T0 };
      s = drive(s, [next]);
      see();
    }
    expect(s.phase.kind).toBe('answer');
    for (const value of answers) {
      s = drive(s, [{ type: 'tap', value, now: T0 }]);
      see();
    }
    return out;
  };
  const cases: [string, QuestionSpec, number][] = [
    ['ten frame (0–10 pad)', base, 11],
    ['five frame (0–5 pad)', { ...base, skill: 'k-split-to-5', itemKey: 'bond:5=2+?', fact: { kind: 'bond', total: 5, part: 2 }, frame: 'five-frame', expected: [3] }, 6],
    ['five frame, fast, total 5', { ...base, skill: 'k-split-to-5', stage: 'fast', itemKey: 'bond:5=2+?', fact: { kind: 'bond', total: 5, part: 2 }, frame: 'five-frame', flashMs: 500, expected: [3] }, 6],
    ['five frame, blank', { ...base, skill: 'k-split-to-5', stage: 'blank', showCounters: false, itemKey: 'bond:5=2+?', fact: { kind: 'bond', total: 5, part: 2 }, frame: 'five-frame', expected: [3] }, 6],
  ];
  for (const [name, q, size] of cases) {
    it(`${name}: a right answer`, () => {
      const seen = sizes(q, [q.expected[0]!]);
      expect(seen.length).toBeGreaterThanOrEqual(2);
      expect(new Set(seen)).toEqual(new Set([String(size)]));
    });
    it(`${name}: a miss, then the answer shown`, () => {
      const wrong = (q.expected[0]! + 1) % (size - 1);
      expect(new Set(sizes(q, [wrong, wrong]))).toEqual(new Set([String(size)]));
    });
  }
});
