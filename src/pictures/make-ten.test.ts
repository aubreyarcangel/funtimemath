import { describe, expect, it } from 'vitest';
import { factsForSkill, type Fact } from '../engine';
import { layoutMakeTen, type Box, type MakeTenLayout } from './make-ten';
import { layoutTensAndOnes, type FrameRows } from './tens-and-ones';

const sym = { one: 'o', ten: 'T', more: 'm', empty: '.' } as const;
const rows = (r: FrameRows) => r.map((row) => row.map((c) => sym[c]).join('')).join('/');
const at = (b: Box) => `${b.row}${b.col}`;

/** "frame | place" for one state. */
function scene(l: MakeTenLayout, state: 'before' | 'after'): string {
  return `${rows(l[state].frame)} | ${rows(l[state].place)}`;
}
/** The group that moves: place box > frame box, row then column. */
const moves = (l: MakeTenLayout) => l.group.map((m) => `${at(m.from)}>${at(m.to)}`).join(' ');

const count = (r: FrameRows, ...cells: string[]) => r.flat().filter((c) => cells.includes(c)).length;
/** Every filled box comes before every empty one, reading the top row first. */
function fivesFirst(r: FrameRows): boolean {
  const flat = r.flat();
  const filled = flat.filter((c) => c !== 'empty').length;
  return flat.every((c, i) => (i < filled) === (c !== 'empty'));
}
const index = (b: Box) => b.row * 5 + b.col;
const cellAt = (r: FrameRows, b: Box) => r[b.row]![b.col]!;

/** Every `add` fact, and every `add-across` fact. */
const addFacts = factsForSkill('g1-add-across-10') as readonly Extract<Fact, { kind: 'add' }>[];
const acrossFacts = factsForSkill('g1-add-across-next-ten') as readonly Extract<Fact, { kind: 'add-across' }>[];

/** What must hold of every make-ten layout. */
function checkLayout(a: number, b: number): MakeTenLayout {
  const l = layoutMakeTen(a, b);
  const ones = a % 10;
  // The make-ten split: toTen = 10 − a's ones (the engine's first answer part at the counters stage), rest = b − toTen.
  const toTen = 10 - ones;
  expect(l).toMatchObject({ a, b, toTen, rest: b - toTen, nextTen: a + toTen, tens: Math.floor(a / 10) });

  // Before: a's ones on the frame, b in its own place, not split. Both fives first, all ones.
  expect(count(l.before.frame, 'one')).toBe(ones);
  expect(count(l.before.frame, 'empty')).toBe(toTen);
  expect(count(l.before.place, 'one')).toBe(b);
  expect(fivesFirst(l.before.frame)).toBe(true);
  expect(fivesFirst(l.before.place)).toBe(true);

  // After: the frame full, all of it the ten (beside more ones); the rest left in the place, fives first.
  expect(count(l.after.frame, 'ten')).toBe(10);
  expect(count(l.after.place, 'one')).toBe(l.rest);
  expect(l.rest).toBeGreaterThan(0);
  expect(fivesFirst(l.after.place)).toBe(true);
  expect(l.before.frame.flat().every((c) => c === 'one' || c === 'empty')).toBe(true);

  // Counts conserved.
  expect(l.tens * 10 + count(l.before.frame, 'one') + count(l.before.place, 'one')).toBe(a + b);
  expect(l.tens * 10 + count(l.after.frame, 'ten') + count(l.after.place, 'one')).toBe(a + b);

  // The group: toTen counters of b, each from a box that empties to a box that fills, each box once.
  expect(l.group).toHaveLength(toTen);
  expect(new Set(l.group.map((m) => at(m.from))).size).toBe(toTen);
  expect(new Set(l.group.map((m) => at(m.to))).size).toBe(toTen);
  for (const m of l.group) {
    expect(cellAt(l.before.place, m.from)).toBe('one');
    expect(cellAt(l.after.place, m.from)).toBe('empty');
    expect(cellAt(l.before.frame, m.to)).toBe('empty');
  }
  // The last counters of b move, so the rest stays exactly where it was.
  expect(l.group.map((m) => index(m.from))).toEqual(Array.from({ length: toTen }, (_, i) => l.rest + i));
  for (let i = 0; i < l.rest; i++) expect(l.before.place.flat()[i]).toBe('one');
  return l;
}

/** Squared distance, in boxes, between where a counter starts and ends, with the place laid over the frame. */
const cost = (pairs: readonly (readonly [Box, Box])[]) =>
  pairs.reduce((s, [p, q]) => s + (p.row - q.row) ** 2 + (p.col - q.col) ** 2, 0);

