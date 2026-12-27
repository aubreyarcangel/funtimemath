/**
 * The skill maps of the three grades from docs/design.md §2, as data.
 *
 * Skill ids are stable: they are stored in saved progress. Add new skills;
 * never rename or reuse an id.
 */

export type Grade = 'K' | '1' | '2';
/** The grades in order. */
export const GRADES: readonly Grade[] = ['K', '1', '2'];
/** Whether `a` comes before `b`. */
export const isEarlierGrade = (a: Grade, b: Grade): boolean => GRADES.indexOf(a) < GRADES.indexOf(b);

export type GameId = 'flash-frame' | 'bond-builder' | 'make-ten-mover' | 'match-maker' | 'steady-scale' | 'many-ways' | 'story-boxes' | 'equal-cuts' | 'bridge-builder';
export const GAMES: readonly GameId[] = ['flash-frame', 'bond-builder', 'make-ten-mover', 'match-maker', 'steady-scale', 'many-ways', 'story-boxes', 'equal-cuts', 'bridge-builder'];

/**
 * Stages in order of fading support. `fast` is the speed stage and exists only
 * for skills where `speed` is true.
 */
export type Stage = 'counters' | 'blank' | 'numerals' | 'missing' | 'fast';
export const STAGES: readonly Stage[] = ['counters', 'blank', 'numerals', 'missing', 'fast'];
const SUPPORT_STAGES: readonly Stage[] = ['counters', 'blank', 'numerals', 'missing'];

/** The picture a skill uses when a frame is shown. */
export type FrameKind = 'five-frame' | 'ten-frame' | 'two-ten-frames' | 'three-ten-frames' | 'tens-and-ones' | 'frames-to-100';

export type SkillId =
  | 'k-see-to-5'
  | 'k-see-6-to-10'
  | 'k-more-to-10'
  | 'k-join-to-5'
  | 'k-join-to-10'
  | 'k-split-to-5'
  | 'k-split-to-10'
  | 'k-teens'
  | 'k-see-21-to-50'
  | 'k-see-51-to-100'
  | 'g1-pairs-to-10'
  | 'g1-see-to-20'
  | 'g1-add-across-10'
  | 'g1-add-across-10-other-way'
  | 'g1-add-across-10-five-and-five'
  | 'g1-subtract-across-10'
  | 'g1-subtract-from-ten'
  | 'g1-subtract-missing-part'
  | 'g1-next-ten'
  | 'g1-add-across-next-ten'
  | 'g1-subtract-within-100'
  | 'k-compare-to-5'
  | 'k-compare-to-10'
  | 'g1-compare-to-20'
  | 'g1-shift-a-ten'
  | 'k-balance-to-5'
  | 'k-balance-to-10'
  | 'g1-balance-to-20'
  | 'k-forms-to-5'
  | 'k-forms-to-10'
  | 'k-forms-teens'
  | 'k-story-to-5'
  | 'k-story-to-10'
  | 'g1-story-to-20'
  | 'g1-story-change'
  | 'g1-story-start'
  | 'k-cut-bars'
  | 'k-cut-squares'
  | 'g1-cut-circles'
  | 'k-bridge-to-10'
  | 'g1-bridge-to-20'
  | 'g2-forms-two-digit'
  | 'g2-shift-a-ten-to-100'
  | 'g2-three-addends'
  | 'g2-add-tens'
  | 'g2-subtract-tens'
  | 'g2-add-two-digit'
  | 'g2-add-two-digit-regroup'
  | 'g2-add-three-two-digit'
  | 'g2-subtract-two-digit';

