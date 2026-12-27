/**
 * Item generators: plain-data question specs per skill and stage.
 *
 * A *fact* is the maths of an item (the numbers). The stage decides how the
 * fact is shown. The item key names the fact only, so the same item can be
 * shown at a lower stage after a second miss.
 *
 * Every skill's facts are a finite list, enumerated up front, so the grade
 * caps can be checked exhaustively as well as by sampling.
 */
import { pick, type Rng } from './rng';
import { getSkill, needsHearing, type FrameKind, type SkillId, type Stage } from './skills';

/**
 * practice: counts toward the accuracy gate. check: a delayed check.
 * placement: a grade 1 placement set. warmup: unscored padding while placement is pending.
 */
export type AnswerKind = 'practice' | 'check' | 'placement' | 'warmup';

export type SubtractMethod = 'take-to-ten' | 'take-from-ten' | 'missing-part';

export type Fact =
  /** `count` shown; how many more make `target`. */
  | { readonly kind: 'see'; readonly count: number; readonly target: number }
  /** `total` split into `part` and the other part. */
  | { readonly kind: 'bond'; readonly total: number; readonly part: number }
  /** Two parts, `a` and `b`, put together: the total is asked (rules R103 to R105). */
  | { readonly kind: 'join'; readonly a: number; readonly b: number }
  /** A teen number as 10 and `ones`. */
  | { readonly kind: 'teen'; readonly ones: number }
  /** A quantity past 20, `n`, seen as tens and ones (never a multiple of ten). */
  | { readonly kind: 'quantity'; readonly n: number }
  /**
   * a + b across 10, by making ten. Without `split` the second number is broken to fill the
   * first number's ten (8 + 6: 6 as 2 and 4). `split: 'first'`, the other way (rules R72): the
   * first number is broken to fill the second number's ten (9 + 6: 9 as 4 and 5). `split: 'fives'`,
   * five and five (rules R73): both numbers are broken at 5 and nothing moves; the two fives are the ten
   * (9 + 6: 9 as 5 and 4, 6 as 5 and 1).
   */
  | { readonly kind: 'add'; readonly a: number; readonly b: number; readonly split?: 'first' | 'fives' }
  /** total − take across 10, by one of three methods. */
  | {
      readonly kind: 'subtract';
      readonly total: number;
      readonly take: number;
      readonly method: SubtractMethod;
    }
  /** How many more from n to the next ten. */
  | { readonly kind: 'next-ten'; readonly n: number }
  /** a + single digit b across the next ten. */
  | { readonly kind: 'add-across'; readonly a: number; readonly b: number }
  /** n as tens and ones (43 is 40 and 3), then with a ten shifted to the ones (30 and 13). */
  | { readonly kind: 'shift-ten'; readonly n: number }
  /**
   * a − single digit b across a ten within 100, by taking to the ten first (rules R81): 25 − 6, the
   * 5 ones to reach 20, then 1 from the ten.
   */
  | { readonly kind: 'subtract-across'; readonly a: number; readonly b: number }
  /**
   * Two quantities, one above the other: are they the same, or which has more (or fewer), then how
   * many more (or fewer). `ask` is the word the question is asked with, for same pairs too, so the
   * question never tells whether the two are the same.
   */
  | { readonly kind: 'compare'; readonly top: number; readonly bottom: number; readonly ask: CompareAsk }
  /**
   * A statement on a scale (docs/teaching/steady-scale.md, "The statements"): a true statement whose two
   * sides are one number or two numbers added (`left`, then `right`, in reading order), one marked
   * `place` in it (an index into the numbers in reading order, always a term of a side with two numbers),
   * and for a false statement the number written at that place `instead` (null when true). The counters
   * and numerals stages ask about the statement as written; the missing stage blanks the marked place of
   * the true statement, so every fact can be asked at every stage.
   */
  | {
      readonly kind: 'balance';
      readonly left: readonly number[];
      readonly right: readonly number[];
      readonly place: number;
      readonly instead: number | null;
    }
  /**
   * One quantity in two parts, `a` then `b`, shown as counters, and three cards in place order, each a pair
   * of parts (docs/teaching/many-ways.md, "The cards"). `card` is how every card is written: `bond`, a bond
   * with its total blank; `equation`, `first + ☐ = total`; `bond-part`, a bond showing its total and first
   * part with the second part blank (the ones of a teen).
   */
  | { readonly kind: 'forms'; readonly a: number; readonly b: number; readonly card: FormsCard; readonly cards: readonly FormsPair[] }
  /**
   * A story about two parts, `a` and `b`, and their total (docs/teaching/story-boxes.md). `come`: a are there, b
   * more come. `leave`: a + b are there, b leave, a are left. `together`: a of one colour and b of another.
   * `unknown` is the number the story does not give: the `end` (how many now, or in all), the `change` (how many
   * came or left) or the `start` (how many at first).
   */
  | { readonly kind: 'story'; readonly story: StoryKind; readonly a: number; readonly b: number; readonly unknown: StoryUnknown }
  /**
   * A shape to cut into `parts` equal parts, then name one of them (docs/teaching/equal-cuts.md). `size`, 1 to 3, is
   * how big the shape is drawn, so a third is a third of this shape and never one fixed length.
   */
  | { readonly kind: 'cut'; readonly shape: CutShape; readonly parts: CutCount; readonly size: 1 | 2 | 3 }
  /** A gap to cross with planks that add up to it, twice, in two different ways: exactly 2 planks, or 2 or 3 (`most`). */
  | { readonly kind: 'bridge'; readonly gap: number; readonly most: 2 | 3 }
  /** Two tens parts put together, 30 and 40: tens counted as units (3 tens and 4 tens). */
  | { readonly kind: 'join-tens'; readonly a: number; readonly b: number }
  /** Tens taken from tens: 80 − 50. */
  | { readonly kind: 'take-tens'; readonly total: number; readonly take: number }
  /** Three single digits of which exactly one pair makes ten, in the order they are written (6 + 5 + 4). */
  | { readonly kind: 'add-three'; readonly numbers: readonly [number, number, number] }
  /** Two or three two-digit numbers added by tens, then ones (52 + 36: 80 and 8). */
  | { readonly kind: 'add-places'; readonly numbers: readonly number[] }
  /** a − b, both two-digit, by tens and ones; a ten is shifted first when a has fewer ones than b (53 − 27: 40 and 13). */
  | { readonly kind: 'take-places'; readonly a: number; readonly b: number };

