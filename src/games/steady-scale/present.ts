/**
 * What Steady scale shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers. See docs/teaching/steady-scale.md.
 *
 * A statement is written along the beam of a scale that stands for its equal sign, each side over its pan.
 * The counters and numerals stages ask what each side that adds is worth (the pad; the total is then written
 * under that pan), then whether the statement is true or false (the two verdict keys); the scale is held by
 * its stands until the verdict, then let go: balanced, or tipped toward the side worth more. The missing
 * stage asks what the whole side is worth, if it adds, then the missing number that keeps the scale balanced.
 *
 * The page holds no answer: a false statement is drawn exactly as a true one, only its numbers (and at the
 * counters stage its counters) differ, and each verdict key sends one fixed value (BALANCE_CHOICE).
 *
 * After a wrong first try the model is shown and the same part asked again: a wrong total lifts that pan's
 * cover (at the counters stage its counters are already in view, highlighted); a wrong verdict lets the
 * scale go and lifts the covers; a wrong missing number lifts the covers, puts the whole side's counters on
 * its pan and only the number written on the other, and lets the scale go, tipped toward the whole side.
 *
 * It reads only the runner’s phase, its progress and the question (`QuestionSpec`), never the plan step's
 * meta, so a delayed check looks and sounds exactly like practice until the child answers (tested). The
 * progress is read only after an answer: whether an earlier part was missed (a cover lifted as help stays
 * lifted) and whether a question that ended without a celebration was answered to its end.
 */