export interface SkillDef {
  readonly id: SkillId;
  readonly grade: Grade;
  /** Plain description for the adult view. */
  readonly title: string;
  readonly game: GameId;
  readonly prerequisites: readonly SkillId[];
  /**
   * Which stage of each prerequisite must have passed its accuracy gate for this
   * skill to open. `DEFAULTS.prerequisiteStage` (counters) unless set. A method
   * that follows another method of the same sum waits until the one before is
   * secure: every support stage through the gate, so `missing`.
   */
  readonly prerequisiteStage?: Stage;
  /** Stages that apply, in order. Includes `fast` exactly when `speed` is true. */
  readonly stages: readonly Stage[];
  /** Whether the speed stage applies (within 5 for K, within 10 for grade 1). */
  readonly speed: boolean;
  /** Null where the skill has no frame: the picture is a shape to cut (Equal cuts). */
  readonly frame: FrameKind | null;
  /** Whether the counters stage flashes the picture (Flash frame skills). */
  readonly flashCounters: boolean;
  /**
   * The shortest flash this skill steps down to, in ms: one of
   * `DEFAULTS.flashDurationsMs`. The last of them unless set.
   */
  readonly shortestFlashMs?: number;
}

/**
 * A skill with every support stage, plus `fast` where the speed stage applies.
 * `onlyStages` limits a skill to the stages its teaching supports (comparing and
 * the forms of a number: counters only, docs/teaching/match-maker.md and
 * many-ways.md; the scale: counters, numerals and missing, no blank stage,
 * docs/teaching/steady-scale.md); it is never used to skip a stage a skill's
 * teaching has.
 */
function skill(def: Omit<SkillDef, 'stages'> & { readonly onlyStages?: readonly Stage[] }): SkillDef {
  const { onlyStages, ...rest } = def;
  return { ...rest, stages: onlyStages ?? (def.speed ? [...SUPPORT_STAGES, 'fast'] : SUPPORT_STAGES) };
}

