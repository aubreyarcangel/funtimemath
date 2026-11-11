/**
 * The three subtracting-across-10 pictures (14 − 6), as pure layouts: no DOM,
 * no theme, no game, no clock. A renderer draws the scenes and moves each
 * group between them. How it teaches: docs/teaching/make-ten-mover.md,
 * "Subtracting across 10"; how the app shows it: docs/app.md, Interpretation 37.
 *
 * The whole sits on two ten frames: a full ten on the first, the ones on the
 * second, fives first. Taken counters go to their own place (a ten frame's
 * shape, drawn as a place, like Bond builder's part), which the renderer
 * (take-across-ten-render.ts) draws above the first frame.
 *
 * - take to ten: the ones leave the second frame as one group, then the rest
 *   of the take (6 − 4 = 2) leaves the ten as one group. The taken sit together
 *   in the place, fives first, the ones' group first: 4 and then 2. The ten's
 *   rest (the difference) is under a cover over the whole first frame.
 * - take from ten: all of the take leaves the ten as one group. The ten's rest
 *   (10 − 6 = 4) is under a cover over the whole first frame; the ones stay in
 *   view. The difference is what is covered and the ones together.
 * - missing part (6 + ? = 14): nothing moves. The take stays in view as the
 *   first counters of the first frame; the boxes after it and the whole second
 *   frame are covered, and what is under them is the missing part.
 *
 * Covers go on at the tap, as Bond builder's does (Interpretation 22): every
 * scene after `before` carries them, and a group leaving the first frame comes
 * out from under its cover, drawn in front of it. A cover is data: its frame,
 * its boxes, and how many counters are under it. The renderer must not emit
 * `count` (or anything under a cover) while the cover is on.
 *
 * Which counters move: the first ones of their frame, each to the box of the
 * same row and column in the place, as in Bond builder's split. Every group
 * is therefore a pure slide: its shape never changes, and no two of its
 * counters come closer than a whole box (tested). What stays on a frame is
 * under a cover, so it is laid out again fives first there, and is fives first
 * when the cover lifts for the model. The ones' group is all of the second
 * frame; the ten's group in take to ten is boxes `ones` to `take − 1` of the
 * ten, which are exactly the place boxes it fills after the ones' group, so it
 * slides too.
 *
 * Measured here (tested, boxes 1 apart) for a place in line to the left of the
 * first frame, the second frame in line to its right, any gap; the renderer's
 * place above the first frame is measured again in take-across-ten-render.test.ts.
 * In line, no moving counter passes closer than a whole box to any counter in
 * view, and the ten's group lands a whole box from the ones' group. Put the
 * place anywhere else and that must be measured again: with the place to the right of the
 * second frame, take from ten's group slides straight through the ones in
 * view, and take to ten's second group through the first.
 *
 * Colour (Interpretation 8): a full first frame is the ten only while there
 * are ones beside it on the second frame (the whole before the tap, and the
 * missing part's picture, so the take in view there stays in the tens
 * colour it had); everything else is ones, the taken included. A group
 * leaving the ten therefore leaves as ones: the renderer draws the moving
 * counters in the ones colour from the tap.
 */
import type { SubtractMethod } from '../engine';
import type { Box, Move } from './make-ten';
import { tenFrameRows, type FrameRows } from './tens-and-ones';

/** The first ten frame (the ten) or the second (the ones). */
export type TakeFrame = 'first' | 'second';

/** A plain cover over boxes of one frame, and how many counters are under it. */
export interface Cover {
  readonly frame: TakeFrame;
  /** The boxes it covers, top row first. All ten for a whole frame. */
  readonly boxes: readonly Box[];
  /** Counters under it. Layout data only: never drawn while the cover is on. */
  readonly count: number;
}

/** One state of the picture. Cells under a cover are what the model shows when it lifts. */
export interface TakeScene {
  readonly first: FrameRows;
  readonly second: FrameRows;
  /** The taken counters' own place, beside the frames. */
  readonly taken: FrameRows;
  readonly covers: readonly Cover[];
}

