/** Which games the hub shows, and which one it highlights. */
import { suggestedGame, unlockedGames, type ChildState, type GameId } from '../engine';

export interface HubChoice {
  readonly games: readonly GameId[];
  readonly highlighted: GameId | null;
}

/**
 * Only games the skill model has unlocked and that are built. The highlight is
 * the engine's suggestion among the built games, so a game open but still being
 * built (never played, so always "waiting longest") cannot take it. The engine
 * suggests only an open game from that list, so the highlight is always a game
 * shown, and null only when none is.
 */
export function hubGames(state: ChildState, now: number, built: readonly GameId[]): HubChoice {
  const games = unlockedGames(state).filter((g) => built.includes(g));
  return { games, highlighted: suggestedGame(state, now, built) };
}
