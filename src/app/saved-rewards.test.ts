// @vitest-environment happy-dom
/**
 * Saved rewards survive the restyle (issue #19, ADR 0008): a collection saved
 * before the four new creatures per world were added still loads, shows every
 * creature it holds under the same name, and the new creatures come after the
 * existing ones, in their fixed order.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SKILLS, createMemoryStorage, type SessionPlan } from '../engine';
import { applyEvents, createCollectionStore } from '../rewards';
import { drawCreature, findCreature, type Theme } from '../theme';
import { dinosaurs, unicorns } from '../theme/themes';
import { rosterFor } from './profiles';
import { click, mountApp, planOf, questionStep, seeQuestion } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

/** Every creature each world had before the restyle, with its name then, in hatching order. */
const BEFORE: Record<'rex' | 'sparkle', { theme: Theme; hatchlings: [string, string][]; mastery: [string, string][] }> = {
  rex: {
    theme: dinosaurs,
    hatchlings: [
      ['pip', 'Pip the Leafback'], ['boulder', 'Boulder the Stomper'], ['reed', 'Reed the Puddlewader'], ['sunny', 'Sunny the Sunbasker'],
      ['fern', 'Fern the Leafback'], ['cobble', 'Cobble the Stomper'], ['ripple', 'Ripple the Puddlewader'], ['marigold', 'Marigold the Sunbasker'],
      ['basil', 'Basil the Leafback'], ['clay', 'Clay the Stomper'], ['splash', 'Splash the Puddlewader'], ['ember', 'Ember the Sunbasker'],
      ['juniper', 'Juniper the Leafback'], ['rumble', 'Rumble the Stomper'], ['drizzle', 'Drizzle the Puddlewader'], ['honey', 'Honey the Sunbasker'],
    ],
    mastery: [
      ['m-thunderfoot', 'Thunderfoot the Great'], ['m-skysail', 'Skysail the Glider'], ['m-crystalback', 'Crystalback'], ['m-starclaw', 'Starclaw'],
      ['m-moonstride', 'Moonstride'], ['m-rainbowhorn', 'Rainbowhorn'], ['m-goldcrest', 'Goldcrest'], ['m-cometail', 'Cometail'],
      ['m-auroraneck', 'Auroraneck'], ['m-volcanoheart', 'Volcanoheart'], ['m-glimmerscale', 'Glimmerscale'], ['m-echoroar', 'Echoroar'],
    ],
  },
  sparkle: {
    theme: unicorns,
    hatchlings: [
      ['glimmer', 'Glimmer the Moonhoof'], ['dewdrop', 'Dewdrop the Cloudmane'], ['comet', 'Comet the Starhorn'], ['petal', 'Petal the Petaltail'],
      ['frost', 'Frost the Moonhoof'], ['breeze', 'Breeze the Cloudmane'], ['lumen', 'Lumen the Starhorn'], ['rosie', 'Rosie the Petaltail'],
      ['velvet', 'Velvet the Moonhoof'], ['wisp', 'Wisp the Cloudmane'], ['twinkle', 'Twinkle the Starhorn'], ['clover', 'Clover the Petaltail'],
      ['silver', 'Silver the Moonhoof'], ['puff', 'Puff the Cloudmane'], ['nova', 'Nova the Starhorn'], ['poppy', 'Poppy the Petaltail'],
    ],
    mastery: [
      ['m-aurora', 'Aurora the Bright'], ['m-skydancer', 'Skydancer'], ['m-crystalmane', 'Crystalmane'], ['m-stardust', 'Stardust'],
      ['m-moonbeam', 'Moonbeam'], ['m-prism', 'Iris the Rainbow'], ['m-goldhoof', 'Goldhoof'], ['m-cometrider', 'Cometrider'],
      ['m-glowheart', 'Glowheart'], ['m-dreamwing', 'Dreamwing'], ['m-opal', 'Opal the Shimmering'], ['m-harmony', 'Harmony'],
    ],
  },
};

const NEW: Record<'rex' | 'sparkle', string[]> = {
  rex: ['Bramble the Thornfrill', 'Maple the Treetopper', 'Kite the Cliffswooper', 'Clonk the Acorntail'],
  sparkle: ['Button the Daisyfoal', 'Feather the Skyhoof', 'Splish the Shellfin', 'Skip the Meadowhorn'],
};

