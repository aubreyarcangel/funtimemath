/**
 * What Make-ten mover shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers. See docs/teaching/make-ten-mover.md.
 *
 * All its skills are built.
 *
 * - Adding across 10 (`g1-add-across-10`), 8 + 6: 8 on a ten frame and 6
 *   beside it in its own place. At the counters stage the child first says how
 *   many of the 6 fill the ten (2); then those 2 move as one group and fill the
 *   frame, the full ten turns the tens colour, and only then is the total asked
 *   ("What's a 10 and a 4 called?").
 * - Adding across 10 the other way (`g1-add-across-10-other-way`, rules R72),
 *   9 + 6: the same, with the two numbers' parts swapped. 9 in its own place
 *   and 6 on the ten frame; "What goes with 6 to make 10?"; 4 of the 9 move and
 *   fill the 6's ten; "What's a 10 and a 5 called?". The missing stage asks the
 *   number broken: ☐ + 6 = 15.
 * - Adding across 10 with five and five (`g1-add-across-10-five-and-five`,
 *   rules R73), 9 + 6: both numbers on ten frames and nothing moves. "The top
 *   rows make 10. How many are in the bottom rows?" (5); the two top rows turn
 *   the tens colour; "What's a 10 and a 5 called?". The work is two bonds (9 as
 *   5 and 4, 6 as 5 and 1) beside three steps (5 + 5 = 10, 4 + 1 = 5,
 *   10 + 5 = 15). The missing stage asks the second number: 9 + ☐ = 15.
 * - Adding across the next ten (`g1-add-across-next-ten`), 87 + 7: the same,
 *   on the working frame of the tens and ones picture, with eight small tens
 *   above it. 3 move, the working frame becomes one more small ten, and "What's
 *   90 plus 4?" is answered on the tens and ones pad (totals above 20).
 * - The next ten (`g1-next-ten`), 65: six small tens and 5 on the working
 *   frame. "How many more make 70?", one answer on the 0 to 10 pad, as Flash
 *   frame asks how many more make 10.
 * - Shifting a ten (`g1-shift-a-ten`), 43: four small tens and 3 on the
 *   working frame. "Here are 43. What are the two parts?" (40, on the tens
 *   pad), "One part is 40. What's the other part?" (3, on 0 to 10); then the
 *   last ten is crossed out and moves, as one group, to beside the ones, and
 *   "Shift a ten. What are the two parts now?" (30, on the tens pad), "One part
 *   is 30. What's the other part?" (13, on 0 to 20) (issue #49). The numerals
 *   stage shows the bond, written over in place (owner decision, 2026-11-12);
 *   the missing stage only the numerals.
 *
 * - Subtracting across 10 (`g1-subtract-across-10`), 14 − 6, three ways (take
 *   to ten, take from ten, missing part): predict, then check, in Bond
 *   builder's way. 14 on two ten frames, "Here are 14.", an untimed tap; the
 *   covers go on at the tap and each group the method takes leaves as one, in
 *   turn (take to ten: the 4 ones, then 2 from the ten; take from ten: 6 from
 *   the ten; missing part: nothing moves). Only then is the one question asked,
 *   and the cover lifts after the answer.
 * - Subtracting within 100 (`g1-subtract-within-100`, rules R81), 25 − 6, by
 *   taking to the ten only: two small tens and 5 on the working frame, "Here
 *   are 25.", an untimed tap, then three moves, each as one: the 5 ones to the
 *   taken counters' place, the last small ten down to the working frame, and,
 *   with the cover now on the working frame, the 1 out from under it. Then
 *   "25 take away 6. How many are left?", one answer on the tens and ones pad
 *   (the number taken, at the missing stage, on 0 to 10). The celebration says
 *   the two steps, then the fact.
 *
 * The adding moves are a step between the two parts (`partSteps`) and the
 * subtracting moves are presentation steps (`presentSteps`), before the
 * question, so nothing moves while a question is asked.
 *
 * It reads only the runner's phase, the part the question has reached and the
 * question (`QuestionSpec`), never the plan step's meta, so a delayed check
 * looks and sounds exactly like practice until the child answers (tested).
 */
