/**
 * Walking a question through the session runner, for tests. Not used by the app.
 *
 * - `begin` starts the runner on one question.
 * - `drive` applies events exactly as given, for a test that steps to one precise state.
 * - `walk` plays a question with a script of answers, doing for the child and the view whatever the
 *   runner waits for (a presentation step done, the picture shown, the flash ended, `next`), and gives
 *   every state it passed through.
 */
import { SKILLS, type AnswerKind, type GameId, type QuestionSpec } from '../engine';
import { startSession, step, type PartSteps, type Phase, type PresentSteps, type RunnerEvent, type RunnerState } from '../session';
import { planOf, questionStep } from './steps';

export interface Begin {
  /** The step's kind. Defaults to practice. */
  readonly kind?: AnswerKind;
  /** The clock at the start. Defaults to 0. */
  readonly now?: number;
  /** Defaults to the game of the question's skill. */
  readonly game?: GameId;
  /** The game's presentation steps. None if omitted, as in `startSession`. */
  readonly presentSteps?: PresentSteps | undefined;
  /** The game's steps between answer parts. None if omitted, as in `startSession`. */
  readonly partSteps?: PartSteps | undefined;
}

/** The runner on a one-question session. */
export function begin(question: QuestionSpec, options: Begin = {}): RunnerState {
  const game = options.game ?? SKILLS.find((d) => d.id === question.skill)!.game;
  return startSession(planOf(game, questionStep(question, options.kind)), options.now ?? 0, options.presentSteps, options.partSteps);
}

/** The runner after these events, in order. */
export function drive(state: RunnerState, events: readonly RunnerEvent[]): RunnerState {
  return events.reduce((s, e) => step(s, e).state, state);
}

/**
 * What the child taps: a list taken in order, or a function of the part being answered and how many
 * times it was tapped already on this walk (0 for the first try). A function that returns undefined
 * ends the walk, as a used-up list does.
 */
export type Script = readonly number[] | ((part: number, tries: number, question: QuestionSpec) => number | undefined);

export interface WalkOptions {
  /** Phases the walk stops at. Defaults to where the question ends: showAnswer, celebrate, moveOn and finished. */
  readonly stopAt?: readonly Phase['kind'][];
  /**
   * After the script's last tap, go on through what follows until something stops the walk (default);
   * false stops right after the last tap, and an empty script stops at once. Only for a list: a function
   * script has no last tap, and false with one is an error.
   */
  readonly settle?: boolean;
  /** The clock for every event. Defaults to 0. */
  readonly now?: number;
  /** The most events the walk sends. Defaults to 200. */
  readonly limit?: number;
}

const QUESTION_ENDS: readonly Phase['kind'][] = ['showAnswer', 'celebrate', 'moveOn', 'finished'];

/** A tap that is wrong for `right`: one less, or 1 for 0. */
export const offBy = (right: number): number => (right === 0 ? 1 : right - 1);

/** How each part is tried: right first time, wrong then right, or wrong twice. */
export type Path = 'right' | 'fixed' | 'wrong';

/** The script for a path: every part tried that way. */
export function along(path: Path): Script {
  return (part, tries, q) => {
    const right = q.expected[part]!;
    return path === 'right' || (path === 'fixed' && tries > 0) ? right : offBy(right);
  };
}

/** The script that answers every part right but `wrong`, which is tapped wrong every time. */
export function wrongAt(wrong: number | null): Script {
  return (part, _tries, q) => (part === wrong ? offBy(q.expected[part]!) : q.expected[part]!);
}

/**
 * Walks from `start` along `script`. Gives every state passed through; the last is where it stopped.
 * A list with taps left when the walk stops is an error: the test scripted more than the question takes.
 */
export function walk(start: RunnerState, script: Script, options: WalkOptions = {}): RunnerState[] {
  const stopAt = options.stopAt ?? QUESTION_ENDS;
  const now = options.now ?? 0;
  const settle = options.settle ?? true;
  const queue = typeof script === 'function' ? null : [...script];
  if (!settle && !queue) throw new Error('settle: false needs a list of taps, not a function script');
  const stop = (seen: RunnerState[]): RunnerState[] => {
    if (queue?.length) throw new Error(`the walk stopped at ${seen.at(-1)!.phase.kind} with ${queue.length} tap${queue.length === 1 ? '' : 's'} left`);
    return seen;
  };
  const tries = new Map<number, number>();
  let s = start;
  const seen: RunnerState[] = [];
  if (!settle && queue?.length === 0) return [s];
  for (let n = 0; n < (options.limit ?? 200); n++) {
    seen.push(s);
    const ph = s.phase;
    if (stopAt.includes(ph.kind)) return stop(seen);
    let e: RunnerEvent;
    if (ph.kind === 'present') e = { type: 'presented', now };
    else if (ph.kind === 'ready') e = { type: 'show' };
    else if (ph.kind === 'flash') e = { type: 'flashEnded', now };
    else if (ph.kind === 'answer') {
      const st = s.step;
      if (st?.type !== 'question') return stop(seen);
      const t = tries.get(ph.part) ?? 0;
      const value = queue ? queue.shift() : (script as Exclude<Script, readonly number[]>)(ph.part, t, st.question);
      if (value === undefined) return seen;
      tries.set(ph.part, t + 1);
      e = { type: 'tap', value, now };
      if (!settle && queue?.length === 0) return [...seen, step(s, e).state];
    } else if (ph.kind === 'finished') return stop(seen);
    else e = { type: 'next', now };
    s = step(s, e).state;
  }
  throw new Error('the walk did not stop');
}

/** Where `walk` stopped. */
export function walkTo(start: RunnerState, script: Script, options: WalkOptions = {}): RunnerState {
  return walk(start, script, options).at(-1)!;
}
