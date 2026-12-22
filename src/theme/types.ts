/**
 * The theme: the creatures, art and world wrapped around the maths
 * (docs/adr/0009). A swappable layer: the engine, pictures, session runner and
 * game logic never import a concrete theme, only these types. The ten frame,
 * counters and the tens and ones colours are not part of a theme.
 */
import type { GameId } from '../engine';

/**
 * A game's place in the world: the scene on its hub tile, a destination in the
 * child's own world (owner decision, app.md Interpretation 40). Given the game's
 * own colour, it draws a complete, still <svg> filling a 300 × 250 box, with
 * that colour as its sky and its key content above the bottom fifth, where the
 * tile writes the game's name.
 */
export type Place = (sky: string) => string;

/** How the theme's character stands: calm while a question is asked, happy when it cheers. */
export type Pose = 'calm' | 'happy';

/**
 * The base colours a creature of the theme's kind is drawn in. Every other tone
 * (highlights, rims, far limbs, eyes, mouth) is derived from these, so any
 * family can be drawn in the same soft, outline-free style.
 */
export interface Colours {
  readonly body: string;
  /** Belly or muzzle. */
  readonly belly: string;
  /** Wings, spikes and hooves, and a family's mane and tail. */
  readonly accent: string;
}

/**
 * The world around the maths: original inline SVG, drawn behind everything and
 * never over a picture. Every layer is a complete, still <svg> (nothing in it
 * animates by itself; the stylesheet decides what may move, and when). Ids
 * (gradients) are prefixed with the theme id; the app makes them unique for
 * each copy on screen, so one creature can appear many times in many colours.
 */
export interface World {
  /** The sky's top and horizon colours. */
  readonly sky: readonly [string, string];
  /**
   * The calm colour of every question screen (owner's choices, issues #19 and #37):
   * the world behind a question is washed with it, so the maths picture stays the
   * loudest thing there, and the pad stands on it, flat.
   */
  readonly calm: string;
  /**
   * The ink of the world's outlines behind a question, in place of the sticker ink
   * (owner's choice, 2026-11-27, Interpretation 71): under the calm wash the ink is a
   * grey, and this deep shade of the world's own colour washes to a pale one (Rex's
   * a soft teal, Sparkle's a soft plum), so the world reads as the same stickers
   * seen from further away. The hub, the picker and the play break keep the ink.
   */
  readonly fadedInk: string;
  /**
   * Whether the character is deeper or lighter than the world it stands in. A deeper
   * character has light things behind it and a lighter one has deep things, so the
   * app keeps each backdrop on the right side (the picker card's flat sky, and whether
   * its window shows the far land).
   */
  readonly stands: 'deeper' | 'lighter';
  /** The upper sky: sun, clouds and the like. Drawn wide and cropped at the sides. */
  readonly heavens: string;
  /** Far away on the horizon, behind the hills. */
  readonly far: string;
  /**
   * The colour of the far land's base: the band along the bottom of `far`. The
   * app runs it on down behind the hills, so the sky never shows in between.
   */
  readonly farBase: string;
  /** The hills and flowers along the bottom. */
  readonly ground: string;
  /** Plants at the left and right edges. */
  readonly left: string;
  readonly right: string;
  /** The theme's star character; with colours, one of its kind (a hatchling). */
  character(pose: Pose, colours?: Colours): string;
  /** The character's own colours. */
  readonly colours: Colours;
  /** Every mastery creature's colours. */
  readonly masteryColours: Colours;
  /** The egg that hatches on the rest card. */
  readonly egg: string;
  /**
   * The newcomers' drawings (Theme.newcomers), by creature id: each is a kind of
   * its own, so it is drawn in its own shape and colours, not as the character.
   */
  readonly kinds: { readonly [creatureId: string]: string };
  /** Every game's place in this world: one for each game, so no game reaches the hub without its scene. */
  readonly places: { readonly [G in GameId]: Place };
}

/**
 * A creature's look: on screen it is drawn as one of the theme's kind (World.character)
 * in its family's colours, on a disc of `tint`, with the optional badge. `glyph` is its
 * emoji stand-in, kept as data; it is not drawn on child screens.
 */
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
  /** The family's colours: each hatchling is drawn as one of the theme's kind in them. */
  readonly colours: Colours;
  readonly members: readonly Creature[];
}

export interface Theme {
  readonly id: string;
  /** A one-glyph stand-in for the character, where no picture fits (not shown on child screens). */
  readonly avatar: string;
  /** The profile's colour on the picker and hub. Never used for counters. */
  readonly profileColour: string;
  /** Spoken in the play break: "Tap the dragons!" */
  readonly creaturesWord: string;
  /** Short spoken words before a celebration line. */
  readonly flavourWords: readonly { readonly id: string; readonly text: string }[];
  readonly world: World;
  /** The egg's tint: the soft disc it sits on. */
  readonly egg: Art;
  readonly hatchlingFamilies: readonly HatchlingFamily[];
  /**
   * Hatchlings each of a kind of its own (owner's choice, issue #19), hatched
   * after every family's members, in this order. Each has a drawing in World.kinds.
   */
  readonly newcomers: readonly Creature[];
  /** Rarer creatures, one per mastered skill. */
  readonly masteryCreatures: readonly Creature[];
}

/**
 * Every hatchling in hatching order: one from each family in turn, so eggs
 * keep hatching something new, then the newcomers in their fixed order. The
 * order depends on nothing but the theme.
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
  return [...out, ...theme.newcomers];
}

/** Find a creature (hatchling or mastery) by id. */
export function findCreature(theme: Theme, id: string): Creature | undefined {
  return [...hatchlingOrder(theme), ...theme.masteryCreatures].find((c) => c.id === id);
}

/** The colours a creature is drawn in: its family's for a hatchling, the mastery colours for a mastery creature. */
export function creatureColours(theme: Theme, id: string): Colours | undefined {
  const family = theme.hatchlingFamilies.find((f) => f.members.some((c) => c.id === id));
  if (family) return family.colours;
  return theme.masteryCreatures.some((c) => c.id === id) ? theme.world.masteryColours : undefined;
}

/**
 * A creature, drawn: a newcomer in its own shape, any other as one of the
 * theme's kind (the character) in its colours. Happy unless asked otherwise.
 */
export function drawCreature(theme: Theme, id: string, pose: Pose = 'happy'): string {
  return theme.world.kinds[id] ?? theme.world.character(pose, creatureColours(theme, id));
}