/** Counters that leave one frame together, for the place: `from` a frame box, `to` a place box. */
export interface TakeGroup {
  readonly from: TakeFrame;
  readonly moves: readonly Move[];
  /** The picture once this group has landed. */
  readonly after: TakeScene;
}

export interface TakeAcrossTenLayout {
  readonly method: SubtractMethod;
  readonly total: number;
  readonly take: number;
  /** total − take: the answer at the counters stage, whatever the method. */
  readonly difference: number;
  /** total − 10: the ones on the second frame. */
  readonly ones: number;
  /** The whole, shown and named before the tap. Nothing covered. */
  readonly before: TakeScene;
  /** The groups, in the order they move (none for the missing part). */
  readonly groups: readonly TakeGroup[];
  /** The picture while the child is asked: the last group's `after`, or the whole with its covers. */
  readonly asked: TakeScene;
}

const ROW = 5;
const boxAt = (i: number): Box => ({ row: Math.floor(i / ROW), col: i % ROW });
const boxes = (from: number, to: number): Box[] => Array.from({ length: to - from }, (_, i) => boxAt(from + i));
const WHOLE = boxes(0, 10);
const METHODS: readonly SubtractMethod[] = ['take-to-ten', 'take-from-ten', 'missing-part'];

/** The two frames holding `first` and `second` counters, fives first, the first a ten only beside more ones. */
function frames(first: number, second: number): Pick<TakeScene, 'first' | 'second'> {
  return { first: tenFrameRows(first, first === 10 && second > 0 ? 'ten' : 'one'), second: tenFrameRows(second) };
}
const slide = (from: number, to: number): Move[] => boxes(from, to).map((b) => ({ from: b, to: b }));

/**
 * total − take across 10: total 11 to 18, take 2 to 9, the difference under 10
 * (so the take is more than the ones), by one of the three methods.
 */
export function layoutTakeAcrossTen(total: number, take: number, method: SubtractMethod): TakeAcrossTenLayout {
  const ones = total - 10;
  if (
    !Number.isInteger(total) ||
    !Number.isInteger(take) ||
    total < 11 ||
    total > 18 ||
    take < 2 ||
    take > 9 ||
    take <= ones ||
    !METHODS.includes(method)
  ) {
    throw new RangeError(`cannot lay out ${total} − ${take} across 10 by ${String(method)}`);
  }
  const difference = total - take;
  const before: TakeScene = { ...frames(10, ones), taken: tenFrameRows(0), covers: [] };
  const coverFirst = (count: number): Cover => ({ frame: 'first', boxes: WHOLE, count });

  let groups: TakeGroup[];
  let asked: TakeScene;
  switch (method) {
    case 'take-to-ten': {
      const fromTen = take - ones;
      const onesGone: TakeScene = { ...frames(10, 0), taken: tenFrameRows(ones), covers: [coverFirst(10)] };
      const tenGone: TakeScene = { ...frames(10 - fromTen, 0), taken: tenFrameRows(take), covers: [coverFirst(difference)] };
      groups = [
        { from: 'second', moves: slide(0, ones), after: onesGone },
        { from: 'first', moves: slide(ones, take), after: tenGone },
      ];
      asked = tenGone;
      break;
    }
    case 'take-from-ten': {
      const after: TakeScene = { ...frames(10 - take, ones), taken: tenFrameRows(take), covers: [coverFirst(10 - take)] };
      groups = [{ from: 'first', moves: slide(0, take), after }];
      asked = after;
      break;
    }
    case 'missing-part':
      groups = [];
      asked = {
        ...before,
        covers: [
          { frame: 'first', boxes: boxes(take, 10), count: 10 - take },
          { frame: 'second', boxes: WHOLE, count: ones },
        ],
      };
      break;
  }
  return { method, total, take, difference, ones, before, groups, asked };
}
