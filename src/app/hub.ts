/** Which games the hub shows, and which one it highlights. */
import { suggestedGame, unlockedGames, type ChildState, type GameId } from '../engine';

export interface HubChoice {
  readonly games: readonly GameId[];
  readonly highlighted: GameId | null;
}

/**
 * Only games the skill model has unlocked and that are built. The highlight is
 * the engine's suggestion among the built games, so a game open but still being
 * built (never played, so always "waiting longest") cannot take it; otherwise
 * the first game shown.
 */
export function hubGames(state: ChildState, now: number, built: readonly GameId[]): HubChoice {
  const games = unlockedGames(state).filter((g) => built.includes(g));
  const suggestion = suggestedGame(state, now, built);
  const highlighted = suggestion !== null && games.includes(suggestion) ? suggestion : (games[0] ?? null);
  return { games, highlighted };
}
