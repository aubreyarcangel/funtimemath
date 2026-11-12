/**
 * Subtracting a single digit across a ten within 100 (25 − 6), by taking to the
 * ten first (rules R81), as a pure layout: no DOM, no theme, no game, no clock.
 * How it teaches: docs/teaching/make-ten-mover.md, "Subtracting within 100".
 *
 * It is the tens and ones picture (tens-and-ones.ts): 25 is two small tens in a
 * row and 5 ones on the working frame, and the taken counters' own place (a ten
 * frame's shape, drawn as a place) stands where 87 + 7's second number stands,
 * to the right of the working frame. Every move happens on the working frame,
 * as every move within 100 does (glossary, "Working frame"). Three groups move,
 * one after another, each as one:
 *
 * 1. the ones (5) leave the working frame for the place: 25 − 5 is 20;
 * 2. the last small ten comes down onto the empty working frame, as ten ones:
 *    the reverse of adding's "the working frame becomes one more small ten";
 * 3. the cover goes on the working frame and the rest of the take (1) comes out
 *    from under it to the place, after the ones: 20 − 1 is 19, under the cover.
 *
 * The child is asked with one small ten in view, the working frame covered (9
 * under it) and the 6 taken in the place, 5 and 1, fives first.
 *
 * Which counters move (groups 1 and 3): the first ones of the working frame,
 * each to the place box of the same row and column, as in the within-20
 * picture (take-across-ten.ts): every group is a pure slide, and group 3's
 * boxes (ones to take − 1) are exactly the place boxes it fills after group 1.
 * What stays on the working frame is laid out again fives first, under the
 * cover, so it is fives first when the cover lifts.
 *
 * Colour (the glossary, "Tens colour / ones colour"): small tens are always tens. The ten
 * that comes down lands beside no ones (they have gone), so it lands as ones,
 * as the next ten's filled working frame does ("65 and 5 make 70"), and it
 * leaves the row as ones, as a group leaving the ten does within 20.
 *
 * The cover is data: the renderer must not draw what is under it while it is on.
 */
import type { Move } from './make-ten';
import { tenFrameRows, type FrameRows } from './tens-and-ones';

/** One state of the picture. */
export interface TakeWithin100Scene {
  /** Small tens in the row. */
  readonly tens: number;
  /** The working frame. While `covered`, layout data only: never drawn. */
  readonly working: FrameRows;
  /** The taken counters' place. */
  readonly taken: FrameRows;
  /** Whether the cover is on the working frame. */
  readonly covered: boolean;
}

export type TakeWithin100Group =
  /** Counters leaving the working frame for the place, each `from` a working box `to` a place box. */
  | { readonly kind: 'slide'; readonly moves: readonly Move[]; readonly after: TakeWithin100Scene }
  /** The last small ten (number `index`, from 0) coming down onto the empty working frame. */
  | { readonly kind: 'ten'; readonly index: number; readonly after: TakeWithin100Scene };

export interface TakeWithin100Layout {
  readonly a: number;
  readonly b: number;
  /** a's tens: small tens before anything moves. */
  readonly tens: number;
  /** a's ones: the first piece taken, to reach the ten (R77). */
  readonly ones: number;
  /** b − ones: the rest of the take, from the ten. */
  readonly second: number;
  /** a − ones: the ten reached. */
  readonly ten: number;
  /** a − b. */
  readonly difference: number;
  readonly before: TakeWithin100Scene;
  /** In order: the ones, the ten coming down, the rest of the take. */
  readonly groups: readonly [TakeWithin100Group, TakeWithin100Group, TakeWithin100Group];
  /** As the child is asked: the last group's `after`. */
  readonly asked: TakeWithin100Scene;
}

const ROW = 5;
const slide = (from: number, to: number): Move[] =>
  Array.from({ length: to - from }, (_, i) => {
    const box = { row: Math.floor((from + i) / ROW), col: (from + i) % ROW };
    return { from: box, to: box };
  });

/** Whether a − b is a question of this picture: 21 to 98, not a multiple of ten, b from 2 to 9, more than a's ones. */
export function isTakeWithin100(a: number, b: number): boolean {
  return Number.isInteger(a) && Number.isInteger(b) && a >= 21 && a <= 99 && a % 10 !== 0 && b >= 2 && b <= 9 && b > a % 10;
}

export function layoutTakeWithin100(a: number, b: number): TakeWithin100Layout {
  if (!isTakeWithin100(a, b)) throw new RangeError(`cannot lay out ${a} − ${b} across a ten within 100`);
  const ones = a % 10;
  const tens = (a - ones) / 10;
  const second = b - ones;
  const before: TakeWithin100Scene = { tens, working: tenFrameRows(ones), taken: tenFrameRows(0), covered: false };
  const onesGone: TakeWithin100Scene = { tens, working: tenFrameRows(0), taken: tenFrameRows(ones), covered: false };
  const tenDown: TakeWithin100Scene = { tens: tens - 1, working: tenFrameRows(10), taken: tenFrameRows(ones), covered: false };
  const asked: TakeWithin100Scene = { tens: tens - 1, working: tenFrameRows(10 - second), taken: tenFrameRows(b), covered: true };
  return {
    a,
    b,
    tens,
    ones,
    second,
    ten: a - ones,
    difference: a - b,
    before,
    groups: [
      { kind: 'slide', moves: slide(0, ones), after: onesGone },
      { kind: 'ten', index: tens - 1, after: tenDown },
      { kind: 'slide', moves: slide(ones, b), after: asked },
    ],
    asked,
  };
}