import { OTHER_WAY_MOST_MOVED, getSkill, shiftParts, type Fact, type QuestionSpec, type Stage } from '../../engine';
import {
  BOND_BLANK,
  BOND_UNKNOWN,
  bondNum,
  isTakeWithin100,
  layoutFiveAndFive,
  layoutMakeTen,
  layoutTakeWithin100,
  layoutTakeAcrossTen,
  layoutShiftTen,
  layoutTensAndOnes,
  type FiveAndFiveLayout,
  type FiveAndFiveState,
  type MakeTenLayout,
  type ShiftBond,
  type ShiftTenLayout,
  type ShiftTenState,
  type MakeTenState,
  type TakeAcrossTenLayout,
  type TakeAcrossTenState,
  type TakeWithin100Layout,
  type TakeWithin100State,
  type TensAndOnesLayout,
  type Bond,
  type MathItem,
  type PictureWork,
} from '../../pictures';
import { currentPresentStep, type PartSteps, type PresentStep, type PresentSteps, type RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import { box, eq, labelled, minus, num, padSize, plus, type Pad, type Token, type Work } from '../shared/view';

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
const HOLD_THEN_MOVE: readonly PresentStep[] = [
  { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true },
  { kind: 'wait', ms: GROUP_MOVE_MS },
];

/** A step of a group's highlight and move (`index` 0 first, after any tap): which group, and whether it is still held. */
const moveStep = (index: number) => ({ group: Math.floor(index / 2), held: index % 2 === 0 });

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
  | { readonly kind: 'shift-ten'; readonly layout: ShiftTenLayout; readonly state: ShiftTenState; readonly counters: 'shown' | 'hidden' }
  /** a − b across a ten within 100 on the tens and ones picture and the taken counters' place. `tap`: the whole, to be tapped to start. */
  | { readonly kind: 'take-within-100'; readonly layout: TakeWithin100Layout; readonly state: TakeWithin100State; readonly tap: boolean };

/** A total above 20 is tapped as tens and ones (owner decision); every other answer on a number pad. */
export const TENS_ONES = 'tens-ones';
export type AnswerPad = Pad | typeof TENS_ONES;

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

type AddFact = Extract<Fact, { kind: 'add' } | { kind: 'add-across' }>;
type NextTenFact = Extract<Fact, { kind: 'next-ten' }>;
type SubtractFact = Extract<Fact, { kind: 'subtract' }>;
type ShiftFact = Extract<Fact, { kind: 'shift-ten' }>;
type SubtractAcrossFact = Extract<Fact, { kind: 'subtract-across' }>;
type MoverFact = AddFact | NextTenFact | SubtractFact | SubtractAcrossFact | ShiftFact;

/**
 * The fact kind each skill asks, and the range of its first number (the total, when subtracting). The engine's
 * facts keep to these; they are kept here because the pictures draw more than a skill asks (the make-ten
 * picture lays out a + b within 20 and within 100 alike, the shift picture any number to 99), so a fact
 * outside its skill is still refused.
 */
const BUILT: Readonly<Record<string, { kind: Fact['kind']; from: number; to: number }>> = {
  'g1-add-across-10': { kind: 'add', from: 2, to: 9 },
  'g1-add-across-10-other-way': { kind: 'add', from: 2, to: 9 },
  'g1-add-across-10-five-and-five': { kind: 'add', from: 6, to: 9 },
  'g1-subtract-across-10': { kind: 'subtract', from: 11, to: 18 },
  'g1-subtract-from-ten': { kind: 'subtract', from: 11, to: 18 },
  'g1-subtract-missing-part': { kind: 'subtract', from: 11, to: 18 },
  'g1-add-across-next-ten': { kind: 'add-across', from: 21, to: 89 },
  'g1-next-ten': { kind: 'next-ten', from: 21, to: 99 },
  'g1-shift-a-ten': { kind: 'shift-ten', from: 21, to: 49 },
  'g1-subtract-within-100': { kind: 'subtract-across', from: 21, to: 98 },
};

/** The one method each subtracting skill asks. */
const METHOD_OF: Readonly<Record<string, SubtractFact['method']>> = {
  'g1-subtract-across-10': 'take-to-ten',
  'g1-subtract-from-ten': 'take-from-ten',
  'g1-subtract-missing-part': 'missing-part',
};

/**
 * Which number is broken: the second (b fills a's ten), or, adding across 10 the other way, the
 * first (a fills b's ten), or, five and five, both at 5 (nothing moves). One way per skill.
 */
type Way = 'first' | 'second' | 'fives';
const splitOf = (f: AddFact): Way => (f.kind === 'add' && f.split !== undefined ? f.split : 'second');
const SPLIT_OF: Readonly<Record<string, Way>> = { 'g1-add-across-10-other-way': 'first', 'g1-add-across-10-five-and-five': 'fives' };
/** The make-ten layout of a way that moves a part (the first two ways). */
const moveWay = (f: AddFact): 'first' | 'second' => (splitOf(f) === 'first' ? 'first' : 'second');

/** The next ten after n: 70 for 65. */
const nextTenOf = (n: number) => Math.ceil(n / 10) * 10;

/**
 * What the game says is the answer to each part after a second miss ("It's 2."). Worked out by the picture's
 * layout: the part of the number broken that fills the ten, the bottom rows, the difference. Worked out here:
 * the boxes to the next ten (its layout only range-checks them), each shifted bond's parts (`shiftValues`), a
 * sum, and the number asked at the missing stage. Which number a part asks is where the game puts its box. It is the only place the game
 * names an answer; the presenters say it, and `canPresent` refuses a question whose answer key (the engine's
 * `expected`, which the runner marks taps against) is not this, part by part (issue #69). Throws if a picture
 * cannot lay the fact out.
 */
function answersSaid(q: QuestionSpec, f: MoverFact): number[] {
  const missing = q.stage === 'missing';
  if (f.kind === 'next-ten') return [layoutTensAndOnes(f.n, nextTenOf(f.n) - f.n).more];
  if (f.kind === 'shift-ten') {
    const values = shiftValues(layoutShiftTen(f.n).total);
    return shiftParts(f.n).map((p) => values[p.step][p.role]);
  }
  // Every picture is laid out at every stage, so a fact it cannot draw throws here (and is refused) whatever is asked.
  if (f.kind === 'subtract') {
    const { difference } = layoutTakeAcrossTen(f.total, f.take, f.method);
    return [missing ? f.take : difference];
  }
  if (f.kind === 'subtract-across') {
    const { difference } = layoutTakeWithin100(f.a, f.b);
    return [missing ? f.b : difference];
  }
  const sum = f.a + f.b;
  if (splitOf(f) === 'fives') {
    const { left } = layoutFiveAndFive(f.a, f.b);
    return q.stage === 'counters' ? [left, sum] : missing ? [f.b] : [sum];
  }
  const way = moveWay(f);
  const { toTen } = layoutMakeTen(f.a, f.b, way);
  return q.stage === 'counters' ? [toTen, sum] : missing ? [way === 'first' ? f.a : f.b] : [sum];
}

/** Shifting a ten: each step's bond, its tens part and its ones part (43: 40 and 3, then 30 and 13). */
function shiftValues(n: number) {
  const ones = n % 10;
  const tens = n - ones;
  return [
    { tens, ones },
    { tens: tens - 10, ones: ones + 10 },
  ] as const;
}

/**
 * The stage a question is shown as: a frame with counters (counters), the frame empty (blank), or no frame
 * and an equation (numerals, missing); null if it is none of these. A question is presented only when this
 * is its stage, so the stage the game reads (`q.stage`) always agrees with what the page draws.
 */
function shownAs(q: QuestionSpec): Stage | null {
  if (q.frame !== null) return q.equation !== 'none' ? null : q.showCounters ? 'counters' : 'blank';
  if (q.showCounters) return null;
  return q.equation === 'numerals' ? 'numerals' : q.equation === 'missing-part' ? 'missing' : null;
}

/**
 * Whether Make-ten mover can present this question: its skill's fact, laid out by the game's pictures, at a
 * stage that does not flash (no Make-ten mover skill has a speed stage) and is shown as that stage, with the answer key the game says
 * (`answersSaid`). Anything else is a bug in the plan, the engine or the game, and is refused rather than
 * taught. The engine names the answer once (`expected`) and the game says it once (`answersSaid`), so a wrong rule on
 * either side is refused (issue #69, docs/adr/0011). src/games/answers.test.ts holds every game to the engine's answer parts.
 */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  const built = BUILT[q.skill];
  if (!built || f.kind !== built.kind || (f.kind !== 'add' && f.kind !== 'add-across' && f.kind !== 'next-ten' && f.kind !== 'subtract' && f.kind !== 'subtract-across' && f.kind !== 'shift-ten')) return false;
  // Each subtracting skill is one method (rules R76 to R79).
  if (f.kind === 'subtract' && METHOD_OF[q.skill] !== f.method) return false;
  // Each adding skill is one way (rules R72): the first way never asks the other's move, nor the other the first's.
  // A double is not the other way: there both ways are one move. Nor is a part of more than 5 (owner decision).
  if ((f.kind === 'add' || f.kind === 'add-across') && splitOf(f) !== (SPLIT_OF[q.skill] ?? 'second')) return false;
  if (f.kind === 'add' && f.split === 'first' && (f.a === f.b || 10 - f.b > OTHER_WAY_MOST_MOVED)) return false;
  const first = f.kind === 'next-ten' || f.kind === 'shift-ten' ? f.n : f.kind === 'subtract' ? f.total : f.a;
  // Subtracting within 100: only a take that crosses a ten, by taking to the ten (owner decisions, issue #12).
  if (f.kind === 'subtract-across' && !isTakeWithin100(f.a, f.b)) return false;
  if (first < built.from || first > built.to || first % 10 === 0) return false;
  // Nothing flashes in this game.
  if (q.stage === 'fast' || q.flashMs !== null) return false;
  if (shownAs(q) !== q.stage) return false;
  if (q.frame !== null && q.frame !== getSkill(q.skill).frame) return false;
  try {
    const said = answersSaid(q, f);
    return said.length === q.expected.length && said.every((v, i) => v === q.expected[i]);
  } catch {
    return false;
  }
}

