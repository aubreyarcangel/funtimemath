// Rule book (docs/teaching/rules.md), held in this file: R138: a ten is never a frame of mixed colours.
import { describe, expect, it } from 'vitest';
import { layoutFramesTo100 } from './frames-to-100';
import type { FrameRows } from './tens-and-ones';

/** One string per frame: rows joined by "/". o = one, T = ten, . = empty. */
function rows(r: FrameRows): string {
  const sym = { one: 'o', ten: 'T', more: 'm', empty: '.' } as const;
  return r.map((row) => row.map((c) => sym[c]).join('')).join('/');
}
const draw = (count: number) => layoutFramesTo100(count).frames.map(rows);
const FULL_TEN = 'TTTTT/TTTTT';
const EMPTY = '...../.....';

describe('ten ten frames (quantities to 100)', () => {
  it('always has ten frames of two rows of five, two rows of five frames, the top row of frames first', () => {
    for (const count of [0, 21, 37, 50, 84, 99, 100]) {
      const l = layoutFramesTo100(count);
      expect(l.kind).toBe('frames-to-100');
      expect(l.count).toBe(count);
      expect(l.frames).toHaveLength(10);
      expect(l.frameRows).toEqual([[0, 1, 2, 3, 4], [5, 6, 7, 8, 9]]);
      for (const f of l.frames) expect(f.map((r) => r.length)).toEqual([5, 5]);
    }
  });

  it('37: three full tens in the tens colour, 7 ones on the fourth frame fives first, the other six frames empty and in view', () => {
    expect(draw(37)).toEqual([FULL_TEN, FULL_TEN, FULL_TEN, 'ooooo/oo...', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY]);
  });

  it('84: the top row of frames full, then three more tens on the bottom row, then 4 ones', () => {
    expect(draw(84)).toEqual([FULL_TEN, FULL_TEN, FULL_TEN, FULL_TEN, FULL_TEN, FULL_TEN, FULL_TEN, FULL_TEN, 'oooo./.....', EMPTY]);
  });

  it('every count from 0 to 100 fills frame after frame, each fives first, never a frame of mixed colours (R46)', () => {
    for (let count = 0; count <= 100; count++) {
      const l = layoutFramesTo100(count);
      const flat = l.frames.flat(2);
      expect(flat.filter((c) => c !== 'empty')).toHaveLength(count);
      // Filled boxes come before every empty one, frame by frame, top row of each frame first.
      const filled = flat.filter((c) => c !== 'empty').length;
      expect(flat.every((c, i) => (i < filled) === (c !== 'empty')), `${count}`).toBe(true);
      for (const frame of l.frames) expect(new Set(frame.flat().filter((c) => c !== 'empty')).size).toBeLessThanOrEqual(1);
    }
  });

  it('a full ten is the tens colour beside more counters; the part-filled frame, and a single full frame, are ones', () => {
    expect(draw(10)[0]).toBe('ooooo/ooooo');
    expect(draw(11).slice(0, 2)).toEqual([FULL_TEN, 'o..../.....']);
    expect(draw(40).slice(0, 5)).toEqual([FULL_TEN, FULL_TEN, FULL_TEN, FULL_TEN, EMPTY]);
    expect(draw(100)).toEqual(Array(10).fill(FULL_TEN));
    expect(draw(0)).toEqual(Array(10).fill(EMPTY));
  });

  it('refuses what does not fit', () => {
    for (const bad of [-1, 101, 2.5, NaN]) expect(() => layoutFramesTo100(bad)).toThrow(RangeError);
  });
});
