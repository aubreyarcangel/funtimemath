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
  | { readonly kind: 'compare'; readonly top: number; readonly bottom: number; readonly ask: CompareAsk };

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

export interface MakeTenSplit {
  /**
   * Which addend is split. The second addend is split first (docs/design.md §2); the first is
   * split only by the other way, which fills the second addend's ten (rules R72).
   */
  readonly split: 'first' | 'second';
  /** The part of the split addend that fills the other addend's ten. */
  readonly toTen: number;
  /** What is left of the split addend after the ten is full. */
  readonly rest: number;
}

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
  readonly makeTen: MakeTenSplit | null;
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
  return f.kind === 'join' ? f.a === f.b : f.kind === 'bond' ? f.part * 2 === f.total : false;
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

/** How many more take `a` to its next ten. */
function toTenFor(a: number): number {
  return 10 - (a % 10);
}

function makeTenFor(f: Fact): MakeTenSplit | null {
  if (f.kind !== 'add' && f.kind !== 'add-across') return null;
  // Five and five moves nothing: no part fills a ten.
  if (f.kind === 'add' && f.split === 'fives') return null;
  if (f.kind === 'add' && f.split === 'first') {
    const toTen = 10 - f.b;
    return { split: 'first', toTen, rest: f.a - toTen };
  }
  const toTen = toTenFor(f.a);
  return { split: 'second', toTen, rest: f.b - toTen };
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
    makeTen: makeTenFor(fact),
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