function assertPlayable(q: QuestionSpec): asserts q is QuestionSpec & { readonly fact: MoverFact } {
  if (!canPresent(q)) throw new Error(`Make-ten mover cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

const SMALL_PAD: Pad = { min: 0, max: 10 };
const TEEN_PAD: Pad = { min: 0, max: 20 };
/** The tens pad, 10 to 90: a bond's tens part (shifting a ten), as the tens and ones pad's tens row. */
export const TENS_PAD: Pad = { min: 10, max: 90, step: 10 };

/**
 * The pad for an answer part: 0 to 10 for how many fill the ten, how many more
 * make the next ten and a missing number; 0 to 20 for a teen total; the tens
 * and ones pad for a total above 20.
 */
export function padFor(q: QuestionSpec, part: number): AnswerPad {
  const s = q.stage;
  const f = q.fact;
  if (f.kind === 'next-ten' || f.kind === 'subtract') return SMALL_PAD;
  // A tens part on the tens pad; the ones on 0 to 10, and after the shift, the ones with a ten (a teen) on 0 to 20.
  if (f.kind === 'shift-ten') {
    const p = shiftParts(f.n)[part]!;
    return p.role === 'tens' ? TENS_PAD : p.step === 0 ? SMALL_PAD : TEEN_PAD;
  }
  // Within 100 every difference is tapped as tens and ones, a teen too (21 − 6), so the pad never hints at the answer.
  if (f.kind === 'subtract-across') return s === 'missing' ? SMALL_PAD : TENS_ONES;
  const small = (s === 'counters' && part === 0) || s === 'missing';
  if (small) return SMALL_PAD;
  return f.kind === 'add-across' ? TENS_ONES : TEEN_PAD;
}

/** The place a pad takes: the tens and ones pad takes the 0 to 20 pad's exactly. */
const placeOf = (p: AnswerPad): Pad => (p === TENS_ONES ? TEEN_PAD : p);

/**
 * Make-ten mover's steps between parts, at the counters stage only: a group is highlighted, then moves, before
 * the second part is asked when adding by making ten (not five and five, where nothing moves), and before the
 * first part after the shift when shifting a ten.
 */
export const partSteps: PartSteps = (q, part) => {
  if (q.stage !== 'counters') return [];
  const f = q.fact;
  // Shifting a ten: the ten moves before the first part of the second step.
  if (f.kind === 'shift-ten') return part === shiftStepTwo(f.n) ? HOLD_THEN_MOVE : [];
  const adding = (f.kind === 'add' || f.kind === 'add-across') && splitOf(f) !== 'fives';
  return adding && part === 1 ? HOLD_THEN_MOVE : [];
};

/** Shifting a ten: the index of the first part asked after the shift. */
const shiftStepTwo = (n: number) => shiftParts(n).findIndex((p) => p.step === 1);

/**
 * Make-ten mover's steps before a question: when subtracting at the counters
 * stage, the untimed tap on the whole, then each group's highlight and move, in turn (take to
 * ten two, take from ten one, missing part none: the tap only puts the covers on).
 */
export const presentSteps: PresentSteps = (q) => {
  const f = q.fact;
  // Within 100: the tap, then the ones, the ten coming down and the rest of the take, each moving as one.
  if (f.kind === 'subtract-across' && q.stage === 'counters') return [{ kind: 'tap' }, ...layoutTakeWithin100(f.a, f.b).groups.flatMap(() => HOLD_THEN_MOVE)];
  if (f.kind !== 'subtract' || q.stage !== 'counters') return [];
  const moves = layoutTakeAcrossTen(f.total, f.take, f.method).groups.flatMap(() => HOLD_THEN_MOVE);
  return [{ kind: 'tap' }, ...moves];
};

const EMPTY: Presentation = { picture: null, numerals: null, work: null, workPlace: null, prompt: null, pad: null, room: null, written: false, stage: null, modelPlace: null, shiftBond: null, celebration: null };

/**
 * How many pieces of maths a presentation shows: the equation, and each bond and written step of
 * the work, on the card, beside the equation or in the picture. A celebration's hold grows with it.
 */
export function mathsShown(p: Presentation): number {
  const work = (w: { readonly steps: readonly unknown[]; readonly secondBond?: unknown }) => (w.secondBond ? 2 : 1) + w.steps.length;
  const c = p.celebration;
  const inPicture = p.picture?.kind === 'take-across-ten' && (p.picture.state.kind === 'uncovered' || p.picture.state.kind === 'covered') ? p.picture.state.work : undefined;
  const n = (c === null ? 0 : 'bond' in c ? work(c) : 1) + (p.numerals ? 1 : 0) + (p.shiftBond ? 1 : 0) + (p.work ? work(p.work) : 0) + (inPicture ? work(inPicture) : 0);
  return Math.max(1, n);
}

export function present(state: RunnerState): Presentation {
  const shown = presentPhase(state);
  const st = state.step;
  if (!st || st.type !== 'question' || state.phase.kind === 'playBreak' || state.phase.kind === 'finished') return shown;
  const q = st.question;
  assertPlayable(q);
  const written = q.frame === null;
  const room = q.expected.map((_, part) => placeOf(padFor(q, part))).reduce((a, b) => (padSize(b) > padSize(a) ? b : a));
  const f = q.fact;
  const modelPlace: Picture | null = !written
    ? null
    : f.kind === 'next-ten'
      ? { kind: 'tens-and-ones', layout: layoutTensAndOnes(f.n), counters: 'hidden' }
      : f.kind === 'shift-ten'
        ? { kind: 'shift-ten', layout: layoutShiftTen(f.n), state: { kind: 'before' }, counters: 'hidden' }
      : f.kind === 'subtract'
        ? { kind: 'take-across-ten', layout: layoutTakeAcrossTen(f.total, f.take, f.method), state: { kind: 'empty' }, tap: false }
        : f.kind === 'subtract-across'
          ? { kind: 'take-within-100', layout: layoutTakeWithin100(f.a, f.b), state: { kind: 'empty' }, tap: false }
          : splitOf(f) === 'fives'
            ? { kind: 'five-and-five', layout: layoutFiveAndFive(f.a, f.b), state: { kind: 'empty' } }
            : { kind: 'make-ten', layout: layoutMakeTen(f.a, f.b, moveWay(f)), state: { kind: 'empty' } };
  const adding = f.kind === 'add' || f.kind === 'add-across';
  const kept = adding ? (splitOf(f) === 'fives' ? fivesWork(q, f, null) : addWork(q, f, null)) : f.kind === 'subtract-across' ? takeWork(q, f, null) : null;
  return { ...shown, room, written, stage: q.stage, modelPlace, workPlace: written && shown.numerals !== null ? kept : null };
}

/**
 * The work of adding by making ten (R56 to R58): the number broken (b; the other way, a) as the part
 * that fills the ten and the rest, then the other number + toTen = the ten and the ten + rest = the
 * sum (8 + 6: 6 as 2 and 4, 8 + 2 = 10, 10 + 4 = 14; the other way, 9 + 6: 9 as 4 and 5, 6 + 4 = 10,
 * 10 + 5 = 15). `asked`: which number is being asked for, written as a box (or a question mark in the
 * bond). The bond's parts are labelled "part" (R55) at the missing stage, whose question says those
 * words; not in the celebration, which does not. "total" is labelled only on the equation beside it,
 * not on the bond too (owner decision).
 */
function addWork(q: QuestionSpec, f: AddFact, asked: 'sum' | 'broken' | null, celebrating = false): Work {
  const { a, b } = f;
  const way = moveWay(f);
  const { toTen, rest, nextTen } = layoutMakeTen(a, b, way);
  const [filled, broken] = way === 'first' ? [b, a] : [a, b];
  return {
    bond: { total: asked === 'broken' ? BOND_UNKNOWN : bondNum(broken), parts: [bondNum(toTen), bondNum(rest)], labels: !celebrating && q.stage === 'missing' ? 'parts' : 'none' },
    steps: [
      [num(filled), plus, num(toTen), eq, num(nextTen)],
      [num(nextTen), plus, num(rest), eq, asked === 'sum' ? box : num(a + b)],
    ],
  };
}

function presentPhase(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') return EMPTY;
  const q = st.question;
  assertPlayable(q);
  const f = q.fact;
  if (f.kind === 'shift-ten') return presentShift(state, q, f);
  if (f.kind === 'subtract-across') return presentSubtractAcross(state, q, f);
  if (f.kind === 'next-ten') return presentNextTen(state, q, f);
  if (f.kind === 'subtract') return presentSubtract(state, q, f);
  return splitOf(f) === 'fives' ? presentFives(state, q, f) : presentAdd(state, q, f);
}

/**
 * The work of five and five (R73; owner decision, 2026-11-11): two bonds, a's and b's, each broken at 5
 * (9 as 5 and 4, 6 as 5 and 1), beside three steps: 5 + 5 = 10, the bottom rows (4 + 1 = 5), then
 * 10 + 5 = 15. `asked`: the sum written as a box, or (the missing stage) b's bond a question mark. Both
 * bonds' parts are labelled "part" at the missing stage, as the first way's bond is; not in the celebration.
 */
function fivesWork(q: QuestionSpec, f: AddFact, asked: 'sum' | 'b' | null, celebrating = false): Work {
  const { a, b } = f;
  const left = a - 5 + (b - 5);
  const labels = !celebrating && q.stage === 'missing' ? 'parts' : 'none';
  return {
    bond: { total: bondNum(a), parts: [bondNum(5), bondNum(a - 5)], labels },
    secondBond: { total: asked === 'b' ? BOND_UNKNOWN : bondNum(b), parts: [bondNum(5), bondNum(b - 5)], labels },
    steps: [
      [num(5), plus, num(5), eq, num(10)],
      [num(a - 5), plus, num(b - 5), eq, num(left)],
      [num(10), plus, num(left), eq, asked === 'sum' ? box : num(a + b)],
    ],
  };
}

/**
 * Adding across 10 with five and five (9 + 6; R73): the same two parts at the counters stage as the
 * other ways, but nothing moves. The child first says how many are in the two bottom rows (4 and 1);
 * then the two top rows are seen as the ten (the tens colour) and the total is asked. Help says each
 * number broken at 5 and the two sums, over the ten and the work.
 */
function presentFives(state: RunnerState, q: QuestionSpec, f: AddFact): Presentation {
  const { a, b } = f;
  const layout = layoutFiveAndFive(a, b);
  const { left } = layout;
  const sum = a + b;
  const s = q.stage;
  /** The answer said for each part (`answersSaid`). */
  const said = answersSaid(q, f);
  const picture = (st: FiveAndFiveState): Picture => ({ kind: 'five-and-five', layout, state: st });
  const before = picture({ kind: 'before', bottom: false });
  const made = picture({ kind: 'made' });
  const numerals: Token[] | null =
    s === 'numerals' ? [num(a), plus, num(b), eq, box] : s === 'missing' ? [labelled(num(a), 'part'), plus, labelled(box, 'part'), eq, labelled(num(sum), 'total')] : null;
  const work = (asked: 'sum' | 'b' | null, celebrating = false): Work => fivesWork(q, f, asked, celebrating);
  /** What the question shows on answer part `part`, before any help: at the counters stage the ten is seen once the bottom rows are counted. */
  const asked = (part: number): Presentation => ({
    ...EMPTY,
    picture: s === 'counters' ? (part === 0 ? before : made) : s === 'blank' ? picture({ kind: 'empty' }) : null,
    numerals,
  });
  const askTotal = (): Utterance => (s === 'counters' ? [LINES.whatIsTenCalled(left)] : [LINES.whatsPlus(a, b)]);
  const ask = (part: number): Utterance => {
    if (s === 'counters') return part === 0 ? [LINES.hereAreTwo(a, b), LINES.topRowsMakeTen(), LINES.howManyBottomRows()] : askTotal();
    if (s === 'blank') return [LINES.pictureTwo(a, b), LINES.whatsPlus(a, b)];
    if (s === 'numerals') return [LINES.whatsPlus(a, b)];
    return LINES.bondAsk(sum, a);
  };
  /** Whether answer part `part` is how many are in the bottom rows (no work: the work would give it away). */
  const bottomRows = (part: number) => s === 'counters' && part === 0;
  /** The model a helped part shows: the bottom rows outlined, both numbers as they are (missing), or the ten seen. */
  const model = (part: number): Picture => (bottomRows(part) ? picture({ kind: 'before', bottom: true }) : s === 'missing' ? before : made);

  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
    case 'ready':
    case 'flash':
      // Nothing moves and nothing flashes.
      return asked(0);
    case 'answer': {
      const pad = padFor(q, phase.part);
      if (!phase.helped) return { ...asked(phase.part), prompt: ask(phase.part), pad };
      // A wrong total: each number broken at 5, and the two sums, said over the ten and the work. A wrong
      // missing number: only the question is said again (the breaks are not said, as "6 is 5 and 1" says the
      // answer), but the work is shown: the 9's bond, the second bond with a question mark on top and its parts
      // 5 and 1, and every step (4 + 1 = 5), as the other ways' work shows the parts of the number asked.
      const breaks: Utterance = s === 'missing' ? [] : [LINES.isAnd(a, 5, a - 5), LINES.isAnd(b, 5, b - 5), LINES.makes(5, 5, 10), LINES.makes(a - 5, b - 5, left)];
      const again: Utterance = bottomRows(phase.part)
        ? [LINES.lookAtBottomRows(), LINES.howManyBottomRows()]
        : [LINES.letsLookTogether(), ...breaks, ...(s === 'counters' || s === 'blank' ? askTotal() : ask(0))];
      return { ...asked(phase.part), picture: model(phase.part), work: bottomRows(phase.part) ? null : work(s === 'missing' ? 'b' : 'sum'), prompt: again, pad };
    }
    case 'showAnswer': {
      const prompt: Utterance = bottomRows(phase.part)
        ? [LINES.itIs(said[phase.part]!), LINES.makes(a - 5, b - 5, left)]
        : s === 'missing'
          ? [LINES.itIs(said[phase.part]!), LINES.makes(a, b, sum)]
          : [LINES.itIs(said[phase.part]!), LINES.tenIsCalled(left)];
      return { ...asked(phase.part), picture: model(phase.part), work: bottomRows(phase.part) ? null : work(null), prompt };
    }
    case 'celebrate':
      // The ten in view; the card shows the two bonds and three steps, said in order (R10, R58), then the fact.
      return {
        ...EMPTY,
        picture: made,
        prompt: [LINES.plusIs(5, 5, 10), LINES.plusIs(a - 5, b - 5, left), LINES.plusIs(10, left, sum, true), LINES.plusIs(a, b, sum)],
        celebration: work(null, true),
      };
    case 'moveOn': {
      // An unhelped miss reveals nothing.
      const part = state.progress.reached;
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...asked(part), picture: fixed ? model(part) : asked(part).picture, work: fixed && !bottomRows(part) ? work(null) : null, prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}

/**
 * Adding across 10 (8 + 6), the other way (9 + 6) and across the next ten (87 + 7): the same two
 * parts, the same move. `filled` is the number whose ten is filled, `broken` the number broken: a and
 * b, or (the other way) b and a.
 */
function presentAdd(state: RunnerState, q: QuestionSpec, f: AddFact): Presentation {
  const { a, b } = f;
  const way = moveWay(f);
  const layout = layoutMakeTen(a, b, way);
  const { toTen, rest, nextTen } = layout;
  const [filled, broken] = way === 'first' ? [b, a] : [a, b];
  const sum = a + b;
  const s = q.stage;
  /** The answer said for each part (`answersSaid`). */
  const said = answersSaid(q, f);
  const picture = (state: MakeTenState): Picture => ({ kind: 'make-ten', layout, state });
  const before = picture({ kind: 'before', more: false });
  const made = picture({ kind: 'made' });
  // A teen total is named as a 10 and some ones (R5); a total past 20 is said as a sum.
  const teen = nextTen === 10;

  const numerals: Token[] | null =
    s === 'numerals'
      ? [num(a), plus, num(b), eq, box]
      : s === 'missing'
        ? way === 'first'
          ? [labelled(box, 'part'), plus, labelled(num(b), 'part'), eq, labelled(num(sum), 'total')]
          : [labelled(num(a), 'part'), plus, labelled(box, 'part'), eq, labelled(num(sum), 'total')]
        : null;
  const work = (asked: 'sum' | 'broken' | null, celebrating = false): Work => addWork(q, f, asked, celebrating);
  /** What the question shows on answer part `part`, before any help. */
  const asked = (part: number): Presentation => ({
    ...EMPTY,
    picture: s === 'counters' ? (part === 0 ? before : made) : s === 'blank' ? picture({ kind: 'empty' }) : null,
    numerals,
  });
  const askTotal = (): Utterance => (s === 'counters' ? [teen ? LINES.whatIsTenCalled(rest) : LINES.whatsPlus(nextTen, rest)] : [LINES.whatsPlus(a, b)]);
  /** The question for answer part `part`, as first asked. */
  const ask = (part: number): Utterance => {
    if (s === 'counters') return part === 0 ? [LINES.hereAreTwo(a, b), LINES.goesWith(filled, nextTen)] : askTotal();
    if (s === 'blank') return [LINES.pictureTwo(a, b), LINES.whatsPlus(a, b)];
    if (s === 'numerals') return [LINES.whatsPlus(a, b)];
    return LINES.bondAsk(sum, filled);
  };
  /** The model a helped part shows: the empty boxes outlined, both numbers with neither broken, or the made ten and the rest. */
  const model = (part: number): Picture => (s === 'counters' && part === 0 ? picture({ kind: 'before', more: true }) : s === 'missing' ? before : made);
  /** Whether answer part `part` is how many fill the ten (no work: the work would give it away). */
  const fillsTen = (part: number) => s === 'counters' && part === 0;

  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
      // The only steps are between the parts at the counters stage, after the first part is answered: the group
      // that fills the ten is highlighted, then moves. Its size is that answer, so it is never highlighted sooner.
      return { ...asked(0), picture: picture(moveStep(phase.step).held ? { kind: 'highlighted', ms: GROUP_MOVE_MS } : { kind: 'moving', ms: GROUP_MOVE_MS }) };
    case 'ready':
    case 'flash':
      // Nothing flashes in this game.
      return asked(0);
    case 'answer': {
      const pad = padFor(q, phase.part);
      if (!phase.helped) return { ...asked(phase.part), prompt: ask(phase.part), pad };
      // A wrong total: his make-ten moves, said over the work (R9): "Break apart the 6 into 2 and 4.
      // 2 goes with 8. That makes a 10." A missing number keeps the question alone: the 6 is what is asked.
      const moves: Utterance = s === 'missing' ? [] : [LINES.breakApart(broken, toTen, rest), LINES.goesWithIt(toTen, filled), LINES.thatMakes(nextTen)];
      const again: Utterance = fillsTen(phase.part)
        ? [LINES.lookAtEmptyBoxes(), LINES.goesWith(filled, nextTen)]
        : [LINES.letsLookTogether(), ...moves, ...(s === 'counters' || s === 'blank' ? askTotal() : ask(0))];
      const helpWork = fillsTen(phase.part) ? null : work(s === 'missing' ? 'broken' : 'sum');
      return { ...asked(phase.part), picture: model(phase.part), work: helpWork, prompt: again, pad };
    }
    case 'showAnswer': {
      const prompt: Utterance = fillsTen(phase.part)
        ? [LINES.itIs(said[phase.part]!), LINES.makes(filled, toTen, nextTen)]
        : s === 'missing'
          ? [LINES.itIs(said[phase.part]!), LINES.makes(a, b, sum)]
          : [LINES.itIs(said[phase.part]!), teen ? LINES.tenIsCalled(rest) : LINES.makes(nextTen, rest, sum)];
      return { ...asked(phase.part), picture: model(phase.part), work: fillsTen(phase.part) ? null : work(null), prompt };
    }
    case 'celebrate':
      // The made ten in view; the card shows the work, and the two steps are said in order (R10, R58),
      // then the fact itself (owner decision, 2026-11-11): "8 plus 2 is 10. Then 10 plus 4 is 14. 8 plus 6 is 14."
      return {
        ...EMPTY,
        picture: made,
        prompt: [LINES.plusIs(filled, toTen, nextTen), LINES.plusIs(nextTen, rest, sum, true), LINES.plusIs(a, b, sum)],
        celebration: work(null, true),
      };
    case 'moveOn': {
      // An unhelped miss reveals nothing and moves nothing: the picture stays as it was asked.
      const part = state.progress.reached;
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...asked(part), picture: fixed ? model(part) : asked(part).picture, work: fixed && !fillsTen(part) ? work(null) : null, prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}

/** How many more make the next ten (65 → 70): one answer, asked as Flash frame asks how many more make 10. */
function presentNextTen(state: RunnerState, q: QuestionSpec, f: NextTenFact): Presentation {
  const { n } = f;
  const target = nextTenOf(n);
  const more = target - n;
  const s = q.stage;
  /** The answer said for each part (`answersSaid`). */
  const said = answersSaid(q, f);
  const tens = (layout: TensAndOnesLayout, counters: 'shown' | 'hidden' = 'shown'): Picture => ({ kind: 'tens-and-ones', layout, counters });
  /** As asked: 65 as tens and ones, or (blank) the empty working frame alone. */
  const own: Picture | null = s === 'counters' ? tens(layoutTensAndOnes(n)) : s === 'blank' ? tens(layoutTensAndOnes(n), 'hidden') : null;
  /** The model after a wrong first try: the boxes that make the next ten outlined, as Flash frame outlines "how many more". */
  const model = tens(layoutTensAndOnes(n, more));
  const numerals: Token[] | null = s === 'numerals' ? [num(n), { kind: 'to' }, num(target)] : s === 'missing' ? [num(n), plus, box, eq, num(target)] : null;
  const asked: Presentation = { ...EMPTY, picture: own, numerals };
  const ask: Utterance =
    s === 'counters'
      ? [LINES.hereAre(n), LINES.howManyMore(target)]
      : s === 'blank'
        ? [LINES.pictureNumber(n), LINES.howManyMore(target)]
        : s === 'numerals'
          ? LINES.numeralsSee(n, target)
          : LINES.missingSee(n, target);

  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
    case 'ready':
    case 'flash':
      // Nothing moves before it is asked and nothing flashes.
      return asked;
    case 'answer':
      if (!phase.helped) return { ...asked, prompt: ask, pad: SMALL_PAD };
      return { ...asked, picture: model, prompt: [LINES.lookAtEmptyBoxes(), LINES.howManyMore(target)], pad: SMALL_PAD };
    case 'showAnswer':
      return { ...asked, picture: model, prompt: [LINES.itIs(said[0]!), LINES.makes(n, more, target)] };
    case 'celebrate':
      // The working frame filled: 65 and 5 make 70.
      return { ...EMPTY, picture: tens(layoutTensAndOnes(n, more, true)), prompt: [LINES.makes(n, more, target)], celebration: [num(n), plus, num(more), eq, num(target)] };
    case 'moveOn': {
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...asked, picture: fixed ? model : own, prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}

/**
 * Subtracting across 10 (14 − 6), by the item's method: one answer, the
 * difference (the missing stage asks for the number taken). At the counters
 * stage the whole is shown and named, an untimed tap puts the covers on and
 * starts the method's moves, and only when everything has landed is the
 * question asked; the cover lifts after the answer.
 */
function presentSubtract(state: RunnerState, q: QuestionSpec, f: SubtractFact): Presentation {
  const { total, take, method } = f;
  const layout = layoutTakeAcrossTen(total, take, method);
  const left = layout.difference;
  const s = q.stage;
  const picture = (state: TakeAcrossTenState, tap = false): Picture => ({ kind: 'take-across-ten', layout, state, tap });
  const missingPart = method === 'missing-part';
  /** What the question asks for: the difference, or (the missing stage) the number taken. */
  const asksTake = s === 'missing';
  /**
   * Whether the equation labels the total (the missing stage, and the missing part's numerals stage):
   * then the bond with it labels only its parts, so "total" is labelled once (owner decision, 2026-11-11).
   */
  const equationTotal = asksTake || (s === 'numerals' && missingPart);
  /**
   * The method's work, drawn in the picture (rules R56 to R59, R76 to R79): take to
   * ten, the bond of the number taken (6 as 4 and 2) and 14 − 4 = 10, 10 − 2 = 8;
   * take from ten, the bond of the total (14 as 10 and 4) and 10 − 6 = 4, 4 + 4 = 8;
   * missing part, the bond of the total and its two parts, labelled (R55). `hide`
   * writes the number asked as a box (or a question mark) for help. `celebrating`:
   * no equation is in view, so the bond keeps its "total".
   */
  const workOf = (hide: boolean, celebrating = false): PictureWork => {
    const beside = equationTotal && !celebrating;
    const L: MathItem = hide && !asksTake ? 'box' : left;
    const T = (v: number): MathItem => (hide && asksTake ? 'box' : v);
    if (method === 'take-to-ten') {
      const ones = total - 10;
      return {
        // Labelled where the question says "total" and "part": the missing stage (R55).
        bond: { total: hide && asksTake ? BOND_UNKNOWN : bondNum(take), parts: [bondNum(ones), bondNum(take - ones)], labels: !asksTake ? 'none' : beside ? 'parts' : 'total-and-parts' },
        steps: [
          [total, '−', ones, '=', 10],
          [10, '−', take - ones, '=', L],
        ],
      };
    }
    if (method === 'take-from-ten') {
      return {
        bond: { total: bondNum(total), parts: [bondNum(10), bondNum(total - 10)], labels: !asksTake ? 'none' : beside ? 'parts' : 'total-and-parts' },
        steps: [
          [10, '−', T(take), '=', 10 - take],
          [10 - take, '+', total - 10, '=', L],
        ],
      };
    }
    return { bond: missingBond(hide ? 'unknown' : 'answer', beside), steps: [] };
  };
  /** The missing part's bond, labelled: the total, the part kept in view (or the part asked at the missing stage) and the other. */
  function missingBond(other: 'unknown' | 'answer' | 'blank', beside = false): Bond {
    const given = asksTake ? left : take;
    const otherValue = asksTake ? take : left;
    const o = other === 'answer' ? bondNum(otherValue) : other === 'unknown' ? BOND_UNKNOWN : BOND_BLANK;
    const parts: [Bond['parts'][0], Bond['parts'][1]] = asksTake ? [o, bondNum(given)] : [bondNum(given), o];
    return { total: bondNum(total), parts, labels: beside ? 'parts' : 'total-and-parts' };
  }
  /** The model: what was asked with the covers lifted, so the method shows with every counter in view, and its work beside it. */
  const model = picture({ kind: 'uncovered', work: workOf(false) });
  const helpModel = picture({ kind: 'uncovered', work: workOf(true) });
  const celebrated = picture({ kind: 'uncovered', work: workOf(false, true) });

  // A part-and-total question's numbers are labelled while its words are said (R55).
  const P = (t: Token) => labelled(t, 'part');
  const numerals: Token[] | null =
    s === 'numerals'
      ? missingPart
        ? [P(num(take)), plus, P(box), eq, labelled(num(total), 'total')]
        : [num(total), minus, num(take), eq, box]
      : s === 'missing'
        ? missingPart
          ? [P(box), plus, P(num(left)), eq, labelled(num(total), 'total')]
          : [labelled(num(total), 'total'), minus, P(box), eq, P(num(left))]
        : null;
  /** What the question shows while it is asked, before any help. */
  const asked: Presentation = {
    ...EMPTY,
    // The missing part's labelled bond is in its picture while it is asked: its question says "total" and "part".
    picture:
      s === 'counters'
        ? picture({ kind: 'covered', ...(missingPart ? { work: { bond: missingBond('unknown'), steps: [] } } : {}) })
        : s === 'blank'
          ? picture({ kind: 'empty', ...(missingPart ? { work: { bond: { total: BOND_BLANK, parts: [BOND_BLANK, BOND_UNKNOWN], labels: 'total-and-parts' }, steps: [] } } : {}) })
          : null,
    numerals,
  };
  /** The question: "14 take away 6. How many are left?" (R11), or as a bond, "The total is 14. One part is 6. What's the other part?" (R8, R13). */
  const question: Utterance = s === 'missing' ? LINES.bondAsk(total, left) : missingPart ? LINES.bondAsk(total, take) : LINES.takeAwayHowMany(total, take);
  const ask: Utterance = s === 'blank' ? [LINES.pictureNumber(total), ...question] : question;
  const answer = answersSaid(q, f)[0]!;

  const phase = state.phase;
  switch (phase.kind) {
    case 'present': {
      // The tap step shows the whole, named, to be tapped; each wait step shows one group on its way.
      if (currentPresentStep(state)?.kind === 'tap') return { ...asked, picture: picture({ kind: 'before' }, true), prompt: [LINES.hereAre(total)] };
      const { group, held } = moveStep(phase.step - 1);
      return { ...asked, picture: picture({ kind: held ? 'highlighted' : 'moving', group, ms: GROUP_MOVE_MS }) };
    }
    case 'ready':
    case 'flash':
      // Nothing flashes in this game.
      return asked;
    case 'answer':
      if (!phase.helped) return { ...asked, prompt: ask, pad: SMALL_PAD };
      return { ...asked, picture: helpModel, prompt: [LINES.letsLookTogether(), ...question], pad: SMALL_PAD };
    case 'showAnswer':
      return { ...asked, picture: model, prompt: [LINES.itIs(answer), LINES.makes(take, left, total)] };
    case 'celebrate': {
      // The cover lifted and the maths restated: the question's own equation, completed, said as the card shows it.
      const maths = missingPart ? [num(take), plus, num(left), eq, num(total)] : [num(total), minus, num(take), eq, num(left)];
      const restated = missingPart ? LINES.makes(take, left, total) : LINES.takeAwayIs(total, take, left);
      return { ...EMPTY, picture: celebrated, prompt: [restated], celebration: maths };
    }
    case 'moveOn': {
      // An unhelped miss reveals nothing and moves nothing: the picture stays as it was asked.
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...asked, picture: fixed ? model : asked.picture, prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}

/**
 * Shifting a ten (43): two steps at every stage, and the child gives both parts of each bond (issue #49;
 * owner decision, 2026-11-12, for the second step): "Here are 43. What are the two parts?" (40 on the tens
 * pad), "One part is 40. What's the other part?" (3 on 0 to 10); then a ten shifted, "Shift a ten. What are
 * the two parts now?" (30 on the tens pad), "One part is 30. What's the other part?" (13 on 0 to 20). Rules
 * R6, R8, R19, R85. The parts come from `shiftParts`: with `SHIFT_FIRST_STEP_BOTH_PARTS` false the first
 * step asks the ones only, as a missing part ("Here are 43. One part is 40. What's the other part?").
 *
 * The counters stage shows the picture, and the ten moves between the steps; the blank stage the empty
 * working frame; the numerals stage the bond, written over in place after the shift; the missing stage
 * 43 = ☐ + ☐, then 43 = ☐ + ☐ with the 40 and 3 crossed out above. A part not yet given is a question
 * mark (a box at the missing stage); the one asked now is ringed (picture option C, issue #49).
 */
function presentShift(state: RunnerState, q: QuestionSpec, f: ShiftFact): Presentation {
  const { n } = f;
  const ones = n % 10;
  const tens = n - ones;
  const s = q.stage;
  const parts = shiftParts(n);
  /** The answer said for each part (`answersSaid`). */
  const said = answersSaid(q, f);
  const layout = layoutShiftTen(n);
  const picture = (st: ShiftTenState, counters: 'shown' | 'hidden' = 'shown'): Picture => ({ kind: 'shift-ten', layout, state: st, counters });
  const before = picture({ kind: 'before' });
  const shifted = picture({ kind: 'shifted' });
  const stepOf = (part: number) => parts[part]!.step;
  /** The step's model, shown with help and with the answer: the picture as it is at that step. */
  const model = (part: number) => (stepOf(part) === 0 ? before : shifted);
  /** Each step's bond: its tens part and its ones part. */
  const values = shiftValues(n);
  /**
   * What part `part` shows as it is asked: its step's bond with the parts given so far (`given` of them, in
   * order; a part the question does not ask is always written) and the rest a question mark or a box.
   * `asking`: the part being asked now, ringed (not once its answer is shown).
   */
  const asked = (part: number, given: number, asking: boolean): Presentation => {
    const step = stepOf(part);
    const known = (role: 'tens' | 'ones') => {
      const i = parts.findIndex((p) => p.step === step && p.role === role);
      return i === -1 || i < given;
    };
    const ring = (role: 'tens' | 'ones') => asking && parts[part]!.role === role;
    const v = values[step];
    const was = step === 0 ? null : { tens, ones };
    const cell = (role: 'tens' | 'ones') => (known(role) ? bondNum(v[role]) : BOND_UNKNOWN);
    // The missing stage keeps the room for the written-over numbers from the first step (`was: null`), so the
    // panel is the same size in both steps.
    const token = (role: 'tens' | 'ones'): Token => {
      const w = was === null ? null : was[role];
      return known(role) ? { kind: 'num', value: v[role], was: w } : { kind: 'box', was: w, ...(ring(role) ? { asking: true } : {}) };
    };
    const asks = parts[part]!.role;
    return {
      ...EMPTY,
      picture: s === 'counters' ? model(part) : s === 'blank' ? picture(step === 0 ? { kind: 'before' } : { kind: 'shifted' }, 'hidden') : null,
      shiftBond: s !== 'numerals' ? null : { total: n, tens: cell('tens'), ones: cell('ones'), ...(was ? { was } : {}), ...(asking ? { asking: asks } : {}) },
      numerals: s !== 'missing' ? null : [num(n), eq, token('tens'), plus, token('ones')],
    };
  };
  /** How the step is opened: "Here are 43.", "Picture 43.", or with the bond or equation in view, "The total is 43." */
  const opening = s === 'counters' ? LINES.hereAre(n) : s === 'blank' ? LINES.pictureNumber(n) : LINES.theTotalIs(n);
  /** The question for part `part`, as first asked. */
  const ask = (part: number): Utterance => {
    const p = parts[part]!;
    const first = parts.findIndex((x) => x.step === p.step) === part;
    if (p.step === 1) return first ? [LINES.shiftATen(), LINES.whatAreTheTwoPartsNow()] : LINES.otherPartAsk(tens - 10);
    if (!first) return LINES.otherPartAsk(tens);
    // The first step: both parts (R6, R19), or, with the switch off, the ones as a missing part (R8).
    if (p.role === 'tens') return [opening, LINES.whatAreTheTwoParts()];
    return s === 'counters' || s === 'blank' ? [opening, ...LINES.otherPartAsk(tens)] : LINES.bondAsk(n, tens);
  };
  /** Help after a wrong first try: "Let's look together.", the move itself on the second step (R49), and the question. */
  const again = (part: number): Utterance => {
    const p = parts[part]!;
    if (p.step === 0) return [LINES.letsLookTogether(), ...ask(part)];
    return [LINES.letsLookTogether(), LINES.crossOutATen(), ...(p.role === 'tens' ? [LINES.whatAreTheTwoPartsNow()] : LINES.otherPartAsk(tens - 10))];
  };
  /** A wrong fix: the answer; for a ones part, the bond it completes ("It's 13. 43 is 30 and 13."). A tens part says only itself, so the ones part still to come is not given away. */
  const shown = (part: number): Utterance => {
    const p = parts[part]!;
    const v = values[p.step];
    const it = LINES.itIs(said[part]!);
    return p.role === 'tens' ? [it] : [it, LINES.isAnd(n, v.tens, v.ones)];
  };
  const phase = state.phase;
  switch (phase.kind) {
    case 'present': {
      // Between the steps at the counters stage: the ten is highlighted, then crosses over, as one group, the first bond complete.
      const last = shiftStepTwo(n) - 1;
      return { ...asked(last, last + 1, false), picture: picture(moveStep(phase.step).held ? { kind: 'highlighted', ms: GROUP_MOVE_MS } : { kind: 'moving', ms: GROUP_MOVE_MS }) };
    }
    case 'ready':
    case 'flash':
      return asked(0, 0, true);
    case 'answer': {
      const pad = padFor(q, phase.part);
      if (!phase.helped) return { ...asked(phase.part, phase.part, true), prompt: ask(phase.part), pad };
      return { ...asked(phase.part, phase.part, true), picture: model(phase.part), prompt: again(phase.part), pad };
    }
    case 'showAnswer':
      return { ...asked(phase.part, phase.part + 1, false), picture: model(phase.part), prompt: shown(phase.part) };
    case 'celebrate':
      // The two bonds are the same number (R20): the card shows the bond after the shift and 43 written both ways.
      return {
        ...EMPTY,
        picture: shifted,
        prompt: [LINES.sameAs(tens, ones, tens - 10, ones + 10)],
        celebration: {
          bond: { total: bondNum(n), parts: [bondNum(tens - 10), bondNum(ones + 10)], labels: 'none' },
          steps: [
            [num(n), eq, num(tens), plus, num(ones)],
            [num(n), eq, num(tens - 10), plus, num(ones + 10)],
          ],
        },
      };
    case 'moveOn': {
      // An unhelped miss reveals nothing and moves nothing: the page as that part was asked.
      const part = state.progress.reached;
      const fixed = state.progress.secondTryCorrect !== null;
      const page = asked(part, part, true);
      return { ...page, picture: fixed ? model(part) : page.picture, prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}


/**
 * The work of taking to the ten within 100 (rules R56 to R58, R76, R77, R81): the number taken broken
 * into the ones and the rest (6 as 5 and 1), then a − ones = the ten and the ten − rest = the
 * difference (25 − 5 = 20, 20 − 1 = 19). `asked`: which number is being asked for, written as a box
 * (the difference) or a question mark in the bond (the number taken, at the missing stage). The bond's
 * parts are labelled "part" at the missing stage, whose question says those words and whose equation
 * labels the total; not in the celebration (as adding's work).
 */
function takeWork(q: QuestionSpec, f: SubtractAcrossFact, asked: 'difference' | 'taken' | null, celebrating = false): Work {
  const { a, b } = f;
  const { ones, second, ten, difference } = layoutTakeWithin100(a, b);
  return {
    bond: { total: asked === 'taken' ? BOND_UNKNOWN : bondNum(b), parts: [bondNum(ones), bondNum(second)], labels: !celebrating && q.stage === 'missing' ? 'parts' : 'none' },
    steps: [
      [num(a), minus, num(ones), eq, num(ten)],
      [num(ten), minus, num(second), eq, asked === 'difference' ? box : num(difference)],
    ],
  };
}

/**
 * Subtracting a single digit across a ten within 100 (25 − 6), by taking to the ten: one answer, the
 * difference (the missing stage asks the number taken). At the counters stage 25 is shown and named,
 * an untimed tap starts the three moves (the 5 ones, a ten down to the working frame, the 1 from under
 * the cover), and only then is the question asked; the cover lifts after the answer. As subtracting
 * within 20 does, with its work on the card, as adding within 100 has it (the picture has no room for it).
 */
function presentSubtractAcross(state: RunnerState, q: QuestionSpec, f: SubtractAcrossFact): Presentation {
  const { a, b } = f;
  const layout = layoutTakeWithin100(a, b);
  const { ones, second, ten, difference: left } = layout;
  const s = q.stage;
  const picture = (st: TakeWithin100State, tap = false): Picture => ({ kind: 'take-within-100', layout, state: st, tap });
  const model = picture({ kind: 'uncovered' });
  const asksTake = s === 'missing';
  const P = (t: Token) => labelled(t, 'part');
  const numerals: Token[] | null =
    s === 'numerals' ? [num(a), minus, num(b), eq, box] : s === 'missing' ? [labelled(num(a), 'total'), minus, P(box), eq, P(num(left))] : null;
  const asked: Presentation = { ...EMPTY, picture: s === 'counters' ? picture({ kind: 'covered' }) : s === 'blank' ? picture({ kind: 'empty' }) : null, numerals };
  /** "25 take away 6. How many are left?" (R11), or at the missing stage the bond, "The total is 25. One part is 19. What's the other part?" (R8). */
  const question: Utterance = asksTake ? LINES.bondAsk(a, left) : LINES.takeAwayHowMany(a, b);
  const ask: Utterance = s === 'blank' ? [LINES.pictureNumber(a), ...question] : question;
  const answer = answersSaid(q, f)[0]!;
  const pad = padFor(q, 0);

  const phase = state.phase;
  switch (phase.kind) {
    case 'present': {
      // The tap step shows the whole, named, to be tapped; each wait step shows one group on its way.
      if (currentPresentStep(state)?.kind === 'tap') return { ...asked, picture: picture({ kind: 'before' }, true), prompt: [LINES.hereAre(a)] };
      const { group, held } = moveStep(phase.step - 1);
      return { ...asked, picture: picture({ kind: held ? 'highlighted' : 'moving', group, ms: GROUP_MOVE_MS }) };
    }
    case 'ready':
    case 'flash':
      // Nothing flashes in this game.
      return asked;
    case 'answer':
      if (!phase.helped) return { ...asked, prompt: ask, pad };
      return { ...asked, picture: model, work: takeWork(q, f, asksTake ? 'taken' : 'difference'), prompt: [LINES.letsLookTogether(), ...question], pad };
    case 'showAnswer':
      return { ...asked, picture: model, work: takeWork(q, f, null), prompt: [LINES.itIs(answer), LINES.makes(b, left, a)] };
    case 'celebrate':
      // The cover lifted; the card shows the work, and the two steps are said in order (rules R10, R58, R81),
      // then the fact (owner decision, 2026-11-12): "25 take away 5 is 20. Then 20 take away 1 is 19. 25 take away 6 is 19."
      return {
        ...EMPTY,
        picture: model,
        prompt: [LINES.takeAwayIs(a, ones, ten), LINES.takeAwayIs(ten, second, left, true), LINES.takeAwayIs(a, b, left)],
        celebration: takeWork(q, f, null, true),
      };
    case 'moveOn': {
      // An unhelped miss reveals nothing and moves nothing: the picture stays as it was asked.
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...asked, picture: fixed ? model : asked.picture, work: fixed ? takeWork(q, f, null) : null, prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}
