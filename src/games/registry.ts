/**
 * Built games. The hub shows a game only when the skill model has unlocked it
 * and it is registered here. A game is a view onto the shared skills: it
 * renders the session runner's states and says their prompts.
 */
import type { GameId } from '../engine';
import type { RunnerState } from '../session';
import type { Utterance } from '../voice';
import { flashFrame } from './flash-frame';
import type { Decor } from './shared/view';

/** What a theme adds around a game: the creature shown with a celebration. */
export type GameDecor = Decor;

export interface GameModule {
  readonly id: GameId;
  /** The spoken name, for the hub. */
  readonly name: Utterance;
  /** The hub tile's picture. */
  tile(doc: Document): Element;
  /** What to say on entering the runner's current state; also what the repeat button says. */
  prompt(runner: RunnerState): Utterance | null;
  render(doc: Document, runner: RunnerState, decor: GameDecor): HTMLElement;
}

export const GAME_MODULES: readonly GameModule[] = [flashFrame];

export const BUILT_GAMES: readonly GameId[] = GAME_MODULES.map((g) => g.id);

export function gameModule(id: GameId): GameModule | undefined {
  return GAME_MODULES.find((g) => g.id === id);
}
