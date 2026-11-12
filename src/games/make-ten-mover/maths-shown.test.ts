import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, type PlanStep, type QuestionSpec, type SkillId, type Stage } from '../../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { mathsShown, partSteps, present, presentSteps } from './present';

const T0 = 9_000_000;
const STAGES: readonly Stage[] = ['counters', 'blank', 'numerals', 'missing'];
const stepOf = (question: QuestionSpec): PlanStep => ({ type: 'question', question, meta: { kind: 'practice', hints: true, scored: true, droppedFrom: null } });
const runner = (q: QuestionSpec) => startSession({ game: 'make-ten-mover', steps: [stepOf(q)] }, T0, presentSteps, partSteps);
const drive = (s: RunnerState, e: RunnerEvent) => step(s, e).state;
const presented: RunnerEvent = { type: 'presented', now: T0 + 2 };

/** Every presentation step done, then `answers` tapped in turn (with any steps between parts done too). */
function play(q: QuestionSpec, answers: readonly number[]): RunnerState {
  let s = runner(q);
  const settle = () => {
    for (let i = 0; i < 10 && s.phase.kind === 'present'; i++) s = drive(s, presented);
  };
  settle();
  for (const value of answers) {
    s = drive(s, { type: 'tap', value, now: T0 + 1 });
    settle();
  }
  return s;
}

const question = (skill: SkillId, stage: Stage) => buildQuestion({ skill, stage, fact: factsForSkill(skill)[0]!, flashMs: 3000 });

/**
 * How many pieces of maths each skill's celebration shows, at every stage (issue #33): the card's
 * equation or work and, for subtracting, the work in the picture. The hold after the line grows with it.
 */
const CELEBRATED: Record<string, number> = {
  'g1-add-across-10': 3, // the work on the card: the bond of the number broken apart and two steps
  'g1-add-across-10-other-way': 3,
  'g1-add-across-10-five-and-five': 5, // two bonds and three steps
  'g1-add-across-next-ten': 3,
  'g1-next-ten': 1, // 65 + 5 = 70
  'g1-subtract-across-10': 4, // 14 − 6 = 8 on the card, and the bond and two steps in the picture
  'g1-subtract-from-ten': 4,
  'g1-subtract-missing-part': 2, // 6 + 8 = 14 on the card, and the labelled bond in the picture
  'g1-subtract-within-100': 3, // the work on the card: 6 as 5 and 1, 25 − 5 = 20, 20 − 1 = 19
};

describe("Make-ten mover: how much maths a celebration shows", () => {
  for (const [skill, pieces] of Object.entries(CELEBRATED)) {
    it(`${skill}: ${pieces} at every stage`, () => {
      for (const stage of STAGES) {
        const q = question(skill as SkillId, stage);
        const s = play(q, q.expected);
        expect(s.phase.kind, `${skill} ${stage}`).toBe('celebrate');
        expect(mathsShown(present(s)), `${skill} ${stage}: ${utteranceText(present(s).prompt!)}`).toBe(pieces);
      }
    });
  }

  it('the shown answer after a second miss counts what is in view too: the work, the equation and the picture\'s work', () => {
    const wrong = (q: QuestionSpec) => [0, 1, 2, 3].filter((v) => v !== q.expected[0]).slice(0, 2);
    const at = (skill: SkillId, stage: Stage) => {
      const q = question(skill, stage);
      const s = play(q, wrong(q));
      expect(s.phase.kind).toBe('showAnswer');
      return mathsShown(present(s));
    };
    // Taking to ten, written: the equation and, in the picture, the bond and two steps.
    expect(at('g1-subtract-across-10', 'numerals')).toBe(4);
    // How many fill the ten (the first part of adding at the counters stage): a fact, no work.
    expect(at('g1-add-across-10', 'counters')).toBe(1);
    // The next ten, written: its equation.
    expect(at('g1-next-ten', 'numerals')).toBe(1);
    // Taking to the ten within 100, written: the equation, and the work beside it.
    expect(at('g1-subtract-within-100', 'numerals')).toBe(4);
  });
});
