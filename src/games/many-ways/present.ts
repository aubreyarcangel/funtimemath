/**
 * What Many ways shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers. See docs/teaching/many-ways.md.
 *
 * Counters on the skill's frame in two parts (src/pictures/parts.ts), and three cards under it, each one pair
 * of parts written as a labelled number bond with one blank, or as an equation `first + ☐ = total`. The child
 * taps the card with the counters' parts in the counters' order (each card's place sends its own FORMS_PLACE
 * value whatever the question, so nothing on the page tells which is right), then fills in that card's blank
 * on the number pad: a bond's total ("One part is 3. The other part is 6. What's the total?"), or the other
 * part ("The total is 8. One part is 5. What's the other part?"), in Bond builder's words (R6 to R8). Once
 * the match is made, the matched card stays and the other two fade where they are.
 *
 * After a wrong first try (practice and warm-up) the help model is drawn: a ring round each part in the frame
 * and its number beside it, and the same part is asked again. A wrong fix of the match shows the right card
 * ("This one. 3 and 6.") and goes on to the blank; the blank is asked afresh with the rings gone, because their
 * numbers would give it away. A wrong fix of the blank says "It's 9. 3 and 6 make 9." with the card complete.
 * The celebration: the parts ringed, the card complete, "3 and 6 make 9." (a teen: "A 10 and a 4 is called 14.").
 *
 * It reads only the runner's phase, the part the question has reached and the question (`QuestionSpec`), never
 * the plan step's meta, so a delayed check or placement question looks and sounds exactly like practice until
 * the child answers (tested). Nothing moves: the frame, the three cards and the pad's place keep one size and
 * place in every state.
 */
