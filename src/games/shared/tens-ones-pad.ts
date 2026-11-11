/**
 * The tens and ones pad for a two-digit total above 20 (owner decision): a tens
 * row (10, 20 … 90) and a ones row (0 … 9). This is its pure picking rule; the
 * DOM is tens-ones-pad-view.ts.
 *
 * - Both rows are always complete; the pad never narrows to hint at the answer.
 * - The child picks one key in each row, in either order. Until both rows have
 *   a pick, another key in the same row changes that row's pick.
 * - The pick that completes the pair is the answer, tens + ones, given exactly
 *   once. There is no "done" key and no "undo" key; taps after the answer do
 *   nothing. A new question (or a fix) starts again from NO_PICK.
 *
 * Answers are never timed: nothing here knows the clock.
 */

export type PadRow = 'tens' | 'ones';

export const TENS_KEYS: readonly number[] = [10, 20, 30, 40, 50, 60, 70, 80, 90];
export const ONES_KEYS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export interface TensOnesPick {
  readonly tens: number | null;
  readonly ones: number | null;
  /** Both rows were picked and the answer given; nothing changes until a fresh pick. */
  readonly answered: boolean;
}

export const NO_PICK: TensOnesPick = { tens: null, ones: null, answered: false };

export interface PickOutcome {
  readonly pick: TensOnesPick;
  /** tens + ones on the tap that completes the pair; otherwise null. */
  readonly answer: number | null;
}

/** One tap on a key. */
export function pickKey(pick: TensOnesPick, row: PadRow, value: number): PickOutcome {
  const keys = row === 'tens' ? TENS_KEYS : ONES_KEYS;
  if (!keys.includes(value)) throw new RangeError(`${value} is not a key on the ${row} row`);
  if (pick.answered) return { pick, answer: null };
  const next = { ...pick, [row]: value };
  if (next.tens === null || next.ones === null) return { pick: next, answer: null };
  return { pick: { ...next, answered: true }, answer: next.tens + next.ones };
}

/** The answer given, once both rows are picked; otherwise null. */
export function pickTotal(pick: TensOnesPick): number | null {
  return pick.answered && pick.tens !== null && pick.ones !== null ? pick.tens + pick.ones : null;
}
