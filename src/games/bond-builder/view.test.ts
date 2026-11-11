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