function permutations<T>(xs: readonly T[]): T[][] {
  if (xs.length <= 1) return [[...xs]];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}

/** The closest two moving counters come, in boxes, when all move in straight lines over the same time. */
function closest(l: MakeTenLayout): number {
  let min = Infinity;
  for (let i = 0; i < l.group.length; i++) {
    for (let j = i + 1; j < l.group.length; j++) {
      const [p, q] = [l.group[i]!, l.group[j]!];
      const u = [p.from.row - q.from.row, p.from.col - q.from.col];
      const v = [p.to.row - q.to.row, p.to.col - q.to.col];
      for (let k = 0; k <= 100; k++) {
        const t = k / 100;
        min = Math.min(min, Math.hypot((1 - t) * u[0]! + t * v[0]!, (1 - t) * u[1]! + t * v[1]!));
      }
    }
  }
  return min;
}

describe('make-ten layout', () => {
  it('8 + 6: 8 on the frame and 6 beside it; 2 move as one group and fill the frame; 4 stay', () => {
    const l = layoutMakeTen(8, 6);
    expect(scene(l, 'before')).toBe('ooooo/ooo.. | ooooo/o....');
    expect(scene(l, 'after')).toBe('TTTTT/TTTTT | oooo./.....');
    expect(l).toMatchObject({ a: 8, b: 6, toTen: 2, rest: 4, nextTen: 10, tens: 0 });
    // The last of the top row and the one below: each goes to the frame box nearest its place in the group.
    expect(moves(l)).toBe('04>14 10>13');
  });

  it('when the group fits the empty boxes exactly, it moves without changing shape', () => {
    expect(moves(layoutMakeTen(8, 3))).toBe('01>13 02>14');
    expect(moves(layoutMakeTen(6, 9))).toBe('10>11 11>12 12>13 13>14');
    expect(moves(layoutMakeTen(7, 5))).toBe('02>12 03>13 04>14');
    expect(moves(layoutMakeTen(9, 2))).toBe('01>14');
  });

  it('when it cannot, the group keeps as close to its shape as the boxes allow', () => {
    // 5 + 6: the top row's last four drop a row, and the one below steps to the start of the bottom row.
    expect(moves(layoutMakeTen(5, 6))).toBe('01>11 02>12 03>13 04>14 10>10');
    // 2 + 9: the bottom row moves as it is; the top row shifts along one box, its last counter dropping a row.
    expect(scene(layoutMakeTen(2, 9), 'before')).toBe('oo.../..... | ooooo/oooo.');
    expect(moves(layoutMakeTen(2, 9))).toBe('01>02 02>03 03>04 04>14 10>10 11>11 12>12 13>13');
  });

  it('every add fact', () => {
    expect(addFacts).toHaveLength(36);
    for (const f of addFacts) checkLayout(f.a, f.b);
  });

  it('every add-across fact, the edges included, on the working frame of the tens and ones picture', () => {
    // The edges: the smallest a (21 + 9 only makes 30, so 22 + 9), the smallest b, the largest sum.
    for (const [a, b] of [
      [22, 9],
      [29, 2],
      [87, 7],
      [89, 9],
    ] as const) {
      expect(acrossFacts.some((f) => f.a === a && f.b === b)).toBe(true);
    }
    expect(Math.max(...acrossFacts.map((f) => f.a + f.b))).toBe(98);
    for (const f of acrossFacts) {
      const l = checkLayout(f.a, f.b);
      // The working frame is the same thing as the frame: the make-ten picture is the tens and ones picture with b beside it.
      const before = layoutTensAndOnes(f.a);
      expect(l.tens).toBe(before.tens);
      expect(l.before.frame).toEqual(before.working);
      // The group moves exactly as it does for the ones alone (87 + 7 as 7 + 7).
      expect(l.group).toEqual(layoutMakeTen(f.a % 10, f.b).group);
      // Once made, the ten becomes one more small ten beside an empty working frame, and the rest stays.
      const made = layoutTensAndOnes(l.nextTen);
      expect(made.tens).toBe(l.tens + 1);
      expect(made.ones).toBe(0);
      expect(made.total + l.rest).toBe(f.a + f.b);
    }
  });

  it('87 + 7: eight small tens, 7 on the working frame and 7 beside it; 3 move; 90 and 4', () => {
    const l = layoutMakeTen(87, 7);
    expect(scene(l, 'before')).toBe('ooooo/oo... | ooooo/oo...');
    expect(scene(l, 'after')).toBe('TTTTT/TTTTT | oooo./.....');
    expect(l).toMatchObject({ tens: 8, toTen: 3, rest: 4, nextTen: 90 });
    expect(moves(l)).toBe('04>14 10>12 11>13');
  });

  it('the group is the counters that best keep their shape: no other pairing moves them less', () => {
    for (const f of addFacts) {
      const l = layoutMakeTen(f.a, f.b);
      const chosen = cost(l.group.map((m) => [m.from, m.to] as const));
      if (l.group.length > 8) throw new Error('too many to check');
      for (const to of permutations(l.group.map((m) => m.to))) {
        expect(chosen).toBeLessThanOrEqual(cost(l.group.map((m, i) => [m.from, to[i]!] as const)));
      }
    }
  });

  it('moving together in straight lines, no two counters pass closer than 1/√2 of a box, and a whole box when a ≥ 5', () => {
    for (const f of addFacts) {
      const l = layoutMakeTen(f.a, f.b);
      expect(closest(l)).toBeGreaterThanOrEqual(Math.SQRT1_2 - 1e-9);
      if (f.a >= 5) expect(closest(l)).toBeGreaterThanOrEqual(1 - 1e-9);
    }
  });

  it('refuses what is not adding a single digit across a ten', () => {
    expect(() => layoutMakeTen(8, 2)).toThrow(RangeError); // makes 10 exactly: nothing beside the ten
    expect(() => layoutMakeTen(21, 9)).toThrow(RangeError); // makes 30 exactly
    expect(() => layoutMakeTen(4, 5)).toThrow(RangeError);
    expect(() => layoutMakeTen(8, 10)).toThrow(RangeError);
    expect(() => layoutMakeTen(8, 1)).toThrow(RangeError);
    expect(() => layoutMakeTen(1, 9)).toThrow(RangeError);
    expect(() => layoutMakeTen(10, 5)).toThrow(RangeError);
    expect(() => layoutMakeTen(14, 7)).toThrow(RangeError); // a teen: not a picture this game draws
    expect(() => layoutMakeTen(40, 5)).toThrow(RangeError);
    expect(() => layoutMakeTen(91, 9)).toThrow(RangeError); // past 100
    expect(() => layoutMakeTen(8.5, 6)).toThrow(RangeError);
  });
});