/**
 * What the child's planks make, both of a Bridge builder question's answer parts. The game adds them up and sends one
 * of these; only `fits` is right. `same`: they fit, but they are the planks of the first bridge, in any order.
 */
export const BRIDGE_RESULT = { fits: 1, short: 2, long: 3, same: 4 } as const;
export type BridgeResult = (typeof BRIDGE_RESULT)[keyof typeof BRIDGE_RESULT];

/** The three pairs of three numbers, in reading order. A key for a pair sends its own place, whatever the numbers. */
export const PAIRS_OF_THREE = [[0, 1], [0, 2], [1, 2]] as const;

/** Which pair of an `add-three` fact makes ten: its place, 1 to 3 (PAIRS_OF_THREE). */
export function pairThatMakesTen(numbers: readonly [number, number, number]): number {
  return PAIRS_OF_THREE.findIndex(([i, j]) => numbers[i] + numbers[j] === 10) + 1;
}

/** A two-digit number's tens (40 of 46) and its ones. */
export const tensOf = (n: number): number => n - (n % 10);
export const onesOf = (n: number): number => n % 10;


export type CutShape = 'bar' | 'square' | 'circle';
export type CutCount = 2 | 3 | 4;

/**
 * An Equal cuts question's first answer part: what the child's cuts make. The game measures the cuts and sends one of
 * these; only `equal`, the asked number of parts all the same size, is right.
 */
export const CUT_RESULT = { equal: 1, unequal: 2, otherCount: 3 } as const;
export type CutResult = (typeof CUT_RESULT)[keyof typeof CUT_RESULT];

export type StoryKind = 'come' | 'leave' | 'together';
export type StoryUnknown = 'end' | 'change' | 'start';

/** The box a story's number goes in. Each box sends its own one of these, whatever the question. */
export const STORY_BOX = { part: 1, total: 2 } as const;
export type StoryBox = (typeof STORY_BOX)[keyof typeof STORY_BOX];

/** A number a story tells of, in the order it is told; `known` false for the one the child works out. */
export interface StoryNumber {
  readonly value: number;
  readonly box: StoryBox;
  readonly known: boolean;
}

/** The three numbers of a story, in the order the story tells them: start, change, end. */
export function storyNumbers(f: Extract<Fact, { kind: 'story' }>): readonly [StoryNumber, StoryNumber, StoryNumber] {
  const { part, total: whole } = STORY_BOX;
  const sum = { value: f.a + f.b, box: whole };
  const a = { value: f.a, box: part };
  const b = { value: f.b, box: part };
  const told = f.story === 'leave' ? [sum, b, a] : [a, b, sum];
  return told.map((x, i) => ({ ...x, known: (['start', 'change', 'end'] as const)[i] !== f.unknown })) as unknown as readonly [StoryNumber, StoryNumber, StoryNumber];
}

/** How a Many ways card is written; see the `forms` fact. */
export type FormsCard = 'bond' | 'equation' | 'bond-part';

/** A card's two parts, in order. */
export type FormsPair = readonly [number, number];

/** Whether a comparing question asks which has more or which has fewer (rules R15, R90). */
export type CompareAsk = 'more' | 'fewer';

/** The most two compared numbers are apart, so the extras are seen at a glance (R64; judgement). */
export const COMPARE_MOST_APART = 5;

/**
 * A comparing question's first answer part: which row has more, or the same.
 * The child taps the top picture, the bottom picture or the same key; each
 * sends its own one of these, whatever the question (docs/teaching/match-maker.md).
 */
export const COMPARE_CHOICE = { same: 0, top: 1, bottom: 2 } as const;
export type CompareChoice = (typeof COMPARE_CHOICE)[keyof typeof COMPARE_CHOICE];

/**
 * A scale statement's verdict, the last answer part at the counters and numerals stages. The two
 * keys each send their own one of these, whatever the statement (docs/teaching/steady-scale.md).
 */
export const BALANCE_CHOICE = { false: 0, true: 1 } as const;
export type BalanceChoice = (typeof BALANCE_CHOICE)[keyof typeof BALANCE_CHOICE];

/**
 * A Many ways question's first answer part: the place of the card tapped, first to third. Each place
 * sends its own one of these, whatever the question (docs/teaching/many-ways.md).
 */
export const FORMS_PLACE = { first: 1, second: 2, third: 3 } as const;
export type FormsPlace = (typeof FORMS_PLACE)[keyof typeof FORMS_PLACE];
const FORMS_PLACES: readonly FormsPlace[] = [FORMS_PLACE.first, FORMS_PLACE.second, FORMS_PLACE.third];

/**
 * What the child sees and answers. Everything here may be rendered. It never
 * says whether the question is practice, a delayed check or placement; that
 * lives in the plan step's `meta`, which the UI must not use to change how a
 * question looks.
 */
export interface QuestionSpec {
  readonly skill: SkillId;
  readonly stage: Stage;
  /** Names the maths, independent of stage. */
  readonly itemKey: string;
  readonly fact: Fact;
  /** The picture to show, or null when only numerals are shown. */
  readonly frame: FrameKind | null;
  /** Counters are drawn in the frame (false = blank frame to visualise). */
  readonly showCounters: boolean;
  /** How long the picture shows before hiding, or null if it stays. The answer is never timed. */
  readonly flashMs: number | null;
  /** How the numerals appear: none, as numerals, or as an equation with a missing part. */
  readonly equation: 'none' | 'numerals' | 'missing-part';
  /** The answer, in parts asked in order (e.g. how many, then how many more make 10). */
  readonly expected: readonly number[];
  /** The child must hear the prompt to answer (voice gate applies). */
  readonly needsHearing: boolean;
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i <= to; i++) out.push(i);
  return out;
}

/** Every pair of parts of at least 1 with a total from `from` to `to`. */
function joinFacts(from: number, to: number): Fact[] {
  return range(from, to).flatMap((total) => range(1, total - 1).map((a) => ({ kind: 'join', a, b: total - a }) as const));
}

/** A double: two equal parts. Never the first bond a child meets (rules R68, R137). */
export function isDouble(f: Fact): boolean {
  return f.kind === 'join' || f.kind === 'join-tens' ? f.a === f.b : f.kind === 'bond' ? f.part * 2 === f.total : f.kind === 'take-tens' ? f.take * 2 === f.total : false;
}

