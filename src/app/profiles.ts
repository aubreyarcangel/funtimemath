/** The two profiles as the app shows them. Nicknames only; no personal data. */
import type { ProfileId } from '../engine';
import type { Roster } from '../rewards';
import { hatchlingOrder, type Theme } from '../theme';
import { dinosaurs, unicorns } from '../theme/themes';

export interface AppProfile {
  readonly id: ProfileId;
  readonly nickname: string;
  readonly theme: Theme;
}

export const APP_PROFILES: readonly AppProfile[] = [
  { id: 'rex', nickname: 'Rex', theme: dinosaurs },
  { id: 'sparkle', nickname: 'Sparkle', theme: unicorns },
];

export function appProfile(id: ProfileId): AppProfile {
  return APP_PROFILES.find((p) => p.id === id)!;
}

/** The creature ids a theme hands to the collection, in the order they are earned. */
export function rosterFor(theme: Theme): Roster {
  return { hatchlings: hatchlingOrder(theme).map((c) => c.id), mastery: theme.masteryCreatures.map((c) => c.id) };
}
