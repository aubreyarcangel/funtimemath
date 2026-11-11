/**
 * One session of one game, wired to the engine: the plan comes from
 * planSession, every answer the runner produces goes through recordAnswer, and
 * the end goes through finishSession. The skill model is saved after each.
 */
import {
  finishSession,
  planSession,
  recordAnswer,
  type ChildState,
  type EngineEvent,
  type GameId,
  type Rng,
  type SessionPlan,
} from '../engine';
import { gameModule } from '../games/registry';
import { startSession, step, type RunnerEvent, type RunnerState } from '../session';
import { saveQuietly } from './store';

export interface Play {
  readonly game: GameId;
  readonly child: ChildState;
  readonly runner: RunnerState;
  /** Engine events from this session, for the rewards. */
  readonly events: readonly EngineEvent[];
  /** Answers sent to recordAnswer. */
  readonly answers: number;
  readonly finished: boolean;
}

export interface PlayDeps {
  /** Save the skill model. A throw is swallowed: play carries on from memory. */
  readonly save: (state: ChildState) => void;
  /**
   * Engine events, handed over the moment recordAnswer or finishSession returns
   * them, so rewards are kept even if the child leaves before the rest card.
   */
  readonly reward?: (events: readonly EngineEvent[]) => void;
}

function finishIfDone(play: Play, now: number, deps: PlayDeps): Play {
  if (play.finished || play.runner.phase.kind !== 'finished') return play;
  const r = finishSession(play.child, play.game, now);
  // Rewards first: if the skill-model save then fails, the worst case is a creature kept.
  deps.reward?.(r.events);
  saveQuietly(() => deps.save(r.state));
  return { ...play, child: r.state, events: [...play.events, ...r.events], finished: true };
}

export type Planner = (child: ChildState, game: GameId, now: number, rng: Rng) => SessionPlan;

export function beginPlay(child: ChildState, game: GameId, now: number, rng: Rng, deps: PlayDeps, planner: Planner = planSession): Play {
  const plan = planner(child, game, now, rng);
  // The game's own presentation steps (if any) come with the question, never with its meta.
  const mod = gameModule(game);
  const runner = startSession(plan, now, mod?.presentSteps, mod?.partSteps);
  const play: Play = { game, child, runner, events: [], answers: 0, finished: false };
  return finishIfDone(play, now, deps);
}

export function advancePlay(play: Play, event: RunnerEvent, now: number, deps: PlayDeps): Play {
  if (play.finished) return play;
  const r = step(play.runner, event);
  if (r.state === play.runner && !r.answer) return play;
  let next: Play = { ...play, runner: r.state };
  if (r.answer) {
    const rec = recordAnswer(next.child, r.answer, now);
    if (rec.events.length > 0) deps.reward?.(rec.events);
    saveQuietly(() => deps.save(rec.state));
    next = { ...next, child: rec.state, events: [...next.events, ...rec.events], answers: next.answers + 1 };
  }
  return finishIfDone(next, now, deps);
}