/** Totals 11 to 18, take 2 to 9, the difference under 10, by one method. */
function subtractFacts(method: SubtractMethod): Fact[] {
  return range(11, 18).flatMap((total) =>
    range(2, 9)
      .filter((take) => total - take < 10)
      .map((take) => ({ kind: 'subtract', total, take, method }) as const),
  );
}

/** Quantities from `from` to `to` that are not a multiple of ten. */
function quantityFacts(from: number, to: number): Fact[] {
  return range(from, to)
    .filter((n) => n % 10 !== 0)
    .map((n) => ({ kind: 'quantity', n }) as const);
}

/**
 * Comparing facts: every ordered pair (so the larger is on top as often as on
 * the bottom) whose larger number is from `from` to `to`, both at least 1 and
 * at most COMPARE_MOST_APART apart, so the extras are seen at a glance (R64).
 * Every pair is asked both ways, "more" and "fewer", so half the questions ask
 * which has fewer (R15, R90). Each same pair is listed often enough
 * that about one question in five is the same (judgement), so the same key is
 * a real choice: the planner draws facts evenly from this list.
 */
function compareFacts(from: number, to: number): Fact[] {
  const unequal: Fact[] = [];
  const same: Fact[] = [];
  for (let big = from; big <= to; big++) {
    for (const ask of ['more', 'fewer'] as const) {
      same.push({ kind: 'compare', top: big, bottom: big, ask });
      for (let small = Math.max(1, big - COMPARE_MOST_APART); small < big; small++) {
        unequal.push({ kind: 'compare', top: big, bottom: small, ask }, { kind: 'compare', top: small, bottom: big, ask });
      }
    }
  }
  const repeat = Math.max(1, Math.round(unequal.length / (4 * same.length)));
  return [...unequal, ...Array.from({ length: repeat }, () => same).flat()];
}

// ---------- The scale (docs/teaching/steady-scale.md, "The statements")

type BalanceFact = Extract<Fact, { kind: 'balance' }>;

/** A scale statement's form: the sum first (`3 + 2 = 5`), the total first (`5 = 4 + 1`), or both sides adding. */
export type BalanceForm = 'sum-first' | 'total-first' | 'both-sides';

export function balanceForm(f: BalanceFact): BalanceForm {
  if (f.left.length === 2 && f.right.length === 2) return 'both-sides';
  return f.left.length === 2 ? 'sum-first' : 'total-first';
}

/** The two sides as the child reads them: the true statement with `instead` written at the marked place. */
export function balanceWritten(f: BalanceFact): { readonly left: readonly number[]; readonly right: readonly number[] } {
  const all = [...f.left, ...f.right].map((n, i) => (i === f.place && f.instead !== null ? f.instead : n));
  return { left: all.slice(0, f.left.length), right: all.slice(f.left.length) };
}

const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

interface Statement {
  readonly left: readonly number[];
  readonly right: readonly number[];
}

/**
 * One form's true statements, with the side totals every one of its facts keeps to (true and as written),
 * and which terms are marked: `every` term of a side that adds, or one term each, going round them in
 * list order (`rotate`), so each term is marked about as often.
 */
interface StatementList {
  readonly statements: readonly Statement[];
  readonly totals: readonly [number, number];
  readonly marks: 'every' | 'rotate';
}

/** The places of the terms of the sides that add, in reading order. */
function termPlaces({ left, right }: Statement): number[] {
  const out: number[] = [];
  if (left.length === 2) out.push(0, 1);
  if (right.length === 2) out.push(left.length, left.length + 1);
  return out;
}

/**
 * Each statement with each marked place twice: true, and false. The false number (judgement, the page's rules):
 * - at the place straight after the equal sign in a both-sides statement, the trap: the first side's total
 *   (`3 + 2 = 5 + 1` for `3 + 2 = 4 + 1`), the known error of reading "=" as "the answer comes next";
 * - otherwise, and where the trap would leave the range, the true number one more or one less, the two
 *   tried in turn (one more first for every other marked place), so the false side is the heavier about as
 *   often as the lighter.
 * A false number is at least 1, and its side's total stays in the list's range. Where neither fits (within 5,
 * `1 + 4 = 5` marked on the 1), the true fact stands alone, so a few more facts are true than false.
 */
function balanceFacts(lists: readonly StatementList[]): Fact[] {
  const out: Fact[] = [];
  for (const { statements, totals: [lo, hi], marks } of lists) {
    let turn = 0;
    statements.forEach((st, i) => {
      const places = termPlaces(st);
      for (const place of marks === 'every' ? places : [places[i % places.length]!]) {
        out.push({ kind: 'balance', left: st.left, right: st.right, place, instead: null });
        const numbers = [...st.left, ...st.right];
        const truth = numbers[place]!;
        const sideTotal = total(place < st.left.length ? st.left : st.right);
        const fits = (n: number) => n >= 1 && n !== truth && sideTotal - truth + n >= lo && sideTotal - truth + n <= hi;
        const trap = st.left.length === 2 && st.right.length === 2 && place === 2 ? [total(st.left)] : [];
        const nudges = turn++ % 2 === 0 ? [truth + 1, truth - 1] : [truth - 1, truth + 1];
        const instead = [...trap, ...nudges].find(fits);
        if (instead !== undefined) out.push({ kind: 'balance', left: st.left, right: st.right, place, instead });
      }
    });
  }
  return out;
}

/** Every pair of parts of at least 1 with a total from `from` to `to`, by total then first part. */
function pairs(from: number, to: number): [number, number][] {
  return range(from, to).flatMap((t) => range(1, t - 1).map((a) => [a, t - a] as [number, number]));
}

/**
 * The scale's statements, per skill (docs/teaching/steady-scale.md, "Skills and stages it views" and "The
 * statements"; the choice of statements is judgement):
 * - within 5, totals 2 to 5: every pair as the sum first and as the total first, each term marked;
 * - within 10: every pair with a total of 6 to 10 as the total first; and from 3 to 10 both sides, the
 *   second side the total less one and one (`2 + 3 = 4 + 1`), never the first side again or the other
 *   way round; one term marked each, in turn;
 * - within 20, totals 11 to 18: the total first as 10 and the ones (`14 = 10 + 4`) and as two numbers 2 to 9
 *   across 10, the larger first (`14 = 8 + 6`); both sides, the first side two such numbers, the larger
 *   first, and the second the make-ten form (`8 + 6 = 10 + 4`) or the neighbouring pair, one more and one
 *   less (`7 + 6 = 8 + 5`); one term marked each, in turn.
 */