import { BALANCE_CHOICE, getSkill, type Fact, type QuestionSpec } from '../../engine';
import { capacity, isPictureKind, type BeamState, type PanInput, type PictureKind, type Side } from '../../pictures';
import { beamFor } from '../../pictures';
import type { RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import { box, eq, num, plus, type Pad, type Token } from '../shared/view';

type BalanceFact = Extract<Fact, { kind: 'balance' }>;

/** One answer part: what a side that adds is worth, the verdict, or the missing number. */
export type ScalePart = { readonly kind: 'sum'; readonly side: Side } | { readonly kind: 'verdict' } | { readonly kind: 'missing' };

export interface Presentation {
  /** The plan step's place in the session: the scale on the page moves only within one question. */
  readonly step: number;
  readonly kind: PictureKind;
  readonly first: PanInput;
  readonly second: PanInput;
  readonly beam: BeamState;
  /** The side asked about, or shown as help. */
  readonly highlight: Side | null;
  /** What is written along the beam: each side over its pan, the equal sign over the stand between. */
  readonly statement: { readonly first: readonly Token[]; readonly second: readonly Token[] };
  /** The two verdict keys answer now (the verdict part only). */
  readonly verdict: boolean;
  /** The number pad, or null when it is not asked. */
  readonly pad: Pad | null;
  /** The pad's place, kept at its size all question long, so nothing above it moves. */
  readonly room: Pad;
  /** Said on entering this state; the repeat button says it again. */
  readonly prompt: Utterance | null;
  /** The maths restated by a celebration, one or two true equations; null before the end. */
  readonly celebration: readonly (readonly Token[])[] | null;
}

const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const SIDES: readonly Side[] = ['first', 'second'];

/** The question's statement as the child meets it, and its parts. */
interface Reading {
  readonly fact: BalanceFact;
  readonly kind: PictureKind;
  readonly missing: boolean;
  /** Each side's numbers: as written (counters, numerals), or the true statement (missing). */
  readonly sides: Readonly<Record<Side, readonly number[]>>;
  /** Missing stage: the side with the missing number, and the missing number's place in it (0 or 1). */
  readonly blank: { readonly side: Side; readonly at: number } | null;
  readonly parts: readonly ScalePart[];
}

function written(f: BalanceFact): { first: readonly number[]; second: readonly number[] } {
  const all = [...f.left, ...f.right].map((n, i) => (i === f.place && f.instead !== null ? f.instead : n));
  return { first: all.slice(0, f.left.length), second: all.slice(f.left.length) };
}

function read(q: QuestionSpec): Reading | null {
  const f = q.fact;
  if (f.kind !== 'balance') return null;
  const def = getSkill(q.skill);
  if (def.game !== 'steady-scale' || def.frame === null || !isPictureKind(def.frame)) return null;
  const kind = def.frame;
  if (q.stage === 'missing') {
    const side: Side = f.place < f.left.length ? 'first' : 'second';
    const at = side === 'first' ? f.place : f.place - f.left.length;
    const sides = { first: f.left, second: f.right };
    if (sides[side].length !== 2) return null;
    const whole: Side = side === 'first' ? 'second' : 'first';
    const parts: ScalePart[] = [...(sides[whole].length === 2 ? [{ kind: 'sum', side: whole } as const] : []), { kind: 'missing' }];
    return { fact: f, kind, missing: true, sides, blank: { side, at }, parts };
  }
  if (q.stage !== 'counters' && q.stage !== 'numerals') return null;
  const sides = written(f);
  const parts: ScalePart[] = [...SIDES.filter((s) => sides[s].length === 2).map((side) => ({ kind: 'sum', side }) as const), { kind: 'verdict' }];
  return { fact: f, kind, missing: false, sides, blank: null, parts };
}

/** The answer to each part, as the game asks it. */
function answers(r: Reading): number[] {
  return r.parts.map((p) => {
    if (p.kind === 'sum') return total(r.sides[p.side]);
    if (p.kind === 'verdict') return total(r.sides.first) === total(r.sides.second) ? BALANCE_CHOICE.true : BALANCE_CHOICE.false;
    return r.sides[r.blank!.side][r.blank!.at]!;
  });
}

/**
 * Whether Steady scale can present this question: a statement of one of its skills, at the counters, numerals
 * or missing stage, never flashed, with the engine's answers being the ones this game asks, each side within
 * what a pan holds. Anything else is a bug in the plan or the game.
 */
export function canPresent(q: QuestionSpec): boolean {
  const r = read(q);
  if (!r || q.flashMs !== null) return false;
  const counters = q.stage === 'counters';
  if (q.showCounters !== counters || q.frame !== (counters ? r.kind : null)) return false;
  if (JSON.stringify(answers(r)) !== JSON.stringify(q.expected)) return false;
  const all = [...r.sides.first, ...r.sides.second];
  return all.every((n) => Number.isInteger(n) && n >= 1) && SIDES.every((s) => total(r.sides[s]) <= capacity(r.kind));
}

function assertPlayable(q: QuestionSpec): Reading {
  const r = canPresent(q) ? read(q) : null;
  if (!r) throw new Error(`Steady scale cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
  return r;
}

/** Totals and missing numbers are answered on a pad from 0 to as many as a pan holds. */
export function padFor(q: QuestionSpec): Pad {
  return { min: 0, max: capacity(assertPlayable(q).kind) };
}

/** The parts the question asks, in order. */
export function partsOf(q: QuestionSpec): readonly ScalePart[] {
  return assertPlayable(q).parts;
}

const sideTokens = (side: readonly number[], blankAt: number | null): Token[] => {
  const t = (i: number): Token => (i === blankAt ? box : num(side[i]!));
  return side.length === 2 ? [t(0), plus, t(1)] : [t(0)];
};

export function present(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') throw new Error('Steady scale presents only a question');
  const q = st.question;
  const r = assertPlayable(q);
  const { sides, parts, blank, kind } = r;
  const phase = state.phase;
  if (phase.kind === 'playBreak' || phase.kind === 'finished') throw new Error('Steady scale presents only a question');
  const room: Pad = { min: 0, max: capacity(kind) };
  const value = (s: Side) => total(sides[s]);
  const other = (s: Side): Side => (s === 'first' ? 'second' : 'first');

  // Where the question stands. `part` is the part being asked or shown; `done` that every part was answered.
  const part = phase.kind === 'answer' || phase.kind === 'showAnswer' ? phase.part : null;
  const helped = (phase.kind === 'answer' && phase.helped) || phase.kind === 'showAnswer';
  /** The question went on to its end: celebrated, or ended without one after a fix (a miss on a check reveals nothing). */
  const done = phase.kind === 'celebrate' || (phase.kind === 'moveOn' && state.progress.secondTryCorrect !== null);
  const current = part === null ? null : parts[part]!;
  const last = parts[parts.length - 1]!;
  /** The end of the question, shown: the scale let go, every cover lifted, every total written. */
  const shown = done || (current === last && helped);
  /**
   * A part before the current one was missed and fixed (or shown): the help it brought stays in view. Only
   * practice gets there; which earlier part it was is not kept, so every earlier side's cover stays lifted.
   */
  const missedBefore = part !== null && state.progress.secondTryCorrect !== null;
  const sumAnswered = (s: Side) => {
    if (done) return true;
    const i = parts.findIndex((p) => p.kind === 'sum' && p.side === s);
    if (i < 0) return true; // a side of one number: it is written
    // Ended without the rest (a miss on a check): the parts before the one missed were answered.
    if (part === null) return phase.kind === 'moveOn' && i < state.progress.reached;
    return i < part || (i === part && phase.kind === 'showAnswer');
  };
  const sumHelped = (s: Side) => {
    const i = parts.findIndex((p) => p.kind === 'sum' && p.side === s);
    if (i < 0 || part === null) return false;
    return (i === part && helped) || (i < part && missedBefore);
  };

  // The pans.
  const covered = (s: Side) => q.stage !== 'counters' && !shown && !sumHelped(s);
  const pan = (s: Side): PanInput => {
    if (!blank || s !== blank.side) return { count: value(s), covered: covered(s), total: sumAnswered(s) ? value(s) : null };
    // The side with the missing number: only its known number until the number is found or shown.
    const found = done || (current?.kind === 'missing' && phase.kind === 'showAnswer');
    const known = sides[s][1 - blank.at]!;
    return { count: found ? value(s) : known, covered: covered(s), total: found ? value(s) : null };
  };
  const first = pan('first');
  const second = pan('second');
  const beam: BeamState = shown ? beamFor(first.count, second.count) : 'held';

  const highlight: Side | null = current?.kind === 'sum' ? current.side : current?.kind === 'missing' ? blank!.side : null;
  const statement = {
    first: sideTokens(sides.first, blank?.side === 'first' ? blank.at : null),
    second: sideTokens(sides.second, blank?.side === 'second' ? blank.at : null),
  };

  // The lines.
  const holds = value('first') === value('second');
  const check = LINES.scaleCheck(sides.first, sides.second);
  const ask = (p: ScalePart): Utterance => {
    if (p.kind === 'sum') return [LINES.whatsPlus(sides[p.side][0]!, sides[p.side][1]!)];
    if (p.kind === 'verdict') return LINES.trueOrFalse(sides.first, sides.second);
    const b = blank!;
    return LINES.missingAsk(sides[other(b.side)], sides[b.side][1 - b.at]!, b.at === 0, b.side === 'first');
  };
  const answerShown = (p: ScalePart): Utterance => {
    if (p.kind === 'sum') {
      const [a, b] = sides[p.side] as [number, number];
      return [LINES.itIs(a + b), LINES.plusIs(a, b, a + b)];
    }
    if (p.kind === 'verdict') return [LINES.itsVerdict(holds), ...check];
    return [LINES.itIs(sides[blank!.side][blank!.at]!), LINES.statement(sides.first, sides.second)];
  };

  // The celebration card: true equations only. A true statement as it stands; a false one, each side that
  // adds with its worth (3 + 2 = 5 for 3 + 2 = 4).
  const celebration: Token[][] = holds
    ? [[...sideTokens(sides.first, null), eq, ...sideTokens(sides.second, null)]]
    : SIDES.filter((s) => sides[s].length === 2).map((s) => [...sideTokens(sides[s], null), eq, num(value(s))]);

  const base = { step: state.index, kind, first, second, beam, highlight, statement, room, verdict: false, pad: null, prompt: null, celebration: null };
  switch (phase.kind) {
    case 'present':
    case 'ready':
    case 'flash':
      // Nothing is presented before the question and nothing flashes in this game.
      return base;
    case 'answer': {
      const p = parts[phase.part]!;
      const keys = p.kind === 'verdict';
      const prompt = phase.helped ? [LINES.letsLookTogether(), ...ask(p)] : ask(p);
      return { ...base, verdict: keys, pad: keys ? null : room, prompt };
    }
    case 'showAnswer':
      return { ...base, prompt: answerShown(parts[phase.part]!) };
    case 'celebrate':
      return { ...base, prompt: r.missing ? check : [LINES.verdict(holds), ...check], celebration };
    case 'moveOn':
      return { ...base, prompt: [LINES.nextOne()] };
  }
}
