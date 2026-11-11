import { describe, expect, it } from 'vitest';
import { factsForSkill } from '../engine';
import { layoutTensAndOnes, tenFrameRows } from './tens-and-ones';

/** One string for the working frame: rows joined by "/". o = one, T = ten, m = more, . = empty. */
function rows(r: ReturnType<typeof tenFrameRows>): string {
  const sym = { one: 'o', ten: 'T', more: 'm', empty: '.' } as const;
  return r.map((row) => row.map((c) => sym[c]).join('')).join('/');
}

/** "6 | ooooo/....." : the small tens, then the working frame. */
function draw(total: number, more = 0): string {
  const l = layoutTensAndOnes(total, more);
  return `${l.tens} | ${rows(l.working)}`;
}

/** Counters in a frame are fives first: every filled box comes before every empty one, reading top row first. */
function fivesFirst(r: ReturnType<typeof tenFrameRows>): boolean {
  const flat = r.flat();
  const filled = flat.filter((c) => c !== 'empty').length;
  return flat.every((c, i) => (i < filled) === (c !== 'empty'));
}

describe('a ten frame', () => {
  it('is two rows of five, filled top row first, fives first', () => {
    expect(rows(tenFrameRows(0))).toBe('...../.....');
    expect(rows(tenFrameRows(4))).toBe('oooo./.....');
    expect(rows(tenFrameRows(8))).toBe('ooooo/ooo..');
    expect(rows(tenFrameRows(10, 'ten'))).toBe('TTTTT/TTTTT');
    expect(rows(tenFrameRows(7, 'one', 3))).toBe('ooooo/oommm');
  });

  it('refuses what does not fit', () => {
    expect(() => tenFrameRows(11)).toThrow(RangeError);
    expect(() => tenFrameRows(8, 'one', 3)).toThrow(RangeError);
    expect(() => tenFrameRows(-1)).toThrow(RangeError);
    expect(() => tenFrameRows(2.5)).toThrow(RangeError);
  });
});

describe('tens and ones layout', () => {
  it('65 is six small tens and a working frame holding 5, its empty boxes in view', () => {
    expect(draw(65)).toBe('6 | ooooo/.....');
    expect(layoutTensAndOnes(65)).toMatchObject({ total: 65, tens: 6, ones: 5 });
  });

  it('lays out the edges of the range', () => {
    expect(draw(21)).toBe('2 | o..../.....');
    expect(draw(29)).toBe('2 | ooooo/oooo.');
    expect(draw(91)).toBe('9 | o..../.....');
    expect(draw(99)).toBe('9 | ooooo/oooo.');
  });

  it('a multiple of ten is that many small tens and an empty working frame, up to 100', () => {
    expect(draw(70)).toBe('7 | ...../.....');
    expect(draw(30)).toBe('3 | ...../.....');
    expect(draw(100)).toBe('10 | ...../.....');
  });

  it('marks how many more fill the working frame, after the ones', () => {
    expect(draw(65, 5)).toBe('6 | ooooo/mmmmm');
    expect(draw(87, 3)).toBe('8 | ooooo/oommm');
    expect(layoutTensAndOnes(65, 5)).toMatchObject({ more: 5 });
    expect(layoutTensAndOnes(65)).toMatchObject({ more: 0 });
  });

  it('every next-ten fact: the before, the boxes to fill, and the after (one more small ten, an empty working frame)', () => {
    const facts = factsForSkill('g1-next-ten');
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) {
      if (f.kind !== 'next-ten') throw new Error('wrong fact kind');
      const toTen = 10 - (f.n % 10);
      const before = layoutTensAndOnes(f.n, toTen);
      const after = layoutTensAndOnes(f.n + toTen);
      expect(fivesFirst(before.working)).toBe(true);
      expect(before.working.flat().filter((c) => c === 'one')).toHaveLength(f.n % 10);
      expect(before.working.flat().filter((c) => c === 'more')).toHaveLength(toTen);
      expect(before.working.flat().filter((c) => c === 'empty')).toHaveLength(0);
      // Counts conserved: the ones and the boxes filled become exactly one more ten.
      expect(after.tens).toBe(before.tens + 1);
      expect(after.ones).toBe(0);
      expect(after.tens * 10 + after.ones).toBe(f.n + toTen);
    }
  });

  it('filled: the boxes that make the next ten hold ones, so the working frame is full (65 and 5 make 70)', () => {
    const l = layoutTensAndOnes(65, 5, true);
    expect(l).toMatchObject({ total: 65, tens: 6, ones: 5, more: 5 });
    expect(l.working.flat()).toEqual(Array(10).fill('one'));
    expect(layoutTensAndOnes(65, 2, true).working.flat()).toEqual([...Array(7).fill('one'), ...Array(3).fill('empty')]);
  });

  it('refuses totals and more outside the picture', () => {
    expect(() => layoutTensAndOnes(20)).toThrow(RangeError);
    expect(() => layoutTensAndOnes(101)).toThrow(RangeError);
    expect(() => layoutTensAndOnes(65.5)).toThrow(RangeError);
    expect(() => layoutTensAndOnes(65, 6)).toThrow(RangeError);
    expect(() => layoutTensAndOnes(65, -1)).toThrow(RangeError);
    expect(() => layoutTensAndOnes(100, 1)).toThrow(RangeError);
  });
});