function balanceStatements(skill: 'k-balance-to-5' | 'k-balance-to-10' | 'g1-balance-to-20'): StatementList[] {
  switch (skill) {
    case 'k-balance-to-5': {
      const all = pairs(2, 5);
      return [
        { statements: all.map(([a, b]) => ({ left: [a, b], right: [a + b] })), totals: [2, 5], marks: 'every' },
        { statements: all.map(([a, b]) => ({ left: [a + b], right: [a, b] })), totals: [2, 5], marks: 'every' },
      ];
    }
    case 'k-balance-to-10':
      return [
        { statements: pairs(6, 10).map(([a, b]) => ({ left: [a + b], right: [a, b] })), totals: [6, 10], marks: 'rotate' },
        {
          // Neither part 1: a second part of 1 would be the second side again, a first part of 1 it the other way round.
          statements: pairs(3, 10)
            .filter(([a, b]) => a !== 1 && b !== 1)
            .map(([a, b]) => ({ left: [a, b], right: [a + b - 1, 1] })),
          totals: [3, 10],
          marks: 'rotate',
        },
      ];
    case 'g1-balance-to-20': {
      const across = pairs(11, 18).filter(([a, b]) => a >= b && a <= 9 && b >= 2);
      return [
        {
          statements: [
            ...range(11, 18).map((t) => ({ left: [t], right: [10, t - 10] })),
            ...across.map(([a, b]) => ({ left: [a + b], right: [a, b] })),
          ],
          totals: [11, 18],
          marks: 'rotate',
        },
        {
          statements: [
            ...across.map(([a, b]) => ({ left: [a, b], right: [10, a + b - 10] })),
            ...across.filter(([a, b]) => a + 1 <= 9 && b - 1 >= 2).map(([a, b]) => ({ left: [a, b], right: [a + 1, b - 1] })),
          ],
          totals: [11, 18],
          marks: 'rotate',
        },
      ];
    }
  }
}

// ---------- Many ways (docs/teaching/many-ways.md, "The cards")

const samePair = (p: FormsPair, q: FormsPair) => p[0] === q[0] && p[1] === q[1];
const swappedPair = (p: FormsPair, q: FormsPair) => p[0] === q[1] && p[1] === q[0];

/**
 * The right card and the two others, within 5 and within 10 (judgement, after his traps):
 * - one with the same total and different parts: the right parts the other way round, the first one more and
 *   the second one less (`3 and 6`: `7 and 2`), or else one less and one more; where the total has no other
 *   pair (2 and 3), none;
 * - one sharing the first part, the second one less (`5 and 3`: `5 + ☐ = 7`), or one more where one less
 *   would leave the range or reach 0; where neither fits, none;
 * - in place of a card the range does not allow, one sharing the second part, the first one more, one less,
 *   two more, two less and so on, the first that fits.
 * No card is another card again or another card's parts the other way round, so exactly one card matches,
 * and every card's total is in the skill's range.
 */
function formsCards(a: number, b: number, lo: number, hi: number): [FormsPair, FormsPair, FormsPair] {
  const right: FormsPair = [a, b];
  const chosen: FormsPair[] = [right];
  const ok = (p: FormsPair) =>
    p[0] >= 1 && p[1] >= 1 && p[0] + p[1] >= lo && p[0] + p[1] <= hi && chosen.every((c) => !samePair(c, p) && !swappedPair(c, p));
  const first = (candidates: readonly FormsPair[]) => candidates.find(ok);
  const sameTotal = first([[b + 1, a - 1], [b - 1, a + 1]]);
  if (sameTotal) chosen.push(sameTotal);
  const sharesFirst = first([[a, b - 1], [a, b + 1]]);
  if (sharesFirst) chosen.push(sharesFirst);
  while (chosen.length < 3) {
    const sharesSecond = first(range(1, hi).flatMap((k) => [[a + k, b], [a - k, b]] as FormsPair[]));
    if (!sharesSecond) throw new Error(`no third card for ${a} and ${b}`);
    chosen.push(sharesSecond);
  }
  return chosen as [FormsPair, FormsPair, FormsPair];
}

/**
 * The right card and the two others for a ten and `n` ones (the page's teens rule): one reads the number's
 * digits as its parts, and one has the ones a counter out (one more for odd ones below 9, else one less).
 * Written with the total blank, the digits card is 1 and the ones (`10 and 4`: `1 and 4`); written with the
 * ones blank it shows the same total with 1 as its first part (`14` with `1` and a blank: parts 1 and 13).
 */
function teenCards(n: number, card: 'bond' | 'bond-part'): [FormsPair, FormsPair, FormsPair] {
  const digits: FormsPair = card === 'bond' ? [1, n] : [1, 9 + n];
  const out: FormsPair = [10, n % 2 === 1 && n < 9 ? n + 1 : n - 1];
  return [[10, n], digits, out];
}

/** The six orders of three cards whose first is the right one: the right card's place, then the others' order. */
const ARRANGEMENTS: readonly (readonly [number, number, number])[] = [0, 1, 2].flatMap((place) =>
  [false, true].map((flip) => {
    const others = flip ? [2, 1] : [1, 2];
    const order = [...others];
    order.splice(place, 0, 0);
    return order as [number, number, number];
  }),
);

/**
 * Each question listed in `every` arrangement (each place right exactly a third of the time), or in one
 * arrangement each going round the six in list order (`rotate`; each place right about a third of the time).
 */
function arranged(questions: readonly { a: number; b: number; card: FormsCard; cards: readonly [FormsPair, FormsPair, FormsPair] }[], how: 'every' | 'rotate'): Fact[] {
  return questions.flatMap((q, i) =>
    (how === 'every' ? ARRANGEMENTS : [ARRANGEMENTS[i % ARRANGEMENTS.length]!]).map((order) => ({
      kind: 'forms' as const,
      a: q.a,
      b: q.b,
      card: q.card,
      cards: order.map((k) => q.cards[k]!),
    })),
  );
}

