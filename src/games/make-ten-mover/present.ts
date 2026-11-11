/**
 * What Make-ten mover shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers. See docs/teaching/make-ten-mover.md.
 *
 * Only adding across 10 (`g1-add-across-10`) is built. 8 + 6: 8 on a ten frame
 * and 6 beside it in its own place. At the counters stage the child first says
 * how many of the 6 fill the ten (2); then those 2 move as one group and fill
 * the frame, the full ten turns the tens colour, and only then is the total
 * asked ("10 and 4 make how many?"). The move is a step between the two parts
 * (`partSteps`), so nothing moves while a question is asked.
 *
 * It reads only the runner's phase, the part the question has reached and the
 * question (`QuestionSpec`), never the plan step's meta, so a delayed check
 * looks and sounds exactly like practice until the child answers (tested).
 */
import { getSkill, type Fact, type QuestionSpec } from '../../engine';
import { layoutMakeTen, type MakeTenLayout, type MakeTenState } from '../../pictures';
import type { PartSteps, RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import { box, eq, num, plus, type Pad, type Token } from '../shared/view';

/** How long the group takes to fill the ten, before the total is asked. A display time, as Bond builder's split. */
export const GROUP_MOVE_MS = 600;

/** The one picture Make-ten mover draws, at one size throughout a question. */
export interface Picture {
  readonly layout: MakeTenLayout;
  readonly state: MakeTenState;
}

export interface Presentation {
  readonly picture: Picture | null;
  /** The equation: 8 + 6 = ☐ (numerals) or 8 + ☐ = 14 (missing). */
  readonly numerals: readonly Token[] | null;
  /** Said on entering this state; the repeat button says it again. */
  readonly prompt: Utterance | null;
  readonly pad: Pad | null;
  /**
   * The largest pad this question answers on, from the question alone: its place
   * is kept at this size all question long, so nothing above it moves.
   */
  readonly room: Pad | null;
  /** Whether the question is written in numerals (the numerals and missing stages), in every state of it. */
  readonly written: boolean;
  /** On a written question, in every state of it: the model's layout, its place kept empty until it is shown. */
  readonly modelPlace: MakeTenLayout | null;
  /** The maths restated by a celebration. */
  readonly celebration: readonly Token[] | null;
}

type AddFact = Extract<Fact, { kind: 'add' }>;
type AddQuestion = QuestionSpec & { readonly fact: AddFact };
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

/** The answer parts for each stage: how many fill the ten and the total, the total, or the missing number. */
function expectedFor(shape: Shape, f: AddFact): number[] {
  if (shape === 'counters') return [10 - f.a, f.a + f.b];
  return shape === 'missing' ? [f.b] : [f.a + f.b];
}

/** Whether Make-ten mover can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  if (f.kind !== 'add') return false;
  const shape = shapeOf(q);
  if (shape === null) return false;
  if (q.frame !== null && q.frame !== getSkill(q.skill).frame) return false;
  const expected = expectedFor(shape, f);
  if (q.expected.length !== expected.length || q.expected.some((v, i) => v !== expected[i])) return false;
  try {
    return layoutMakeTen(f.a, f.b).tens === 0;
  } catch {
    return false;
  }
}

function assertPlayable(q: QuestionSpec): asserts q is AddQuestion {
  if (!canPresent(q)) throw new Error(`Make-ten mover cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

const shape = (q: QuestionSpec): Shape => shapeOf(q)!;

/** The pad for an answer part: 0 to 10 for how many fill the ten and for a missing number, 0 to 20 for a total. */
export function padFor(q: QuestionSpec, part: number): Pad {
  const s = shapeOf(q);
  const small = (s === 'counters' && part === 0) || s === 'missing';
  return { min: 0, max: small ? 10 : 20 };
}

/** Make-ten mover's steps between parts: at the counters stage, the group moves before the total is asked. */
export const partSteps: PartSteps = (q, part) => (shapeOf(q) === 'counters' && part === 1 ? [{ kind: 'wait', ms: GROUP_MOVE_MS }] : []);

const EMPTY: Presentation = { picture: null, numerals: null, prompt: null, pad: null, room: null, written: false, modelPlace: null, celebration: null };

export function present(state: RunnerState): Presentation {
  const shown = presentPhase(state);
  const st = state.step;
  if (!st || st.type !== 'question' || state.phase.kind === 'playBreak' || state.phase.kind === 'finished') return shown;
  const q = st.question;
  assertPlayable(q);
  const written = q.frame === null;
  const room = q.expected.map((_, part) => padFor(q, part)).reduce((a, b) => (b.max > a.max ? b : a));
  return { ...shown, room, written, modelPlace: written ? layoutMakeTen(q.fact.a, q.fact.b) : null };
}

function presentPhase(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') return EMPTY;
  const q = st.question;
  assertPlayable(q);
  const { a, b } = q.fact;
  const layout = layoutMakeTen(a, b);
  const { toTen, rest } = layout;
  const sum = a + b;
  const s = shape(q);
  const picture = (state: MakeTenState): Picture => ({ layout, state });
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
    if (s === 'counters') return part === 0 ? [LINES.hereAreTwo(a, b), LINES.needsToMake(a, 10)] : [LINES.makeHowMany(10, rest)];
    if (s === 'blank') return [LINES.pictureTwo(a, b), LINES.makeHowMany(a, b)];
    if (s === 'numerals') return [LINES.makeHowMany(a, b)];
    return LINES.missingSee(a, sum);
  };
  /** The model a helped part shows: the empty boxes outlined, 8 and the unsplit 6, or the made ten and the rest. */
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
          ? [LINES.lookAtEmptyBoxes(), LINES.needsToMake(a, 10)]
          : [LINES.letsLookTogether(), ...(s === 'counters' ? ask(1) : s === 'blank' ? [LINES.makeHowMany(a, b)] : ask(0))];
      return { ...asked(phase.part), picture: model(phase.part), prompt: again, pad };
    }
    case 'showAnswer': {
      const fillsTen = s === 'counters' && phase.part === 0;
      const prompt: Utterance = fillsTen
        ? [LINES.itIs(toTen), LINES.makes(a, toTen, 10)]
        : s === 'missing'
          ? [LINES.itIs(b), LINES.makes(a, b, sum)]
          : [LINES.itIs(sum), LINES.makes(10, rest, sum)];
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
