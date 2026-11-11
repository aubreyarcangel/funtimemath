/**
 * What Make-ten mover shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers. See docs/teaching/make-ten-mover.md.
 *
 * All four of its skills are built.
 *
 * - Adding across 10 (`g1-add-across-10`), 8 + 6: 8 on a ten frame and 6
 *   beside it in its own place. At the counters stage the child first says how
 *   many of the 6 fill the ten (2); then those 2 move as one group and fill the
 *   frame, the full ten turns the tens colour, and only then is the total asked
 *   ("10 and 4 make how many?").
 * - Adding across the next ten (`g1-add-across-next-ten`), 87 + 7: the same,
 *   on the working frame of the tens and ones picture, with eight small tens
 *   above it. 3 move, the working frame becomes one more small ten, and "90 and
 *   4 make how many?" is answered on the tens and ones pad (totals above 20).
 * - The next ten (`g1-next-ten`), 65: six small tens and 5 on the working
 *   frame. "How many more make 70?", one answer on the 0 to 10 pad, as Flash
 *   frame asks how many more make 10.
 *
 * - Subtracting across 10 (`g1-subtract-across-10`), 14 − 6, three ways (take
 *   to ten, take from ten, missing part): predict, then check, in Bond
 *   builder's way. 14 on two ten frames, "Here are 14.", an untimed tap; the
 *   covers go on at the tap and each group the method takes leaves as one, in
 *   turn (take to ten: the 4 ones, then 2 from the ten; take from ten: 6 from
 *   the ten; missing part: nothing moves). Only then is the one question asked,
 *   and the cover lifts after the answer.
 *
 * The adding moves are a step between the two parts (`partSteps`) and the
 * subtracting moves are presentation steps (`presentSteps`), before the
 * question, so nothing moves while a question is asked.
 *
 * It reads only the runner's phase, the part the question has reached and the
 * question (`QuestionSpec`), never the plan step's meta, so a delayed check
 * looks and sounds exactly like practice until the child answers (tested).
 */