/**
 * Many ways' questions, per skill (docs/teaching/many-ways.md, "Skills and stages it views"):
 * - within 5: every pair of parts with a total of 2 to 5, on bond cards, in every arrangement;
 * - within 10: every pair with a total of 6 to 10, on bond cards and on equation cards, one arrangement each
 *   in turn (every arrangement would be 420 facts);
 * - the teens: a ten and 1 to 9 ones on bond cards, and 2 to 9 ones on cards with the ones blank (11 with the
 *   ones blank would need 1 and 10 as its digits card, the right card the other way round), in every arrangement.
 */
function formsFacts(skill: 'k-forms-to-5' | 'k-forms-to-10' | 'k-forms-teens'): Fact[] {
  switch (skill) {
    case 'k-forms-to-5':
      return arranged(pairs(2, 5).map(([a, b]) => ({ a, b, card: 'bond', cards: formsCards(a, b, 2, 5) })), 'every');
    case 'k-forms-to-10':
      return arranged(
        (['bond', 'equation'] as const).flatMap((card) => pairs(6, 10).map(([a, b]) => ({ a, b, card, cards: formsCards(a, b, 6, 10) }))),
        'rotate',
      );
    case 'k-forms-teens':
      return arranged(
        [
          ...range(1, 9).map((n) => ({ a: 10, b: n, card: 'bond' as const, cards: teenCards(n, 'bond') })),
          ...range(2, 9).map((n) => ({ a: 10, b: n, card: 'bond-part' as const, cards: teenCards(n, 'bond-part') })),
        ],
        'every',
      );
  }
}

/**
 * A two-digit number's right card and the two others, as a teen's are: its digits read as its parts (4 and 6 for
 * 46), and its digits the wrong way round (60 and 4). A number with both digits the same has no other way round, so
 * its third card has the ones a counter out.
 */
function twoDigitCards(n: number, card: 'bond' | 'bond-part'): [FormsPair, FormsPair, FormsPair] {
  const [tens, ones] = [tensOf(n), onesOf(n)];
  const t = tens / 10;
  const digits: FormsPair = card === 'bond' ? [t, ones] : [t, n - t];
  const other: FormsPair = t !== ones ? [ones * 10, t] : [tens, ones < 9 ? ones + 1 : ones - 1];
  return [[tens, ones], digits, other];
}

/**
 * 21 to 99, never a multiple of ten: on cards with the total blank, and on cards with the ones blank. With the ones
 * blank a number with both digits the same is left out, as 11 is: 22's digits card would be 2 and 20, the right parts
 * the other way round.
 */
function twoDigitFormsFacts(): Fact[] {
  const numbers = range(21, 99).filter((n) => n % 10 !== 0);
  return arranged(
    (['bond', 'bond-part'] as const).flatMap((card) => numbers.filter((n) => card === 'bond' || tensOf(n) / 10 !== onesOf(n)).map((n) => ({ a: tensOf(n), b: onesOf(n), card, cards: twoDigitCards(n, card) }))),
    'rotate',
  );
}

/** Every ordered triple of digits whose one pair makes ten; a third number equal to either of the pair would make a second pair. */
function addThreeFacts(): Fact[] {
  const digits = range(1, 9);
  return digits.flatMap((a) =>
    digits.flatMap((b) =>
      digits.filter((c) => [a + b, a + c, b + c].filter((s) => s === 10).length === 1).map((c) => ({ kind: 'add-three', numbers: [a, b, c] }) as const),
    ),
  );
}

/** Each of `tens` with `each` of `ones`, going round `ones` in order, so the list stays short: every one of `tens`, and every one of `ones` when there are no more than tens.length × each. */
function dealt<A, B>(tens: readonly A[], ones: readonly B[], each: number): [A, B][] {
  return tens.flatMap((t, i) => range(0, each - 1).map((k) => [t, ones[(i * each + k) % ones.length]!] as [A, B]));
}

/** Two two-digit numbers by their tens (`tens` pairs, as digits) and ones pairs. */
const addPairs = (tens: readonly [number, number][], ones: readonly [number, number][], each: number): Fact[] =>
  dealt(tens, ones, each).map(([[t, u], [a, b]]) => ({ kind: 'add-places', numbers: [t * 10 + a, u * 10 + b] }) as const);

/** Three two-digit numbers: tens totals to 80 and ones totals 10 to 19, so the total is at most 99. */
function addThreeTwoDigitFacts(): Fact[] {
  const triples = (from: number, to: number) => {
    const out: [number, number, number][] = [];
    for (const a of range(1, 9)) for (const b of range(1, 9)) for (const c of range(1, 9)) if (a + b + c >= from && a + b + c <= to) out.push([a, b, c]);
    return out;
  };
  const ones = triples(10, 19);
  // A step that shares no factor with the list's length goes round all of it, so neighbours differ in every number.
  const spread = ones.map((_, i) => ones[(i * 101) % ones.length]!);
  return dealt(triples(3, 8), spread, 4).map(([t, o]) => ({ kind: 'add-places', numbers: t.map((x, i) => x * 10 + o[i]!) }) as const);
}

/**
 * Two-digit take aways, at least 10 left, neither number a multiple of ten: about two in three shift a ten first, and
 * the rest have ones enough, so the child has to look (judgement: his unit 9 asks of each place, "is it easy?").
 */
function takePlacesFacts(): Fact[] {
  const digitPairs = (ok: (a: number, b: number) => boolean) => range(1, 9).flatMap((a) => range(1, 9).filter((b) => ok(a, b)).map((b) => [a, b] as [number, number]));
  const make = (list: [[number, number], [number, number]][]) => list.map(([[t, u], [a, b]]) => ({ kind: 'take-places', a: t * 10 + a, b: u * 10 + b }) as const);
  const shifting = make(dealt(digitPairs((t, u) => t - 1 - u >= 1), digitPairs((a, b) => a < b), 8));
  const easy = make(dealt(digitPairs((t, u) => t - u >= 1), digitPairs((a, b) => a > b), 3));
  return [...shifting, ...easy];
}

/** Every story of these kinds over these parts, with one unknown (docs/teaching/story-boxes.md, "The stories"). */
function storyFacts(kinds: readonly StoryKind[], parts: readonly (readonly [number, number])[], unknown: StoryUnknown): Fact[] {
  return kinds.flatMap((story) => parts.map(([a, b]) => ({ kind: 'story', story, a, b, unknown }) as const));
}

