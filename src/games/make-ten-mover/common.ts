/**
 * What every Make-ten mover question shares, whichever way its numbers are worked: the presentation's shape, its
 * pads, and the timing of a group's highlight and move. present.ts and places.ts (grade 2) build on it.
 */
import type { Stage } from '../../engine';
import type {
  FiveAndFiveLayout,
  FiveAndFiveState,
  MakeTenLayout,
  MakeTenState,
  PlacesLayout,
  PlacesState,
  ShiftBond,
  ShiftTaken,
  ShiftTenLayout,
  ShiftTenState,
  TakeAcrossTenLayout,
  TakeAcrossTenState,
  TakeWithin100Layout,
  TakeWithin100State,
  TensAndOnesLayout,
  TenPairLayout,
  TenPairState,
} from '../../pictures';
import type { PresentStep } from '../../session';
import type { Utterance } from '../../voice';
import type { Pad, Token, Work } from '../shared/view';

/**
 * How long a group takes to move: filling the ten before the total is asked, or
 * leaving a frame before a difference is asked. A display time, as Bond builder's split.
 */
export const GROUP_MOVE_MS = 600;

/**
 * How long the group about to move is shown highlighted, still, before it moves: its counters on gold tiles,
 * the group raised a little (rules R49, R131; owner decision, 2026-11-12, issue #48). A display time, the one
 * place it is set. With reduced motion it is held too, as a still picture (the move itself is not).
 *
 * It is also what keeps a double tap off the next pad after a group move: the pad guard holds back a second tap
 * on the same spot only for `PAD_GUARD_MS` (app/pad-guard.ts) after an answer, and with reduced motion the next
 * pad comes as soon as the hold ends. So the hold must stay longer than the guard's window (tested in
 * highlight.test.ts); shortening it below that would let a double tap answer the next part.
 */
export const HIGHLIGHT_HOLD_MS = 500;

/** Before every group move: the highlight, held still, then the move. */
export const HOLD_THEN_MOVE: readonly PresentStep[] = [
  { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true },
  { kind: 'wait', ms: GROUP_MOVE_MS },
];

/** A step of a group's highlight and move (`index` 0 first, after any tap): which group, and whether it is still held. */
export const moveStep = (index: number) => ({ group: Math.floor(index / 2), held: index % 2 === 0 });

/** The pictures Make-ten mover draws, each at one size throughout a question. */
export type Picture =
  /** a + b by making ten: the frame (the working frame within 100) and b's place beside it. */
  | { readonly kind: 'make-ten'; readonly layout: MakeTenLayout; readonly state: MakeTenState }
  /** a + b by five and five: both on ten frames; nothing moves, the two top rows are the ten. */
  | { readonly kind: 'five-and-five'; readonly layout: FiveAndFiveLayout; readonly state: FiveAndFiveState }
  /** A number as tens and ones (the next ten); hidden, only the empty working frame. */
  | { readonly kind: 'tens-and-ones'; readonly layout: TensAndOnesLayout; readonly counters: 'shown' | 'hidden' }
  /** total − take across 10 on two ten frames and the taken counters' place. `tap`: the whole, to be tapped to start. */
  | { readonly kind: 'take-across-ten'; readonly layout: TakeAcrossTenLayout; readonly state: TakeAcrossTenState; readonly tap: boolean }
  /** Shifting a ten: a number as tens and ones, then with its last ten crossed out and moved beside the ones. */
  | { readonly kind: 'shift-ten'; readonly layout: ShiftTenLayout; readonly state: ShiftTenState; readonly counters: 'shown' | 'hidden'; readonly taken?: ShiftTaken; readonly tap?: boolean }
  /** a − b across a ten within 100 on the tens and ones picture and the taken counters' place. `tap`: the whole, to be tapped to start. */
  | { readonly kind: 'take-within-100'; readonly layout: TakeWithin100Layout; readonly state: TakeWithin100State; readonly tap: boolean }
  /** Three numbers on three ten frames; the two that make ten come together on one of them (grade 2). */
  | { readonly kind: 'ten-pair'; readonly layout: TenPairLayout; readonly state: TenPairState }
  /** Two or three two-digit numbers, one to a row, their tens and their ones then put together (grade 2). */
  | { readonly kind: 'places'; readonly layout: PlacesLayout; readonly state: PlacesState };

/** A total above 20 is tapped as tens and ones (owner decision); every other answer on a number pad. */
export const TENS_ONES = 'tens-ones';
/** Which two of three numbers make ten: a key for each pair (grade 2). */
export interface PairPad {
  readonly pairs: readonly (readonly [number, number])[];
}
export type AnswerPad = Pad | typeof TENS_ONES | PairPad;
export const isPairPad = (p: AnswerPad): p is PairPad => typeof p === 'object' && 'pairs' in p;

export interface Presentation {
  readonly picture: Picture | null;
  /** The equation: 8 + 6 = ☐ (numerals), 8 + ☐ = 14 (missing), 65 → 70 or 65 + ☐ = 70, 14 − 6 = ☐ or 6 + ☐ = 14. */
  readonly numerals: readonly Token[] | null;
  /**
   * Adding by making ten: the work, written beside the equation (or, with no
   * equation, in its place above the picture): the bond of the number broken
   * apart and the two steps (rules R56 to R58). Shown with the model after a
   * helped wrong first try on the total or the missing number, and with the
   * answer; never while the question is first asked, and never with the number
   * asked for written in it. (Subtracting draws its work inside its picture.)
   */
  readonly work: Work | null;
  /**
   * On a written adding question (the numerals and missing stages), in every state of it: the work,
   * as it is with the answer, kept hidden in its place beside the equation, so the panel is the same
   * size before and after the work joins it and the equation never moves.
   */
  readonly workPlace: Work | null;
  /** Said on entering this state; the repeat button says it again. */
  readonly prompt: Utterance | null;
  readonly pad: AnswerPad | null;
  /**
   * The largest pad this question answers on, from the question alone: its place
   * is kept at this size all question long, so nothing above it moves. The tens
   * and ones pad takes the 0 to 20 pad's place exactly, so it keeps that one.
   */
  readonly room: Pad | null;
  /** Whether the question is written in numerals (the numerals and missing stages), in every state of it. */
  readonly written: boolean;
  /** The question's stage, in every state of it (null with no question): the stage element is marked with it. */
  readonly stage: Stage | null;
  /** On a written question, in every state of it: the model's picture, empty, its place kept until the model is shown. */
  readonly modelPlace: Picture | null;
  /** Shifting a ten, the numerals stage: the bond, in the equation's place (owner decision, 2026-11-12). */
  readonly shiftBond: ShiftBond | null;
  /** The maths restated by a celebration: the equation, or (adding by making ten) the work. */
  readonly celebration: readonly Token[] | Work | null;
}

export const SMALL_PAD: Pad = { min: 0, max: 10 };
export const TEEN_PAD: Pad = { min: 0, max: 20 };
/** The tens pad, 10 to 90: a bond's tens part (shifting a ten), as the tens and ones pad's tens row. */
export const TENS_PAD: Pad = { min: 10, max: 90, step: 10 };

export const EMPTY: Presentation = { picture: null, numerals: null, work: null, workPlace: null, prompt: null, pad: null, room: null, written: false, stage: null, modelPlace: null, shiftBond: null, celebration: null };