import { getSkill, type Fact, type QuestionSpec } from '../../engine';
import {
  layoutMakeTen,
  layoutTakeAcrossTen,
  layoutTensAndOnes,
  type MakeTenLayout,
  type MakeTenState,
  type TakeAcrossTenLayout,
  type TakeAcrossTenState,
  type TensAndOnesLayout,
} from '../../pictures';
import { currentPresentStep, type PartSteps, type PresentStep, type PresentSteps, type RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import { box, eq, minus, num, plus, type Pad, type Token } from '../shared/view';

/**
 * How long a group takes to move: filling the ten before the total is asked, or
 * leaving a frame before a difference is asked. A display time, as Bond builder's split.
 */
export const GROUP_MOVE_MS = 600;

/** The pictures Make-ten mover draws, each at one size throughout a question. */
export type Picture =
  /** a + b by making ten: the frame (the working frame within 100) and b's place beside it. */
  | { readonly kind: 'make-ten'; readonly layout: MakeTenLayout; readonly state: MakeTenState }
  /** A number as tens and ones (the next ten); hidden, only the empty working frame. */
  | { readonly kind: 'tens-and-ones'; readonly layout: TensAndOnesLayout; readonly counters: 'shown' | 'hidden' }
  /** total − take across 10 on two ten frames and the taken counters' place. `tap`: the whole, to be tapped to start. */
  | { readonly kind: 'take-across-ten'; readonly layout: TakeAcrossTenLayout; readonly state: TakeAcrossTenState; readonly tap: boolean };

/** A total above 20 is tapped as tens and ones (owner decision); every other answer on a number pad. */
export const TENS_ONES = 'tens-ones';
export type AnswerPad = Pad | typeof TENS_ONES;

export interface Presentation {
  readonly picture: Picture | null;
  /** The equation: 8 + 6 = ☐ (numerals), 8 + ☐ = 14 (missing), 65 → 70 or 65 + ☐ = 70, 14 − 6 = ☐ or 6 + ☐ = 14. */
  readonly numerals: readonly Token[] | null;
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
  /** On a written question, in every state of it: the model's picture, empty, its place kept until the model is shown. */
  readonly modelPlace: Picture | null;
  /** The maths restated by a celebration. */
  readonly celebration: readonly Token[] | null;
}

type AddFact = Extract<Fact, { kind: 'add' } | { kind: 'add-across' }>;
type NextTenFact = Extract<Fact, { kind: 'next-ten' }>;
type SubtractFact = Extract<Fact, { kind: 'subtract' }>;
type MoverFact = AddFact | NextTenFact | SubtractFact;
type Shape = 'counters' | 'blank' | 'numerals' | 'missing';

/** Which of the four stages the question is, from how it is shown; null if it is none of them. */
function shapeOf(q: QuestionSpec): Shape | null {
  if (q.flashMs !== null) return null;
  if (q.frame !== null) {
    if (q.equation !== 'none') return null;
    return q.showCounters ? 'counters' : 'blank';
  }
  if (q.showCounters) return null;
  return q.equation === 'numerals' ? 'numerals' : q.equation === 'missing-part' ? 'missing' : null;
}

/** The fact kind each skill asks, and the range of its first number (the total, when subtracting). */
const BUILT: Readonly<Record<string, { kind: Fact['kind']; from: number; to: number }>> = {
  'g1-add-across-10': { kind: 'add', from: 2, to: 9 },
  'g1-subtract-across-10': { kind: 'subtract', from: 11, to: 18 },
  'g1-add-across-next-ten': { kind: 'add-across', from: 21, to: 89 },
  'g1-next-ten': { kind: 'next-ten', from: 21, to: 99 },
};

/** The next ten after n: 70 for 65. */
const nextTenOf = (n: number) => Math.ceil(n / 10) * 10;

/** The answer parts for each stage. */
function expectedFor(shape: Shape, f: MoverFact): number[] {
  if (f.kind === 'next-ten') return [nextTenOf(f.n) - f.n];
  // One answer, the difference; the missing stage asks for the number taken.
  if (f.kind === 'subtract') return shape === 'missing' ? [f.take] : [f.total - f.take];
  if (shape === 'counters') return [10 - (f.a % 10), f.a + f.b];
  return shape === 'missing' ? [f.b] : [f.a + f.b];
}

/** Whether Make-ten mover can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  const built = BUILT[q.skill];
  if (!built || f.kind !== built.kind || (f.kind !== 'add' && f.kind !== 'add-across' && f.kind !== 'next-ten' && f.kind !== 'subtract')) return false;
  const first = f.kind === 'next-ten' ? f.n : f.kind === 'subtract' ? f.total : f.a;
  if (first < built.from || first > built.to || first % 10 === 0) return false;
  const shape = shapeOf(q);
  if (shape === null) return false;
  if (q.frame !== null && q.frame !== getSkill(q.skill).frame) return false;
  const expected = expectedFor(shape, f);
  if (q.expected.length !== expected.length || q.expected.some((v, i) => v !== expected[i])) return false;
  try {
    if (f.kind === 'next-ten') layoutTensAndOnes(f.n, nextTenOf(f.n) - f.n);
    else if (f.kind === 'subtract') layoutTakeAcrossTen(f.total, f.take, f.method);
    else layoutMakeTen(f.a, f.b);
    return true;
  } catch {
    return false;
  }
}

function assertPlayable(q: QuestionSpec): asserts q is QuestionSpec & { readonly fact: MoverFact } {
  if (!canPresent(q)) throw new Error(`Make-ten mover cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

const shape = (q: QuestionSpec): Shape => shapeOf(q)!;
const SMALL_PAD: Pad = { min: 0, max: 10 };
const TEEN_PAD: Pad = { min: 0, max: 20 };

/**
 * The pad for an answer part: 0 to 10 for how many fill the ten, how many more
 * make the next ten and a missing number; 0 to 20 for a teen total; the tens
 * and ones pad for a total above 20.
 */
export function padFor(q: QuestionSpec, part: number): AnswerPad {
  const s = shapeOf(q);
  const f = q.fact;
  if (f.kind === 'next-ten' || f.kind === 'subtract') return SMALL_PAD;
  const small = (s === 'counters' && part === 0) || s === 'missing';
  if (small) return SMALL_PAD;
  return f.kind === 'add-across' ? TENS_ONES : TEEN_PAD;
}

/** The place a pad takes: the tens and ones pad takes the 0 to 20 pad's exactly. */
const placeOf = (p: AnswerPad): Pad => (p === TENS_ONES ? TEEN_PAD : p);

/** Make-ten mover's steps between parts: when adding at the counters stage, the group moves before the total is asked. */
export const partSteps: PartSteps = (q, part) =>
  (q.fact.kind === 'add' || q.fact.kind === 'add-across') && shapeOf(q) === 'counters' && part === 1 ? [{ kind: 'wait', ms: GROUP_MOVE_MS }] : [];

/**
 * Make-ten mover's steps before a question: when subtracting at the counters
 * stage, the untimed tap on the whole, then each group's move, in turn (take to
 * ten two, take from ten one, missing part none: the tap only puts the covers on).
 */
export const presentSteps: PresentSteps = (q) => {
  const f = q.fact;
  if (f.kind !== 'subtract' || shapeOf(q) !== 'counters') return [];
  const moves = layoutTakeAcrossTen(f.total, f.take, f.method).groups.map((): PresentStep => ({ kind: 'wait', ms: GROUP_MOVE_MS }));
  return [{ kind: 'tap' }, ...moves];
};

const EMPTY: Presentation = { picture: null, numerals: null, prompt: null, pad: null, room: null, written: false, modelPlace: null, celebration: null };

export function present(state: RunnerState): Presentation {
  const shown = presentPhase(state);
  const st = state.step;
  if (!st || st.type !== 'question' || state.phase.kind === 'playBreak' || state.phase.kind === 'finished') return shown;
  const q = st.question;
  assertPlayable(q);
  const written = q.frame === null;
  const room = q.expected.map((_, part) => placeOf(padFor(q, part))).reduce((a, b) => (b.max > a.max ? b : a));
  const f = q.fact;
  const modelPlace: Picture | null = !written
    ? null
    : f.kind === 'next-ten'
      ? { kind: 'tens-and-ones', layout: layoutTensAndOnes(f.n), counters: 'hidden' }
      : f.kind === 'subtract'
        ? { kind: 'take-across-ten', layout: layoutTakeAcrossTen(f.total, f.take, f.method), state: { kind: 'empty' }, tap: false }
        : { kind: 'make-ten', layout: layoutMakeTen(f.a, f.b), state: { kind: 'empty' } };
  return { ...shown, room, written, modelPlace };
}

function presentPhase(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') return EMPTY;
  const q = st.question;
  assertPlayable(q);
  const f = q.fact;
  return f.kind === 'next-ten' ? presentNextTen(state, q, f) : f.kind === 'subtract' ? presentSubtract(state, q, f) : presentAdd(state, q, f);
}

/** Adding across 10 (8 + 6) and across the next ten (87 + 7): the same two parts, the same move. */
function presentAdd(state: RunnerState, q: QuestionSpec, f: AddFact): Presentation {
  const { a, b } = f;
  const layout = layoutMakeTen(a, b);
  const { toTen, rest, nextTen } = layout;
  const sum = a + b;
  const s = shape(q);
  const picture = (state: MakeTenState): Picture => ({ kind: 'make-ten', layout, state });
  const before = picture({ kind: 'before', more: false });
  const made = picture({ kind: 'made' });

  const numerals: Token[] | null = s === 'numerals' ? [num(a), plus, num(b), eq, box] : s === 'missing' ? [num(a), plus, box, eq, num(sum)] : null;
  /** What the question shows on answer part `part`, before any help. */
  const asked = (part: number): Presentation => ({
    ...EMPTY,
    picture: s === 'counters' ? (part === 0 ? before : made) : s === 'blank' ? picture({ kind: 'empty' }) : null,
    numerals,
  });
  /** The question for answer part `part`, as first asked. */
  const ask = (part: number): Utterance => {
    if (s === 'counters') return part === 0 ? [LINES.hereAreTwo(a, b), LINES.needsToMake(a, nextTen)] : [LINES.makeHowMany(nextTen, rest)];
    if (s === 'blank') return [LINES.pictureTwo(a, b), LINES.makeHowMany(a, b)];
    if (s === 'numerals') return [LINES.makeHowMany(a, b)];
    return LINES.missingSee(a, sum);
  };
  /** The model a helped part shows: the empty boxes outlined, a and the unsplit b, or the made ten and the rest. */
  const model = (part: number): Picture => (s === 'counters' && part === 0 ? picture({ kind: 'before', more: true }) : s === 'missing' ? before : made);

  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
      // The only steps are between the parts at the counters stage: the group fills the ten.
      return { ...asked(0), picture: picture({ kind: 'moving', ms: GROUP_MOVE_MS }) };
    case 'ready':
    case 'flash':
      // Nothing flashes in this game.
      return asked(0);
    case 'answer': {
      const pad = padFor(q, phase.part);
      if (!phase.helped) return { ...asked(phase.part), prompt: ask(phase.part), pad };
      const again: Utterance =
        s === 'counters' && phase.part === 0
          ? [LINES.lookAtEmptyBoxes(), LINES.needsToMake(a, nextTen)]
          : [LINES.letsLookTogether(), ...(s === 'counters' ? ask(1) : s === 'blank' ? [LINES.makeHowMany(a, b)] : ask(0))];
      return { ...asked(phase.part), picture: model(phase.part), prompt: again, pad };
    }
    case 'showAnswer': {
      const fillsTen = s === 'counters' && phase.part === 0;
      const prompt: Utterance = fillsTen
        ? [LINES.itIs(toTen), LINES.makes(a, toTen, nextTen)]
        : s === 'missing'
          ? [LINES.itIs(b), LINES.makes(a, b, sum)]
          : [LINES.itIs(sum), LINES.makes(nextTen, rest, sum)];
      return { ...asked(phase.part), picture: model(phase.part), prompt };
    }
    case 'celebrate':
      // The made ten in view and the maths restated; the numerals give way to the celebration.
      return { ...EMPTY, picture: made, prompt: [LINES.makes(a, b, sum)], celebration: [num(a), plus, num(b), eq, num(sum)] };
    case 'moveOn': {
      // An unhelped miss reveals nothing and moves nothing: the picture stays as it was asked.
      const part = state.progress.reached;
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...asked(part), picture: fixed ? model(part) : asked(part).picture, prompt: [LINES.nextOne()] };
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
  const s = shape(q);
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
      return { ...asked, picture: model, prompt: [LINES.itIs(more), LINES.makes(n, more, target)] };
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
  const s = shape(q);
  const picture = (state: TakeAcrossTenState, tap = false): Picture => ({ kind: 'take-across-ten', layout, state, tap });
  /** The model: what was asked with the covers lifted, so the method shows with every counter in view. */
  const model = picture({ kind: 'uncovered' });
  const missingPart = method === 'missing-part';

  const numerals: Token[] | null =
    s === 'numerals'
      ? missingPart
        ? [num(take), plus, box, eq, num(total)]
        : [num(total), minus, num(take), eq, box]
      : s === 'missing'
        ? missingPart
          ? [box, plus, num(left), eq, num(total)]
          : [num(total), minus, box, eq, num(left)]
        : null;
  /** What the question shows while it is asked, before any help. */
  const asked: Presentation = {
    ...EMPTY,
    picture: s === 'counters' ? picture({ kind: 'covered' }) : s === 'blank' ? picture({ kind: 'empty' }) : null,
    numerals,
  };
  /** The question, as asked at the counters stage and in numerals: the teaching page's lines. */
  const question: Utterance =
    s === 'missing'
      ? missingPart
        ? LINES.howManyAndMake(left, total)
        : LINES.bondAsk(total, left)
      : missingPart
        ? LINES.andHowManyMake(take, total)
        : LINES.takeAwayHowMany(total, take);
  const ask: Utterance = s === 'blank' ? [LINES.pictureNumber(total), ...question] : question;
  const answer = s === 'missing' ? take : left;

  const phase = state.phase;
  switch (phase.kind) {
    case 'present': {
      // The tap step shows the whole, named, to be tapped; each wait step shows one group on its way.
      if (currentPresentStep(state)?.kind === 'tap') return { ...asked, picture: picture({ kind: 'before' }, true), prompt: [LINES.hereAre(total)] };
      return { ...asked, picture: picture({ kind: 'moving', group: phase.step - 1, ms: GROUP_MOVE_MS }) };
    }
    case 'ready':
    case 'flash':
      // Nothing flashes in this game.
      return asked;
    case 'answer':
      if (!phase.helped) return { ...asked, prompt: ask, pad: SMALL_PAD };
      return { ...asked, picture: model, prompt: [LINES.letsLookTogether(), ...question], pad: SMALL_PAD };
    case 'showAnswer':
      return { ...asked, picture: model, prompt: [LINES.itIs(answer), LINES.makes(take, left, total)] };
    case 'celebrate': {
      // The cover lifted and the maths restated: the question's own equation, completed, said as the card shows it.
      const maths = missingPart ? [num(take), plus, num(left), eq, num(total)] : [num(total), minus, num(take), eq, num(left)];
      const restated = missingPart ? LINES.makes(take, left, total) : LINES.takeAwayIs(total, take, left);
      return { ...EMPTY, picture: model, prompt: [restated], celebration: maths };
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
