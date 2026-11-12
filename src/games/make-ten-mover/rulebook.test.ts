// @vitest-environment happy-dom
/**
 * R149, R57: every equation the game writes is one horizontal line, a number, a sign, a number, an equals
 * sign and a number, left to right. Checked on the game's own rendered work (its celebration card, and
 * the work drawn in its subtraction pictures), one fact of every skill that writes steps.
 */
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill, type PlanStep } from '../../engine';
import { startSession, step, type RunnerState } from '../../session';
import { partSteps, present, presentSteps } from './present';
import { renderMakeTenMover } from './view';

const skills = SKILLS.filter((s) => s.game === 'make-ten-mover');

/** Answers every part right, and returns the celebration as the game draws it. */
function celebration(skillId: string, factIndex: number): Element {
  const skill = skills.find((s) => s.id === skillId)!;
  const facts = factsForSkill(skill.id);
  const q = buildQuestion({ skill: skill.id, stage: 'counters', fact: facts[factIndex % facts.length]!, flashMs: 3000 });
  const st: PlanStep = { type: 'question', question: q, meta: { kind: 'practice', hints: true, scored: true, droppedFrom: null } };
  let s: RunnerState = startSession({ game: 'make-ten-mover', steps: [st] }, 0, presentSteps, partSteps);
  const queue = [...q.expected];
  for (let i = 0; i < 40; i++) {
    const ph = s.phase;
    if (ph.kind === 'present') s = step(s, { type: 'presented', now: 0 }).state;
    else if (ph.kind === 'ready') s = step(s, { type: 'show' }).state;
    else if (ph.kind === 'flash') s = step(s, { type: 'flashEnded', now: 0 }).state;
    else if (ph.kind === 'answer') s = step(s, { type: 'tap', value: queue.shift()!, now: 1 }).state;
    else break;
  }
  return renderMakeTenMover(document, present(s), { cheer: (d: Document) => d.createElement('span') });
}

/** A step is a number, a sign, a number, an equals sign and a number, in one piece of text; a shifted ten is written total first (43 = 30 + 13). */
const EQUATION = /^(\d+[+−-]\d+=\d+|\d+=\d+[+−-]\d+)$/;

describe('every written step of the game is one horizontal equation (R149, R57)', () => {
  const written: string[] = [];
  for (const skill of skills) {
    it(`${skill.id}: the steps on the celebration card, and drawn in its picture, are single lines read left to right`, () => {
      const el = celebration(skill.id, 5);
      const cards = [...el.querySelectorAll('.work-steps .step')];
      const drawn = [...el.querySelectorAll('svg [data-step]')];
      for (const s of cards) expect((s.textContent ?? '').replace(/\s/g, ''), skill.id).toMatch(EQUATION);
      for (const g of drawn) {
        const texts = [...g.querySelectorAll('text')];
        expect(new Set(texts.map((t) => t.getAttribute('y'))).size, skill.id).toBe(1);
        const xs = texts.map((t) => Number(t.getAttribute('x')));
        expect(xs, skill.id).toEqual([...xs].sort((a, b) => a - b));
        expect(texts.map((t) => t.textContent).join('').replace(/\s/g, ''), skill.id).toMatch(/^\d+[+−-]\d+=(\d+)?$/);
      }
      if (cards.length + drawn.length > 0) written.push(skill.id);
    });
  }

  it('most of the game\'s skills write steps (so the checks above were not empty)', () => {
    expect(written.length).toBeGreaterThanOrEqual(8);
  });
});
