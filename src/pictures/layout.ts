/**
 * Where counters sit in a five frame, ten frame or two ten frames. Pure: no DOM.
 *
 * Counters sit in structured rows of five, top row first, left to right. On
 * two ten frames the first frame fills first. A full frame of ten shown with
 * more ones beside it is a ten (drawn in the tens colour); every other counter
 * is a one. "More" cells are the empty cells that make the frame full.
 */

/** The pictures this module draws. (The engine's `tens-and-ones` picture has its own layout and renderer: tens-and-ones.ts.) */
export type PictureKind = 'five-frame' | 'ten-frame' | 'two-ten-frames';

export type Cell = 'one' | 'ten' | 'more' | 'empty';

export interface FrameLayout {
  readonly kind: PictureKind;
  readonly count: number;
  readonly more: number;
  /** Frames, each a list of rows, each a list of cells. */
  readonly frames: readonly (readonly (readonly Cell[])[])[];
}

const SHAPE: Readonly<Record<PictureKind, { frames: number; rows: number }>> = {
  'five-frame': { frames: 1, rows: 1 },
  'ten-frame': { frames: 1, rows: 2 },
  'two-ten-frames': { frames: 2, rows: 2 },
};

const ROW = 5;

export function isPictureKind(kind: string): kind is PictureKind {
  return kind in SHAPE;
}

export function capacity(kind: PictureKind): number {
  return SHAPE[kind].frames * SHAPE[kind].rows * ROW;
}

export function layoutFrame(kind: PictureKind, count: number, more = 0): FrameLayout {
  const cap = capacity(kind);
  if (!Number.isInteger(count) || !Number.isInteger(more) || count < 0 || more < 0 || count + more > cap) {
    throw new RangeError(`cannot lay out ${count} and ${more} more on a ${kind}`);
  }
  const { frames, rows } = SHAPE[kind];
  const perFrame = rows * ROW;
  const hasTen = frames > 1 && count > perFrame;
  const out: Cell[][][] = [];
  for (let f = 0; f < frames; f++) {
    const frame: Cell[][] = [];
    for (let r = 0; r < rows; r++) {
      const row: Cell[] = [];
      for (let c = 0; c < ROW; c++) {
        const i = f * perFrame + r * ROW + c;
        if (i < count) row.push(hasTen && f === 0 ? 'ten' : 'one');
        else if (i < count + more) row.push('more');
        else row.push('empty');
      }
      frame.push(row);
    }
    out.push(frame);
  }
  return { kind, count, more, frames: out };
}
