/**
 * Games. The hub shows a game only when the skill model has unlocked it and it
 * is built: it can present every question of every one of its skills (tested).
 * A game is a view onto the shared skills: it renders the session runner's
 * states and says their prompts.
 *
 * A game still being built has a module here, so it can be tested and walked
 * through, but it is not built: a child never reaches it (app.md, Interpretation 3).
 */
import type { GameId, QuestionSpec } from '../engine';
import type { PartSteps, PresentSteps, RunnerState } from '../session';
import type { Utterance } from '../voice';
import { bondBuilder } from './bond-builder';
import { flashFrame } from './flash-frame';
import { makeTenMover } from './make-ten-mover';
import { manyWays } from './many-ways';
import { matchMaker } from './match-maker';
import { steadyScale } from './steady-scale';
import type { Decor } from './shared/view';

/**
 * A game's own colour, the same in every world: part of what the game is, so a
 * child who cannot read knows it by its colour as well as by its place (the
 * theme draws the place; app.md, Interpretation 40). Kept clear of the tens and
 * ones colours and of the highlight's gold (tested).
 */
export interface GameColour {
  /** The sky of the game's place on its hub tile. */
  readonly sky: string;
  /** The game's written name, on the tile's white name pill. */
  readonly ink: string;
}

export interface GameModule {
  readonly id: GameId;
  /** The spoken name, for the hub; also the name written on its tile. */
  readonly name: Utterance;
  readonly colour: GameColour;
  /** Whether the game can present this question. A built game can present every question of its skills. */
  canPresent(question: QuestionSpec): boolean;
  /**
   * Steps that present a question before it is asked (for example, tap the
   * counters to split them). Read only from the question. None if omitted.
   */
  readonly presentSteps?: PresentSteps;
  /**
   * Steps between two answer parts (for example, a group moving to fill a ten
   * before the total is asked). Read only from the question and the part. None if omitted.
   */
  readonly partSteps?: PartSteps;
  /** What to say on entering the runner's current state; also what the repeat button says. */
  prompt(runner: RunnerState): Utterance | null;
  /**
   * How many pieces of maths the screen shows (each equation, bond or written step is one), for
   * how long a celebration or a shown answer holds after its line (src/app/rest.ts). One if omitted.
   */
  mathsShown?(runner: RunnerState): number;
  render(doc: Document, runner: RunnerState, decor: Decor): HTMLElement;
}

/** Every game with a module, built or still being built. */
export const GAME_MODULES: readonly GameModule[] = [flashFrame, bondBuilder, makeTenMover, matchMaker, steadyScale, manyWays];

/**
 * Games still being built: they can present only some of their skills. A new
 * game is listed here until every one of its skills is presentable. Steady
 * scale and Many ways (issue #122) present none yet.
 */
export const IN_PROGRESS_GAMES: readonly GameId[] = ['steady-scale', 'many-ways'];

/** The games a child can reach. */
export const BUILT_GAMES: readonly GameId[] = GAME_MODULES.map((g) => g.id).filter((id) => !IN_PROGRESS_GAMES.includes(id));

export function gameModule(id: GameId): GameModule | undefined {
  return GAME_MODULES.find((g) => g.id === id);
}
