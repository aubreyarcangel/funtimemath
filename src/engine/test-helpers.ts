/**
 * Helpers shared by the engine tests, and the state builders of the test kit (src/test-support/
 * re-exports them for tests outside the engine). Not part of the public API.
 */
import { dayNumber } from './calendar';
import { SHORTEST_FLASH_INDEX } from './flash';
import { factsForSkill, factKey, type AnswerKind } from './items';
import { planSession, type SessionPlan } from './plan';
import { finishSession, recordAnswer, type Answer, type EngineEvent } from './record';
import { seededRng } from './rng';
import { getSkill, type GameId, type Grade, type SkillId, type Stage } from './skills';
import { createChildState, type ChildState, type ProfileId, type StageRecord } from './state';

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
  /** The grade a parent chose for a new profile. Defaults to the profile's own. */
  readonly grade?: Grade;
  /** The state to start from, instead of a new profile. */
  readonly start?: ChildState;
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
  let s = child.start ?? (child.grade ? createChildState(child.profile ?? 'sparkle', child.grade) : createChildState(child.profile ?? 'sparkle'));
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

// ---- A child's state at a named point

/**
 * Where a skill stage stands, with its days counted back from `now`:
 * - `open`: in practice, as a fresh record is (only the status changes);
 * - `mastered`: through its gate and three delayed checks, mastered `daysAgo` days ago (gate passed
 *   `gateDaysAgo` days ago, or the gate day left as it is when omitted), as the engine writes it on passing
 *   the third check: the last check that day, none in progress, and a speed stage at the shortest flash (its
 *   gate counts only answers there, and nothing moves the flash after the gate);
 * - `checking`: through its gate `gateDaysAgo` days ago, `checksPassed` checks passed, the last
 *   `lastCheckDaysAgo` days ago, waiting for the next (and at flash duration `flashIndex`, if given).
 */
export type StagePoint =
  | { readonly kind: 'open' }
  | { readonly kind: 'mastered'; readonly daysAgo: number; readonly gateDaysAgo?: number }
  | { readonly kind: 'checking'; readonly gateDaysAgo: number; readonly checksPassed: number; readonly lastCheckDaysAgo: number; readonly flashIndex?: number };

/** Mastered 5 days ago, through the gate 15 days ago: long settled. */
export const SETTLED: StagePoint = { kind: 'mastered', daysAgo: 5, gateDaysAgo: 15 };

function pointRecord(rec: StageRecord, stage: Stage, point: StagePoint, today: number): StageRecord {
  switch (point.kind) {
    case 'open':
      return { ...rec, status: 'practice' };
    case 'mastered':
      return {
        ...rec,
        status: 'mastered',
        gatePassedEver: true,
        ...(point.gateDaysAgo === undefined ? {} : { gatePassedDay: today - point.gateDaysAgo }),
        checksPassed: 3,
        lastCheckDay: today - point.daysAgo,
        checkProgress: null,
        masteredDay: today - point.daysAgo,
        ...(stage === 'fast' ? { flashIndex: SHORTEST_FLASH_INDEX } : {}),
      };
    case 'checking':
      return {
        ...rec,
        status: 'awaitingChecks',
        gatePassedEver: true,
        gatePassedDay: today - point.gateDaysAgo,
        checksPassed: point.checksPassed,
        lastCheckDay: today - point.lastCheckDaysAgo,
        ...(point.flashIndex === undefined ? {} : { flashIndex: point.flashIndex }),
      };
  }
}

/** The state with these stages of `skill` (default: all of them) at `point`. */
export function stagesAt(state: ChildState, skill: SkillId, point: StagePoint, now: number, stages: readonly Stage[] = getSkill(skill).stages): ChildState {
  const rec = state.skills[skill];
  if (!rec) throw new Error(`${state.profileId} has no record of ${skill}`);
  const today = dayNumber(now);
  const next = { ...rec.stages };
  for (const stage of stages) {
    const at = rec.stages[stage];
    if (!at) throw new Error(`${skill} has no ${stage} stage`);
    next[stage] = pointRecord(at, stage, point, today);
  }
  return { ...state, skills: { ...state.skills, [skill]: { ...rec, stages: next } } };
}

/**
 * The state with `skill`'s placement passed `daysAgo` days ago with `results`, on the mastered track. A placement
 * is the quick check a grade 1 profile takes on a kindergarten skill, so `skill` is a kindergarten skill.
 */
export function placementPassed(state: ChildState, skill: SkillId, now: number, results: readonly boolean[] = [true, true, true, true], daysAgo = 20): ChildState {
  const rec = state.skills[skill];
  if (!rec) throw new Error(`${state.profileId} has no record of ${skill}`);
  const placement = { status: 'passed' as const, results, day: dayNumber(now) - daysAgo, track: 'mastered' as const };
  return { ...state, skills: { ...state.skills, [skill]: { ...rec, placement } } };
}

/**
 * The state with `skill`'s mastery creature awarded, as the engine records it once every stage is mastered.
 * Refuses a skill with a stage not mastered: the engine never awards that one.
 */
export function masteryCreatureAwarded(state: ChildState, skill: SkillId): ChildState {
  const rec = state.skills[skill];
  if (!rec) throw new Error(`${state.profileId} has no record of ${skill}`);
  // The engine's own condition for the award (record.ts, recordCheck).
  const notMastered = getSkill(skill).stages.filter((s) => rec.stages[s]?.status !== 'mastered');
  if (notMastered.length > 0) {
    throw new Error(`${skill} is not mastered in ${state.profileId}'s state (not mastered: ${notMastered.join(', ')}), so the engine would not award its creature`);
  }
  return { ...state, skills: { ...state.skills, [skill]: { ...rec, masteryAwarded: true } } };
}