/** The text the app saved before the restyle: every hatchling (the first two twice, the eggs having gone round) and 13 mastery creatures (the first a repeat). */
function savedBefore(profile: 'rex' | 'sparkle', hatched = 18): string {
  const { hatchlings, mastery } = BEFORE[profile];
  const skills = SKILLS.slice(0, 13).map((s) => s.id);
  return JSON.stringify({
    version: 1,
    profileId: profile,
    hatchlings: Array.from({ length: hatched }, (_, i) => ({ creatureId: hatchlings[i % hatchlings.length]![0], day: 100 + i, game: 'flash-frame' })),
    mastery: skills.map((skill, i) => ({ skill, creatureId: mastery[i % mastery.length]![0], day: 200 + i, shown: true })),
  });
}

describe.each(['rex', 'sparkle'] as const)('a collection %s saved before the restyle', (profile) => {
  const { theme } = BEFORE[profile];

  function load(text: string) {
    const storage = createMemoryStorage();
    storage.setItem(`funtimemath:collection:${profile}`, text);
    return createCollectionStore(() => storage).load(profile)!;
  }

  it('loads with nothing lost, and shows every creature in it under the same name as before', () => {
    const text = savedBefore(profile);
    const collection = load(text);
    expect(collection.hatchlings).toEqual(JSON.parse(text).hatchlings);
    expect(collection.mastery).toEqual(JSON.parse(text).mastery);
    const names = new Map([...BEFORE[profile].hatchlings, ...BEFORE[profile].mastery]);
    for (const { creatureId } of [...collection.hatchlings, ...collection.mastery]) {
      expect(findCreature(theme, creatureId)?.name, creatureId).toBe(names.get(creatureId));
      expect(drawCreature(theme, creatureId), creatureId).toMatch(/^<svg/);
    }
  });

  it('keeps every earlier creature, its name and its place in the order', () => {
    const roster = rosterFor(theme);
    expect(roster.hatchlings.slice(0, 16)).toEqual(BEFORE[profile].hatchlings.map(([id]) => id));
    expect(roster.mastery.slice(0, 12)).toEqual(BEFORE[profile].mastery.map(([id]) => id));
    for (const [id, name] of [...BEFORE[profile].hatchlings, ...BEFORE[profile].mastery]) expect(findCreature(theme, id)?.name).toBe(name);
  });

  it.each([16, 18])('then hatches the four new creatures next, in their fixed order (%i eggs hatched before)', (hatched) => {
    let collection = load(savedBefore(profile, hatched));
    const names: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = applyEvents(collection, [{ type: 'sessionFinished', game: 'flash-frame', day: 300 + i }], rosterFor(theme));
      collection = r.collection;
      names.push(findCreature(theme, r.earned.hatchlings[0]!.creatureId)!.name);
    }
    expect(names).toEqual(NEW[profile]);
    expect(collection.hatchlings).toHaveLength(hatched + 4);
  });
});

describe('on the rest card', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('a child with every earlier hatchling meets the first new creature next', async () => {
    const storage = createMemoryStorage();
    storage.setItem('funtimemath:collection:rex', savedBefore('rex', 16));
    const plan = (): SessionPlan => planOf(questionStep(seeQuestion({ count: 2, flashMs: 500 })));
    const { root } = mountApp({ storage, plan });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    for (let i = 0; i < 400 && !root.querySelector('.rest'); i++) {
      await vi.advanceTimersByTimeAsync(250);
      const key = root.querySelector('.num-btn');
      if (key) click(key);
    }
    await vi.advanceTimersByTimeAsync(20_000);
    expect(root.querySelector('.rest .hatch .name')?.textContent).toBe('Bramble the Thornfrill');
    // Drawn in its own shape, not as the character.
    const shapes = (el: ParentNode) => [...el.querySelectorAll('path')].map((p) => p.getAttribute('d'));
    const own = document.createElement('div');
    own.innerHTML = dinosaurs.world.kinds['bramble']!;
    expect(shapes(own).length).toBeGreaterThan(20);
    const character = document.createElement('div');
    character.innerHTML = dinosaurs.world.character('happy');
    expect(shapes(own)).not.toEqual(shapes(character));
    expect(shapes(root.querySelector('.rest .art.hatched')!)).toEqual(shapes(own));
    const saved = JSON.parse(storage.getItem('funtimemath:collection:rex')!) as { hatchlings: { creatureId: string }[] };
    expect(saved.hatchlings.map((h) => h.creatureId)).toEqual([...BEFORE.rex.hatchlings.map(([id]) => id), 'bramble']);
  });
});
