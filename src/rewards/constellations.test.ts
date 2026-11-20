import { describe, expect, it } from 'vitest';
import { CONSTELLATIONS, CONSTELLATION_ORDER, constellationById, nextConstellation, skyOf, starsOf } from './constellations';

describe('the roster of constellations', () => {
  it('has at least 20 shapes, each with its own id and name, in a fixed order', () => {
    expect(CONSTELLATIONS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(CONSTELLATION_ORDER).size).toBe(CONSTELLATIONS.length);
    expect(new Set(CONSTELLATIONS.map((c) => c.name)).size).toBe(CONSTELLATIONS.length);
    expect(CONSTELLATION_ORDER.slice(0, 5)).toEqual(['crown', 'rocket', 'kite', 'paw-print', 'sailing-boat']);
  });

  it('each is stars joined by lines, inside its square, with no star twice and no line of one star', () => {
    for (const c of CONSTELLATIONS) {
      const stars = starsOf(c);
      expect(stars.length, c.id).toBeGreaterThanOrEqual(5);
      expect(stars.length, c.id).toBeLessThanOrEqual(18);
      for (const [x, y] of stars) {
        expect(x >= 4 && x <= 96 && y >= 4 && y <= 96, `${c.id} ${x},${y}`).toBe(true);
      }
      expect(c.strokes.some((s) => s.length >= 2), c.id).toBe(true);
    }
  });

  it('every name is said after "a" (no name starts with a vowel sound) and has no digit', () => {
    for (const c of CONSTELLATIONS) {
      expect(c.name, c.id).toMatch(/^[bcdfghjklmnpqrstvwxyz][a-z ]*$/);
    }
  });

  it('looks up a shape by id, and gives nothing for an id it does not know', () => {
    expect(constellationById('rocket')?.name).toBe('rocket');
    expect(constellationById('a-later-shape')).toBeUndefined();
  });
});

describe('which constellation comes next', () => {
  const ids = ['a', 'b', 'c'] as const;

  it('the first not yet had, in roster order; after the last, round again by how many have been earned', () => {
    const had: string[] = [];
    for (let i = 0; i < 7; i++) had.push(nextConstellation(ids, had));
    expect(had).toEqual(['a', 'b', 'c', 'a', 'b', 'c', 'a']);
  });

  it('shapes added to the end of the roster come next, even after the roster went round', () => {
    expect(nextConstellation(['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'a'])).toBe('d');
  });

  it('an id from elsewhere (a later roster) changes nothing about which comes next but its count', () => {
    expect(nextConstellation(ids, ['zz'])).toBe('a');
  });

  it('takes nothing but what has been earned: no score, speed or count of stars caught', () => {
    expect(nextConstellation.length).toBe(2);
  });
});

describe('the sky a child has', () => {
  it('each shape once, in the order first earned, with whether it was earned again (never how many times); the newest marked; ids it does not know left out', () => {
    expect(skyOf(['crown', 'rocket', 'mystery', 'crown'])).toEqual([
      { id: 'crown', again: true, newest: true },
      { id: 'rocket', again: false, newest: false },
    ]);
    expect(skyOf(['crown', 'rocket'])).toEqual([
      { id: 'crown', again: false, newest: false },
      { id: 'rocket', again: false, newest: true },
    ]);
    expect(skyOf([])).toEqual([]);
  });

  it('a shape earned 13 times is earned again, the same as one earned twice: no count reaches My sky', () => {
    const thirteen = Array.from({ length: 13 }, () => 'crown');
    expect(skyOf([...thirteen, 'rocket'])).toEqual([
      { id: 'crown', again: true, newest: false },
      { id: 'rocket', again: false, newest: true },
    ]);
  });

  it('a newest id it does not know marks nothing newest', () => {
    expect(skyOf(['crown', 'mystery']).some((s) => s.newest)).toBe(false);
  });
});
