/** Helpers shared by the engine tests. Not part of the public API. */
import { factsForSkill, factKey, type AnswerKind } from './items';
import { planSession, type SessionPlan } from './plan';
import { finishSession, recordAnswer, type Answer, type EngineEvent } from './record';
import { seededRng } from './rng';
import type { GameId, SkillId, Stage } from './skills';
import { createChildState, type ChildState, type ProfileId } from './state';

/** A local wall-clock instant (month is 1-12). */
export function at(year: number, month: number, day: number, hour = 10, minute = 0): number {
  return new Date(year, month - 1, day, hour, minute).getTime();
}

export function anyKey(skill: SkillId, i = 0): string {
  const facts = factsForSkill(skill);
  return factKey(facts[i % facts.length]!);
}

export function answer(
  skill: SkillId,
  stage: Stage,
  firstTryCorrect: boolean,
  extra: Partial<Answer> = {},
): Answer {
  return {
    skill,
    stage,
    itemKey: anyKey(skill),
    firstTryCorrect,
    kind: 'practice',
    muted: false,
    responseMs: 1500,
    ...extra,
  };
}

export interface Run {
  state: ChildState;
  events: EngineEvent[];
  scored: number;
}

/** Record a sequence of first-try results for one skill stage. */
export function play(
  state: ChildState,
  skill: SkillId,
  stage: Stage,
  results: readonly boolean[],
  now: number,
  kind: AnswerKind = 'practice',
  extra: Partial<Answer> = {},
): Run {
  let s = state;
  const events: EngineEvent[] = [];
  let scored = 0;
  results.forEach((ok, i) => {
    const r = recordAnswer(s, answer(skill, stage, ok, { kind, itemKey: anyKey(skill, i), ...extra }), now);
    s = r.state;
    events.push(...r.events);
    if (r.scored) scored++;
  });
  return { state: s, events, scored };
}

export const ok = (n: number): boolean[] => Array.from({ length: n }, () => true);
export const miss = (n: number): boolean[] => Array.from({ length: n }, () => false);

/** Answer correctly until the stage passes its accuracy gate (the speed stage needs the shortest flash first). */
export function passGate(state: ChildState, skill: SkillId, stage: Stage, now: number): ChildState {
  let s = state;
  for (let i = 0; i < 200; i++) {
    const rec = s.skills[skill]?.stages[stage];
    if (rec?.gatePassedEver && rec.status !== 'practice') return s;
    s = recordAnswer(s, answer(skill, stage, true, { itemKey: anyKey(skill, i) }), now).state;
  }
  throw new Error(`gate never passed for ${skill}/${stage}`);
}

export interface SimulatedChild {
  /** Which game to play on a day. */
  readonly choose: (state: ChildState, now: number) => GameId;
  /** The profile to start from. Defaults to a new grade 1 profile (sparkle). */
  readonly profile?: ProfileId;
  /** Chance of a right first try; a wrong first try is fixed on the second. */
  readonly p: number;
  /** Answer every grade 1 placement question wrong, so every placement fails. Defaults to false (placement answered like practice). */
  readonly failPlacement?: boolean;
  /** Seeds planning uses `seed`, answers `seed + 1_000_003`, so every rule gets the same k-th answer draw. */
  readonly seed: number;
  readonly days: number;
  /** The moment of day `day` (1-based). Defaults to 4 pm on 2026-01-01 + day. */
  readonly at?: (day: number) => number;
  /** Called before each session with the state, the game and its plan. */
  readonly beforeSession?: (state: ChildState, now: number, game: GameId, plan: SessionPlan) => void;
  /** Called after each session; return true to stop. */
  readonly afterSession?: (state: ChildState, now: number, day: number) => boolean;
}

/**
 * One child playing one session a day of the chosen game, every question
 * answered. Returns the final state and the number of days played.
 */
export function simulateChild(child: SimulatedChild): { state: ChildState; days: number } {
  const planRng = seededRng(child.seed);
  const answerRng = seededRng(child.seed + 1_000_003);
  const at = child.at ?? ((day: number) => new Date(2026, 0, 1 + day, 16).getTime());
  let s = createChildState(child.profile ?? 'sparkle');
  for (let day = 1; day <= child.days; day++) {
    const now = at(day);
    const game = child.choose(s, now);
    const plan = planSession(s, game, now, planRng);
    child.beforeSession?.(s, now, game, plan);
    for (const step of plan.steps) {
      if (step.type !== 'question') continue;
      const q = step.question;
      const right = child.failPlacement && step.meta.kind === 'placement' ? false : child.p >= 1 || answerRng() < child.p;
      const fix = right ? {} : { secondTryCorrect: true };
      s = recordAnswer(s, { ...answer(q.skill, q.stage, right, fix), itemKey: q.itemKey, kind: step.meta.kind }, now).state;
    }
    s = finishSession(s, game, now).state;
    if (child.afterSession?.(s, now, day)) return { state: s, days: day };
  }
  return { state: s, days: child.days };
}

/** Pass the accuracy gate at every stage of a skill, in order, on one day. */
export function passAllGates(state: ChildState, skill: SkillId, stages: readonly Stage[], now: number): ChildState {
  return stages.reduce((s, stage) => passGate(s, skill, stage, now), state);
}