/** A shape cut into 2, 4 and 3 parts (his order: thirds are the hardest to draw), at each size. */
function cutFacts(shape: CutShape): Fact[] {
  return ([2, 4, 3] as const).flatMap((parts) => ([1, 2, 3] as const).map((size) => ({ kind: 'cut', shape, parts, size }) as const));
}

const bridgeFacts = (from: number, to: number, most: 2 | 3): Fact[] => Array.from({ length: to - from + 1 }, (_, i) => ({ kind: 'bridge', gap: from + i, most }) as const);

/** Two single-digit parts whose total crosses 10: 11 to 18. */
const partsAcrossTen = (): [number, number][] => pairs(11, 18).filter(([a, b]) => a <= 9 && b <= 9);

function enumerateFacts(skill: SkillId): Fact[] {
  switch (skill) {
    case 'k-see-to-5':
      return range(1, 5).map((count) => ({ kind: 'see', count, target: 5 }));
    case 'k-see-6-to-10':
      return range(6, 10).map((count) => ({ kind: 'see', count, target: 10 }));
    case 'k-more-to-10':
      return range(1, 9).map((count) => ({ kind: 'see', count, target: 10 }));
    case 'k-join-to-5':
      return joinFacts(2, 5);
    case 'k-join-to-10':
      return joinFacts(6, 10);
    case 'k-split-to-5':
      return range(2, 5).flatMap((total) =>
        range(1, total - 1).map((part) => ({ kind: 'bond', total, part }) as const),
      );
    case 'k-split-to-10':
      return range(6, 10).flatMap((total) =>
        range(1, total - 1).map((part) => ({ kind: 'bond', total, part }) as const),
      );
    case 'k-teens':
      return range(1, 9).map((ones) => ({ kind: 'teen', ones }));
    // Tens and 1 to 9 ones, as a teen is 10 and 1 to 9: never a multiple of ten.
    case 'k-see-21-to-50':
      return quantityFacts(21, 49);
    case 'k-see-51-to-100':
      return quantityFacts(51, 99);
    case 'g1-pairs-to-10':
      return range(1, 10).flatMap((total) =>
        range(0, total).map((part) => ({ kind: 'bond', total, part }) as const),
      );
    case 'g1-see-to-20':
      return range(11, 19).map((count) => ({ kind: 'see', count, target: 20 }));
    case 'g1-add-across-10':
      return range(2, 9).flatMap((a) =>
        range(2, 9)
          .filter((b) => a + b > 10)
          .map((b) => ({ kind: 'add', a, b }) as const),
      );
    // The other way: the first number broken to fill the second's ten (rules R72). Never a double:
    // there both ways are the same move (7 + 7: 3 from either 7), so it would not be the other way.
    // The part moved is at most 5 (owner decision, 2026-11-11): not 9 + 2, 8 of the 9 to the 2.
    case 'g1-add-across-10-other-way':
      return range(2, 9).flatMap((a) =>
        range(2, 9)
          .filter((b) => a + b > 10 && a !== b && 10 - b <= OTHER_WAY_MOST_MOVED)
          .map((b) => ({ kind: 'add', a, b, split: 'first' }) as const),
      );
    // Five and five (rules R73): both numbers 6 to 9, so each has a full top row and some in its bottom
    // row, and the two fives are the ten. Not with a 5: 5 + 7 would be 7 as 5 and 2 filling the 5's ten,
    // the first way's move. Doubles are kept: 7 + 7 by five and five (5 + 5, then 2 + 2) is not either
    // other way's move (3 of a 7 to the other).
    case 'g1-add-across-10-five-and-five':
      return range(6, 9).flatMap((a) => range(6, 9).map((b) => ({ kind: 'add', a, b, split: 'fives' }) as const));
    // One method per skill, the make 10 strategy first (rules R76 to R79).
    case 'g1-subtract-across-10':
      return subtractFacts('take-to-ten');
    case 'g1-subtract-from-ten':
      return subtractFacts('take-from-ten');
    case 'g1-subtract-missing-part':
      return subtractFacts('missing-part');
    case 'g1-next-ten':
      return range(21, 99)
        .filter((n) => n % 10 !== 0)
        .map((n) => ({ kind: 'next-ten', n }));
    case 'g1-add-across-next-ten':
      return range(21, 89)
        .filter((a) => a % 10 !== 0)
        .flatMap((a) =>
          range(2, 9)
            .filter((b) => (a % 10) + b > 10)
            .map((b) => ({ kind: 'add-across', a, b }) as const),
        );
    // 21 to 99, take 2 to 9 more than the ones, so the take crosses a ten (owner decisions, issue #12).
    // Never a multiple of ten: there would be no ones to take first, so it would not be this method.
    case 'g1-subtract-within-100':
      return range(21, 99)
        .filter((a) => a % 10 !== 0)
        .flatMap((a) =>
          range(2, 9)
            .filter((b) => b > a % 10)
            .map((b) => ({ kind: 'subtract-across', a, b }) as const),
        );
    case 'k-compare-to-5':
      return compareFacts(1, 5);
    case 'k-compare-to-10':
      return compareFacts(6, 10);
    case 'g1-compare-to-20':
      return compareFacts(11, 20);
    // Within 50 first (rules R85), with a ten left after the shift and some ones to shift it to.
    case 'g1-shift-a-ten':
      return range(21, 49)
        .filter((n) => n % 10 !== 0)
        .map((n) => ({ kind: 'shift-ten', n }));
    case 'k-balance-to-5':
    case 'k-balance-to-10':
    case 'g1-balance-to-20':
      return balanceFacts(balanceStatements(skill));
    case 'k-forms-to-5':
    case 'k-forms-to-10':
    case 'k-forms-teens':
      return formsFacts(skill);
    case 'k-story-to-5':
      return storyFacts(['come', 'together', 'leave'], pairs(2, 5), 'end');
    case 'k-story-to-10':
      return storyFacts(['come', 'together', 'leave'], pairs(6, 10), 'end');
    case 'g1-story-to-20':
      return storyFacts(['come', 'together', 'leave'], partsAcrossTen(), 'end');
    // Two groups put together have no change and no start to ask for.
    case 'g1-story-change':
      return storyFacts(['come', 'leave'], partsAcrossTen(), 'change');
    case 'g1-story-start':
      return storyFacts(['come', 'leave'], partsAcrossTen(), 'start');
    case 'k-cut-bars':
      return cutFacts('bar');
    case 'k-cut-squares':
      return cutFacts('square');
    case 'g1-cut-circles':
      return cutFacts('circle');
    case 'k-bridge-to-10':
      return bridgeFacts(5, 10, 2);
    case 'g1-bridge-to-20':
      return bridgeFacts(11, 20, 3);
    case 'g2-forms-two-digit':
      return twoDigitFormsFacts();
    case 'g2-shift-a-ten-to-100':
      return range(51, 99)
        .filter((n) => n % 10 !== 0)
        .map((n) => ({ kind: 'shift-ten', n }));
    case 'g2-three-addends':
      return addThreeFacts();
    case 'g2-add-tens':
      return pairs(2, 10).map(([a, b]) => ({ kind: 'join-tens', a: a * 10, b: b * 10 }));
    case 'g2-subtract-tens':
      return pairs(2, 10).map(([take, left]) => ({ kind: 'take-tens', total: (take + left) * 10, take: take * 10 }));
    // Totals to 99: the tens and ones pad has no 100.
    case 'g2-add-two-digit':
      return addPairs(pairs(2, 9), pairs(2, 9), 6);
    case 'g2-add-two-digit-regroup':
      return addPairs(pairs(2, 8), pairs(10, 18).filter(([a, b]) => a <= 9 && b <= 9), 8);
    case 'g2-add-three-two-digit':
      return addThreeTwoDigitFacts();
    case 'g2-subtract-two-digit':
      return takePlacesFacts();
  }
}