describe('make-ten layout, the other way (rules R72): the first number broken to fill the second number\'s ten', () => {
  const otherFacts = factsForSkill('g1-add-across-10-other-way') as readonly Extract<Fact, { kind: 'add' }>[];

  it('9 + 6: 6 on the frame, 9 in its place; 4 of the 9 move as one group and fill the frame; 5 stay', () => {
    const l = layoutMakeTen(9, 6, 'first');
    // The frame holds the number whose ten is filled (6); the place the number broken (9).
    expect(scene(l, 'before')).toBe('ooooo/o.... | ooooo/oooo.');
    expect(scene(l, 'after')).toBe('TTTTT/TTTTT | ooooo/.....');
    expect(l).toMatchObject({ a: 9, b: 6, split: 'first', toTen: 4, rest: 5, nextTen: 10, tens: 0 });
    // The 9's bottom row of four slides as it is into the 6's four empty boxes: the 9 as 5 and 4.
    expect(moves(l)).toBe('10>11 11>12 12>13 13>14');
    // The first way is marked as such.
    expect(layoutMakeTen(8, 6).split).toBe('second');
  });

  it('every fact of the other way: a + b moves exactly as b + a does the first way, with the roles of the two numbers swapped', () => {
    expect(otherFacts).toHaveLength(26);
    for (const f of otherFacts) {
      const l = layoutMakeTen(f.a, f.b, 'first');
      const mirror = checkLayout(f.b, f.a);
      expect(l).toEqual({ ...mirror, a: f.a, b: f.b, split: 'first' });
      expect(l.toTen).toBe(10 - f.b);
      expect(l.rest).toBe(f.a - (10 - f.b));
      expect(count(l.before.frame, 'one')).toBe(f.b);
      expect(count(l.before.place, 'one')).toBe(f.a);
      expect(closest(l)).toBeGreaterThanOrEqual(Math.SQRT1_2 - 1e-9);
    }
  });

  it('only within 20: never within 100, never a sum that does not cross the ten', () => {
    expect(() => layoutMakeTen(87, 7, 'first')).toThrow(RangeError);
    expect(() => layoutMakeTen(7, 87, 'first')).toThrow(RangeError);
    expect(() => layoutMakeTen(4, 5, 'first')).toThrow(RangeError);
    expect(() => layoutMakeTen(2, 8, 'first')).toThrow(RangeError);
    expect(() => layoutMakeTen(9, 1, 'first')).toThrow(RangeError);
  });
});
