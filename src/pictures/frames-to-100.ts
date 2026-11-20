/**
 * Ten ten frames, for seeing quantities to 100 at a glance (owner decision,
 * 2026-11-11, issue #13), as a pure layout: no DOM, no theme, no game. A
 * renderer draws it (frames-to-100-render.ts).
 *
 * Ten full-size ten frames, in two rows of five frames: the top row of frames
 * fills first, left to right, then the bottom row, and each frame fills as
 * every ten frame does, top row first, fives first (rules R38 to R40). The
 * empty frames stay in view, so 100 is "all of them full". 37 is three full
 * frames, 7 on the fourth, six empty frames; 84 is the top row full, three
 * more full frames, 4 on the ninth.
 *
 * Colour (R45, R46): a full ten beside more counters is the tens colour, one
 * colour for the whole frame; the part-filled frame holds ones. A single full
 * frame on its own is ones, as everywhere else (CONTEXT.md, "Tens colour").
 *
 * That the frames sit in two rows of five is our judgement: his material says
 * he shows ten frames and reads a full top row at a glance, but no screen of
 * his shows how they are arranged (docs/teaching/flash-frame.md).
 */
import { tenFrameRows, type FrameRows } from './tens-and-ones';

export interface FramesTo100Layout {
  readonly kind: 'frames-to-100';
  readonly count: number;
  /** Ten frames, in filling order. */
  readonly frames: readonly FrameRows[];
  /** Which frames sit in each row of frames, top row first. */
  readonly frameRows: readonly (readonly number[])[];
}

const FRAMES = 10;
const PER_ROW = 5;
const TEN = 10;

export function layoutFramesTo100(count: number): FramesTo100Layout {
  if (!Number.isInteger(count) || count < 0 || count > FRAMES * TEN) throw new RangeError(`cannot lay out ${count} on ten ten frames`);
  const withTens = count > TEN;
  const frames = Array.from({ length: FRAMES }, (_, f) => {
    const inFrame = Math.max(0, Math.min(TEN, count - f * TEN));
    return tenFrameRows(inFrame, withTens && inFrame === TEN ? 'ten' : 'one');
  });
  const frameRows = Array.from({ length: FRAMES / PER_ROW }, (_, r) => Array.from({ length: PER_ROW }, (_, c) => r * PER_ROW + c));
  return { kind: 'frames-to-100', count, frames, frameRows };
}
