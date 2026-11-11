/**
 * What Bond builder shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers.
 *
 * Every question is a number bond, asked in his words (docs/teaching/rules.md
 * R6 to R8): "The total is 5. One part is 2. What's the other part?". Those words
 * are said only where the screen labels the total and the parts (R55): on every
 * stage but the missing one, a joined number bond with its circles labelled
 * (R52 to R54), and on the missing stage the equation's numbers labelled.
 * It reads only the runner's phase and the question (`QuestionSpec`), never the
 * plan step's meta, so a delayed check or placement question looks and sounds
 * exactly like practice until the child answers (tested).
 *
 * The counters stage is predict, then check: all the counters, "Here are 5.",
 * an untimed tap, the part moves out as one group and the rest is covered,
 * then the question. Those are presentation steps (see `presentSteps`): they
 * happen before the question is asked, so nothing moves once it is.
 */
import { factsForSkill, getSkill, type Fact, type QuestionSpec } from '../../engine';
import { BOND_BLANK, BOND_UNKNOWN, bondNum, layoutSplit, type Bond, type SplitFrame, type SplitLayout, type SplitState } from '../../pictures';
import { currentPresentStep, type PresentStep, type RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import { box, eq, labelled, num, plus, type Pad, type Token } from '../shared/view';

/** How long the part takes to move out after the tap, before the question is asked. A display time, not a flash. */
export const SPLIT_MOVE_MS = 600;

/**
 * The one picture Bond builder draws, at one size throughout a question: the
 * skill's frame, with the part's own place beside it. `state` says what it
 * shows (see `SplitState`); only valid states can be built.
 */
export interface Picture {
  readonly layout: SplitLayout;
  readonly state: SplitState;
}

export interface Presentation {
  readonly picture: Picture | null;
  /**
   * The number bond, joined and labelled (R52 to R55): the total on top, the given
   * part below on the left (where the part's place is) and the other part on the
   * right. On every stage but the missing one, in every state but the celebration.
   * The blank stage writes no numbers in it (they are only said).
   */
  readonly bond: Bond | null;
  /** An equation with a missing part. */
  readonly numerals: readonly Token[] | null;
  /** Said on entering this state; the repeat button says it again. */
  readonly prompt: Utterance | null;
  readonly pad: Pad | null;
  /**
   * The pad this question answers on, from the question alone: its place is
   * kept at this size while nothing is asked, so the picture never moves.
   */
  readonly room: Pad | null;
  /**
   * On a question written in numerals (the numerals and missing stages), in every
   * state of it: the model's layout. Its place is kept, empty, while the model is
   * not shown, so nothing jumps when it appears.
   */
  readonly modelPlace: SplitLayout | null;
  /** How a written question is written, in every state of it: as a bond (the numerals stage) or as an equation (the missing stage). */
  readonly writtenAs: 'bond' | 'equation' | null;
  /** The maths restated by a celebration. */
  readonly celebration: readonly Token[] | null;
}

type BondFact = Extract<Fact, { kind: 'bond' }>;
type JoinFact = Extract<Fact, { kind: 'join' }>;
type BondQuestion = QuestionSpec & { readonly fact: BondFact | JoinFact };

/** The total and the part on the left (the part's place), for a missing part or a join alike. */
const partsOf = (f: BondFact | JoinFact) => (f.kind === 'bond' ? { total: f.total, part: f.part } : { total: f.a + f.b, part: f.a });

const isSplitFrame = (f: string | null): f is SplitFrame => f === 'five-frame' || f === 'ten-frame';

/** The skill's own frame, used for the model even when the question shows none. */
function modelFrame(q: QuestionSpec): SplitFrame {
  const f = getSkill(q.skill).frame;
  if (!isSplitFrame(f)) throw new Error(`no split picture for ${f}`);
  return f;
}

/** The counters stage of a missing part: the whole is shown, then split by the child's tap. (A join shows its two parts at once.) */
const tapsToSplit = (q: QuestionSpec) => q.showCounters && q.flashMs === null && q.fact.kind === 'bond';

/** Bond builder's presentation steps: on the counters stage, the tap to split, then the move. */
export function presentSteps(q: QuestionSpec): readonly PresentStep[] {
  return tapsToSplit(q) ? [{ kind: 'tap' }, { kind: 'wait', ms: SPLIT_MOVE_MS }] : [];
}

/** Whether Bond builder can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  if (f.kind !== 'bond' && f.kind !== 'join') return false;
  if (q.frame !== null && !isSplitFrame(q.frame)) return false;
  const { total, part } = partsOf(f);
  if (q.expected.length !== 1 || q.expected[0] !== (f.kind === 'join' ? total : total - part)) return false;
  // A join has no speed stage: it is the first, plainest bond form.
  if (f.kind === 'join' && q.flashMs !== null) return false;
  try {
    const frame = modelFrame(q);
    if (q.frame !== null && q.frame !== frame) return false;
    layoutSplit(frame, total, part);
    return total <= padFor(q).max;
  } catch {
    return false;
  }
}

function assertPlayable(q: QuestionSpec): asserts q is BondQuestion {
  if (!canPresent(q)) throw new Error(`Bond builder cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

/** The pad: 0 up to the skill's largest total. */
export function padFor(q: QuestionSpec): Pad {
  const totals = factsForSkill(q.skill).map((f) => (f.kind === 'bond' ? f.total : f.kind === 'join' ? f.a + f.b : 0));
  return { min: 0, max: Math.max(...totals) };
}

const EMPTY: Presentation = { picture: null, bond: null, numerals: null, prompt: null, pad: null, room: null, modelPlace: null, writtenAs: null, celebration: null };

export function present(state: RunnerState): Presentation {
  const shown = presentPhase(state);
  const st = state.step;
  if (!st || st.type !== 'question' || state.phase.kind === 'playBreak' || state.phase.kind === 'finished') return shown;
  const q = st.question;
  assertPlayable(q);
  const written = q.equation !== 'none' && q.frame === null;
  return {
    ...shown,
    room: padFor(q),
    modelPlace: written ? layoutSplit(modelFrame(q), partsOf(q.fact).total, partsOf(q.fact).part) : null,
    writtenAs: !written ? null : q.equation === 'numerals' ? 'bond' : 'equation',
  };
}

function presentPhase(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') return EMPTY;
  const q = st.question;
  assertPlayable(q);
  if (q.fact.kind === 'join') return presentJoin(state, q, q.fact);
  const { total, part } = q.fact;
  const rest = total - part;
  const frame = modelFrame(q);
  const flashes = q.flashMs !== null;
  const layout = layoutSplit(frame, total, part);
  const picture = (state: SplitState): Picture => ({ layout, state });
  /** The counters model: both parts, nothing covered. */
  const model = picture({ kind: 'uncovered' });

  // The bond: on every stage but the missing one (whose equation is labelled instead). The blank stage writes no numbers.
  const spoken = q.frame !== null && !q.showCounters;
  const bondOf = (other: 'unknown' | 'answer' | 'blank'): Bond | null =>
    q.equation === 'missing-part'
      ? null
      : {
          total: spoken ? BOND_BLANK : bondNum(total),
          parts: [other === 'blank' || spoken ? BOND_BLANK : bondNum(part), other === 'answer' ? bondNum(rest) : other === 'unknown' ? BOND_UNKNOWN : BOND_BLANK],
          labels: 'total-and-parts',
        };
  // What the question itself shows while it is asked, before any reveal.
  const base: Presentation = {
    ...EMPTY,
    picture: tapsToSplit(q)
      ? picture({ kind: 'covered', moveMs: null })
      : flashes
        ? picture({ kind: 'hidden' })
        : q.frame !== null
          ? picture({ kind: 'empty' })
          : null,
    bond: bondOf('unknown'),
    numerals: q.equation === 'missing-part' ? [labelled(num(part), 'part'), plus, labelled(box, 'part'), eq, labelled(num(total), 'total')] : null,
  };
  // The question, as asked again with the model in view: the bond sentence (R8), at every stage.
  const again: Utterance = LINES.bondAsk(total, part);
  const ask: Utterance = spoken ? LINES.blankBond(total, part) : again;
  // Once the answer is shown, the bond shows it too, every number written.
  const answered = (b: Bond | null): Bond | null => (b === null ? null : { total: bondNum(total), parts: [bondNum(part), bondNum(rest)], labels: 'total-and-parts' });
  // Equal parts: first the parts, as the card (3 + 3 = 6) and the bond show them, then the same as groups (R6, R14).
  const restated: Utterance = part === rest ? [LINES.makes(part, rest, total), LINES.groupsOf(part, total)] : [LINES.makes(part, rest, total)];

  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
      // The tap step shows the whole to be tapped; the wait step shows the part moving out.
      if (currentPresentStep(state)?.kind === 'tap') {
        // Before the split, only the total is known.
        return { ...base, picture: picture({ kind: 'whole', tap: true }), bond: bondOf('blank'), prompt: [LINES.hereAre(total)] };
      }
      return { ...base, picture: picture({ kind: 'covered', moveMs: SPLIT_MOVE_MS }) };
    case 'ready':
      return { ...base, prompt: [LINES.look()] };
    case 'flash':
      return { ...base, picture: picture({ kind: 'covered', moveMs: null }) };
    case 'answer':
      if (phase.helped) return { ...base, picture: model, prompt: [LINES.letsLookTogether(), ...again], pad: padFor(q) };
      return { ...base, prompt: ask, pad: padFor(q) };
    case 'showAnswer':
      return { ...base, picture: model, bond: answered(base.bond), prompt: [LINES.itIs(rest), LINES.makes(part, rest, total)] };
    case 'celebrate':
      // Only the model and the maths restated, as in Flash frame: the numerals give way to the celebration.
      return { ...EMPTY, picture: model, prompt: restated, celebration: [num(part), plus, num(rest), eq, num(total)] };
    case 'moveOn': {
      // After a fix the model was already in view; an unhelped miss reveals nothing.
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...base, picture: fixed ? model : base.picture, bond: fixed ? answered(base.bond) : base.bond, prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}

/**
 * Two parts to the total (rules R103 to R105), the plainer bond form, asked
 * first: both parts in view, the part in its own place and the other in the
 * frame, and the bond with the total a question mark. "One part is 2. The other
 * part is 3. What's the total?". Nothing is tapped or moved first: nothing is hidden.
 */
function presentJoin(state: RunnerState, q: QuestionSpec, f: JoinFact): Presentation {
  const { a, b } = f;
  const total = a + b;
  const layout = layoutSplit(modelFrame(q), total, a);
  const picture = (s: SplitState): Picture => ({ layout, state: s });
  const model = picture({ kind: 'uncovered' });
  const spoken = q.frame !== null && !q.showCounters;
  const bond = (answer: boolean): Bond => ({
    total: answer ? bondNum(total) : BOND_UNKNOWN,
    parts: spoken && !answer ? [BOND_BLANK, BOND_BLANK] : [bondNum(a), bondNum(b)],
    labels: 'total-and-parts',
  });
  const base: Presentation = {
    ...EMPTY,
    picture: q.showCounters ? model : q.frame !== null ? picture({ kind: 'empty' }) : null,
    bond: q.equation === 'missing-part' ? null : bond(false),
    numerals: q.equation === 'missing-part' ? [labelled(num(a), 'part'), plus, labelled(num(b), 'part'), eq, labelled(box, 'total')] : null,
  };
  const again = LINES.joinAsk(a, b);
  const ask = spoken ? LINES.blankJoin(a, b) : again;
  const restated: Utterance = a === b ? [LINES.makes(a, b, total), LINES.groupsOf(a, total)] : [LINES.makes(a, b, total)];
  const answered = base.bond === null ? null : bond(true);
  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
    case 'ready':
    case 'flash':
      return base;
    case 'answer':
      if (phase.helped) return { ...base, picture: model, prompt: [LINES.letsLookTogether(), ...again], pad: padFor(q) };
      return { ...base, prompt: ask, pad: padFor(q) };
    case 'showAnswer':
      return { ...base, picture: model, bond: answered, prompt: [LINES.itIs(total), LINES.makes(a, b, total)] };
    case 'celebrate':
      return { ...EMPTY, picture: model, prompt: restated, celebration: [num(a), plus, num(b), eq, num(total)] };
    case 'moveOn': {
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...base, picture: fixed ? model : base.picture, bond: fixed ? answered : base.bond, prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}
