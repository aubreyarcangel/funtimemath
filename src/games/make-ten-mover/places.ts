/**
 * Make-ten mover's grade 2 questions (docs/teaching/make-ten-mover.md, "Grade 2"): what they show and say. Pure, as
 * present.ts is, which hands these skills here.
 *
 * - Three numbers (`g2-three-addends`), 6 + 5 + 4: "Which two make 10?", answered on a key for each pair; the pair comes
 *   together on one ten frame, and "What's a 10 and a 5 called?".
 * - Tens, then ones (`g2-add-two-digit`, `g2-add-two-digit-regroup`, `g2-add-three-two-digit`), 47 + 25: "What's 40 plus
 *   20?", "What's 7 plus 5?", "What's 60 plus 12?". The tens come together once they are answered, then the ones, which
 *   show the new ten they make.
 * - Taking away by tens and ones (`g2-subtract-two-digit`), 53 − 27: 3 is not enough to take away 7, so a ten is
 *   shifted first (the shift picture grade 1 knows); then the tens, the ones, and what is left. 53 − 21 has ones
 *   enough and shifts nothing.
 *
 * The equation is in view at both stages, with a place beside it for the work (a bond for each number and the steps). At
 * the counters stage each step is written as it is asked; at the numerals stage only the total is asked, and the work is
 * the help.
 */
