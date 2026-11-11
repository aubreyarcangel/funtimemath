/**
 * The grown-up's try-out: what the try-out list offers. Any skill of a built
 * game, at any stage, whatever the child's grade or progress. The session runs
 * on the engine's throwaway skill model (`tryOutState`) with saving off.
 */
import { SKILLS, type GameId, type SkillId, type Stage } from '../engine';

/** How long the child's name tag on the hub is held to open the grown-up menu (whose third button is the try-out list). */
export const GROWN_UP_HOLD_MS = 3000;

/** Plain names for the stages, for a grown-up. */
export const STAGE_NAMES: Readonly<Record<Stage, string>> = {
  counters: 'Counters',
  blank: 'Blank frame',
  numerals: 'Numerals',
  missing: 'Missing part',
  fast: 'Fast',
};

export interface TryOutSkill {
  readonly skill: SkillId;
  readonly title: string;
  readonly stages: readonly Stage[];
}

export interface TryOutGame {
  readonly game: GameId;
  readonly skills: readonly TryOutSkill[];
}

/** Every skill of each game, in teaching order, with all its stages. */
export function tryOutChoices(games: readonly GameId[]): TryOutGame[] {
  return games.map((game) => ({
    game,
    skills: SKILLS.filter((d) => d.game === game).map((d) => ({ skill: d.id, title: d.title, stages: d.stages })),
  }));
}
