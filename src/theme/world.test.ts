// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { dinosaurs } from './dinosaurs';
import { pickerWorld } from './sky';
import { creatureColours, hatchlingOrder, type Theme } from './types';
import { unicorns } from './unicorns';

const THEMES: Theme[] = [dinosaurs, unicorns];

/** Parse markup the way the app does, and return the one root element. */
function parse(markup: string): Element {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  expect(t.content.children).toHaveLength(1);
  return t.content.children[0]!;
}

/** Nothing is fetched: no external images, links, fonts or scripts. */
function selfContained(markup: string) {
  expect(markup).not.toMatch(/https?:|<image|<script|<foreignObject|@import|xlink:href/i);
  expect(markup).not.toMatch(/\bhref="(?!#)/);
}

describe.each(THEMES.map((t) => [t.id, t] as const))('the %s world', (_id, theme) => {
  const { world } = theme;

  it('has a sky of two colours and a scene of still, self-contained SVG layers', () => {
    for (const c of world.sky) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    for (const layer of [world.heavens, world.far, world.ground, world.left, world.right]) {
      expect(parse(layer).tagName.toLowerCase()).toBe('svg');
      selfContained(layer);
      // The scene is still: nothing in it animates by itself.
      expect(layer).not.toMatch(/<animate|<set\b/);
    }
  });

  it('prefixes every id in its scene with the theme id, so two worlds can share a page', () => {
    for (const layer of [world.heavens, world.far, world.ground, world.left, world.right]) {
      for (const [, id] of layer.matchAll(/\bid="([^"]+)"/g)) expect(id!.startsWith(`${theme.id}-`)).toBe(true);
    }
  });

  it('draws its character in a calm pose and a happy pose', () => {
    const calm = world.character('calm');
    const happy = world.character('happy');
    expect(parse(calm).tagName.toLowerCase()).toBe('svg');
    expect(parse(happy).tagName.toLowerCase()).toBe('svg');
    expect(happy).not.toBe(calm);
    selfContained(calm);
    selfContained(happy);
  });

  it('draws characters and the egg with no ids, so many can share a page', () => {
    for (const markup of [world.character('calm'), world.character('happy'), world.egg]) {
      expect(markup).not.toMatch(/\bid="/);
      selfContained(markup);
    }
  });

  it('draws a creature in the colours it is given', () => {
    const family = theme.hatchlingFamilies[0]!.colours;
    const drawn = world.character('happy', family);
    expect(drawn).toContain(family.body);
    expect(drawn).not.toBe(world.character('happy'));
  });

  it('gives every hatchling its family’s colours and every mastery creature the mastery colours', () => {
    for (const family of theme.hatchlingFamilies) {
      for (const c of family.members) expect(creatureColours(theme, c.id)).toEqual(family.colours);
    }
    for (const c of theme.masteryCreatures) expect(creatureColours(theme, c.id)).toEqual(world.masteryColours);
    expect(creatureColours(theme, 'no-such-creature')).toBeUndefined();
  });

  it('gives each family colours of its own', () => {
    const bodies = theme.hatchlingFamilies.map((f) => f.colours.body);
    expect(new Set(bodies).size).toBe(bodies.length);
    expect(hatchlingOrder(theme).length).toBeGreaterThan(12);
  });
});

describe('the picker’s world', () => {
  it('is the same kind of still, self-contained scene, with ids of its own', () => {
    for (const c of pickerWorld.sky) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    for (const layer of [pickerWorld.heavens, pickerWorld.ground]) {
      expect(parse(layer).tagName.toLowerCase()).toBe('svg');
      selfContained(layer);
      for (const [, id] of layer.matchAll(/\bid="([^"]+)"/g)) expect(id!.startsWith('picker-')).toBe(true);
    }
  });
});
