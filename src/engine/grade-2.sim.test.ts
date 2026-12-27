/**
 * A new grade 2 child, simulated: one session a day of the highlighted game (issue #160).
 * Asserted here: every question is grade 2's, every skill opens within 40 sessions, and all nine reach Knows it.
 * (`gradeComplete` stays false: these nine are only part of the grade, see summary.ts.)
 * GRADE_2_SIM=1 npx vitest run src/engine/grade-2.sim.test.ts --silent=false   prints the table.
 */
import { describe, expect, it } from 'vitest';
import { adultSummary, isStageOffered, suggestedGame, type GameId } from './index';
import { skillsForGrade } from './skills';
import { simulateChild } from './test-helpers';

const GRADE_2 = skillsForGrade('2').filter((d) => d.grade === '2');

function play(p: number, seed: number) {
  const opened = new Map<string, number>();
  const games: GameId[] = [];
  let earlier = 0;
  let asked = 0;
  let complete: number | null = null;
  let day = 0;
  simulateChild({
    profile: 'p1',
    grade: '2',
    choose: (s, now) => suggestedGame(s, now)!,
    p,
    seed,
    days: 400,
    beforeSession: (s, _now, game, plan) => {
      day++;
      games.push(game);
      for (const d of GRADE_2) if (!opened.has(d.id) && d.stages.some((st) => isStageOffered(s, d.id, st))) opened.set(d.id, day);
      for (const step of plan.steps) {
        if (step.type !== 'question') continue;
        asked++;
        if (!step.question.skill.startsWith('g2-')) earlier++;
      }
    },
    afterSession: (s, now, d) => {
      if (!adultSummary(s, now).skills.every((k) => k.marked || k.rating === 'solid')) return false;
      complete = d;
      return true;
    },
  });
  return { opened, games, earlier, asked, complete };
}

describe('a new grade 2 child', () => {
  const RUNS = [1, 0.95, 0.85].flatMap((p) => [1, 2, 3].map((seed) => ({ p, seed, ...play(p, seed) })));

  if (import.meta.env.GRADE_2_SIM) {
    it('table', () => {
      for (const r of RUNS) {
        console.log(`p=${r.p} seed=${r.seed} complete=${r.complete} earlier=${r.earlier}/${r.asked} first ten: ${r.games.slice(0, 10).join(' ')}`);
        console.log('   opens on session: ' + [...r.opened].map(([k, v]) => `${k.slice(3)} ${v}`).join(', '));
      }
    });
  }

  it('is asked only grade 2 questions from the first session', () => {
    for (const r of RUNS) expect(r.earlier, `p=${r.p} seed=${r.seed}`).toBe(0);
  });

  it('opens every skill within 40 sessions and gets them all to Knows it', () => {
    for (const r of RUNS) {
      expect(r.opened.size, `p=${r.p} seed=${r.seed}`).toBe(GRADE_2.length);
      expect(Math.max(...r.opened.values()), `p=${r.p} seed=${r.seed}`).toBeLessThanOrEqual(40);
      expect(r.complete, `p=${r.p} seed=${r.seed}`).not.toBeNull();
    }
  });
});
