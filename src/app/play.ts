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
  saveQuietly(() => deps.save(r.state));
  deps.reward?.(r.events);
  return { ...play, child: r.state, events: [...play.events, ...r.events], finished: true };
}

export type Planner = (child: ChildState, game: GameId, now: number, rng: Rng) => SessionPlan;

export function beginPlay(child: ChildState, game: GameId, now: number, rng: Rng, deps: PlayDeps, planner: Planner = planSession): Play {
  const plan = planner(child, game, now, rng);
  const play: Play = { game, child, runner: startSession(plan, now), events: [], answers: 0, finished: false };
  return finishIfDone(play, now, deps);
}

export function advancePlay(play: Play, event: RunnerEvent, now: number, deps: PlayDeps): Play {
  if (play.finished) return play;
  const r = step(play.runner, event);
  if (r.state === play.runner && !r.answer) return play;
  let next: Play = { ...play, runner: r.state };
  if (r.answer) {
    const rec = recordAnswer(next.child, r.answer, now);
    saveQuietly(() => deps.save(rec.state));
    if (rec.events.length > 0) deps.reward?.(rec.events);
    next = { ...next, child: rec.state, events: [...next.events, ...rec.events], answers: next.answers + 1 };
  }
  return finishIfDone(next, now, deps);
}
