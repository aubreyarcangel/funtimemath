/**
 * What Flash frame shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers.
 *
 * It reads only the runner's phase and the question (`QuestionSpec`), never the
 * plan step's meta, so a delayed check or placement question looks and sounds
 * exactly like practice until the child answers (tested).
 */
import type { Fact, FrameKind, QuestionSpec } from '../../engine';
import { isPictureKind, layoutFrame, layoutFramesTo100, type FrameLayout, type FramesTo100Layout, type PictureKind } from '../../pictures';
import type { RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import { eq, labelled, num, plus, type Pad, type Token } from '../shared/view';

/** A number past 20 is tapped as tens and ones (owner decision): quantities to 100 answer on that pad. */
export const TENS_ONES = 'tens-ones';
export type AnswerPad = Pad | typeof TENS_ONES;
/** The tens and ones pad takes the 0 to 20 pad's place exactly, so its kept place is that pad's. */
const TENS_ONES_ROOM: Pad = { min: 0, max: 20 };

/** The pictures Flash frame draws: a five frame, a ten frame, two ten frames, or ten ten frames (quantities to 100). */
export type FlashPictureKind = PictureKind | 'frames-to-100';
export type FlashLayout = FrameLayout | FramesTo100Layout;

export interface Presentation {
  readonly picture: { readonly layout: FlashLayout; readonly counters: 'shown' | 'hidden' } | null;
  readonly numerals: readonly Token[] | null;
  /** Said on entering this state; the repeat button says it again. */
  readonly prompt: Utterance | null;
  /** The number pad, sized for the question's range (or the tens and ones pad), or null when nothing is asked. */
  readonly pad: AnswerPad | null;
  /**
   * The pad this question answers on, from the question alone: its place is
   * kept at this size while nothing is asked, so the picture never moves.
   */
  readonly room: Pad | null;
  /** Whether the question is written in numerals (the numerals and missing stages), in every state of it. */
  readonly written: boolean;
  /**
   * On a written question with no picture of its own: the model's frame, empty.
   * Its place is kept while the model is not shown, so nothing jumps when it appears.
   */
  readonly modelPlace: FlashLayout | null;
  /** The maths restated by a celebration. */
  readonly celebration: readonly Token[] | null;
}

type PlayableFact = Extract<Fact, { kind: 'see' } | { kind: 'teen' } | { kind: 'quantity' }>;

function playableFact(f: Fact): f is PlayableFact {
  return f.kind === 'see' || f.kind === 'teen' || f.kind === 'quantity';
}

const isFlashPicture = (kind: string): kind is FlashPictureKind => kind === 'frames-to-100' || isPictureKind(kind);

/** A picture laid out with `count` counters (and `more` to fill, on the frames that have it). */
function layoutPicture(kind: FlashPictureKind, count: number, more = 0): FlashLayout {
  if (kind !== 'frames-to-100') return layoutFrame(kind, count, more);
  if (more !== 0) throw new RangeError('ten ten frames mark no "more"');
  return layoutFramesTo100(count);
}

/** 37 as 30 and 7. */
const tensOf = (n: number) => n - (n % 10);

/** Whether Flash frame can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  if (!playableFact(q.fact)) return false;
  if (q.frame !== null && !isFlashPicture(q.frame)) return false;
  // Ten ten frames hold a quantity past 20, and a quantity past 20 is drawn on nothing else.
  if (q.frame !== null && (q.fact.kind === 'quantity') !== (q.frame === 'frames-to-100')) return false;
  const parts = q.fact.kind === 'see' && q.showCounters ? 2 : 1;
  if (q.expected.length !== parts) return false;
  try {
    layoutPicture(modelFrame(q), total(q.fact));
    return true;
  } catch {
    return false;
  }
}

function assertPlayable(q: QuestionSpec): asserts q is QuestionSpec & { fact: PlayableFact; frame: FlashPictureKind | null } {
  if (!canPresent(q)) throw new Error(`Flash frame cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

export const total = (f: Fact): number => (f.kind === 'teen' ? 10 + f.ones : f.kind === 'see' ? f.count : f.kind === 'quantity' ? f.n : NaN);

/** The picture the model is drawn on when the question itself shows none. */
function modelFrame(q: QuestionSpec): FlashPictureKind {
  if (q.frame !== null) {
    if (!isFlashPicture(q.frame)) throw new Error(`no picture for ${q.frame}`);
    return q.frame;
  }
  const f = q.fact;
  if (f.kind === 'quantity') return 'frames-to-100';
  const target = f.kind === 'see' ? f.target : 20;
  const byTarget: Record<number, FrameKind> = { 5: 'five-frame', 10: 'ten-frame', 20: 'two-ten-frames' };
  const kind = byTarget[target];
  if (!kind || !isPictureKind(kind)) throw new Error(`no model frame for target ${target}`);
  return kind;
}

/**
 * The pad for an answer part: 0 up to the largest number the part could be. A
 * quantity past 20 is tapped on the tens and ones pad; its missing ones, as a
 * teen's, on the 0 to 10 pad.
 */
export function padFor(q: QuestionSpec, _part: number): AnswerPad {
  const f = q.fact;
  if (f.kind === 'see') return { min: 0, max: f.target };
  if (f.kind === 'teen') return q.stage === 'missing' ? { min: 0, max: 10 } : { min: 0, max: 20 };
  if (f.kind === 'quantity') return q.stage === 'missing' ? { min: 0, max: 10 } : TENS_ONES;
  throw new Error(`no pad for ${f.kind}`);
}

function numeralsFor(q: QuestionSpec & { fact: PlayableFact }): Token[] | null {
  const f = q.fact;
  if (q.equation === 'numerals') {
    if (f.kind === 'see') return [num(f.count), { kind: 'to' }, num(f.target)];
    const [tens, ones] = parts(f);
    return [num(tens), plus, num(ones)];
  }
  if (q.equation === 'missing-part') {
    // A teen's (and a quantity's) missing part is asked with "total" and "part" (R8), so the equation's numbers are labelled (R55).
    if (f.kind === 'see') return [num(f.count), plus, { kind: 'box' }, eq, num(f.target)];
    const [tens, , value] = parts(f);
    return [labelled(num(tens), 'part'), plus, labelled({ kind: 'box' }, 'part'), eq, labelled(num(value), 'total')];
  }
  return null;
}

/** The question for an answer part, as first asked. */
function ask(q: QuestionSpec & { fact: PlayableFact }, part: number): Utterance {
  const f = q.fact;
  if (q.showCounters) {
    if (part === 0) return [LINES.howMany()];
    if (f.kind === 'see' && f.count === f.target) return [LINES.howManyMoreNeed(f.target)];
    return [LINES.howManyMore(f.kind === 'see' ? f.target : 20)];
  }
  if (f.kind === 'see') {
    if (q.equation === 'missing-part') return LINES.missingSee(f.count, f.target);
    if (q.equation === 'numerals') return LINES.numeralsSee(f.count, f.target);
    return LINES.blankSee(f.count, f.target);
  }
  if (f.kind === 'quantity') {
    if (q.equation === 'missing-part') return LINES.missingQuantity(f.n);
    if (q.equation === 'numerals') return LINES.numeralsQuantity(f.n);
    return LINES.blankQuantity(f.n);
  }
  if (q.equation === 'missing-part') return LINES.missingTeen(f.ones);
  if (q.equation === 'numerals') return LINES.numeralsTeen(f.ones);
  return LINES.blankTeen(f.ones);
}

/** Asked again with the model in view: the bare question, without the spoken amount. */
function askAgain(q: QuestionSpec & { fact: PlayableFact }, part: number): Utterance {
  const f = q.fact;
  const asksMore = f.kind === 'see' && (part === 1 || !q.showCounters);
  // A full frame has no empty boxes to look at (judgement).
  if (asksMore && f.count === f.target) return [LINES.letsLookTogether(), LINES.howManyMoreNeed(f.target)];
  if (asksMore) return [LINES.lookAtEmptyBoxes(), LINES.howManyMore(f.target)];
  if (f.kind === 'teen' && q.equation === 'missing-part') return [LINES.letsLookTogether(), ...LINES.missingTeen(f.ones)];
  if (f.kind === 'quantity' && q.equation === 'missing-part') return [LINES.letsLookTogether(), ...LINES.missingQuantity(f.n)];
  return [LINES.letsLookTogether(), f.kind === 'see' ? LINES.howMany() : LINES.whatNumber()];
}

/**
 * The maths restated: "7 and 3 make 10.", and a teen as "A 10 and a 4 is called 14." (R5).
 * A full frame (an answer of 0) is said naturally (judgement): "You have 10 already. You need
 * 0 more."; after a wrong fix, "It's 0." is followed by "You have 10 already." alone.
 */
function restate(f: PlayableFact, afterFix = false): Utterance {
  const [a, b, t] = sum(f);
  if (f.kind === 'see' && f.count === f.target) return afterFix ? [LINES.haveAlready(t)] : [LINES.haveAlready(t), LINES.needZeroMore()];
  // "is called" is a teen's name (R5); past 20 the number is said in expanded form, "30 and 7 make 37".
  return [f.kind === 'teen' ? LINES.tenIsCalled(f.ones) : LINES.makes(a, b, t)];
}

/** A teen or a quantity past 20 as its ten(s) and ones, and the number: [30, 7, 37]. */
function parts(f: Extract<PlayableFact, { kind: 'teen' } | { kind: 'quantity' }>): [number, number, number] {
  return f.kind === 'teen' ? [10, f.ones, 10 + f.ones] : [tensOf(f.n), f.n % 10, f.n];
}

/** a + b = total, as the maths is restated. */
function sum(f: PlayableFact): [number, number, number] {
  return f.kind === 'see' ? [f.count, f.target - f.count, f.target] : parts(f);
}

function model(q: QuestionSpec & { fact: PlayableFact }, withMore: boolean): Presentation['picture'] {
  const f = q.fact;
  const more = withMore && f.kind === 'see' ? f.target - f.count : 0;
  return { layout: layoutPicture(modelFrame(q), total(f), more), counters: 'shown' };
}

const EMPTY: Presentation = { picture: null, numerals: null, prompt: null, pad: null, room: null, written: false, modelPlace: null, celebration: null };

export function present(state: RunnerState): Presentation {
  const shown = presentPhase(state);
  const st = state.step;
  if (!st || st.type !== 'question' || state.phase.kind === 'playBreak' || state.phase.kind === 'finished') return shown;
  const q = st.question;
  assertPlayable(q);
  const written = numeralsFor(q) !== null;
  const pad = padFor(q, 0);
  return { ...shown, room: pad === TENS_ONES ? TENS_ONES_ROOM : pad, written, modelPlace: written && q.frame === null ? layoutPicture(modelFrame(q), 0) : null };
}

function presentPhase(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') return EMPTY;
  const q = st.question;
  assertPlayable(q);
  const f = q.fact;
  const numerals = numeralsFor(q);
  // The question's own picture, as it is before any answer. Hidden, it is the same frame laid
  // out empty: its place and size are kept, and the page holds no counter to read.
  const own = (counters: 'shown' | 'hidden'): Presentation['picture'] =>
    q.frame === null ? null : { layout: layoutPicture(q.frame, q.showCounters && counters === 'shown' ? total(f) : 0), counters };
  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
      // Flash frame declares no presentation steps.
      return { ...EMPTY, picture: own('hidden'), numerals };
    case 'ready':
      return { ...EMPTY, picture: own('hidden'), numerals, prompt: [LINES.look()] };
    case 'flash':
      return { ...EMPTY, picture: own('shown'), numerals };
    case 'answer': {
      const pad = padFor(q, phase.part);
      if (phase.helped) return { ...EMPTY, picture: model(q, false), numerals, prompt: askAgain(q, phase.part), pad };
      // A later part comes after a right first part: the counters come back.
      const picture = phase.part > 0 ? own('shown') : own(q.flashMs !== null ? 'hidden' : 'shown');
      return { ...EMPTY, picture, numerals, prompt: ask(q, phase.part), pad };
    }
    case 'showAnswer': {
      const answer = q.expected[phase.part]!;
      const asksCount = q.showCounters && phase.part === 0;
      return {
        ...EMPTY,
        picture: model(q, !asksCount),
        numerals,
        prompt: asksCount && f.kind === 'see' ? [LINES.itIs(answer)] : [LINES.itIs(answer), ...restate(f, true)],
      };
    }
    case 'celebrate': {
      const [a, b, t] = sum(f);
      return {
        ...EMPTY,
        picture: model(q, true),
        prompt: restate(f),
        celebration: [num(a), plus, num(b), eq, num(t)],
      };
    }
    case 'moveOn': {
      // After a second miss the model was already in view; otherwise nothing is revealed.
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...EMPTY, picture: fixed ? model(q, false) : own('hidden'), numerals, prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}