import { PAIRS_OF_THREE, getSkill, onesOf, takePlacesFrom, tensOf, type Fact, type QuestionSpec } from '../../engine';
import { BOND_UNKNOWN, bondNum, layoutPlaces, layoutShiftTen, layoutTenPair, type Bond, type PlacesState, type ShiftTaken, type ShiftTenState, type TenPairState } from '../../pictures';
import { currentPresentStep, type PresentStep, type RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import { box, eq, minus, num, plus, type Token, type Work } from '../shared/view';
import { EMPTY, GROUP_MOVE_MS, HOLD_THEN_MOVE, SMALL_PAD, TEEN_PAD, TENS_ONES, TENS_PAD, moveStep, type AnswerPad, type Picture, type Presentation } from './common';

type ThreeFact = Extract<Fact, { kind: 'add-three' }>;
type AddFact = Extract<Fact, { kind: 'add-places' }>;
type TakeFact = Extract<Fact, { kind: 'take-places' }>;
type PlacesFact = ThreeFact | AddFact | TakeFact;

/** What each skill asks: its fact, how many numbers, and whether the ones make a new ten (null: either). */
const BUILT: Readonly<Record<string, { readonly kind: PlacesFact['kind']; readonly numbers: number; readonly newTen: boolean | null }>> = {
  'g2-three-addends': { kind: 'add-three', numbers: 3, newTen: null },
  'g2-add-two-digit': { kind: 'add-places', numbers: 2, newTen: false },
  'g2-add-two-digit-regroup': { kind: 'add-places', numbers: 2, newTen: true },
  'g2-add-three-two-digit': { kind: 'add-places', numbers: 3, newTen: true },
  'g2-subtract-two-digit': { kind: 'take-places', numbers: 2, newTen: null },
};

const isPlaces = (f: Fact): f is PlacesFact => f.kind === 'add-three' || f.kind === 'add-places' || f.kind === 'take-places';
const sum = (list: readonly number[]) => list.reduce((t, x) => t + x, 0);

/** One answer part: what it is, what the game says it is, and the pad it is answered on. */
interface Part {
  /** `pair`: which two make ten; `now`: the ones after a shift; then a place, and the whole. */
  readonly role: 'pair' | 'now' | 'tens' | 'ones' | 'total';
  readonly said: number;
  readonly pad: AnswerPad;
}

/** The parts asked. Each `said` comes from the picture's own layout, so an answer key the picture does not show is refused. */
function partsOf(q: QuestionSpec, f: PlacesFact): readonly Part[] {
  const picture = q.stage === 'counters';
  if (f.kind === 'add-three') {
    const { filled, moved, third } = layoutTenPair(f.numbers);
    const place = PAIRS_OF_THREE.findIndex(([i, j]) => i === Math.min(filled, moved) && j === Math.max(filled, moved)) + 1;
    const total: Part = { role: 'total', said: 10 + f.numbers[third]!, pad: TEEN_PAD };
    return picture ? [{ role: 'pair', said: place, pad: { pairs: PAIRS_OF_THREE.map(([i, j]) => [f.numbers[i], f.numbers[j]] as const) } }, total] : [total];
  }
  if (f.kind === 'add-places') {
    const { tens, ones } = layoutPlaces(f.numbers);
    const total: Part = { role: 'total', said: tens * 10 + ones, pad: TENS_ONES };
    // The ones on 0 to 20 whether or not they make a new ten, so the pad never says which.
    return picture ? [{ role: 'tens', said: tens * 10, pad: TENS_PAD }, { role: 'ones', said: ones, pad: TEEN_PAD }, total] : [total];
  }
  const { shifts, tens, ones } = shown(f);
  const [tensLeft, onesLeft] = [tens - tensOf(f.b), ones - onesOf(f.b)];
  const total: Part = { role: 'total', said: tensLeft + onesLeft, pad: TENS_ONES };
  if (!picture) return [total];
  return [...(shifts ? [{ role: 'now', said: ones, pad: TEEN_PAD } as const] : []), { role: 'tens', said: tensLeft, pad: TENS_PAD }, { role: 'ones', said: onesLeft, pad: SMALL_PAD }, total];
}

/** The tens and ones the picture shows to take b from, after any shift. */
function shown(f: TakeFact): { readonly shifts: boolean; readonly tens: number; readonly ones: number } {
  const { tens, ones } = layoutShiftTen(f.a);
  const { shifts } = takePlacesFrom(f.a, f.b);
  return shifts ? { shifts, tens: (tens - 1) * 10, ones: ones + 10 } : { shifts, tens: tens * 10, ones };
}

/** Whether this game can present a grade 2 question; null when it is not one of these skills. */
export function canPresentPlaces(q: QuestionSpec): boolean | null {
  const f = q.fact;
  const built = BUILT[q.skill];
  if (!built) return isPlaces(f) ? false : null;
  if (!isPlaces(f) || f.kind !== built.kind || q.flashMs !== null) return false;
  if (q.stage === 'counters' ? q.frame !== getSkill(q.skill).frame || !q.showCounters || q.equation !== 'none' : q.stage !== 'numerals' || q.frame !== null || q.showCounters || q.equation !== 'numerals') return false;
  const numbers = f.kind === 'take-places' ? [f.a, f.b] : f.numbers;
  if (numbers.length !== built.numbers) return false;
  if (built.newTen !== null && sum(numbers.map(onesOf)) >= 10 !== built.newTen) return false;
  if (f.kind === 'take-places' && (onesOf(f.b) === 0 || onesOf(f.a) === onesOf(f.b))) return false;
  try {
    const parts = partsOf(q, f);
    // A ten at least is left of the tens: the tens pad has no 0.
    if (parts.some((p) => p.role === 'tens' && (p.said < 10 || p.said > 90)) || (f.kind === 'take-places' && f.a - f.b < 10)) return false;
    return parts.length === q.expected.length && parts.every((p, i) => p.said === q.expected[i]);
  } catch {
    return false;
  }
}

export function padForPlaces(q: QuestionSpec, part: number): AnswerPad | null {
  return isPlaces(q.fact) ? partsOf(q, q.fact)[part]!.pad : null;
}

/**
 * The steps before part `part` (null: before the question), at the counters stage. Three numbers: the pair comes
 * together once it is named. Taking away: an untimed tap on the whole number, then, when it is needed, the shift.
 */
export function placesSteps(q: QuestionSpec, part: number | null): readonly PresentStep[] | null {
  const f = q.fact;
  if (!isPlaces(f)) return null;
  if (q.stage !== 'counters') return [];
  if (f.kind === 'add-three') return part === 1 ? HOLD_THEN_MOVE : [];
  if (f.kind === 'take-places' && part === null) return [{ kind: 'tap' }, ...(shown(f).shifts ? HOLD_THEN_MOVE : [])];
  return [];
}

const pairPicture = (f: ThreeFact, state: TenPairState): Picture => ({ kind: 'ten-pair', layout: layoutTenPair(f.numbers), state });
const rowsPicture = (f: AddFact, together: PlacesState['together'], asking: PlacesState['asking'] = null): Picture => ({ kind: 'places', layout: layoutPlaces(f.numbers), state: { together, asking } });
const takePicture = (f: TakeFact, state: ShiftTenState, taken?: ShiftTaken, tap = false): Picture => ({ kind: 'shift-ten', layout: layoutShiftTen(f.a), state, counters: 'shown', ...(taken ? { taken } : {}), ...(tap ? { tap } : {}) });

/** A step a + b (+ c) = total, or with the total a box. */
const adds = (list: readonly number[], total: Token): Token[] => [...list.flatMap((x, i) => (i === 0 ? [num(x)] : [plus, num(x)])), eq, total];
const parted = (x: number, tens = tensOf(x), ones = onesOf(x)): Bond => ({ total: bondNum(x), parts: [bondNum(tens), bondNum(ones)], labels: 'none' });

/**
 * The work: a bond for each number taken apart (three numbers leave no room for them) and the steps. `asked`: the part
 * being asked, whose number is a box, or a question mark in the bond; null, every number written. At the counters stage
 * the steps are written one by one as they are asked (`upTo`), so the panel builds up the way it is worked.
 */
function workOf(f: PlacesFact, asked: Part['role'] | null, upTo?: Part['role']): Work {
  const value = (role: Part['role'], v: number): Token => (asked === role ? box : num(v));
  const reached = (roles: readonly Part['role'][], steps: Work['steps']): Pick<Work, 'steps' | 'upTo'> => (upTo === undefined ? { steps } : { steps, upTo: roles.indexOf(upTo) + 1 });
  if (f.kind === 'add-three') {
    const { pair, third } = pairOf(f);
    const first = asked === 'pair' ? [box, plus, box, eq, num(10)] : adds(pair, num(10));
    return { bond: null, ...reached(['pair', 'total'], [first, adds([10, third], value('total', 10 + third))]) };
  }
  if (f.kind === 'add-places') {
    const [tens, ones] = [f.numbers.map(tensOf), f.numbers.map(onesOf)];
    const steps = reached(['tens', 'ones', 'total'], [adds(tens, value('tens', sum(tens))), adds(ones, value('ones', sum(ones))), adds([sum(tens), sum(ones)], value('total', sum(f.numbers)))]);
    return f.numbers.length === 2 ? { bond: parted(f.numbers[0]!), secondBond: parted(f.numbers[1]!), ...steps } : { bond: null, ...steps };
  }
  const { tens, ones } = shown(f);
  const [tb, ob] = [tensOf(f.b), onesOf(f.b)];
  const bond = parted(f.a, tens, ones);
  return {
    bond: asked === 'now' ? { ...bond, parts: [bond.parts[0], BOND_UNKNOWN] } : bond,
    ...reached(['tens', 'ones', 'total'], [
      [num(tens), minus, num(tb), eq, value('tens', tens - tb)],
      [num(ones), minus, num(ob), eq, value('ones', ones - ob)],
      adds([tens - tb, ones - ob], value('total', f.a - f.b)),
    ]),
  };
}

/** The two that make ten, in the order written, and the third number. */
function pairOf(f: ThreeFact): { readonly pair: readonly [number, number]; readonly third: number } {
  const { filled, moved, third } = layoutTenPair(f.numbers);
  return { pair: [f.numbers[Math.min(filled, moved)]!, f.numbers[Math.max(filled, moved)]!], third: f.numbers[third]! };
}

/** A written question's kept places: its model's picture, empty, and its work. Null for the other skills. */
export function placesModel(q: QuestionSpec): { readonly picture: Picture; readonly work: Work } | null {
  const f = q.fact;
  if (!isPlaces(f)) return null;
  const picture: Picture =
    f.kind === 'add-three' ? pairPicture(f, { kind: 'empty' }) : f.kind === 'add-places' ? rowsPicture(f, 'none') : { kind: 'shift-ten', layout: layoutShiftTen(f.a), state: { kind: 'before' }, counters: 'hidden' };
  return { picture, work: workOf(f, null) };
}

/** What one question says and draws, part by part. */
interface Script {
  /** The picture as `role` is asked. */
  readonly asked: (role: Part['role']) => Picture;
  /** The model shown with help on `role`, and with its answer. */
  readonly model: (role: Part['role']) => Picture;
  readonly ask: (role: Part['role']) => Utterance;
  readonly help: (role: Part['role']) => Utterance;
  /** After "It's 80.": why. */
  readonly because: (role: Part['role']) => Utterance;
  readonly celebrate: Utterance;
}

function threeScript(f: ThreeFact, written: boolean): Script {
  const { pair, third } = pairOf(f);
  const total = 10 + third;
  const at = (role: Part['role']) => pairPicture(f, role === 'pair' ? { kind: 'asked' } : { kind: 'made' });
  const makesTen = LINES.plusIs(pair[0], pair[1], 10);
  const askTotal = written ? LINES.whatsSum(f.numbers) : LINES.whatIsTenCalled(third);
  return {
    asked: at,
    model: at,
    ask: (role) => (role === 'pair' ? [LINES.hereAreAll(f.numbers), LINES.whichTwoMakeTen()] : [askTotal]),
    help: (role) => (role === 'pair' ? [LINES.lookAtEmptyBoxes(), LINES.whichTwoMakeTen()] : [LINES.letsLookTogether(), makesTen, askTotal]),
    because: (role) => (role === 'pair' ? [makesTen] : [LINES.tenIsCalled(third)]),
    celebrate: [makesTen, LINES.plusIs(10, third, total, true), LINES.sumIs(f.numbers, total)],
  };
}

function addScript(f: AddFact, written: boolean): Script {
  const { numbers } = f;
  const [tens, ones] = [numbers.map(tensOf), numbers.map(onesOf)];
  const both = [sum(tens), sum(ones)];
  const total = sum(numbers);
  const of = (role: Part['role']) => (role === 'tens' ? tens : role === 'ones' ? ones : both);
  const said = (role: Part['role']) => LINES.sumIs(of(role), sum(of(role)));
  return {
    asked: (role) => (role === 'tens' ? rowsPicture(f, 'rows', 'tens') : role === 'ones' ? rowsPicture(f, 'tens', 'ones') : rowsPicture(f, 'all')),
    // The place asked, its counters put together to be counted.
    model: (role) => (role === 'tens' ? rowsPicture(f, 'tens', 'tens') : role === 'ones' ? rowsPicture(f, 'all', 'ones') : rowsPicture(f, 'all')),
    ask: (role) => (written ? [LINES.whatsSum(numbers)] : [...(role === 'tens' ? [LINES.hereAreAll(numbers)] : []), LINES.whatsSum(of(role))]),
    help: (role) => (written ? [LINES.letsLookTogether(), said('tens'), said('ones'), LINES.whatsSum(numbers)] : [LINES.letsLookTogether(), LINES.whatsSum(of(role))]),
    because: (role) => [said(role)],
    celebrate: [said('total'), LINES.sumIs(numbers, total)],
  };
}

function takeScript(f: TakeFact, written: boolean): Script {
  const { a, b } = f;
  const { shifts, tens, ones } = shown(f);
  const [tb, ob] = [tensOf(b), onesOf(b)];
  const left = [tens - tb, ones - ob];
  const state: ShiftTenState = { kind: shifts ? 'shifted' : 'before' };
  /** What is crossed out before `role` is asked: the places already answered. */
  const before = (role: Part['role']): ShiftTaken => ({ tens: role === 'ones' || role === 'total' ? tb / 10 : 0, ones: role === 'total' ? ob : 0 });
  const took = (role: Part['role']) => (role === 'tens' ? LINES.takeAwayIs(tens, tb, tens - tb) : LINES.takeAwayIs(ones, ob, ones - ob));
  const question = (role: Part['role']): Utterance =>
    written
      ? LINES.takeAwayHowMany(a, b)
      : role === 'now'
        ? [LINES.howManyOnesNow()]
        : role === 'tens'
          ? [LINES.whatsTakeAway(tens, tb)]
          : role === 'ones'
            ? [LINES.whatsTakeAway(ones, ob)]
            : [LINES.whatsSum(left)];
  return {
    asked: (role) => takePicture(f, state, before(role)),
    model: (role) => takePicture(f, state, before(role === 'tens' ? 'ones' : role === 'ones' ? 'total' : role)),
    ask: (role) => (role === 'now' ? [LINES.notEnoughFor(onesOf(a), ob), LINES.shiftATen(), ...question(role)] : question(role)),
    help: (role) =>
      written
        ? [LINES.letsLookTogether(), ...(shifts ? [LINES.isAnd(a, tens, ones)] : []), took('tens'), took('ones'), ...question(role)]
        : [LINES.letsLookTogether(), ...question(role)],
    because: (role) => (role === 'now' ? [LINES.isAnd(a, tens, ones)] : role === 'total' ? [LINES.sumIs(left, a - b)] : [took(role)]),
    celebrate: [...(shifts ? [LINES.isAnd(a, tens, ones)] : []), LINES.sumIs(left, a - b), LINES.takeAwayIs(a, b, a - b)],
  };
}

/** What a grade 2 question shows and says in this state; null for the other skills. */
export function presentPlaces(state: RunnerState, q: QuestionSpec): Presentation | null {
  const f = q.fact;
  if (!isPlaces(f)) return null;
  if (!canPresentPlaces(q)) throw new Error(`Make-ten mover cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
  const written = q.stage === 'numerals';
  const parts = partsOf(q, f);
  const script = f.kind === 'add-three' ? threeScript(f, written) : f.kind === 'add-places' ? addScript(f, written) : takeScript(f, written);
  const numerals: readonly Token[] = f.kind === 'take-places' ? [num(f.a), minus, num(f.b), eq, box] : adds(f.numbers, box);
  const asked = (role: Part['role']): Presentation => ({ ...EMPTY, picture: written ? null : script.asked(role), numerals, work: written ? null : workOf(f, role, role) });
  /** With its model, and at the numerals stage the work; `answered`, the part's own number written too. */
  const modelled = (role: Part['role'], answered: boolean): Presentation => ({
    ...EMPTY,
    picture: script.model(role),
    numerals,
    work: written ? workOf(f, answered ? null : role) : workOf(f, answered ? null : role, role),
  });
  /** Nothing asked yet, or a group on the move: the equation, and no step of the work until its part is asked. */
  const still = (picture: Picture): Presentation => ({ ...EMPTY, picture, numerals });

  const phase = state.phase;
  switch (phase.kind) {
    case 'present': {
      if (f.kind === 'take-places' && currentPresentStep(state)?.kind === 'tap') return { ...still(takePicture(f, { kind: 'before' }, undefined, true)), prompt: [LINES.hereAre(f.a)] };
      // Taking away, the tap is the first step.
      const kind = moveStep(phase.step - (f.kind === 'take-places' ? 1 : 0)).held ? 'highlighted' : 'moving';
      const move = { kind, ms: GROUP_MOVE_MS } as const;
      return f.kind === 'add-three' ? { ...still(pairPicture(f, move)), work: workOf(f, null, 'pair') } : still(takePicture(f as TakeFact, move));
    }
    case 'ready':
    case 'flash':
      // Nothing flashes in this game.
      return asked(parts[0]!.role);
    case 'answer': {
      const { role, pad } = parts[phase.part]!;
      return phase.helped ? { ...modelled(role, false), prompt: script.help(role), pad } : { ...asked(role), prompt: script.ask(role), pad };
    }
    case 'showAnswer': {
      const { role, said } = parts[phase.part]!;
      return { ...modelled(role, true), prompt: [...(role === 'pair' ? [] : [LINES.itIs(said)]), ...script.because(role)] };
    }
    case 'celebrate':
      return { ...EMPTY, picture: script.model('total'), prompt: script.celebrate, celebration: { bond: null, steps: workOf(f, null).steps } };
    case 'moveOn': {
      // An unhelped miss reveals nothing and moves nothing.
      const { role } = parts[state.progress.reached]!;
      return { ...(state.progress.secondTryCorrect !== null ? modelled(role, true) : asked(role)), prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      return EMPTY;
  }
}
