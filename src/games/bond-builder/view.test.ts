// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R25: every picture stage shows the bond (the pictorial step) with the picture.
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

  it('the numerals stage draws the number bond, joined and labelled: the total on top, the given part and a question mark below (R52 to R55)', () => {
    const el = render(runner({ ...base, stage: 'numerals', frame: null, showCounters: false, equation: 'numerals' }));
    const bond = el.querySelector('.bond-numerals svg.bond')!;
    expect(bond.querySelector('[data-value="total"]')!.textContent).toBe('7');
    expect(bond.querySelector('[data-value="part-0"]')!.textContent).toBe('2');
    expect(bond.querySelector('[data-value="part-1"]')!.textContent).toBe('?');
    expect(bond.querySelectorAll('[data-line]')).toHaveLength(2);
    expect([...bond.querySelectorAll('[data-label]')].map((t) => t.textContent)).toEqual(['total', 'part', 'part']);
  });

  it('the fast stage writes the total, in the labelled bond, with the split picture', () => {
    const el = render(runner({ ...base, skill: 'k-split-to-5', itemKey: 'bond:4=1+?', fact: { kind: 'bond', total: 4, part: 1 }, frame: 'five-frame', expected: [3], stage: 'fast', flashMs: 500 }));
    expect(el.querySelector('.bond-numerals [data-value="total"]')!.textContent).toBe('4');
    expect(el.querySelector('svg.split')).not.toBeNull();
  });

  it('every picture stage shows the labelled bond with the picture, so "total" and "part" are on screen when they are said (R55)', () => {
    for (const stage of ['counters', 'blank', 'fast'] as const) {
      const q = { ...base, stage, showCounters: stage !== 'blank', flashMs: stage === 'fast' ? 500 : null, needsHearing: stage === 'blank' };
      const el = render(stage === 'counters' ? drive(runner(q), [presented, presented]) : runner(q));
      expect(el.querySelector('svg.split'), stage).not.toBeNull();
      expect([...el.querySelectorAll('.bond-numerals [data-label]')].map((t) => t.textContent), stage).toEqual(['total', 'part', 'part']);
    }
    // The blank stage writes no numbers: they are only said.
    const blank = render(runner({ ...base, stage: 'blank', showCounters: false, needsHearing: true }));
    expect(blank.querySelector('.bond-numerals')!.textContent).not.toMatch(/\d/);
  });

  it('the missing stage labels the equation instead: 2 and the box are parts, 7 the total (R55)', () => {
    const el = render(runner({ ...base, stage: 'missing', frame: null, showCounters: false, equation: 'missing-part' }));
    expect(el.querySelector('.bond-numerals')).toBeNull();
    expect([...el.querySelectorAll('.numerals .tok')].map((t) => t.getAttribute('data-label'))).toEqual(['part', null, 'part', null, 'total']);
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

describe('Bond builder’s numerals and missing stages keep the model’s place', () => {
  const numerals: QuestionSpec = { ...base, stage: 'numerals', frame: null, showCounters: false, equation: 'numerals' };
  const missing: QuestionSpec = { ...base, stage: 'missing', frame: null, showCounters: false, equation: 'missing-part' };
  /** The picture slot at each state: its classes, its size (viewBox) and whether it is the hidden place. */
  const slot = (s: RunnerState) => {
    const el = render(s);
    const pictures = el.querySelectorAll('.picture');
    expect(pictures).toHaveLength(1);
    const p = pictures[0]!;
    return { written: el.querySelector('.bb-stage')!.classList.contains('written'), viewBox: p.querySelector('svg')!.getAttribute('viewBox'), room: p.classList.contains('room'), counters: p.querySelectorAll('[data-cell]').length };
  };
  const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 });
  for (const [name, q] of [['numerals', numerals], ['missing', missing]] as const) {
    it(`${name}: asking, helped, the answer shown and the celebration all have the slot, the same size`, () => {
      const asking = runner(q);
      const helped = drive(asking, [tap(1)]);
      const shown = drive(helped, [tap(1)]);
      const celebrating = drive(asking, [tap(5)]);
      expect(helped.phase).toMatchObject({ kind: 'answer', helped: true });
      expect(shown.phase.kind).toBe('showAnswer');
      expect(celebrating.phase.kind).toBe('celebrate');
      const slots = [asking, helped, shown, celebrating].map(slot);
      expect(new Set(slots.map((s) => s.viewBox)).size).toBe(1);
      expect(slots.every((s) => s.written)).toBe(true);
      // While only the numerals are asked, the place is kept hidden and empty: it says nothing about the answer.
      expect(slots[0]).toMatchObject({ room: true, counters: 0 });
      expect(slots[1]).toMatchObject({ room: false, counters: 7 });
      expect(slots[3]).toMatchObject({ room: false, counters: 7 });
    });
  }

  it('a picture stage is not a written stage', () => {
    expect(render(runner(base)).querySelector('.bb-stage')!.classList.contains('written')).toBe(false);
  });
});
