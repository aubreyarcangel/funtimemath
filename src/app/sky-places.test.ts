import { describe, expect, it } from 'vitest';
import { CONSTELLATION_ORDER, skyOf } from '../rewards';
import { LINES, utteranceText } from '../voice';
import { SKY_PAIRS, SKY_PLACES, openingPlace, pairOf, placeOf, skyGrid, skySpots } from './sky-places';
import { DOES, TOGETHER } from './sky-play';

describe('the places of My sky', () => {
  it('every constellation has one home, and no place waits for one that does not exist', () => {
    expect(SKY_PLACES.flatMap((p) => p.homes).sort()).toEqual([...CONSTELLATION_ORDER].sort());
  });

  it('everything given a move of its own is a constellation, given only one', () => {
    const given = Object.values(DOES).flat();
    expect(given.filter((id) => !CONSTELLATION_ORDER.includes(id))).toEqual([]);
    expect(new Set(given).size).toBe(given.length);
  });

  it('every place has something from the first 24, so a child who has had them all finds none asleep', () => {
    const first = CONSTELLATION_ORDER.slice(0, 24);
    for (const p of SKY_PLACES) expect(p.homes.some((id) => first.includes(id)), p.id).toBe(true);
  });

  it('opens at the newest; at the last one earned that is drawn when the newest is not known; at the first when there is none', () => {
    expect(openingPlace(skyOf(['fish', 'rocket']))).toBe(placeOf('rocket'));
    expect(openingPlace(skyOf(['rocket', 'fish', 'rocket']))).toBe(placeOf('rocket'));
    expect(openingPlace(skyOf(['fish', 'rocket', 'a-later-shape']))).toBe(placeOf('rocket'));
    expect(openingPlace([])).toBe(0);
  });
});

describe('two together', () => {
  it('each pair lives in one place, has something to do and something to say, and is found whichever is dragged', () => {
    for (const [a, b] of SKY_PAIRS) {
      expect(placeOf(a), a).toBeGreaterThanOrEqual(0);
      expect(placeOf(a), `${a}+${b}`).toBe(placeOf(b));
      const pair = pairOf(a, b)!;
      expect(pair).toEqual({ id: `${a}+${b}`, aFirst: true });
      expect(pairOf(b, a)).toEqual({ id: `${a}+${b}`, aFirst: false });
      expect(TOGETHER[pair.id]).toBeTypeOf('function');
      expect(utteranceText(LINES.skyPair(pair.id))).toMatch(/^[A-Z][a-zA-Z,!\- ]*!$/);
    }
    expect(Object.keys(TOGETHER)).toHaveLength(SKY_PAIRS.length);
    expect(pairOf('crown', 'house')).toBeNull();
  });
});

describe('where the pictures stand', () => {
  const FIELDS = [[1000, 420], [830, 560], [790, 860], [365, 500], [660, 210]] as const;

  it('the grid has a cell for each, the largest square the field allows', () => {
    for (const [w, h] of FIELDS) {
      for (let n = 1; n <= 30; n++) {
        const { cols, rows } = skyGrid(n, w, h);
        expect(cols * rows).toBeGreaterThanOrEqual(n);
        const cell = Math.min(w / cols, h / rows);
        for (let c = 1; c <= n; c++) expect(Math.min(w / c, h / Math.ceil(n / c))).toBeLessThanOrEqual(cell + 0.01);
      }
    }
  });

  it('all inside the field, none over another, and the same every time', () => {
    for (const [w, h] of FIELDS) {
      for (let n = 1; n <= 12; n++) {
        const spots = skySpots(n, { x: 10, y: 20, w, h });
        expect(spots).toHaveLength(n);
        expect(skySpots(n, { x: 10, y: 20, w, h })).toEqual(spots);
        spots.forEach((s, i) => {
          const r = s.size / 2 - 0.01;
          expect(s.x - r >= 10 && s.x + r <= 10 + w && s.y - r >= 20 && s.y + r <= 20 + h, `${n} in ${w}×${h}: ${i}`).toBe(true);
          for (const o of spots.slice(i + 1)) expect(Math.max(Math.abs(s.x - o.x), Math.abs(s.y - o.y))).toBeGreaterThanOrEqual(s.size - 0.01);
        });
      }
    }
  });
});
