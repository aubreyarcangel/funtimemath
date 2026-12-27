/** The profiles as the app shows them. Nicknames only; no personal data. Which ones there are is roster.ts. */
import { PROFILES, type BuiltInId, type Grade, type ProfileId } from '../engine';
import type { Roster } from '../rewards';
import { hatchlingOrder, type Theme } from '../theme';
import { dinosaurs, unicorns } from '../theme/themes';
import type { ListedProfile, WorldId } from './roster';

export interface AppProfile {
  readonly id: ProfileId;
  readonly nickname: string;
  readonly theme: Theme;
  /** The grade a profile starts in, before anything is saved for it. */
  readonly startGrade: Grade;
  /** The nickname is one the voice can say. A name a grown-up typed has no recording, so its child is greeted without it. */
  readonly spoken: boolean;
}

export const WORLDS: Readonly<Record<WorldId, { readonly name: string; readonly theme: Theme }>> = {
  dinosaurs: { name: 'Dinosaurs', theme: dinosaurs },
  unicorns: { name: 'Unicorns', theme: unicorns },
};

const BUILT_IN_WORLDS: Readonly<Record<BuiltInId, WorldId>> = { rex: 'dinosaurs', sparkle: 'unicorns' };

export function toAppProfile(p: ListedProfile): AppProfile {
  if (p.made) return { id: p.id, nickname: p.nickname, theme: WORLDS[p.made.world].theme, startGrade: p.made.grade, spoken: false };
  const id = p.id as BuiltInId;
  return { id, nickname: p.nickname, theme: WORLDS[BUILT_IN_WORLDS[id]].theme, startGrade: PROFILES[id].grade, spoken: !p.renamed };
}

/** The creature ids a theme hands to the collection, in the order they are earned. */
export function rosterFor(theme: Theme): Roster {
  return { hatchlings: hatchlingOrder(theme).map((c) => c.id), mastery: theme.masteryCreatures.map((c) => c.id) };
}