/** Every skill, in teaching order. Kindergarten first. */
export const SKILLS: readonly SkillDef[] = [
  // Kindergarten (Rex)
  skill({
    id: 'k-see-to-5',
    grade: 'K',
    title: 'See 1 to 5 on a five frame without counting, and say how many more make 5',
    game: 'flash-frame',
    prerequisites: [],
    speed: true,
    frame: 'five-frame',
    flashCounters: true,
  }),
  skill({
    id: 'k-see-6-to-10',
    grade: 'K',
    title: 'See 6 to 10 on a ten frame as 5 and some more, and say how many are missing',
    game: 'flash-frame',
    prerequisites: ['k-see-to-5'],
    speed: false,
    frame: 'ten-frame',
    flashCounters: true,
  }),
  skill({
    id: 'k-more-to-10',
    grade: 'K',
    title: 'Say how many more make 10',
    game: 'flash-frame',
    prerequisites: ['k-see-6-to-10'],
    speed: false,
    frame: 'ten-frame',
    flashCounters: true,
  }),
  // Two parts to the total come before a part and the total to the other part
  // (docs/teaching/rules.md R103 to R105), in each range.
  skill({
    id: 'k-join-to-5',
    grade: 'K',
    title: 'Put two parts together: the total of two parts within 5',
    game: 'bond-builder',
    prerequisites: ['k-see-to-5'],
    speed: false,
    frame: 'five-frame',
    flashCounters: false,
  }),
  skill({
    id: 'k-split-to-5',
    grade: 'K',
    title: 'Split totals to 5 into two parts in several ways',
    game: 'bond-builder',
    prerequisites: ['k-join-to-5'],
    speed: true,
    frame: 'five-frame',
    flashCounters: false,
  }),
  skill({
    id: 'k-join-to-10',
    grade: 'K',
    title: 'Put two parts together: the total of two parts from 6 to 10',
    game: 'bond-builder',
    prerequisites: ['k-join-to-5', 'k-see-6-to-10'],
    speed: false,
    frame: 'ten-frame',
    flashCounters: false,
  }),
  skill({
    id: 'k-split-to-10',
    grade: 'K',
    title: 'Split totals 6 to 10 into two parts in several ways',
    game: 'bond-builder',
    prerequisites: ['k-split-to-5', 'k-join-to-10'],
    speed: false,
    frame: 'ten-frame',
    flashCounters: false,
  }),
  skill({
    id: 'k-teens',
    grade: 'K',
    title: 'See teen numbers as 10 and n',
    game: 'flash-frame',
    prerequisites: ['k-more-to-10'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: true,
  }),
  // Quantities past 20 at a glance, 20 to 50 and later 50 to 100 (rules R95, owner decision
  // 2026-11-11, issue #13), on ten ten frames, flashed down to 1 second (R116), not shorter.
  skill({
    id: 'k-see-21-to-50',
    grade: 'K',
    title: 'See 21 to 50 at a glance on ten frames, as tens and ones',
    game: 'flash-frame',
    prerequisites: ['k-teens'],
    speed: false,
    frame: 'frames-to-100',
    flashCounters: true,
    shortestFlashMs: 1000,
  }),
  skill({
    id: 'k-see-51-to-100',
    grade: 'K',
    title: 'See 51 to 100 at a glance on ten frames, as tens and ones',
    game: 'flash-frame',
    prerequisites: ['k-see-21-to-50'],
    speed: false,
    frame: 'frames-to-100',
    flashCounters: true,
    shortestFlashMs: 1000,
  }),
  // Comparing two quantities, both in view, box over box (Match maker; docs/teaching/match-maker.md):
  // which has more or the same, then how many more (rules R48, R51, R90). Within 5 on five frames,
  // as seeing 1 to 5 is (R41), then within 10 on ten frames (R92). Counters only: no other stage
  // has support yet. Each needs the quantities it compares seen first.
  skill({
    id: 'k-compare-to-5',
    grade: 'K',
    title: 'Compare two numbers within 5 on five frames: are they the same, which has more or fewer, and how many',
    game: 'match-maker',
    prerequisites: ['k-see-to-5'],
    speed: false,
    frame: 'five-frame',
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  skill({
    id: 'k-compare-to-10',
    grade: 'K',
    title: 'Compare two numbers within 10 on ten frames: are they the same, which has more or fewer, and how many',
    game: 'match-maker',
    prerequisites: ['k-compare-to-5', 'k-see-6-to-10'],
    speed: false,
    frame: 'ten-frame',
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  // The equal sign on a scale (Steady scale; docs/teaching/steady-scale.md): each side's total, then
  // true or false, and at the last stage the missing number that keeps it balanced. No blank stage, no speed
  // stage. After the join's own equation stage (his order: frame, bond, equation, then the scale), so
  // every support stage of each prerequisite through its gate (`missing`).
  skill({
    id: 'k-balance-to-5',
    grade: 'K',
    title: 'Say whether an equation within 5 is true, as a balanced scale shows, and find the missing number that keeps it balanced',
    game: 'steady-scale',
    prerequisites: ['k-join-to-5'],
    prerequisiteStage: 'missing',
    speed: false,
    frame: 'five-frame',
    flashCounters: false,
    onlyStages: ['counters', 'numerals', 'missing'],
  }),
  skill({
    id: 'k-balance-to-10',
    grade: 'K',
    title: 'Say whether an equation within 10 is true, as a balanced scale shows, and find the missing number that keeps it balanced',
    game: 'steady-scale',
    prerequisites: ['k-balance-to-5', 'k-join-to-10'],
    prerequisiteStage: 'missing',
    speed: false,
    frame: 'ten-frame',
    flashCounters: false,
    onlyStages: ['counters', 'numerals', 'missing'],
  }),
  // Story problems (Story boxes; docs/teaching/story-boxes.md): each number in the story is a part or the total,
  // then the unknown is worked out. Kindergarten has the result unknown only, within 5 then within 10 (rules R96,
  // R103). After splitting in the same range, which finds a missing part. Counters, then numerals: where the
  // unknown sits is the skill (R106), so there is no missing stage, and no blank one. Listed before Many ways'
  // skills, so those stay the last kindergarten ones.
  skill({
    id: 'k-story-to-5',
    grade: 'K',
    title: 'Solve a story within 5 with the end unknown: say whether each number is a part or the total, then find the answer',
    game: 'story-boxes',
    prerequisites: ['k-split-to-5'],
    speed: false,
    frame: 'five-frame',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  skill({
    id: 'k-story-to-10',
    grade: 'K',
    title: 'Solve a story within 10 with the end unknown: say whether each number is a part or the total, then find the answer',
    game: 'story-boxes',
    prerequisites: ['k-story-to-5', 'k-split-to-10'],
    speed: false,
    frame: 'ten-frame',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  // Equal parts (Equal cuts; docs/teaching/equal-cuts.md): cut a shape into 2, 3 or 4 equal parts, then name one
  // part. Bars first, then squares, as his kindergarten unit has them. The shape is always there to cut, so there
  // is one stage. Listed before Many ways' skills, so those stay the last kindergarten ones.
  skill({
    id: 'k-cut-bars',
    grade: 'K',
    title: 'Cut a bar into 2, 3 or 4 equal parts, and name one part: 1 half, 1 third, 1 fourth',
    game: 'equal-cuts',
    prerequisites: ['k-split-to-5'],
    speed: false,
    frame: null,
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  skill({
    id: 'k-cut-squares',
    grade: 'K',
    title: 'Cut a square into 2, 3 or 4 equal parts, across or down, and name one part',
    game: 'equal-cuts',
    prerequisites: ['k-cut-bars'],
    speed: false,
    frame: null,
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  // Many right answers to one total (Bridge builder; docs/teaching/bridge-builder.md): lay planks that add up to a gap,
  // then find another way. Counters, where the planks lie over the gap, then numerals, where only their numbers show
  // until Check. After splitting within 10; before Many ways' skills, so those stay the last kindergarten ones.
  skill({
    id: 'k-bridge-to-10',
    grade: 'K',
    title: 'Find two different pairs of numbers that make the same total, 5 to 10',
    game: 'bridge-builder',
    prerequisites: ['k-split-to-10'],
    speed: false,
    frame: null,
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  // One quantity in two parts, matched to the bond or equation with those parts, then its blank filled
  // (Many ways; docs/teaching/many-ways.md). Counters only, as comparing: no other stage has support in his
  // material. Each after the frame and the bond of its range.
  skill({
    id: 'k-forms-to-5',
    grade: 'K',
    title: 'Match two parts within 5 on a five frame to the number bond with those parts, and fill in its total',
    game: 'many-ways',
    prerequisites: ['k-join-to-5'],
    speed: false,
    frame: 'five-frame',
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  skill({
    id: 'k-forms-to-10',
    grade: 'K',
    title: 'Match two parts from 6 to 10 on a ten frame to the number bond or equation with those parts, and fill in its blank',
    game: 'many-ways',
    prerequisites: ['k-forms-to-5', 'k-join-to-10'],
    speed: false,
    frame: 'ten-frame',
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  skill({
    id: 'k-forms-teens',
    grade: 'K',
    title: 'Match a teen number shown as a ten and some ones to the number bond of 10 and the ones, and fill in its blank',
    game: 'many-ways',
    prerequisites: ['k-forms-to-10', 'k-teens'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  // Grade 1 (Sparkle). The kindergarten skills above are placed first.
  skill({
    id: 'g1-pairs-to-10',
    grade: '1',
    title: 'Know all pairs for each total to 10, including the missing part',
    game: 'bond-builder',
    prerequisites: ['k-split-to-10'],
    speed: true,
    frame: 'ten-frame',
    flashCounters: false,
  }),
  skill({
    id: 'g1-see-to-20',
    grade: '1',
    title: 'See numbers to 20 on two ten frames, and say how many more make 20',
    game: 'flash-frame',
    prerequisites: ['k-teens'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: true,
  }),
  // Comparing within 20, after seeing to 20 (its prerequisite). Each number on two ten frames,
  // so the tens match frame for frame.
  skill({
    id: 'g1-compare-to-20',
    grade: '1',
    title: 'Compare two numbers within 20 on two ten frames each: are they the same, which has more or fewer, and how many',
    game: 'match-maker',
    prerequisites: ['k-compare-to-10', 'g1-see-to-20'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  skill({
    id: 'g1-add-across-10',
    grade: '1',
    title: 'Add across 10 by making ten, splitting the second number first',
    game: 'make-ten-mover',
    prerequisites: ['g1-pairs-to-10', 'k-teens'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
  }),
  // Subtracting across 10, one method at a time (docs/teaching/rules.md R76 to R83). The id is
  // kept from when the three methods were one skill: its progress is the make 10 strategy's.
  skill({
    id: 'g1-subtract-across-10',
    grade: '1',
    title: 'Subtract across 10 by the make 10 strategy: take the ones to reach 10, then the rest from the ten',
    game: 'make-ten-mover',
    prerequisites: ['g1-add-across-10'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
  }),
  skill({
    id: 'g1-subtract-from-ten',
    grade: '1',
    title: 'Subtract across 10 from the ten: take it all from the ten, then add the ones left',
    game: 'make-ten-mover',
    prerequisites: ['g1-subtract-across-10'],
    prerequisiteStage: 'missing',
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
  }),
  skill({
    id: 'g1-subtract-missing-part',
    grade: '1',
    title: 'Subtract across 10 as a missing part: the total, one part, and the other part',
    game: 'make-ten-mover',
    prerequisites: ['g1-subtract-from-ten'],
    prerequisiteStage: 'missing',
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
  }),
  skill({
    id: 'g1-next-ten',
    grade: '1',
    title: 'How many more to the next ten within 100',
    game: 'make-ten-mover',
    prerequisites: ['g1-add-across-10'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
  }),
  skill({
    id: 'g1-add-across-next-ten',
    grade: '1',
    title: 'Add a single digit across the next ten within 100',
    game: 'make-ten-mover',
    prerequisites: ['g1-next-ten'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
  }),
  // Shifting a ten, within 50 (rules R19, R85, R87, R101; issue #11 part A): 43 is 40 and 3, then a ten
  // shifted, 30 and 13. After breaking a number into tens and ones (R61, R68), on the next ten's picture.
  // Listed right after adding across the next ten and before subtracting within 100, so subtracting within
  // 100 is still the focus once it opens, and the other ways of adding across 10 stay the last two.
  skill({
    id: 'g1-shift-a-ten',
    grade: '1',
    title: 'Shift a ten within 50: 43 is 40 and 3, and also 30 and 13',
    game: 'make-ten-mover',
    prerequisites: ['g1-next-ten', 'k-see-21-to-50'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
  }),
  // Subtracting a single digit across a ten within 100 by the make 10 strategy (rules R81, R100;
  // issue #12; the ADR 0001 amendment of 2026-11-12): 25 − 6, the 5 ones first to reach 20, then 1.
  // Take to ten only (owner decision on the issue). Listed with the other skills within 100, before the
  // other way and five and five, so those stay the last two and each is the session's focus once it opens
  // (owner decision, 2026-11-12).
  skill({
    id: 'g1-subtract-within-100',
    grade: '1',
    title: 'Subtract a single digit across a ten within 100 by the make 10 strategy: take the ones to reach the ten, then the rest',
    game: 'make-ten-mover',
    prerequisites: ['g1-subtract-across-10', 'g1-next-ten'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
  }),
  // The scale within 20 (Steady scale; docs/teaching/steady-scale.md): totals 11 to 18, once the scale within
  // 10 and adding across 10 by making ten have passed counters (the page asks the join's equation stage only of
  // the kindergarten scale). Listed before the other ways of adding across 10, so those stay the last two.
  skill({
    id: 'g1-balance-to-20',
    grade: '1',
    title: 'Say whether an equation with totals 11 to 18 is true, as a balanced scale shows, and find the missing number that keeps it balanced',
    game: 'steady-scale',
    prerequisites: ['k-balance-to-10', 'g1-add-across-10'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
    onlyStages: ['counters', 'numerals', 'missing'],
  }),
  // Stories within 20, across 10 (Story boxes; rules R102, R103, R106): the end unknown, then the change, then the
  // start, each made harder by where the unknown sits and not by its numbers. After adding and subtracting across
  // 10. Listed before the other ways of adding across 10, so those stay the last two.
  skill({
    id: 'g1-story-to-20',
    grade: '1',
    title: 'Solve a story within 20 with the end unknown: say whether each number is a part or the total, then find the answer',
    game: 'story-boxes',
    prerequisites: ['k-story-to-10', 'g1-subtract-across-10'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  skill({
    id: 'g1-story-change',
    grade: '1',
    title: 'Solve a story within 20 with the change unknown: say whether each number is a part or the total, then find the answer',
    game: 'story-boxes',
    prerequisites: ['g1-story-to-20'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  skill({
    id: 'g1-story-start',
    grade: '1',
    title: 'Solve a story within 20 with the start unknown: say whether each number is a part or the total, then find the answer',
    game: 'story-boxes',
    prerequisites: ['g1-story-change'],
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  // Circles, the hardest shape to cut (thirds hardest of all). After squares, which a grade 1 child answers as a
  // kindergarten skill, and before the other ways of adding across 10, so those stay the last two.
  skill({
    id: 'g1-cut-circles',
    grade: '1',
    title: 'Cut a circle into 2, 3 or 4 equal parts, and name one part',
    game: 'equal-cuts',
    prerequisites: ['k-cut-squares'],
    speed: false,
    frame: null,
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  // Totals across ten, with 2 or 3 numbers. After adding across 10, and before its other ways, which stay the last two.
  skill({
    id: 'g1-bridge-to-20',
    grade: '1',
    title: 'Find two different sets of 2 or 3 numbers that make the same total, 11 to 20',
    game: 'bridge-builder',
    prerequisites: ['k-bridge-to-10', 'g1-add-across-10'],
    speed: false,
    frame: null,
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  // The other make-ten way (docs/teaching/rules.md R72): the first number is broken and a part of it
  // fills the second number's ten (owner decision, 2026-11-11). It waits until the first way is secure,
  // as each later subtracting method waits for the one before. Last of the game's skills (owner
  // decision, 2026-11-11), so once open it is the session's focus (the planner focuses the
  // furthest-listed skill with a stage in practice).
  skill({
    id: 'g1-add-across-10-other-way',
    grade: '1',
    title: 'Add across 10 by making ten the other way, splitting the first number to fill the second number\'s ten',
    game: 'make-ten-mover',
    prerequisites: ['g1-add-across-10'],
    prerequisiteStage: 'missing',
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
  }),
  // The third make-ten way, five and five (docs/teaching/rules.md R73; issue #18): nothing moves; the
  // ten is the two top rows of the two ten frames (9 + 6: 5 + 5 = 10, 4 + 1 = 5, 10 + 5 = 15). It waits
  // until the other way is secure (R72, R73, Q6: the owner agreed that order), and is listed last (owner
  // decision, 2026-11-12), so once open it is the session's focus.
  skill({
    id: 'g1-add-across-10-five-and-five',
    grade: '1',
    title: 'Add across 10 with five and five: the two fives make the ten, then add what is left of each number',
    game: 'make-ten-mover',
    prerequisites: ['g1-add-across-10-other-way'],
    prerequisiteStage: 'missing',
    speed: false,
    frame: 'two-ten-frames',
    flashCounters: false,
  }),
  // Grade 2 (docs/teaching/grade-2-skill-map.md, slices 1 to 8): his unit 1, a tune-up to 100, then his unit 3. Each
  // opens on the skills it builds on; the grade 1 and kindergarten ones are marked known for a child who starts here.
  skill({
    id: 'g2-forms-two-digit',
    grade: '2',
    title: 'Match a number from 21 to 99 shown as tens and ones to the number bond of its tens and its ones, and fill in its blank',
    game: 'many-ways',
    prerequisites: ['k-forms-teens', 'k-see-21-to-50'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
    onlyStages: ['counters'],
  }),
  skill({
    id: 'g2-shift-a-ten-to-100',
    grade: '2',
    title: 'Shift a ten from 51 to 99: 64 is 60 and 4, and also 50 and 14',
    game: 'make-ten-mover',
    prerequisites: ['g1-shift-a-ten', 'k-see-51-to-100'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
    onlyStages: ['counters', 'blank', 'numerals'],
  }),
  skill({
    id: 'g2-three-addends',
    grade: '2',
    title: 'Add three numbers by finding the two that make ten first',
    game: 'make-ten-mover',
    prerequisites: ['g1-add-across-10'],
    speed: false,
    frame: 'three-ten-frames',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  skill({
    id: 'g2-add-tens',
    grade: '2',
    title: 'Add tens as units, to 100: 3 tens and 4 tens make 7 tens',
    game: 'bond-builder',
    prerequisites: ['k-join-to-10', 'k-see-51-to-100'],
    speed: false,
    frame: 'ten-frame',
    flashCounters: false,
    onlyStages: ['counters', 'numerals', 'missing'],
  }),
  skill({
    id: 'g2-subtract-tens',
    grade: '2',
    title: 'Take tens from tens, within 100',
    game: 'bond-builder',
    prerequisites: ['g2-add-tens'],
    speed: false,
    frame: 'ten-frame',
    flashCounters: false,
    onlyStages: ['counters', 'numerals', 'missing'],
  }),
  skill({
    id: 'g2-add-two-digit',
    grade: '2',
    title: 'Add two two-digit numbers: the tens, then the ones, with no new ten',
    game: 'make-ten-mover',
    prerequisites: ['g2-add-tens', 'g2-forms-two-digit'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  skill({
    id: 'g2-add-two-digit-regroup',
    grade: '2',
    title: 'Add two two-digit numbers whose ones make a new ten',
    game: 'make-ten-mover',
    prerequisites: ['g2-add-two-digit', 'g1-add-across-10'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  skill({
    id: 'g2-add-three-two-digit',
    grade: '2',
    title: 'Add three two-digit numbers: the tens, then the ones',
    game: 'make-ten-mover',
    prerequisites: ['g2-add-two-digit-regroup'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
  skill({
    id: 'g2-subtract-two-digit',
    grade: '2',
    title: 'Take away a two-digit number, shifting a ten when there are too few ones',
    game: 'make-ten-mover',
    prerequisites: ['g2-subtract-tens', 'g2-shift-a-ten-to-100'],
    speed: false,
    frame: 'tens-and-ones',
    flashCounters: false,
    onlyStages: ['counters', 'numerals'],
  }),
];

const BY_ID = new Map<SkillId, SkillDef>(SKILLS.map((s) => [s.id, s]));

export function getSkill(id: SkillId): SkillDef {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`unknown skill ${id}`);
  return def;
}

export function isSkillId(value: unknown): value is SkillId {
  return typeof value === 'string' && BY_ID.has(value as SkillId);
}

/** Skills a profile at this grade works on: its own grade's and every earlier grade's. */
export function skillsForGrade(grade: Grade): readonly SkillDef[] {
  return SKILLS.filter((s) => !isEarlierGrade(grade, s.grade));
}

export function stageIndex(stage: Stage): number {
  return STAGES.indexOf(stage);
}

/** The stage below this one in the skill's own stage list, or null at the bottom. */
export function stageBelow(def: SkillDef, stage: Stage): Stage | null {
  const i = def.stages.indexOf(stage);
  return i > 0 ? (def.stages[i - 1] as Stage) : null;
}

export function stageAbove(def: SkillDef, stage: Stage): Stage | null {
  const i = def.stages.indexOf(stage);
  return i >= 0 && i < def.stages.length - 1 ? (def.stages[i + 1] as Stage) : null;
}

/** Stages that show numerals without quantities; offered only after the counters stage has passed. */
export function isNumeralStage(stage: Stage): boolean {
  return stage === 'numerals' || stage === 'missing';
}

/** Whether the child must hear the prompt to answer: at the blank stage the quantity is only spoken. */
export function needsHearing(stage: Stage): boolean {
  return stage === 'blank';
}
