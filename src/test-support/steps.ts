/**
 * Plan steps for tests, built by the engine's own rule. Not used by the app.
 *
 * The rule for a step's meta (which kinds get a reveal after a wrong first try, which are scored)
 * lives once, in the planner (src/engine/plan.ts). This module imports it from there directly: it is
 * not in the engine's barrel, so product code cannot build a step (src/boundaries.test.ts).
 */
import type { AnswerKind, GameId, PlanStep, QuestionSpec, SessionPlan, Stage } from '../engine';
import { step } from '../engine/plan';

/** A question step as the planner builds it for `kind` (default practice), with `droppedFrom` when the item was dropped. */
export function questionStep(question: QuestionSpec, kind: AnswerKind = 'practice', droppedFrom: Stage | null = null): PlanStep {
  return step(question, kind, droppedFrom);
}

/** A plan for `game` of these steps. */
export function planOf(game: GameId, ...steps: PlanStep[]): SessionPlan {
  return { game, steps };
}
