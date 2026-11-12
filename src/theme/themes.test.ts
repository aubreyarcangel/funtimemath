import { describe, expect, it } from 'vitest';
import { SKILLS } from '../engine';
import { ONES_COLOUR, TENS_COLOUR } from '../pictures';
import { applyEvents, emptyCollection } from '../rewards';
import { hexToHsl } from './colour';
import { dinosaurs } from './dinosaurs';
import { grownUpArt, pickerWorld } from './shared';
import { hatchlingOrder, type Theme } from './types';
import { unicorns } from './unicorns';

const THEMES: Theme[] = [dinosaurs, unicorns];

function hue(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
const hueGap = (a: string, b: string) => {
  const d = Math.abs(hue(a) - hue(b));
  return Math.min(d, 360 - d);
};

describe.each(THEMES.map((t) => [t.id, t] as const))('theme %s', (_id, theme) => {
  it('has more than 12 hatchlings in named families, each with a name', () => {
    const all = hatchlingOrder(theme);
    expect(all.length).toBeGreaterThan(12);
    for (const f of theme.hatchlingFamilies) expect(f.name.trim()).not.toBe('');
    for (const c of all) expect(c.name.trim()).not.toBe('');
  });

  it('has a roster of 12 mastery creatures, fewer than the skills: repeats are accepted (owner decision, 2026-11-11); the restyle left this roster as it was, and filling it is a separate owner decision', () => {
    expect(theme.masteryCreatures.length).toBeGreaterThanOrEqual(12);
    // Read from the skill model, not a fixed number: there are more skills than creatures.
    expect(SKILLS.length).toBeGreaterThan(theme.masteryCreatures.length);
  });

  it('every skill mastered earns a creature, kept for good; past the roster\'s end a creature may repeat, and a repeat is still awarded and kept', () => {
    const roster = { hatchlings: hatchlingOrder(theme).map((c) => c.id), mastery: theme.masteryCreatures.map((c) => c.id) };
    let collection = emptyCollection('rex');
    const kept: string[] = [];
    for (const [i, def] of SKILLS.entries()) {
      const r = applyEvents(collection, [{ type: 'skillMastered', skill: def.id, day: 100 + i }], roster);
      // Each skill earns exactly one creature, from the roster in order, wrapping after its end.
      expect(r.earned.mastery.map((m) => m.skill)).toEqual([def.id]);
      expect(r.earned.mastery[0]!.creatureId).toBe(roster.mastery[i % roster.mastery.length]);
      // Nothing earned before is lost or changed.
      expect(r.collection.mastery.slice(0, kept.length).map((m) => m.creatureId)).toEqual(kept);
      kept.push(r.earned.mastery[0]!.creatureId);
      collection = r.collection;
    }
    expect(collection.mastery).toHaveLength(SKILLS.length);
    expect(new Set(collection.mastery.map((m) => m.skill)).size).toBe(SKILLS.length);
    // With more skills than creatures, the skills past the roster's end repeat its first creatures, and every one is kept.
    const repeats = collection.mastery.slice(roster.mastery.length).map((m) => m.creatureId);
    expect(repeats).toEqual(roster.mastery.slice(0, SKILLS.length - roster.mastery.length));
    // Mastering a skill again earns nothing more and takes nothing away.
    const again = applyEvents(collection, [{ type: 'skillMastered', skill: SKILLS[0]!.id, day: 200 }], roster);
    expect(again.earned.mastery).toEqual([]);
    expect(again.collection.mastery).toEqual(collection.mastery);
  });

  it('gives every creature a unique id', () => {
    const ids = [...hatchlingOrder(theme), ...theme.masteryCreatures].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('hatches from each family in turn', () => {
    const families = hatchlingOrder(theme)
      .slice(0, theme.hatchlingFamilies.length)
      .map((c) => theme.hatchlingFamilies.findIndex((f) => f.members.includes(c)));
    expect(families).toEqual(theme.hatchlingFamilies.map((_, i) => i));
  });

  it('puts every question on a flat, calm colour: light, and clear of the tens and ones colours (issue #19)', () => {
    const [, , l] = hexToHsl(theme.world.calm);
    expect(l).toBeGreaterThanOrEqual(90);
    expect(hueGap(theme.world.calm, TENS_COLOUR)).toBeGreaterThanOrEqual(40);
    expect(hueGap(theme.world.calm, ONES_COLOUR)).toBeGreaterThanOrEqual(40);
  });

  it('keeps its profile colour well clear of the tens and ones colours', () => {
    expect(hueGap(theme.profileColour, TENS_COLOUR)).toBeGreaterThanOrEqual(40);
    expect(hueGap(theme.profileColour, ONES_COLOUR)).toBeGreaterThanOrEqual(40);
  });
});

describe('the tens and ones colours', () => {
  it('are clearly different from each other', () => {
    expect(hueGap(TENS_COLOUR, ONES_COLOUR)).toBeGreaterThanOrEqual(60);
  });

  it('the two themes use red and blue profile colours', () => {
    expect(hue(dinosaurs.profileColour) < 20 || hue(dinosaurs.profileColour) > 340).toBe(true);
    expect(hue(unicorns.profileColour)).toBeGreaterThan(200);
    expect(hue(unicorns.profileColour)).toBeLessThan(240);
  });
});

describe.each(THEMES.map((t) => [t.id, t] as const))('creatures of theme %s', (_id, theme) => {
  const all = [...hatchlingOrder(theme), ...theme.masteryCreatures];

  it('no two creatures share a first name', () => {
    const first = all.map((c) => c.name.split(' ')[0]!);
    expect(first.filter((n, i) => first.indexOf(n) !== i)).toEqual([]);
  });

  it('every family and the mastery creatures have colours clearly their own', () => {
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!));
    const families = theme.hatchlingFamilies.map((f) => [f.name, f.colours.body] as const);
    const bodies = [...families, ['the character', theme.world.colours.body] as const];
    for (const [i, [nameA, a]] of bodies.entries()) {
      for (const [nameB, b] of bodies.slice(i + 1)) expect(apart(a, b), `${nameA} / ${nameB}`).toBeGreaterThanOrEqual(40);
    }
    // A mastery creature is the rarer reward: its colour is far from every family's and from the character's.
    for (const [name, body] of bodies) expect(apart(theme.world.masteryColours.body, body), `mastery / ${name}`).toBeGreaterThanOrEqual(90);
    // Its accent (plates, mane) is checked too, against every family's body and accent, and so is its body against their accents.
    const mastery = theme.world.masteryColours;
    for (const f of theme.hatchlingFamilies) {
      for (const [mine, m] of [['body', mastery.body], ['accent', mastery.accent]] as const) {
        for (const [theirs, c] of [['body', f.colours.body], ['accent', f.colours.accent]] as const) {
          expect(apart(m, c), `mastery ${mine} / ${f.name} ${theirs}`).toBeGreaterThanOrEqual(60);
        }
      }
    }
  });
});

describe('stored creature ids', () => {
  /**
   * These ids are saved in children's collections on their devices. An id that
   * is renamed or removed silently loses that creature from a saved collection,
   * so the list is frozen here: names and art may change, ids may only be added.
   */
  const FROZEN: Record<string, { hatchlings: string[]; mastery: string[] }> = {
    dinosaurs: {
      hatchlings: ['pip', 'fern', 'basil', 'juniper', 'boulder', 'cobble', 'clay', 'rumble', 'reed', 'ripple', 'splash', 'drizzle', 'sunny', 'marigold', 'ember', 'honey'],
      mastery: ['m-thunderfoot', 'm-skysail', 'm-crystalback', 'm-starclaw', 'm-moonstride', 'm-rainbowhorn', 'm-goldcrest', 'm-cometail', 'm-auroraneck', 'm-volcanoheart', 'm-glimmerscale', 'm-echoroar'],
    },
    unicorns: {
      hatchlings: ['glimmer', 'frost', 'velvet', 'silver', 'dewdrop', 'breeze', 'wisp', 'puff', 'comet', 'lumen', 'twinkle', 'nova', 'petal', 'rosie', 'clover', 'poppy'],
      mastery: ['m-aurora', 'm-skydancer', 'm-crystalmane', 'm-stardust', 'm-moonbeam', 'm-prism', 'm-goldhoof', 'm-cometrider', 'm-glowheart', 'm-dreamwing', 'm-opal', 'm-harmony'],
    },
  };

  /** The newcomers (owner's choice, issue #19): hatched after every family's members, in this order. */
  const NEWCOMERS: Record<string, [string, string][]> = {
    dinosaurs: [['bramble', 'Bramble the Thornfrill'], ['maple', 'Maple the Treetopper'], ['kite', 'Kite the Cliffswooper'], ['clonk', 'Clonk the Acorntail']],
    unicorns: [['button', 'Button the Daisyfoal'], ['feather', 'Feather the Skyhoof'], ['splish', 'Splish the Shellfin'], ['skip', 'Skip the Meadowhorn']],
  };

  it.each(THEMES.map((t) => [t.id, t] as const))('%s: the four newcomers hatch after every earlier hatchling, in their fixed order', (id, theme) => {
    const order = hatchlingOrder(theme);
    expect(order.slice(0, FROZEN[id]!.hatchlings.length).map((c) => c.id).sort()).toEqual([...FROZEN[id]!.hatchlings].sort());
    expect(order.slice(FROZEN[id]!.hatchlings.length).map((c) => [c.id, c.name])).toEqual(NEWCOMERS[id]);
    // Named as every hatchling is: "Given name the Kind".
    for (const [, name] of NEWCOMERS[id]!) expect(name).toMatch(/^[A-Z][a-z]+ the [A-Z][a-z]+$/);
  });

  it.each(THEMES.map((t) => [t.id, t] as const))('%s: every stored id is still there, in its place', (id, theme) => {
    const frozen = FROZEN[id]!;
    const hatchlings = theme.hatchlingFamilies.flatMap((f) => f.members.map((c) => c.id));
    // Order matters too: the collection deals mastery creatures, and hatches hatchlings, in order.
    expect(hatchlings.slice(0, frozen.hatchlings.length)).toEqual(frozen.hatchlings);
    expect(theme.masteryCreatures.map((c) => c.id).slice(0, frozen.mastery.length)).toEqual(frozen.mastery);
  });
});

describe('scene colours', () => {
  /**
   * The tens and ones colours mean tens and ones everywhere, so no colour of any
   * world (sky, far land, hills, plants) may sit near either of them.
   */
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!));
  const worlds = [
    ...THEMES.map((t) => [t.id, [...t.world.sky, t.world.heavens, t.world.far, t.world.ground, t.world.left, t.world.right].join(' ')] as const),
    ['picker', [...pickerWorld.sky, pickerWorld.heavens, pickerWorld.ground].join(' ')] as const,
  ];

  const drawn = [
    ...THEMES.map((t) => [t.id, [t.world.character('calm'), t.world.character('happy'), t.world.egg, ...Object.values(t.world.kinds)].join(' ')] as const),
    ['the ask-a-grown-up card', grownUpArt] as const,
  ];

  it.each(drawn)('%s: every colour of the character, the egg and the newcomers keeps its distance from the tens and ones colours', (_id, markup) => {
    const colours = [...new Set([...markup.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase()))];
    expect(colours.length).toBeGreaterThan(5);
    expect(colours.filter((c) => apart(c, TENS_COLOUR) < 70 || apart(c, ONES_COLOUR) < 70)).toEqual([]);
  });

  it.each(worlds)('%s: every scene colour keeps its distance from the tens and ones colours', (_id, markup) => {
    const colours = [...new Set([...markup.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase()))];
    expect(colours.length).toBeGreaterThan(5);
    const near = colours.filter((c) => apart(c, TENS_COLOUR) < 70 || apart(c, ONES_COLOUR) < 70);
    expect(near).toEqual([]);
  });
});
