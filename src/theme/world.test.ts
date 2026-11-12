// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { dinosaurs } from './dinosaurs';
import { grownUpArt, pickerWorld } from './shared';
import { hexToHsl } from './colour';
import { flatSticker, INK } from './sticker';
import { creatureColours, drawCreature, hatchlingOrder, type Theme } from './types';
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

  it('names the far land’s base colour: the band along the bottom of the far layer, edge to edge', () => {
    // The app runs this colour on down behind the hills, so the sky never shows between the far land and the ground.
    expect(world.farBase).toMatch(/^#[0-9a-f]{6}$/i);
    const paths = [...world.far.matchAll(/<path[^>]*>/g)].map((m) => m[0]);
    const last = paths.filter((t) => /fill="#/.test(t) && /d="M0 /.test(t)).at(-1)!;
    // The last full-width shape starts at the left edge, reaches the right edge and closes along the bottom of the box.
    expect(last).toMatch(/V360H0Z"/);
    expect(last).toContain('1600');
    expect(last).toContain(`fill="${world.farBase}"`);
    expect(last).not.toMatch(/opacity/);
  });

  it('marks the ground’s round dots as drawn for the world only, so a question screen can leave them out (issue #37)', () => {
    // A small round sticker near the pad could pass for a counter: every circle in the ground is in the group.
    const groups = [...world.ground.matchAll(/<g class="play-only">([\s\S]*?)<\/g>/g)];
    expect(groups).toHaveLength(1);
    expect(groups[0]![1]).toMatch(/<circle/);
    expect(world.ground.replace(groups[0]![0], '')).not.toMatch(/<circle|<ellipse/);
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

  const drawings = () => [world.character('calm'), world.character('happy'), world.egg, ...Object.values(world.kinds)];

  it('draws characters, the egg and the newcomers with ids, gradients and filters of their own', () => {
    for (const markup of [...drawings(), world.left, world.right]) {
      selfContained(markup);
      const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);
      // Every id is the theme's, and every gradient or filter used is defined in the same drawing.
      for (const id of ids) expect(id.startsWith(`${theme.id}-`)).toBe(true);
      for (const [, ref] of markup.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(ref);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('draws them as bold stickers: shapes outlined in the ink, on a white sticker edge (owner’s choice, issue #19)', () => {
    for (const markup of drawings()) {
      // The ink line round the shapes.
      expect(markup).toContain(`stroke="${INK}"`);
      // The white edge, under a soft drop.
      expect(markup).toMatch(/fill="#fff" stroke="#fff" stroke-width="17"/);
      expect(markup).toContain('<feDropShadow');
      // Every outline is the ink: no other dark colour goes round a shape.
      for (const [, colour] of markup.matchAll(/stroke="(#[0-9a-f]{6})"/gi)) {
        if (colour!.toLowerCase() === INK) continue;
        const [, , l] = hexToHsl(colour!);
        expect(l, colour).toBeGreaterThan(45);
      }
    }
  });

  it('can draw a creature flat: the soft drop as a shape, no filter, the same white edge and outlines', () => {
    const family = theme.hatchlingFamilies[0]!.colours;
    for (const markup of [world.character('happy', family), world.character('calm'), world.character('happy')]) {
      const flat = flatSticker(markup);
      expect(parse(flat).tagName.toLowerCase()).toBe('svg');
      expect(flat).not.toMatch(/filter/);
      expect(flat).not.toMatch(/\bid="|url\(#/);
      // The white edge is drawn as before, and once more in the ink, 4 down at a quarter strength, under it.
      const edges = [...markup.matchAll(/fill="#fff" stroke="#fff" stroke-width="17"/g)].length;
      expect(edges).toBeGreaterThan(0);
      expect([...flat.matchAll(/fill="#fff" stroke="#fff" stroke-width="17"/g)]).toHaveLength(edges);
      expect([...flat.matchAll(new RegExp(`fill="${INK}" stroke="${INK}" stroke-width="17"`, 'g'))]).toHaveLength(edges);
      expect(flat).toContain('<g transform="translate(0 4)" opacity=".25">');
      expect(flat.indexOf('opacity=".25"')).toBeLessThan(flat.indexOf('fill="#fff" stroke="#fff" stroke-width="17"'));
      // Everything else is untouched: the same outlines and colours.
      expect([...flat.matchAll(new RegExp(`stroke="${INK}"`, 'g'))].length).toBeGreaterThan(edges);
      for (const colour of new Set([...markup.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0]))) expect(flat).toContain(colour);
    }
  });

  it('draws every newcomer in a shape of its own, and nothing else in World.kinds', () => {
    expect(Object.keys(world.kinds).sort()).toEqual(theme.newcomers.map((c) => c.id).sort());
    const shapes = Object.values(world.kinds);
    expect(new Set(shapes).size).toBe(shapes.length);
    for (const c of theme.newcomers) {
      expect(parse(world.kinds[c.id]!).tagName.toLowerCase()).toBe('svg');
      expect(drawCreature(theme, c.id)).toBe(world.kinds[c.id]);
      expect(creatureColours(theme, c.id)).toBeUndefined();
    }
    // Everyone else is drawn as one of the theme's kind in their colours.
    const pip = theme.hatchlingFamilies[0]!.members[0]!;
    expect(drawCreature(theme, pip.id)).toBe(world.character('happy', theme.hatchlingFamilies[0]!.colours));
  });

  it('draws a creature in the colours it is given, its tones made from them', () => {
    for (const family of theme.hatchlingFamilies) {
      const drawn = world.character('happy', family.colours);
      expect(drawn).toContain(family.colours.body);
      expect(drawn).toContain(family.colours.accent);
      expect(drawn).not.toBe(world.character('happy'));
      // None of the character's own body tones are left behind.
      expect(drawn).not.toContain(world.colours.body);
    }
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

  it('is drawn as stickers like the children’s worlds: outlined in the ink, flat fills, nothing faded (issue #19)', () => {
    for (const layer of [pickerWorld.heavens, pickerWorld.ground]) {
      expect(layer).toContain(`stroke="${INK}"`);
      expect(layer).not.toMatch(/Gradient|filter|opacity/);
      // Every shape is outlined in the ink: no soft, unoutlined shapes.
      for (const shape of layer.match(/<(path|circle|ellipse|rect)\b[^>]*>/g)!) expect(shape, shape).toContain(`stroke="${INK}"`);
    }
  });
});

describe('the ask-a-grown-up card’s picture', () => {
  it('is a still, self-contained sticker: outlined in the ink on a white edge, with a hard drop drawn as a shape', () => {
    expect(parse(grownUpArt).tagName.toLowerCase()).toBe('svg');
    selfContained(grownUpArt);
    expect(grownUpArt).not.toMatch(/<animate|<set\b|<text|filter|\bid="|url\(#/);
    expect(grownUpArt).toContain(`stroke="${INK}"`);
    expect(grownUpArt).toMatch(/fill="#fff" stroke="#fff" stroke-width="17"/);
    expect(grownUpArt).toContain(`<g transform="translate(0 6)" opacity=".25"><rect`);
    // Every outline is the ink, or a light line inside a shape.
    for (const [, colour] of grownUpArt.matchAll(/stroke="(#[0-9a-f]{6})"/gi)) {
      if (colour!.toLowerCase() === INK) continue;
      expect(hexToHsl(colour!)[2], colour).toBeGreaterThan(45);
    }
  });
});
