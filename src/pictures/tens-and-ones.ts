/**
 * The tens and ones picture (owner decision), as a pure layout: no DOM, no
 * theme, no game. A renderer draws it.
 *
 * Each full ten is a small filled ten frame, in a row; the ones sit on one
 * normal-size ten frame, the working frame, with its empty boxes in view. 65 is
 * six small tens and a working frame holding 5. A multiple of ten is that many
 * small tens and an empty working frame (70, and 100 as the end of "99 needs
 * 1"). The working frame is an ordinary ten frame: Make-ten mover's frame is the
 * same thing (see make-ten.ts), so every move happens on it exactly as 8 + 6 does.
 *
 * Colour: a small ten is always a full ten beside more counters (the picture
 * holds at least 21), so it is always the tens colour (Interpretation 8). The
 * ones on the working frame are ones.
 */
import type { Cell } from './layout';

/** A ten frame: two rows of five boxes, top row first, left to right. */
export type FrameRows = readonly (readonly Cell[])[];

const ROW = 5;
const ROWS = 2;

/**
 * A ten frame holding `count` counters of one kind, fives first, then `more`
 * boxes marked to fill (outlined for "how many more", filled when they are),
 * then empty boxes.
 */
export function tenFrameRows(count: number, cell: 'one' | 'ten' = 'one', more = 0): FrameRows {
  if (!Number.isInteger(count) || !Number.isInteger(more) || count < 0 || more < 0 || count + more > ROW * ROWS) {
    throw new RangeError(`cannot lay out ${count} and ${more} more on a ten frame`);
  }
  return Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: ROW }, (_, c): Cell => {
      const i = r * ROW + c;
      return i < count ? cell : i < count + more ? 'more' : 'empty';
    }),
  );
}

export interface TensAndOnesLayout {
  readonly total: number;
  /** Small filled ten frames, in a row before the working frame; always the tens colour. */
  readonly tens: number;
  /** total − 10 × tens: the ones on the working frame. */
  readonly ones: number;
  /** Boxes after the ones marked to fill: the "how many more" to the next ten. */
  readonly more: number;
  /** The working frame: the ones fives first, then the `more` boxes (outlined, or filled with ones), then empty boxes. */
  readonly working: FrameRows;
}

/** The smallest and largest totals the picture shows. 21 to 99 are asked; 30 to 100 are where "how many more" ends. */
const TENS_AND_ONES_MIN = 21;
const TENS_AND_ONES_MAX = 100;

/**
 * `total` as tens and ones, with `more` boxes after the ones marked to fill.
 * `filled`: those boxes hold counters (ones), as when the child has said how
 * many more make the next ten and the working frame is shown full.
 */
export function layoutTensAndOnes(total: number, more = 0, filled = false): TensAndOnesLayout {
  if (
    !Number.isInteger(total) ||
    !Number.isInteger(more) ||
    total < TENS_AND_ONES_MIN ||
    more < 0 ||
    total + more > TENS_AND_ONES_MAX ||
    (total % 10) + more > 10
  ) {
    throw new RangeError(`cannot lay out ${total} and ${more} more as tens and ones`);
  }
  const ones = total % 10;
  return { total, tens: (total - ones) / 10, ones, more, working: filled ? tenFrameRows(ones + more, 'one') : tenFrameRows(ones, 'one', more) };
}
