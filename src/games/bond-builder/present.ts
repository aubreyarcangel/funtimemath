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
import { box, eq, labelled, minus, num, plus, type Pad, type Token } from '../shared/view';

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
/** Grade 2: tens as units, put together or taken away (docs/teaching/bond-builder.md, "Tens"). */
type JoinTensFact = Extract<Fact, { kind: 'join-tens' }>;
type TakeTensFact = Extract<Fact, { kind: 'take-tens' }>;
type SplitFact = BondFact | JoinFact | JoinTensFact | TakeTensFact;
type BondQuestion = QuestionSpec & { readonly fact: SplitFact };
const isSplitFact = (f: Fact): f is SplitFact => f.kind === 'bond' || f.kind === 'join' || f.kind === 'join-tens' || f.kind === 'take-tens';

/** The total and the part on the left (the part's place), for a missing part or a join alike. */
const partsOf = (f: SplitFact) => (f.kind === 'bond' ? { total: f.total, part: f.part } : f.kind === 'take-tens' ? { total: f.total, part: f.take } : { total: f.a + f.b, part: f.a });
/** What one counter stands for. */
const unitOf = (f: SplitFact): 1 | 10 => (f.kind === 'join-tens' || f.kind === 'take-tens' ? 10 : 1);
const layoutOf = (frame: SplitFrame, f: SplitFact): SplitLayout => layoutSplit(frame, partsOf(f).total / unitOf(f), partsOf(f).part / unitOf(f), unitOf(f));

const isSplitFrame = (f: string | null): f is SplitFrame => f === 'five-frame' || f === 'ten-frame';

/** The skill's own frame, used for the model even when the question shows none. */
function modelFrame(q: QuestionSpec): SplitFrame {
  const f = getSkill(q.skill).frame;
  if (!isSplitFrame(f)) throw new Error(`no split picture for ${f}`);
  return f;
}

/** The counters stage of a missing part: the whole is shown, then split by the child's tap. (A join shows its two parts at once.) */
const tapsToSplit = (q: QuestionSpec) => q.showCounters && q.flashMs === null && (q.fact.kind === 'bond' || q.fact.kind === 'take-tens');

/** Bond builder's presentation steps: on the counters stage, the tap to split, then the move. */
export function presentSteps(q: QuestionSpec): readonly PresentStep[] {
  return tapsToSplit(q) ? [{ kind: 'tap' }, { kind: 'wait', ms: SPLIT_MOVE_MS }] : [];
}

/** Whether Bond builder can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  if (!isSplitFact(f)) return false;
  if (q.frame !== null && !isSplitFrame(q.frame)) return false;
  const { total, part } = partsOf(f);
  if (q.expected.length !== 1 || q.expected[0] !== (f.kind === 'join' || f.kind === 'join-tens' ? total : total - part)) return false;
  // A join has no speed stage: it is the first, plainest bond form.
  if (f.kind !== 'bond' && q.flashMs !== null) return false;
  // Tens have no blank stage, and at least a ten is in each part: their pad starts at 10.
  if (unitOf(f) === 10 && ((q.frame !== null && !q.showCounters) || part < 10 || total - part < 10)) return false;
  try {
    const frame = modelFrame(q);
    if (q.frame !== null && q.frame !== frame) return false;
    layoutOf(frame, f);
    return total <= padFor(q).max;
  } catch {
    return false;
  }
}

function assertPlayable(q: QuestionSpec): asserts q is BondQuestion {
  if (!canPresent(q)) throw new Error(`Bond builder cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

/** The pad: 0 up to the skill's largest total; tens on 10 to 100. */
export function padFor(q: QuestionSpec): Pad {
  if (isSplitFact(q.fact) && unitOf(q.fact) === 10) return { min: 10, max: 100, step: 10 };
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
    modelPlace: written ? layoutOf(modelFrame(q), q.fact) : null,
    // Taking tens away writes its equation at every stage, in the one place.
    writtenAs: q.fact.kind === 'take-tens' ? 'equation' : !written ? null : q.equation === 'numerals' ? 'bond' : 'equation',
  };
}

function presentPhase(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') return EMPTY;
  const q = st.question;
  assertPlayable(q);
  if (q.fact.kind === 'join' || q.fact.kind === 'join-tens') return presentJoin(state, q, q.fact);
  if (q.fact.kind === 'take-tens') return presentTakeTens(state, q, q.fact);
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
function presentJoin(state: RunnerState, q: QuestionSpec, f: JoinFact | JoinTensFact): Presentation {
  const { a, b } = f;
  const total = a + b;
  const layout = layoutOf(modelFrame(q), f);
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
  const tens = f.kind === 'join-tens';
  // Tens are counted as units: "3 tens and 4 tens make 7 tens.", then the numbers.
  const restated: Utterance = tens ? [LINES.tensMake(a, b), LINES.makes(a, b, total)] : a === b ? [LINES.makes(a, b, total), LINES.groupsOf(a, total)] : [LINES.makes(a, b, total)];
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
      return { ...base, picture: model, bond: answered, prompt: [LINES.itIs(total), ...(tens ? restated : [LINES.makes(a, b, total)])] };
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

/**
 * Tens taken from tens, 80 − 50: the same split, said as taking away. All the tens, an untimed tap, the 5 tens leave
 * together and the rest is covered: "80 take away 50. How many are left?". The equation is in view at every stage;
 * the missing stage writes it as the addition that undoes it, 50 + ☐ = 80, and asks the same number.
 */
function presentTakeTens(state: RunnerState, q: QuestionSpec, f: TakeTensFact): Presentation {
  const { total, take } = f;
  const left = total - take;
  const layout = layoutOf(modelFrame(q), f);
  const picture = (s: SplitState): Picture => ({ layout, state: s });
  const model = picture({ kind: 'uncovered' });
  const missing = q.equation === 'missing-part';
  const base: Presentation = {
    ...EMPTY,
    picture: q.showCounters ? picture({ kind: 'covered', moveMs: null }) : null,
    numerals: missing ? [labelled(num(take), 'part'), plus, labelled(box, 'part'), eq, labelled(num(total), 'total')] : [num(total), minus, num(take), eq, box],
  };
  const ask: Utterance = missing ? LINES.bondAsk(total, take) : LINES.takeAwayHowMany(total, take);
  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
      return currentPresentStep(state)?.kind === 'tap'
        ? { ...base, picture: picture({ kind: 'whole', tap: true }), prompt: [LINES.hereAre(total)] }
        : { ...base, picture: picture({ kind: 'covered', moveMs: SPLIT_MOVE_MS }) };
    case 'ready':
    case 'flash':
      return base;
    case 'answer':
      return phase.helped ? { ...base, picture: model, prompt: [LINES.letsLookTogether(), ...ask], pad: padFor(q) } : { ...base, prompt: ask, pad: padFor(q) };
    case 'showAnswer':
      return { ...base, picture: model, prompt: [LINES.itIs(left), LINES.tensLeft(total, take), LINES.takeAwayIs(total, take, left)] };
    case 'celebrate':
      return { ...EMPTY, picture: model, prompt: [LINES.tensLeft(total, take), LINES.takeAwayIs(total, take, left)], celebration: [num(total), minus, num(take), eq, num(left)] };
    case 'moveOn':
      return { ...base, picture: state.progress.secondTryCorrect !== null ? model : base.picture, prompt: [LINES.nextOne()] };
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}
