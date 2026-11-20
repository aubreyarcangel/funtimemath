// Rule book (docs/teaching/rules.md), held in this file: R77: the ones of the start are taken first.
import { describe, expect, it } from 'vitest';
import { factsForSkill } from '../engine';
import { isTakeWithin100, layoutTakeWithin100, type TakeWithin100Scene } from './take-within-100';
import type { FrameRows } from './tens-and-ones';

const count = (rows: FrameRows) => rows.flat().filter((c) => c === 'one' || c === 'ten').length;
const total = (s: TakeWithin100Scene) => 10 * s.tens + count(s.working);

describe('25 − 6 by taking to the ten', () => {
  const l = layoutTakeWithin100(25, 6);
  it('breaks the 6 into the 5 ones and 1 from the ten', () => {
    expect([l.tens, l.ones, l.second, l.ten, l.difference]).toEqual([2, 5, 1, 20, 19]);
  });
  it('before: two small tens and 5 on the working frame, the place empty, nothing covered', () => {
    expect(l.before).toMatchObject({ tens: 2, covered: false });
    expect(count(l.before.working)).toBe(5);
    expect(count(l.before.taken)).toBe(0);
  });
  it('then the 5 ones leave for the place (20), the last small ten comes down as ten ones, and the 1 leaves from under the cover (19)', () => {
    const [ones, ten, rest] = l.groups;
    expect(ones.kind).toBe('slide');
    expect(total(ones.after)).toBe(20);
    expect(count(ones.after.taken)).toBe(5);
    expect(ones.after.covered).toBe(false);
    expect(ten).toMatchObject({ kind: 'ten', index: 1 });
    expect(ten.after.tens).toBe(1);
    expect(ten.after.working.flat().every((c) => c === 'one')).toBe(true);
    expect(ten.after.covered).toBe(false);
    expect(rest.kind).toBe('slide');
    expect(rest.after).toEqual(l.asked);
    expect(l.asked).toMatchObject({ tens: 1, covered: true });
    expect(count(l.asked.working)).toBe(9);
    expect(count(l.asked.taken)).toBe(6);
  });
  it('84 − 9: 4 ones, then a ten comes down, then 5 from it; 75 left, 9 taken as 4 and 5', () => {
    const m = layoutTakeWithin100(84, 9);
    expect([m.tens, m.ones, m.second, m.ten, m.difference]).toEqual([8, 4, 5, 80, 75]);
    expect(m.asked.tens).toBe(7);
    expect(count(m.asked.working)).toBe(5);
    expect(count(m.asked.taken)).toBe(9);
  });
});

describe('every fact of the skill', () => {
  const facts = factsForSkill('g1-subtract-within-100').map((f) => (f.kind === 'subtract-across' ? f : null)!);
  it('lays out, and the numbers add up at every step: a, then the ten reached, then the difference', () => {
    for (const { a, b } of facts) {
      const l = layoutTakeWithin100(a, b);
      expect(total(l.before), `${a} − ${b}`).toBe(a);
      expect(total(l.groups[0].after)).toBe(a - l.ones);
      expect(total(l.groups[1].after)).toBe(a - l.ones);
      expect(total(l.asked)).toBe(a - b);
      expect(count(l.asked.taken)).toBe(b);
      expect(l.ones + l.second).toBe(b);
      expect(l.ones).toBeGreaterThan(0);
      expect(l.second).toBeGreaterThan(0);
    }
  });
  it('each counter group is a pure slide, box for box, and the second lands right after the ones in the place', () => {
    for (const { a, b } of facts) {
      const l = layoutTakeWithin100(a, b);
      const [g0, , g2] = l.groups;
      if (g0.kind !== 'slide' || g2.kind !== 'slide') throw new Error('not a slide');
      for (const m of [...g0.moves, ...g2.moves]) expect(m.to).toEqual(m.from);
      const index = (m: { to: { row: number; col: number } }) => m.to.row * 5 + m.to.col;
      expect(g0.moves.map(index)).toEqual(Array.from({ length: l.ones }, (_, i) => i));
      expect(g2.moves.map(index)).toEqual(Array.from({ length: l.second }, (_, i) => l.ones + i));
    }
  });
  it('the cover goes on only for the last move, and is on while the child is asked', () => {
    for (const { a, b } of facts) {
      const l = layoutTakeWithin100(a, b);
      expect([l.before.covered, l.groups[0].after.covered, l.groups[1].after.covered, l.asked.covered]).toEqual([false, false, false, true]);
    }
  });
});

describe('what it refuses', () => {
  it('anything that is not a single digit taken across a ten from 21 to 98', () => {
    for (const [a, b] of [[30, 6], [27, 4], [25, 5], [103, 8], [99, 9], [20, 3], [15, 6], [25, 10], [25, 1], [25.5, 6]] as const) {
      expect(isTakeWithin100(a, b), `${a} − ${b}`).toBe(false);
      expect(() => layoutTakeWithin100(a, b)).toThrow(RangeError);
    }
  });
});
