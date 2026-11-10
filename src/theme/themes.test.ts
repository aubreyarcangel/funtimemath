import { describe, expect, it } from 'vitest';
import { ONES_COLOUR, TENS_COLOUR } from '../pictures';
import { dinosaurs } from './dinosaurs';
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

  it('has at least one mastery creature for every skill', () => {
    expect(theme.masteryCreatures.length).toBeGreaterThanOrEqual(12);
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
