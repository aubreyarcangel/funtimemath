// @vitest-environment happy-dom
/** Make-ten mover's grade 2 skills (docs/teaching/make-ten-mover.md, "Grade 2"): what each shows, says and answers on. */
import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, getSkill, type Fact, type QuestionSpec, type SkillId, type Stage } from '../../engine';
import type { RunnerEvent, RunnerState } from '../../session';
import { begin, drive } from '../../test-support';
import { utteranceText } from '../../voice';
import { canPresent, padFor, partSteps, present, presentSteps } from './present';
import { renderMakeTenMover } from './view';

const T0 = 1_000;
const SKILLS = ['g2-three-addends', 'g2-add-two-digit', 'g2-add-two-digit-regroup', 'g2-add-three-two-digit', 'g2-subtract-two-digit'] as const satisfies readonly SkillId[];
const ask = (skill: SkillId, stage: Stage, fact: Fact): QuestionSpec => buildQuestion({ skill, stage, fact, flashMs: 3000 });
const runner = (q: QuestionSpec): RunnerState => begin(q, { now: T0, presentSteps, partSteps });
const render = (s: RunnerState) => renderMakeTenMover(document, present(s), { cheer: (d: Document) => d.createElement('span') });
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 });
const moved: RunnerEvent = { type: 'presented', now: T0 };
const said = (s: RunnerState) => utteranceText(present(s).prompt ?? []);
/** The steps written so far: a step not reached yet keeps its place with nothing in it. */
const steps = (s: RunnerState) => [...render(s).querySelectorAll('.work:not(.place) .step')].map((x) => x.textContent ?? '').filter((x) => /\d/.test(x));
/** Past every hold, move and first tap, until a part is asked. */
const settle = (s: RunnerState): RunnerState => {
  let now = s;
  for (let i = 0; i < 8 && now.phase.kind === 'present'; i++) now = drive(now, [moved]);
  return now;
};
const next = (s: RunnerState, value: number) => settle(drive(s, [tap(value)]));

const three = ask('g2-three-addends', 'counters', { kind: 'add-three', numbers: [6, 5, 4] });
const two = ask('g2-add-two-digit-regroup', 'counters', { kind: 'add-places', numbers: [47, 25] });
const take = ask('g2-subtract-two-digit', 'counters', { kind: 'take-places', a: 53, b: 27 });
const easy = ask('g2-subtract-two-digit', 'counters', { kind: 'take-places', a: 58, b: 27 });

describe('grade 2 in Make-ten mover: every question', () => {
  it('can be presented, and its pad holds every answer', () => {
    for (const skill of SKILLS) {
      for (const stage of getSkill(skill).stages) {
        for (const fact of factsForSkill(skill)) {
          const q = ask(skill, stage, fact);
          expect(canPresent(q), q.itemKey).toBe(true);
          q.expected.forEach((value, part) => {
            const pad = padFor(q, part);
            const holds = typeof pad === 'string' ? value >= 10 && value <= 99 : 'pairs' in pad ? value >= 1 && value <= pad.pairs.length : value >= pad.min && value <= pad.max && value % (pad.step ?? 1) === 0;
            expect(holds, `${q.itemKey} part ${part}: ${value}`).toBe(true);
          });
        }
      }
    }
  });

  it('is refused when the answer key is not what the picture shows', () => {
    for (const q of [three, two, take]) expect(canPresent({ ...q, expected: [...q.expected.slice(0, -1), 1] })).toBe(false);
    expect(canPresent(ask('g2-add-two-digit', 'counters', { kind: 'add-places', numbers: [47, 25] }))).toBe(false);
  });
});

describe('three numbers', () => {
  it('asks which two make ten on a key for each pair, moves them together, then asks the total', () => {
    let s = settle(runner(three));
    expect(said(s)).toMatch(/which two make 10/i);
    expect([...render(s).querySelectorAll('.pairs-pad .num-btn')].map((b) => b.getAttribute('data-value'))).toEqual(['1', '2', '3']);
    const move = drive(s, [tap(2)]);
    expect(render(move).querySelectorAll('.held')).toHaveLength(1);
    s = settle(move);
    expect(render(s).querySelectorAll('[data-cell="ten"]')).toHaveLength(10);
    expect(render(s).querySelectorAll('[data-cell="one"]')).toHaveLength(5);
    expect(steps(s)).toEqual(['6+4=10', '10+5=']);
    s = next(s, 15);
    expect(s.phase.kind).toBe('celebrate');
    expect(said(s)).toMatch(/15/);
  });
});

describe('adding by tens, then ones', () => {
  it('writes each step only when it is asked, with its answer a box', () => {
    let s = settle(runner(two));
    expect(steps(s)).toEqual(['40+20=']);
    s = next(s, 60);
    expect(steps(s)).toEqual(['40+20=60', '7+5=']);
    s = next(s, 12);
    expect(steps(s)).toEqual(['40+20=60', '7+5=12', '60+12=']);
    expect(render(s).querySelectorAll('[data-cell="ten"]').length).toBeGreaterThanOrEqual(10);
    expect(next(s, 72).phase.kind).toBe('celebrate');
  });

  it('no part’s answer stands anywhere on the screen before it is answered', () => {
    let s = settle(runner(two));
    for (const value of two.expected) {
      const el = render(s);
      el.querySelectorAll('.pad, .pad-slot, .tens-ones-pad').forEach((p) => p.remove());
      expect((el.textContent ?? '').match(/\d+/g) ?? [], `before ${value}`).not.toContain(String(value));
      s = next(s, value);
    }
  });

  it('at the numerals stage asks only the total, with no picture; a miss brings both and says why', () => {
    const q = ask('g2-add-two-digit-regroup', 'numerals', { kind: 'add-places', numbers: [47, 25] });
    const s = settle(runner(q));
    expect(q.expected).toEqual([72]);
    expect(present(s).picture).toBeNull();
    expect(present(s).work).toBeNull();
    const helped = settle(drive(s, [tap(62)]));
    expect(present(helped).picture?.kind).toBe('places');
    expect(steps(helped)).toEqual(['40+20=60', '7+5=12', '60+12=']);
  });
});

describe('taking away by tens and ones', () => {
  it('53 − 27: a tap, then a ten is shifted, and the ones, tens and ones left are asked', () => {
    let s = runner(take);
    expect(said(s)).toMatch(/53/);
    s = settle(s);
    expect(said(s)).toMatch(/not enough/i);
    expect(take.expected).toEqual([13, 20, 6, 26]);
    for (const v of take.expected) s = next(s, v);
    expect(s.phase.kind).toBe('celebrate');
    expect(render(s).querySelectorAll('[data-taken]').length).toBeGreaterThan(0);
  });

  it('58 − 27 has ones enough: nothing is shifted and nothing is said about it', () => {
    let s = settle(runner(easy));
    expect(said(s)).not.toMatch(/shift|not enough/i);
    expect(render(s).querySelector('[data-shift-path]')).toBeNull();
    for (const v of easy.expected) s = next(s, v);
    expect(s.phase.kind).toBe('celebrate');
  });
});
