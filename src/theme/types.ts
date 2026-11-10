/**
 * The theme: the creatures, art and world wrapped around the maths
 * (docs/adr/0009). A swappable layer: the engine, pictures, session runner and
 * game logic never import a concrete theme, only these types. The ten frame,
 * counters and the tens and ones colours are not part of a theme.
 */

/** Simple original art: an emoji on a tinted disc, with an optional small badge. */
export interface Art {
  readonly glyph: string;
  readonly tint: string;
  readonly badge?: string;
}

export interface Creature {
  /** Stable: stored in the collection. Never rename or reuse an id. */
  readonly id: string;
  readonly name: string;
  readonly art: Art;
}

export interface HatchlingFamily {
  readonly id: string;
  /** The family's name, e.g. "the Leafbacks". */
  readonly name: string;
  readonly members: readonly Creature[];
}

export interface Theme {
  readonly id: string;
  readonly avatar: string;
  /** The profile's colour on the picker and hub. Never used for counters. */
  readonly profileColour: string;
  /** Spoken in the play break: "Tap the dinosaurs!" */
  readonly creaturesWord: string;
  readonly celebration: { readonly critters: readonly string[] };
  /** Short spoken words before a celebration line. */
  readonly flavourWords: readonly { readonly id: string; readonly text: string }[];
  readonly playBreak: { readonly floaters: readonly string[]; readonly pop: string };
  readonly egg: Art;
  readonly hatchlingFamilies: readonly HatchlingFamily[];
  /** Rarer creatures, one per mastered skill. */
  readonly masteryCreatures: readonly Creature[];
}

/**
 * Every hatchling in hatching order: one from each family in turn, so eggs
 * keep hatching something new. The order depends on nothing but the theme.
 */
export function hatchlingOrder(theme: Theme): Creature[] {
  const out: Creature[] = [];
  const longest = Math.max(0, ...theme.hatchlingFamilies.map((f) => f.members.length));
  for (let i = 0; i < longest; i++) {
    for (const family of theme.hatchlingFamilies) {
      const c = family.members[i];
      if (c) out.push(c);
    }
  }
  return out;
}

/** Find a creature (hatchling or mastery) by id. */
export function findCreature(theme: Theme, id: string): Creature | undefined {
  return [...hatchlingOrder(theme), ...theme.masteryCreatures].find((c) => c.id === id);
}