/** The most the other way moves from the first number to the second's ten (owner decision, 2026-11-11). */
export const OTHER_WAY_MOST_MOVED = 5;

const FACTS = new Map<SkillId, readonly Fact[]>();

/** Every item a skill can produce, as facts. */
export function factsForSkill(skill: SkillId): readonly Fact[] {
  let facts = FACTS.get(skill);
  if (!facts) {
    facts = enumerateFacts(skill);
    FACTS.set(skill, facts);
  }
  return facts;
}

export function factKey(f: Fact): string {
  switch (f.kind) {
    case 'see':
      return `see:${f.count}/${f.target}`;
    case 'bond':
      return `bond:${f.total}=${f.part}+?`;
    case 'join':
      return `join:${f.a}+${f.b}=?`;
    case 'teen':
      return `teen:10+${f.ones}`;
    case 'quantity':
      return `quantity:${f.n}`;
    case 'add':
      return f.split === 'first' ? `add:${f.a}+${f.b}:split-first` : f.split === 'fives' ? `add:${f.a}+${f.b}:fives` : `add:${f.a}+${f.b}`;
    case 'subtract':
      return `subtract:${f.total}-${f.take}:${f.method}`;
    case 'next-ten':
      return `next-ten:${f.n}`;
    case 'add-across':
      return `add-across:${f.a}+${f.b}`;
    case 'subtract-across':
      return `subtract-across:${f.a}-${f.b}`;
    case 'compare':
      // "more" keeps the key it had before "fewer" was asked.
      return f.ask === 'more' ? `compare:${f.top},${f.bottom}` : `compare:${f.top},${f.bottom}:fewer`;
    case 'shift-ten':
      return `shift-ten:${f.n}`;
    case 'balance': {
      // The true statement, the marked place, and the number written there instead, if any.
      const statement = `${f.left.join('+')}=${f.right.join('+')}@${f.place}`;
      return f.instead === null ? `balance:${statement}` : `balance:${statement}:${f.instead}`;
    }
    case 'forms':
      return `forms:${f.a}+${f.b}:${f.card}:${f.cards.map((c) => `${c[0]}+${c[1]}`).join('|')}`;
    case 'story':
      return `story:${f.story}:${f.a}+${f.b}:${f.unknown}`;
    case 'cut':
      return `cut:${f.shape}/${f.parts}:${f.size}`;
    case 'bridge':
      return `bridge:${f.gap}:${f.most}`;
    case 'join-tens':
      return `join-tens:${f.a}+${f.b}`;
    case 'take-tens':
      return `take-tens:${f.total}-${f.take}`;
    case 'add-three':
      return `add-three:${f.numbers.join('+')}`;
    case 'add-places':
      return `add-places:${f.numbers.join('+')}`;
    case 'take-places':
      return `take-places:${f.a}-${f.b}`;
  }
}