import { FORMS_PLACE, type Fact, type FormsPair, type FormsPlace, type QuestionSpec } from '../../engine';
import { layoutParts, partsBond, type Bond, type PictureKind } from '../../pictures';
import type { RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import { box, eq, num, plus, type Pad, type Token } from '../shared/view';

/** The pictures the parts are shown in: a frame with two parts, or (grade 2) small tens and a ten frame of ones. */
export type FormsPicture = PictureKind | 'tens-and-ones';

type FormsFact = Extract<Fact, { kind: 'forms' }>;

/**
 * How a card stands: `choice`, it answers (the match); `still`, shown and not answering (after a missed match on
 * a check); `matched`, the card being filled in; `faded`, one of the other two once the match is made.
 */
export type CardState = 'choice' | 'still' | 'matched' | 'faded';

export interface Card {
  /** Its place, first to third: the value it sends when tapped. */
  readonly place: FormsPlace;
  /** A labelled bond with one blank (or none once complete), or null for an equation card. */
  readonly bond: Bond | null;
  /** `first + ☐ = total` (complete: `first + second = total`), or null for a bond card. */
  readonly equation: readonly Token[] | null;
  readonly state: CardState;
}

export interface Presentation {
  /** The frame with the counters' two parts; `help`: a ring round each part and its number beside the frame. */
  readonly picture: { readonly kind: FormsPicture; readonly parts: readonly [number, number]; readonly help: boolean };
  /** The three cards, in place order, in every state. */
  readonly cards: readonly [Card, Card, Card];
  /** Said on entering this state; the repeat button says it again. */
  readonly prompt: Utterance | null;
  /** The number pad for the blank, or null when it is not asked. A total past 20 is answered as tens and ones. */
  readonly pad: Pad | typeof TENS_ONES | null;
  /** The pad's place, kept at its size all question long, so nothing above it moves. */
  readonly room: Pad;
  /** The maths restated by a celebration: `a + b = total`. */
  readonly celebration: readonly Token[] | null;
}

const PLACES: readonly FormsPlace[] = [FORMS_PLACE.first, FORMS_PLACE.second, FORMS_PLACE.third];

/** The tens and ones pad, for a total from 21 to 99. */
export const TENS_ONES = 'tens-ones';

const FRAME: Readonly<Record<string, FormsPicture>> = { 'k-forms-to-5': 'five-frame', 'k-forms-to-10': 'ten-frame', 'k-forms-teens': 'two-ten-frames', 'g2-forms-two-digit': 'tens-and-ones' };

const samePair = (p: FormsPair, a: number, b: number) => p[0] === a && p[1] === b;

/** Whether Many ways can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  if (f.kind !== 'forms' || q.stage !== 'counters' || !q.showCounters || q.flashMs !== null || q.equation !== 'none') return false;
  if (q.frame === null || FRAME[q.skill] !== q.frame) return false;
  if (f.cards.length !== 3 || f.cards.filter((c) => samePair(c, f.a, f.b)).length !== 1) return false;
  const place = f.cards.findIndex((c) => samePair(c, f.a, f.b));
  const blank = f.card === 'bond' ? f.a + f.b : f.b;
  if (q.expected.length !== 2 || q.expected[0] !== PLACES[place] || q.expected[1] !== blank) return false;
  const frame = FRAME[q.skill]!;
  if (frame === 'tens-and-ones') return (f.card === 'bond' || f.card === 'bond-part') && f.a % 10 === 0 && f.a >= 20 && f.a <= 90 && f.b >= 1 && f.b <= 9;
  if (blank > padFor(q).max) return false;
  try {
    layoutParts(frame, f.a, f.b);
    return true;
  } catch {
    return false;
  }
}

function assertPlayable(q: QuestionSpec): asserts q is QuestionSpec & { fact: FormsFact; frame: FormsPicture } {
  if (!canPresent(q)) throw new Error(`Many ways cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

/**
 * The blank's pad, from 0 to as many as the skill's frame holds: 5, 10 or 20. From 21 to 99 it is the room kept: the
 * other part (the ones) is answered on 0 to 10, and a total on the tens and ones pad, which takes the same place.
 */
export function padFor(q: QuestionSpec): Pad {
  const frame = FRAME[q.skill];
  return { min: 0, max: frame === 'five-frame' ? 5 : frame === 'ten-frame' ? 10 : 20 };
}

/** A card's face: the bond or the equation, with its blank, or complete. */
function face(f: FormsFact, [p, s]: FormsPair, complete: boolean): Pick<Card, 'bond' | 'equation'> {
  if (f.card === 'equation') return { bond: null, equation: [num(p), plus, complete ? num(s) : box, eq, num(p + s)] };
  return { bond: partsBond(p + s, p, s, complete ? 'none' : f.card === 'bond' ? 'total' : 'second'), equation: null };
}

export function present(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') throw new Error('Many ways presents only a question as it is asked');
  const q = st.question;
  assertPlayable(q);
  const f = q.fact;
  const { a, b } = f;
  const total = a + b;
  const teen = q.frame === 'two-ten-frames';
  const right = f.cards.findIndex((c) => samePair(c, a, b));
  const room = padFor(q);
  const twoDigit = q.frame === 'tens-and-ones';
  const blankPad: Presentation['pad'] = !twoDigit ? room : f.card === 'bond' ? TENS_ONES : { min: 0, max: 10 };

  /** The cards: all answering, all still, or the match made (complete once the blank's answer is shown or given). */
  const cards = (how: 'choice' | 'still' | 'matched' | 'complete'): Presentation['cards'] =>
    f.cards.map((pair, i) => ({
      place: PLACES[i]!,
      ...face(f, pair, how === 'complete' && i === right),
      state: how === 'choice' || how === 'still' ? how : i === right ? 'matched' : 'faded',
    })) as unknown as Presentation['cards'];
  const base = (help: boolean, how: Parameters<typeof cards>[0]): Presentation => ({
    picture: { kind: q.frame, parts: [a, b], help },
    cards: cards(how),
    prompt: null,
    pad: null,
    room,
    celebration: null,
  });

  const match: Utterance = [LINES.whichMatches(f.card === 'equation' ? 'equation' : 'bond')];
  const blank: Utterance = f.card === 'bond' ? LINES.joinAsk(a, b) : LINES.bondAsk(total, a);
  const ask = (part: number): Utterance => (part === 0 ? match : blank);
  /** The maths said: "3 and 6 make 9."; a teen "A 10 and a 4 is called 14." (R5). */
  const restated = teen ? LINES.tenIsCalled(b) : LINES.makes(a, b, total);

  const phase = state.phase;
  switch (phase.kind) {
    case 'answer': {
      const first = phase.part === 0;
      const p = base(phase.helped, first ? 'choice' : 'matched');
      const pad = first ? null : blankPad;
      if (!phase.helped) return { ...p, prompt: ask(phase.part), pad };
      return { ...p, prompt: [LINES.letsLookTogether(), ...ask(phase.part)], pad };
    }
    case 'showAnswer':
      return phase.part === 0
        ? { ...base(true, 'matched'), prompt: LINES.thisOne(a, b) }
        : { ...base(true, 'complete'), prompt: [LINES.itIs(q.expected[1]!), restated] };
    case 'celebrate':
      return { ...base(true, 'complete'), prompt: [restated], celebration: [num(a), plus, num(b), eq, num(total)] };
    case 'moveOn': {
      // After a wrong fix the help and the answer were already in view; an unhelped miss reveals nothing.
      const fixed = state.progress.secondTryCorrect !== null;
      const matched = state.progress.reached > 0;
      return { ...base(fixed, fixed && matched ? 'complete' : matched ? 'matched' : 'still'), prompt: [LINES.nextOne()] };
    }
    // The game declares no presentation steps and no question of it flashes (canPresent), so the runner goes
    // straight to the match and from it to the blank: it never presents, readies or flashes one (tested).
    case 'present':
    case 'ready':
    case 'flash':
    case 'playBreak':
    case 'finished':
      throw new Error(`Many ways presents only a question as it is asked, not in its ${phase.kind} phase`);
  }
}
