/**
 * Steady scale (throwaway prototype, issue 122): the fixed question lists, whether two sides are the same,
 * and what the beam does. Pure: no DOM.
 *
 * A question stores only its numbers: each side is one or two parts. A blank part (`null`) is the number the
 * child gives (make, numerals and equations steps), or, at the make counters step, the child's whole pan,
 * which starts with `start` counters. Whether two sides are the same is always worked out from the numbers.
 */

export type Action = 'make' | 'judge';
export type Step = 'counters' | 'numerals' | 'equations';
export type Range = 5 | 10 | 20;

export const ACTIONS: readonly Action[] = ['make', 'judge'];
export const STEPS: readonly Step[] = ['counters', 'numerals', 'equations'];
export const RANGES: readonly Range[] = [5, 10, 20];

/** A part is a number, or `null` for the blank. */
export type Part = number | null;
/** One side of the scale: one or two parts. */
export type Side = readonly [Part] | readonly [Part, Part];
/** Which side: 0 is the first (written first, its pan first), 1 the second. */
export type SideIndex = 0 | 1;

export interface Question {
  readonly sides: readonly [Side, Side];
  /** Make at the counters step only: how many counters the child's pan (the side `[null]`) starts with. */
  readonly start?: number;
}

/** What the beam shows once it is let go: flat, or down on the side with more. */
export type Tilt = 'flat' | 'first' | 'second';

const q = (first: Side, second: Side, start?: number): Question => (start === undefined ? { sides: [first, second] } : { sides: [first, second], start });
const N = null;

type Lists = Readonly<Record<Action, Readonly<Record<Step, Readonly<Record<Range, readonly Question[]>>>>>>;

/** The 18 fixed lists, six questions each. Kindergarten (5 and 10) and grade 1 (20); addition only. */
export const LISTS: Lists = {
  judge: {
    counters: {
      5: [q([3], [3]), q([4], [3]), q([2, 2], [5]), q([2, 3], [5]), q([1, 3], [4]), q([5], [2, 1])],
      10: [q([7], [4, 3]), q([6, 2], [9]), q([8], [3, 3]), q([5, 4], [9]), q([2, 6], [5, 3]), q([10], [6, 3])],
      20: [q([8, 6], [14]), q([15], [9, 5]), q([12], [6, 4]), q([7, 7], [10, 4]), q([9, 8], [17]), q([11], [5, 7])],
    },
    numerals: {
      5: [q([5], [2, 2]), q([4], [1, 3]), q([2, 3], [4, 1]), q([3, 1], [2, 3]), q([2], [1, 2]), q([1, 2], [3])],
      10: [q([4, 4], [7]), q([9], [6, 3]), q([3, 5], [6, 2]), q([7, 1], [10]), q([2, 5], [8]), q([6], [1, 5])],
      20: [q([9, 6], [16]), q([13], [10, 3]), q([8, 5], [10, 3]), q([18], [9, 8]), q([6, 6], [14]), q([20], [10, 10])],
    },
    equations: {
      // 4 = 4; 5 = 2 + 3; 2 + 2 = 4 + 1 (the trap); 1 + 3 = 2 + 2; 3 + 1 = 2 + 3; 2 + 1 = 4.
      5: [q([4], [4]), q([5], [2, 3]), q([2, 2], [4, 1]), q([1, 3], [2, 2]), q([3, 1], [2, 3]), q([2, 1], [4])],
      // 8 = 8; 6 + 2 = 8 + 1 (the trap); 9 = 5 + 4; 3 + 4 = 5 + 2; 4 + 5 = 6 + 2; 7 + 3 = 9.
      10: [q([8], [8]), q([6, 2], [8, 1]), q([9], [5, 4]), q([3, 4], [5, 2]), q([4, 5], [6, 2]), q([7, 3], [9])],
      // 16 = 16; 8 + 6 = 10 + 4; 8 + 6 = 10 + 5 (near miss); 9 + 5 = 14 + 1 (the trap); 14 = 10 + 4; 7 + 6 = 12.
      20: [q([16], [16]), q([8, 6], [10, 4]), q([8, 6], [10, 5]), q([9, 5], [14, 1]), q([14], [10, 4]), q([7, 6], [12])],
    },
  },
  make: {
    counters: {
      5: [q([N], [4], 2), q([3], [N], 5), q([N], [1, 2], 4), q([2, 3], [N], 1), q([2], [N], 4), q([N], [5], 3)],
      10: [q([N], [7], 3), q([2, 4], [N], 9), q([N], [5], 8), q([6, 3], [N], 4), q([4], [N], 10), q([N], [5, 5], 6)],
      20: [q([N], [8, 6], 9), q([15], [N], 18), q([N], [7, 5], 17), q([9, 4], [N], 10), q([16], [N], 12), q([N], [11], 20)],
    },
    numerals: {
      5: [q([4], [1, N]), q([N, 2], [5]), q([N], [2, 2]), q([3], [N, 1]), q([1, N], [5]), q([2, 3], [N])],
      10: [q([9], [4, N]), q([N, 3], [10]), q([N], [6, 2]), q([7], [N, 5]), q([2, N], [8]), q([4, 5], [N])],
      20: [q([14], [10, N]), q([N, 5], [13]), q([N], [9, 6]), q([17], [N, 8]), q([4, N], [11]), q([10, 8], [N])],
    },
    equations: {
      // 4 = 1 + ▢; 2 + ▢ = 4; 1 + 3 = 2 + ▢; ▢ + 2 = 1 + 4; 3 + 2 = ▢; ▢ = 2 + 2.
      5: [q([4], [1, N]), q([2, N], [4]), q([1, 3], [2, N]), q([N, 2], [1, 4]), q([3, 2], [N]), q([N], [2, 2])],
      // 7 = 4 + ▢; ▢ + 2 = 4 + 3; 3 + 4 = 5 + ▢; 4 + 3 = ▢; ▢ = 6 + 3; 5 + ▢ = 2 + 6.
      10: [q([7], [4, N]), q([N, 2], [4, 3]), q([3, 4], [5, N]), q([4, 3], [N]), q([N], [6, 3]), q([5, N], [2, 6])],
      // 9 + 5 = 10 + ▢; 16 = 10 + ▢; ▢ + 6 = 10 + 4; 8 + 7 = ▢; ▢ = 9 + 3; 7 + ▢ = 10 + 3.
      20: [q([9, 5], [10, N]), q([16], [10, N]), q([N, 6], [10, 4]), q([8, 7], [N]), q([N], [9, 3]), q([7, N], [10, 3])],
    },
  },
};