/** The answer parts for a fact at a stage. */
function expectedFor(f: Fact, stage: Stage): number[] {
  const showsPicture = stage === 'counters' || stage === 'fast';
  switch (f.kind) {
    case 'see':
      // With the picture: how many, then how many more. Otherwise the count is given.
      return showsPicture ? [f.count, f.target - f.count] : [f.target - f.count];
    case 'bond':
      return [f.total - f.part];
    case 'join':
      return [f.a + f.b];
    case 'teen':
      return stage === 'missing' ? [f.ones] : [10 + f.ones];
    case 'quantity':
      return stage === 'missing' ? [f.n % 10] : [f.n];
    case 'add':
    case 'add-across':
      if (f.kind === 'add' && f.split === 'fives') {
        // Five and five: how many are in the two bottom rows, then the total; the missing stage asks b (a + ☐ = sum).
        if (showsPicture) return [f.a - 5 + (f.b - 5), f.a + f.b];
        return stage === 'missing' ? [f.b] : [f.a + f.b];
      }
      if (f.kind === 'add' && f.split === 'first') {
        // The other way: how many of a fill b's ten, then the total; the missing stage asks a, the number broken.
        if (showsPicture) return [10 - f.b, f.a + f.b];
        return stage === 'missing' ? [f.a] : [f.a + f.b];
      }
      // With the picture: how many of b fill the ten, then the total (owner decision).
      // In practice that is the counters stage: these skills have no speed stage (tested).
      if (showsPicture) return [toTenFor(f.a), f.a + f.b];
      return stage === 'missing' ? [f.b] : [f.a + f.b];
    case 'subtract':
      return stage === 'missing' ? [f.take] : [f.total - f.take];
    case 'next-ten':
      return [Math.ceil(f.n / 10) * 10 - f.n];
    case 'subtract-across':
      return stage === 'missing' ? [f.b] : [f.a - f.b];
    case 'compare':
      // Which has more, then how many more; when they are the same there is no second question.
      // Asked "more": the row with more; asked "fewer": the row with fewer. Then how many.
      if (f.top === f.bottom) return [COMPARE_CHOICE.same];
      return [(f.top > f.bottom) === (f.ask === 'more') ? COMPARE_CHOICE.top : COMPARE_CHOICE.bottom, Math.abs(f.top - f.bottom)];
    case 'shift-ten':
      // The two steps, at every stage (R85), each bond said in full: 40 and 3, then 30 and 13 (issue #49).
      return shiftParts(f.n).map((p) => p.value);
    case 'balance': {
      if (stage === 'missing') {
        // The whole side (the side without the blank), if it adds, then the missing number of the true statement.
        const whole = f.place < f.left.length ? f.right : f.left;
        return [...(whole.length === 2 ? [total(whole)] : []), [...f.left, ...f.right][f.place]!];
      }
      // Each side that adds, as written, in reading order; then whether the statement is true.
      const { left, right } = balanceWritten(f);
      const sums = [left, right].filter((side) => side.length === 2).map(total);
      return [...sums, f.instead === null ? BALANCE_CHOICE.true : BALANCE_CHOICE.false];
    }
    case 'forms': {
      // The right card's place, then its blank: a bond's total, or an equation's or a part-blank bond's second part.
      const place = f.cards.findIndex((c) => c[0] === f.a && c[1] === f.b);
      return [FORMS_PLACES[place]!, f.card === 'bond' ? f.a + f.b : f.b];
    }
    case 'story': {
      // Which box each number goes in, the unknown one too, as the story tells them; then the unknown.
      const told = storyNumbers(f);
      return [...told.map((x) => x.box), told.find((x) => !x.known)!.value];
    }
    case 'cut':
      // Equal parts, then what one is called: 1 half, 1 third or 1 fourth, sent as how many make the shape.
      return [CUT_RESULT.equal, f.parts];
    case 'bridge':
      return [BRIDGE_RESULT.fits, BRIDGE_RESULT.fits];
    case 'join-tens':
      return [f.a + f.b];
    case 'take-tens':
      return [f.total - f.take];
    case 'add-three':
      // With the picture: which pair makes ten, then the total.
      return [...(showsPicture ? [pairThatMakesTen(f.numbers)] : []), total(f.numbers)];
    case 'add-places':
      // With the picture: the tens, the ones, then the two together.
      return [...(showsPicture ? [total(f.numbers.map(tensOf)), total(f.numbers.map(onesOf))] : []), total(f.numbers)];
    case 'take-places': {
      // With the picture: how many ones after a shift, where one is needed; the tens left, the ones left, then both.
      if (!showsPicture) return [f.a - f.b];
      const { tens, ones, shifts } = takePlacesFrom(f.a, f.b);
      return [...(shifts ? [ones] : []), tens - tensOf(f.b), ones - onesOf(f.b), f.a - f.b];
    }
  }
}

/**
 * Shifting a ten: whether the first step asks both parts of 43 (40, then 3), as the second step asks both
 * parts of the bond after the shift (30, then 13; owner decision, 2026-11-12, issue #49). False (as built)
 * asks three answers: the first step's ones only (3), as a missing part, then 30 and 13. True asks four.
 * A question is right first time only if every part is, so each part asked makes the accuracy gate
 * harder to pass (docs/engine.md, Interpretation 45); the owner chose three parts on 2026-11-12. One
 * switch: the game and the tests read the parts from `shiftParts`, so nothing else changes with it.
 */
export const SHIFT_FIRST_STEP_BOTH_PARTS = false;

/** One answer of a shift question: its step (0 before the shift, 1 after), its part of the bond and its value. */
export interface ShiftPart {
  readonly step: 0 | 1;
  readonly role: 'tens' | 'ones';
  readonly value: number;
}

/** The answers a shift question asks, in order (43: 40, 3, then 30, 13). */
export function shiftParts(n: number, firstStepBoth: boolean = SHIFT_FIRST_STEP_BOTH_PARTS): ShiftPart[] {
  const ones = n % 10;
  const tens = n - ones;
  const first: ShiftPart[] = [{ step: 0, role: 'tens', value: tens }, { step: 0, role: 'ones', value: ones }];
  return [...(firstStepBoth ? first : first.slice(1)), { step: 1, role: 'tens', value: tens - 10 }, { step: 1, role: 'ones', value: ones + 10 }];
}

/** `a` as the tens and ones a two-digit number `b` is taken from: 53 is 40 and 13 to take 27, and 50 and 3 to take 21. */
export function takePlacesFrom(a: number, b: number): { readonly tens: number; readonly ones: number; readonly shifts: boolean } {
  const shifts = onesOf(a) < onesOf(b);
  return { tens: tensOf(a) - (shifts ? 10 : 0), ones: onesOf(a) + (shifts ? 10 : 0), shifts };
}

/** How many more take `a` to its next ten. */
function toTenFor(a: number): number {
  return 10 - (a % 10);
}

export interface BuildArgs {
  readonly skill: SkillId;
  readonly stage: Stage;
  readonly fact: Fact;
  /** The skill stage's current flash duration; used only where the picture flashes. */
  readonly flashMs: number;
}

export function buildQuestion(args: BuildArgs): QuestionSpec {
  const def = getSkill(args.skill);
  const { stage, fact } = args;
  const withFrame = stage === 'counters' || stage === 'blank' || stage === 'fast';
  const flashes = stage === 'fast' || (stage === 'counters' && def.flashCounters);
  return {
    skill: args.skill,
    stage,
    itemKey: factKey(fact),
    fact,
    frame: withFrame ? def.frame : null,
    showCounters: stage === 'counters' || stage === 'fast',
    flashMs: flashes ? args.flashMs : null,
    equation: stage === 'missing' ? 'missing-part' : stage === 'numerals' ? 'numerals' : 'none',
    expected: expectedFor(fact, stage),
    needsHearing: needsHearing(stage),
  };
}

/**
 * Generate one question for a skill stage. Pass `fact` to pin the maths
 * (used to re-show a dropped item); otherwise it is drawn with `rng`.
 */
export function generateQuestion(skill: SkillId, stage: Stage, rng: Rng, flashMs: number, fact?: Fact): QuestionSpec {
  const chosen = fact ?? pick(rng, factsForSkill(skill));
  return buildQuestion({ skill, stage, fact: chosen, flashMs });
}
