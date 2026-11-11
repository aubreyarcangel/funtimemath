/**
 * The make-ten picture (8 + 6), as a pure layout: no DOM, no theme, no game,
 * no clock. A renderer draws it, and moves the group between the two states.
 *
 * The first number's ones sit on a ten frame, its empty boxes in view; the
 * second number sits beside it in its own place (a ten frame's shape, drawn
 * as a place), fives first and not split. Within 100 (87 + 7) the frame is the
 * working frame of the tens and ones picture, with the small tens before it,
 * so the picture is that one with b beside it: one picture, not two.
 *
 * - before: a's ones in the frame, b in its place.
 * - after: the frame full (the ten made), and the rest (b − toTen) in the place.
 * - group: the toTen counters of b that move, as one group, each with the frame
 *   box it fills.
 *
 * Which counters move: the last ones of b (the end of its fives-first run), so
 * the rest is already fives first where it stands and nothing but the group
 * moves. Bond builder's split moves the first counters instead
 * (Interpretation 22), but there the rest is re-laid out under a cover; here the
 * rest stays in view, and re-laying it out would be a second movement after
 * the one the child predicted.
 *
 * Which box each counter fills: the pairing that moves the group least (the
 * smallest sum of squared distances, the place laid over the frame). That is
 * the pairing whose counters' moves are most alike, so the group keeps its
 * shape as far as the empty boxes allow: when the boxes are the group's own
 * shape (8 + 3, 7 + 5, 6 + 9 …) every counter moves the same way and the group
 * slides unchanged. It does not depend on where the renderer puts the place,
 * and nor does how close two counters come while they move together in
 * straight lines over the same time: never closer than a whole box when a's
 * ones are 5 or more, and never closer than 1/√2 of a box at all (tested). Ties
 * go to the earlier frame box for the earlier counter.
 *
 * The other way (rules R72; `split: 'first'`, 9 + 6): the first number is
 * broken and a part of it fills the second number's ten. Then the frame holds
 * the second number (6) and the place the first (9), and everything above holds
 * with the two numbers' roles swapped: the picture of 9 + 6 the other way is
 * the picture of 6 + 9 the first way, its numbers named as asked. Only within
 * 20 (the issue builds no other way within 100).
 *
 * Colour (Interpretation 8): every counter is a one, except the full frame
 * after the move, which is a ten beside more ones (`'ten'` cells); there are
 * always more ones beside it, since the facts cross the ten. Small tens are
 * always tens.
 */
import { tenFrameRows, type FrameRows } from './tens-and-ones';

// Make-ten mover's two pictures are exported together; the barrel takes both from here.
export { layoutTensAndOnes, tenFrameRows, type FrameRows, type TensAndOnesLayout } from './tens-and-ones';

/** A box in a ten frame or a place: row 0 on top, column 0 on the left. */
export interface Box {
  readonly row: number;
  readonly col: number;
}

/** One counter of the group: its box in the place, and the frame box it fills. */
export interface Move {
  readonly from: Box;
  readonly to: Box;
}

/** One state of the picture. The small tens, if any, are the same in both. */
export interface MakeTenScene {
  /** The ten frame (the working frame within 100): a's ones, or b the other way. */
  readonly frame: FrameRows;
  /** The own place of the number broken, beside the frame: b, or a the other way. */
  readonly place: FrameRows;
}

export interface MakeTenLayout {
  readonly a: number;
  readonly b: number;
  /**
   * Which number is broken: the second (b fills a's ten), or, the other way (rules R72), the
   * first (a fills b's ten). The frame holds the other number; the place holds this one.
   */
  readonly split: 'first' | 'second';
  /** How many of the number broken fill the ten: 10 − a's ones (the other way, 10 − b). */
  readonly toTen: number;
  /** What stays in the place of the number broken. Always at least 1. */
  readonly rest: number;
  /** The ten the frame makes: a + toTen (10 for 8 + 6, 90 for 87 + 7). */
  readonly nextTen: number;
  /** Small full tens before the frame, unchanged by the move: 0 for 8 + 6, 8 for 87 + 7. */
  readonly tens: number;
  readonly before: MakeTenScene;
  readonly after: MakeTenScene;
  /** The group that moves, in the fives-first order of the number broken. */
  readonly group: readonly Move[];
}

const ROW = 5;
const boxAt = (i: number): Box => ({ row: Math.floor(i / ROW), col: i % ROW });
const distance2 = (p: Box, q: Box) => (p.row - q.row) ** 2 + (p.col - q.col) ** 2;

/** Pairs each counter with a box so the total squared distance is least; ties go to the earlier box. */
function pair(from: readonly Box[], to: readonly Box[]): Move[] {
  // least[i][used]: the least cost of pairing from[i..] with the boxes not in `used`.
  const memo = new Map<number, number>();
  const least = (i: number, used: number): number => {
    if (i === from.length) return 0;
    const key = i * 1024 + used;
    let best = memo.get(key);
    if (best === undefined) {
      best = Infinity;
      for (let j = 0; j < to.length; j++) {
        if (used & (1 << j)) continue;
        best = Math.min(best, distance2(from[i]!, to[j]!) + least(i + 1, used | (1 << j)));
      }
      memo.set(key, best);
    }
    return best;
  };
  const out: Move[] = [];
  let used = 0;
  for (let i = 0; i < from.length; i++) {
    const j = to.findIndex((box, j) => !(used & (1 << j)) && distance2(from[i]!, box) + least(i + 1, used | (1 << j)) === least(i, used));
    out.push({ from: from[i]!, to: to[j]! });
    used |= 1 << j;
  }
  return out;
}

/**
 * a + b by making ten. a is 2 to 9 (a ten frame) or 21 to 89, not a multiple
 * of 10 (tens and ones); b is 2 to 9; a's ones and b make more than 10, and
 * the sum is under 100. `split: 'first'`, the other way: a and b both 2 to 9,
 * and a is broken to fill b's ten.
 */
export function layoutMakeTen(a: number, b: number, split: 'first' | 'second' = 'second'): MakeTenLayout {
  if (split === 'first') {
    if (!(a >= 2 && a <= 9 && b >= 2 && b <= 9)) throw new RangeError(`cannot lay out ${a} + ${b} as making ten the other way`);
    // The same picture as b + a the first way, with the numbers named as asked.
    return { ...layoutMakeTen(b, a), a, b, split };
  }
  const ones = a % 10;
  const inRange = (a >= 2 && a <= 9) || (a >= 21 && a <= 89 && ones !== 0);
  if (!Number.isInteger(a) || !Number.isInteger(b) || !inRange || b < 2 || b > 9 || ones + b <= 10 || a + b >= 100) {
    throw new RangeError(`cannot lay out ${a} + ${b} as making ten`);
  }
  const toTen = 10 - ones;
  const rest = b - toTen;
  const from = Array.from({ length: toTen }, (_, i) => boxAt(rest + i));
  const to = Array.from({ length: toTen }, (_, i) => boxAt(ones + i));
  return {
    a,
    b,
    split,
    toTen,
    rest,
    nextTen: a + toTen,
    tens: (a - ones) / 10,
    before: { frame: tenFrameRows(ones), place: tenFrameRows(b) },
    after: { frame: tenFrameRows(10, 'ten'), place: tenFrameRows(rest) },
    group: pair(from, to),
  };
}