export function listFor(action: Action, step: Step, range: Range): readonly Question[] {
  return LISTS[action][step][range];
}

/** The number keys: 0 to 10 for ranges 5 and 10, 0 to 20 for range 20. */
export function numberKeys(range: Range): readonly number[] {
  return Array.from({ length: (range === 20 ? 20 : 10) + 1 }, (_, i) => i);
}

/** The side that holds the blank, or null when there is none (a judge question). */
export function blankSide(question: Question): SideIndex | null {
  if (question.sides[0].includes(null)) return 0;
  if (question.sides[1].includes(null)) return 1;
  return null;
}

/** A side's parts with the blank filled by `fill` (a part stays null while there is nothing to fill it). */
export function filled(side: Side, fill: number | null): readonly Part[] {
  return side.map((p) => (p === null ? fill : p));
}

/** A side's total with the blank filled by `fill`; null while the blank is empty. */
export function total(side: Side, fill: number | null = null): number | null {
  let sum = 0;
  for (const p of filled(side, fill)) {
    if (p === null) return null;
    sum += p;
  }
  return sum;
}

/** Both totals, the blank filled by `fill`. */
export function totals(question: Question, fill: number | null): readonly [number | null, number | null] {
  return [total(question.sides[0], fill), total(question.sides[1], fill)];
}

/** Which way the beam goes for two totals: it goes down on the side with more, and stays flat when they are the same. */
export function tilt(first: number, second: number): Tilt {
  if (first === second) return 'flat';
  return first > second ? 'first' : 'second';
}

/** Whether the two sides are the same, with the blank filled by `fill`. False while the blank is empty. */
export function isSame(question: Question, fill: number | null = null): boolean {
  const [a, b] = totals(question, fill);
  return a !== null && b !== null && a === b;
}

/** The numbers among `keys` that make the two sides the same. */
export function solutions(question: Question, keys: readonly number[]): readonly number[] {
  return keys.filter((k) => isSame(question, k));
}

/** Make at the counters step: whether the child's pan starts with fewer counters (add) or more (take). */
export function startKind(question: Question): 'add' | 'take' | null {
  const side = blankSide(question);
  if (question.start === undefined || side === null) return null;
  const target = total(question.sides[side === 0 ? 1 : 0]);
  if (target === null) return null;
  return question.start < target ? 'add' : question.start > target ? 'take' : null;
}

/** The beam's fixed angle once let go, in degrees: the same whatever the difference. */
export const TILT_DEGREES = 9;
