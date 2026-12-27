/**
 * Every spoken line in the app, built from sentence pieces. Nothing else
 * builds spoken text. Words that come from a theme (names, flavour words) are
 * passed in as pieces made with `themed`.
 */
import { COMPARE_MOST_APART, STORY_BOX, storyNumbers, type CompareAsk, type CutCount, type CutShape, type Fact, type StoryBox } from '../engine';
import type { Line, Piece, Utterance } from './line';
// Steady scale's samples are said over every statement its skills ask.
import { factsForSkill } from '../engine';

const w = (key: string, text: string): Piece => ({ key: `w:${key}`, text });
const n = (value: number): Piece => ({ key: `n:${value}`, text: String(value) });
const line = (end: Line['end'], ...pieces: Piece[]): Line => ({ pieces, end });

/** A piece whose words come from a theme (a creature's name, a flavour word). */
export function themed(themeId: string, id: string, text: string): Piece {
  return { key: `theme:${themeId}:${id}`, text };
}

/** A constellation's name as a piece ("crown", "paw print"): its words come from the roster (src/rewards/constellations.ts). */
export function constellationName(id: string, text: string): Piece {
  return { key: `sky:${id}`, text };
}

/** A profile's nickname as a piece. Nicknames only. */
export function nickname(profileId: string, text: string): Piece {
  return { key: `nick:${profileId}`, text };
}

export type OffScreenKind = 'fingers' | 'cubes' | 'grown-up';

const ALL_OFF_SCREEN: readonly OffScreenKind[] = ['fingers', 'cubes', 'grown-up'];
const NO_FINGERS: readonly OffScreenKind[] = ['cubes', 'grown-up'];

/**
 * The off-screen prompts a fact can take. A quantity past 20 has no fingers
 * prompt: it does not fit on a child's ten fingers.
 */
export function offScreenKinds(fact: Fact): readonly OffScreenKind[] {
  return fact.kind === 'quantity' ? NO_FINGERS : ALL_OFF_SCREEN;
}

/**
 * Every game's spoken and written name. "Steady scale" and "Many ways" were accepted by the owner on 2026-11-20.
 */
const GAME_NAMES = {
  'flash-frame': 'Flash frame',
  'bond-builder': 'Bond builder',
  'make-ten-mover': 'Make-ten mover',
  'match-maker': 'Match maker',
  'steady-scale': 'Steady scale',
  'many-ways': 'Many ways',
  'story-boxes': 'Story boxes',
  'equal-cuts': 'Equal cuts',
  'bridge-builder': 'Bridge builder',
} as const;
export type NamedGame = keyof typeof GAME_NAMES;

/** My sky's places, said as the child flies into one (docs/app/80-the-sky-places.md). */
const SKY_PLACE_NAMES = {
  sea: 'The star sea',
  garden: 'The star garden',
  town: 'Star town',
  party: 'The star party',
  snow: 'The star snow',
  space: 'Far, far space',
} as const;

/** What is said when two constellations that belong together meet; the pairs are SKY_PAIRS (src/app/sky-places.ts). */
const SKY_PAIR_LINES = {
  'fish+sailing-boat': ['Jump, fish'],
  'duck+turtle': ['Hop on, duck'],
  'octopus+whale': ['Whoosh', 'Up goes the octopus'],
  'bunny+mushroom': ['Boing, boing'],
  'butterfly+flower': ['Mmm, sweet'],
  'kite+tree': ['Uh-oh, it is stuck', 'Now it can fly again'],
  'acorn+hedgehog': ['Roll, roll, roll'],
  'crown+cat': ['The cat is the king'],
  'key+house': ['Somebody is home'],
  'dog+bicycle': ['Look at the dog ride'],
  'car+train': ['Ready, steady, go'],
  'balloon+gift': ['Up, up and away'],
  'party-hat+cupcake': ['Happy birthday'],
  'drum+bell': ['What a band'],
  'sun+snowman': ['Too warm, he melted', 'All better'],
  'penguin+sled': ['Wheee'],
  'bear+mug': ['Yum, cocoa'],
  'rocket+planet': ['Round the planet we go'],
  'robot+flying-saucer': ['Beam me up'],
  'astronaut+moon': ['Big moon jumps'],
} as const;

/** "counter" for one, "counters" otherwise. */
const counterWord = (count: number): Piece => (count === 1 ? w('counter', 'counter') : w('counters', 'counters'));

/**
 * A missing part, as a number bond (rules R6, R7, R8, R13): "The total is 5. One
 * part is 2. What's the other part?". Said only where the picture labels the
 * total and the parts (R55). "total", never "whole" (R7, owner decision).
 */
const totalIs = (total: number): Line => line('.', w('the-total-is', 'The total is'), n(total));
const bondAsk = (total: number, part: number): Line[] => [
  totalIs(total),
  line('.', w('one-part-is', 'One part is'), n(part)),
  line('?', w('whats-the-other-part', "What's the other part")),
];
/** Two parts to the total (R6, R7, R103 to R105): "One part is 2. The other part is 3. What's the total?". */
const joinAsk = (a: number, b: number): Line[] => [
  line('.', w('one-part-is', 'One part is'), n(a)),
  line('.', w('the-other-part-is', 'The other part is'), n(b)),
  line('?', w('whats-the-total', "What's the total")),
];
/** "What goes with 8 to make 10?" (R2, R3). */
const goesWith = (count: number, target: number): Line => line('?', w('what-goes-with', 'What goes with'), n(count), w('to-make', 'to make'), n(target));
/**
 * "a" or "an" before a number, as the number is said: "an 8", "an 11", "an 18",
 * "an 80" to "an 89"; "a" before every other number.
 */
const article = (value: number): Piece =>
  value === 8 || value === 11 || value === 18 || (value >= 80 && value <= 89) || (value >= 800 && value <= 899) ? w('an', 'an') : w('a', 'a');
/** "A 10 and a 4", "A 10 and an 8" (R5). */
const tenAndA = (ones: number): Piece[] => [w('a-ten-and', 'A 10 and'), article(ones), n(ones)];

/** A quantity past 20 as tens and ones, in expanded form: 37 as 30 and 7. */
const tensOnes = (value: number): [number, number] => [value - (value % 10), value % 10];
const tensAndOnes = (value: number): Piece[] => {
  const [tens, ones] = tensOnes(value);
  return [n(tens), w('and', 'and'), n(ones)];
};

const tensWord = (value: number): Piece => (value === 10 ? w('ten', 'ten') : w('tens', 'tens'));
/** "26 plus 14 plus 35". */
const added = (numbers: readonly number[]): Piece[] => numbers.flatMap((x, i) => (i === 0 ? [n(x)] : [w('plus', 'plus'), n(x)]));
/** "26 and 14 and 35". */
const listed = (numbers: readonly number[]): Piece[] => numbers.flatMap((x, i) => (i === 0 ? [n(x)] : [w('and', 'and'), n(x)]));

/** What an Equal cuts shape is, and what one of its equal parts is called. */
const CUT_THINGS: Readonly<Record<CutShape, string>> = { bar: 'fruit bar', square: 'cake', circle: 'pizza' };
export const PART_NAMES: Readonly<Record<CutCount, string>> = { 2: 'half', 3: 'third', 4: 'fourth' };
/** "1 third": the part's name is the unit, counted as anything else is. */
const onePart = (parts: CutCount): Piece[] => [n(1), w(PART_NAMES[parts], PART_NAMES[parts])];

type StoryFact = Extract<Fact, { kind: 'story' }>;

/**
 * Where a story happens, and its words (docs/teaching/story-boxes.md, "The stories"). Each word is a piece in the
 * form a count needs: one duck swims, two ducks swim.
 */
interface StoryScene {
  readonly key: string;
  readonly one: string;
  readonly many: string;
  readonly place: string;
  readonly leaves: string;
  readonly leave: string;
  readonly left: string;
}
const STORY_SCENES: readonly [StoryScene, StoryScene] = [
  { key: 'duck', one: 'duck', many: 'ducks', place: 'on the pond', leaves: 'swims away', leave: 'swim away', left: 'swam away' },
  { key: 'bird', one: 'bird', many: 'birds', place: 'in the tree', leaves: 'flies away', leave: 'fly away', left: 'flew away' },
];
/** Two groups of one thing, told apart by colour. */
const STORY_GROUPS = [
  { key: 'shell', one: 'shell', many: 'shells', first: 'red', second: 'blue' },
  { key: 'flower', one: 'flower', many: 'flowers', first: 'yellow', second: 'pink' },
] as const;

/** Which of the two scenes a story has: read only from the numbers it gives, so the scene never hints at the unknown one. */
const storyScene = (f: StoryFact): 0 | 1 => (storyNumbers(f).filter((x) => x.known).reduce((t, x) => t + x.value, 0) % 2 === 0 ? 0 : 1);

/**
 * A story's sentences, in order. The first three each tell one of its three numbers (storyNumbers); where the end
 * is unknown the third is the question itself, otherwise the question is a fourth. "Some" stands for the number the
 * story does not give. No line ties "more" to adding (R142): "more" is said only of who comes.
 */
export function storyLines(f: StoryFact): readonly Line[] {
  if (f.story === 'together') {
    const g = STORY_GROUPS[storyScene(f)];
    const group = (count: number, colour: string) =>
      line('.', count === 1 ? w('there-is', 'There is') : w('there-are', 'There are'), n(count), count === 1 ? w(`${colour}-${g.key}`, `${colour} ${g.one}`) : w(`${colour}-${g.key}s`, `${colour} ${g.many}`));
    return [group(f.a, g.first), group(f.b, g.second), line('?', w(`how-many-${g.key}s-in-all`, `How many ${g.many} are there in all`))];
  }
  const s = STORY_SCENES[storyScene(f)];
  const [start, change, end] = storyNumbers(f);
  const k = s.key;
  const first = !start.known
    ? line('.', w(`some-${k}s-are-there`, `Some ${s.many} are ${s.place}`))
    : line('.', n(start.value), start.value === 1 ? w(`${k}-is-there`, `${s.one} is ${s.place}`) : w(`${k}s-are-there`, `${s.many} are ${s.place}`));
  const come = f.story === 'come';
  const second = !change.known
    ? line('.', come ? w(`some-more-${k}s-come`, `Some more ${s.many} come`) : w(`some-${k}s-leave`, `Some ${s.many} ${s.leave}`))
    : line('.', n(change.value), change.value === 1
        ? come ? w(`more-${k}-comes`, `more ${s.one} comes`) : w(`${k}-leaves`, `${s.one} ${s.leaves}`)
        : come ? w(`more-${k}s-come`, `more ${s.many} come`) : w(`${k}s-leave`, `${s.many} ${s.leave}`));
  const askEnd = come ? w(`how-many-${k}s-now`, `How many ${s.many} are ${s.place} now`) : w(`how-many-${k}s-left`, `How many ${s.many} are left`);
  if (f.unknown === 'end') return [first, second, line('?', askEnd)];
  const third = come
    ? line('.', w('now-there-are', 'Now there are'), n(end.value), w(`${k}s`, s.many))
    : line('.', w('now', 'Now'), n(end.value), end.value === 1 ? w(`${k}-is-left`, `${s.one} is left`) : w(`${k}s-are-left`, `${s.many} are left`));
  const ask = f.unknown === 'start'
    ? w(`how-many-${k}s-at-first`, `How many ${s.many} were there at first`)
    : come ? w(`how-many-${k}s-came`, `How many ${s.many} came`) : w(`how-many-${k}s-went`, `How many ${s.many} ${s.left}`);
  return [first, second, third, line('?', ask)];
}

export const LINES = {
  whoIsPlaying: () => line('?', w('whos-playing', "Who's playing")),
  hello: (name: Piece) => line('!', w('hi', 'Hi'), name),
  /** For a child whose nickname a grown-up typed: it has no recording, so it is not said. */
  helloThere: () => line('!', w('hi', 'Hi')),
  pickAGame: () => line('!', w('pick-a-game', 'Pick a game')),
  gameName: (game: NamedGame) => line('!', w(`game-${game}`, GAME_NAMES[game])),

  look: () => line('!', w('look', 'Look')),
  howMany: () => line('?', w('how-many', 'How many')),
  howManyMore: (target: number) => line('?', w('how-many-more-make', 'How many more make'), n(target)),
  /**
   * A full frame (an answer of 0), said naturally (judgement; his material is
   * silent on it): "How many more do you need to make 10?", and then "You have
   * 10 already. You need 0 more."
   */
  howManyMoreNeed: (target: number) => line('?', w('how-many-more-do-you-need-to-make', 'How many more do you need to make'), n(target)),
  haveAlready: (count: number) => line('.', w('you-have', 'You have'), n(count), w('already', 'already')),
  needZeroMore: () => line('.', w('you-need-0-more', 'You need 0 more')),
  whatNumber: () => line('?', w('what-number', 'What number is that')),
  /** Blank stage: the quantity is only spoken. */
  blankSee: (count: number, target: number): Utterance => [
    line('.', w('picture', 'Picture'), n(count), counterWord(count)),
    count === target ? LINES.howManyMoreNeed(target) : line('?', w('how-many-more-make', 'How many more make'), n(target)),
  ],
  /** "Picture a 10 and a 4. What number is that?" (R5, R23). */
  blankTeen: (ones: number): Utterance => [
    line('.', w('picture-a-ten-and', 'Picture a 10 and'), article(ones), n(ones)),
    line('?', w('what-number', 'What number is that')),
  ],
  numeralsSee: (count: number, target: number): Utterance => [
    line('.', w('you-have', 'You have'), n(count)),
    count === target ? LINES.howManyMoreNeed(target) : line('?', w('how-many-more-make', 'How many more make'), n(target)),
  ],
  /** "A 10 and a 4. What number is that?" (R5). */
  numeralsTeen: (ones: number): Utterance => [line('.', ...tenAndA(ones)), line('?', w('what-number', 'What number is that'))],
  /** 7 + ☐ = 10, and 65 + ☐ = 70: "What goes with 7 to make 10?" (R2, R3). */
  missingSee: (count: number, target: number): Utterance => (count === target ? LINES.numeralsSee(count, target) : [goesWith(count, target)]),
  /** 10 + ☐ = 14: "The total is 14. One part is 10. What's the other part?" (R8). */
  missingTeen: (ones: number): Utterance => bondAsk(10 + ones, 10),
  /** Quantities to 100, blank stage: "Picture 30 and 7. What number is that?" (as the teens' "Picture a 10 and a 4"). */
  blankQuantity: (value: number): Utterance => [line('.', w('picture', 'Picture'), ...tensAndOnes(value)), line('?', w('what-number', 'What number is that'))],
  /** Quantities to 100, numerals stage (30 + 7): "30 and 7. What number is that?". */
  numeralsQuantity: (value: number): Utterance => [line('.', ...tensAndOnes(value)), line('?', w('what-number', 'What number is that'))],
  /** 30 + ☐ = 37: "The total is 37. One part is 30. What's the other part?" (R8). */
  missingQuantity: (value: number): Utterance => bondAsk(value, tensOnes(value)[0]),
  /** "What goes with 8 to make 10?", "What goes with 87 to make 90?" (R2, R3). */
  goesWith: (count: number, target: number) => goesWith(count, target),
  /** "A 10 and a 4 is called 14." (R5) */
  tenIsCalled: (ones: number) => line('.', ...tenAndA(ones), w('is-called', 'is called'), n(10 + ones)),
  /** "What's a 10 and a 4 called?" (R5) */
  whatIsTenCalled: (ones: number) => line('?', w('whats-a-ten-and', "What's a 10 and"), article(ones), n(ones), w('called', 'called')),
  /** "What's 8 plus 6?" (R9). */
  whatsPlus: (a: number, b: number) => line('?', w('whats', "What's"), n(a), w('plus', 'plus'), n(b)),
  /** One written step, said: "8 plus 2 is 10." or, for the second, "Then 10 plus 4 is 14." (R10). */
  plusIs: (a: number, b: number, sum: number, then = false) =>
    then ? line('.', w('then', 'Then'), n(a), w('plus', 'plus'), n(b), w('is', 'is'), n(sum)) : line('.', n(a), w('plus', 'plus'), n(b), w('is', 'is'), n(sum)),

  /**
   * His make-ten moves, said in the help after a wrong total (R9): "Break apart
   * the 6 into 2 and 4.", "2 goes with 8.", "That makes a 10." (within 100:
   * "That makes 90."). "Break apart" is only ever a verb in a spoken sentence,
   * never a name, label or heading (docs/originality/make-ten-mover.md).
   */
  breakApart: (whole: number, fill: number, rest: number) =>
    line('.', w('break-apart-the', 'Break apart the'), n(whole), w('into', 'into'), n(fill), w('and', 'and'), n(rest)),
  goesWithIt: (fill: number, first: number) => line('.', n(fill), w('goes-with', 'goes with'), n(first)),
  thatMakes: (ten: number) => (ten === 10 ? line('.', w('that-makes-a-ten', 'That makes a 10')) : line('.', w('that-makes', 'That makes'), n(ten))),
  /**
   * Five and five (R73; issue #18): the ten is the two top rows (R16: "top row", "bottom row"). "The top
   * rows make 10.", "How many are in the bottom rows?", "Look at the bottom rows.", and a number broken at
   * 5: "9 is 5 and 4." (where this comes from: docs/teaching/make-ten-mover.md, "Adding across 10 with five and five").
   */
  topRowsMakeTen: () => line('.', w('the-top-rows-make', 'The top rows make'), n(10)),
  howManyBottomRows: () => line('?', w('how-many-are-in-the-bottom-rows', 'How many are in the bottom rows')),
  lookAtBottomRows: () => line('.', w('look-at-the-bottom-rows', 'Look at the bottom rows')),
  isAnd: (whole: number, a: number, b: number) => line('.', n(whole), w('is', 'is'), n(a), w('and', 'and'), n(b)),

  /** Bond builder, counters stage: the whole, before it is split. */
  hereAre: (total: number) => (total === 1 ? line('.', w('here-is', 'Here is'), n(total)) : line('.', w('here-are', 'Here are'), n(total))),
  /** "One part is 2. The other part is 3. What's the total?" (R6, R105). */
  joinAsk: (a: number, b: number): Utterance => joinAsk(a, b),
  /** Blank stage of a join: "Picture 2 counters and 3 counters." and the question. */
  blankJoin: (a: number, b: number): Utterance => [line('.', w('picture', 'Picture'), n(a), counterWord(a), w('and', 'and'), n(b), counterWord(b)), ...joinAsk(a, b)],
  /** "The total is 5. One part is 2. What's the other part?" (R6, R8, R13). */
  bondAsk: (total: number, part: number): Utterance => bondAsk(total, part),
  /** Blank stage: the total and the part are only spoken. */
  blankBond: (total: number, part: number): Utterance => [line('.', w('picture', 'Picture'), n(total), counterWord(total)), ...bondAsk(total, part)],
  /** Equal parts, said as groups (no multiplication). There are always two. "Two groups of 3 is 6." (R14) */
  groupsOf: (part: number, total: number) => line('.', w('two-groups-of', 'Two groups of'), n(part), w('is', 'is'), n(total)),

  /** Subtracting across 10, the take methods: "14 take away 6. How many are left?" (R11). */
  takeAwayHowMany: (total: number, take: number): Utterance => [
    line('.', n(total), w('take-away', 'take away'), n(take)),
    line('?', w('how-many-are-left', 'How many are left')),
  ],
  /**
   * Subtracting across 10, the take methods' celebration, as the card shows it (14 − 6 = 8): "14 take away 6 is 8."
   * Within 100 the two steps are said first, in order (R10): "25 take away 5 is 20. Then 20 take away 1 is 19."
   */
  takeAwayIs: (total: number, take: number, left: number, then = false) =>
    then
      ? line('.', w('then', 'Then'), n(total), w('take-away', 'take away'), n(take), w('is', 'is'), n(left))
      : line('.', n(total), w('take-away', 'take away'), n(take), w('is', 'is'), n(left)),
  /** Make-ten mover, counters stage: both numbers, as the question starts. */
  hereAreTwo: (a: number, b: number) => line('.', w('here-are', 'Here are'), n(a), w('and', 'and'), n(b)),
  /** Blank stage: both numbers are only spoken. */
  pictureTwo: (a: number, b: number) => line('.', w('picture', 'Picture'), n(a), w('and', 'and'), n(b)),
  /** Make-ten mover's next ten, blank stage: "Picture 65." */
  pictureNumber: (value: number) => line('.', w('picture', 'Picture'), n(value)),

  /**
   * Comparing (Match maker): his order, are they the same, then which has more
   * or fewer, then how many more or fewer (R90), in fresh words. "more" and "fewer", never "less" (R15), and
   * nothing that ties "more" to adding or "fewer" to taking away (R142). Rows are
   * "the top" and "the bottom", never left or right (R16).
   */
  compareAsk: (ask: CompareAsk): Utterance => [
    line('?', w('are-they-the-same', 'Are they the same')),
    line('?', w(`or-does-one-have-${ask}`, `Or does one have ${ask}`)),
  ],
  howManyOn: (ask: CompareAsk, row: 'top' | 'bottom') => line('?', w(`how-many-${ask}-on-the-${row}`, `How many ${ask} on the ${row}`)),
  /** Said with the help model: lines join the counters one to one, rings go round the extras (R51). */
  matchThemUp: () => line('.', w('match-them-up', 'Match them up')),
  rowHas: (ask: CompareAsk, row: 'top' | 'bottom') => line('.', w(`the-${row}-has-${ask}`, `The ${row} has ${ask}`)),
  theyAreTheSame: () => line('.', w('theyre-the-same', "They're the same")),
  /** "6 and 6 are the same." */
  bothTheSame: (value: number) => line('.', n(value), w('and', 'and'), n(value), w('are-the-same', 'are the same')),
  /** "7 is 3 more than 4." */
  moreThan: (big: number, extra: number, small: number) => line('.', n(big), w('is', 'is'), n(extra), w('more-than', 'more than'), n(small)),
  /** "4 is 3 fewer than 7." (R15: "fewer", said on purpose.) */
  fewerThan: (small: number, extra: number, big: number) => line('.', n(small), w('is', 'is'), n(extra), w('fewer-than', 'fewer than'), n(big)),

  /**
   * Shifting a ten (rules R8, R19, R20, R85): the second part of a bond asked as a missing part, "One part
   * is 30. What's the other part?", after "Here are 43.", "Picture 43." or "Shift a ten.".
   */
  otherPartAsk: (part: number): Line[] => [line('.', w('one-part-is', 'One part is'), n(part)), line('?', w('whats-the-other-part', "What's the other part"))],
  /**
   * Both parts of a bond asked (issue #49; rules R6, R19, R85): "What are the two parts?" after "Here are
   * 43.", "Picture 43." or "The total is 43.", and "Shift a ten. What are the two parts now?". The child
   * gives one part, then is asked the other as a missing part: "One part is 30. What's the other part?" (R8).
   */
  whatAreTheTwoParts: () => line('?', w('what-are-the-two-parts', 'What are the two parts')),
  whatAreTheTwoPartsNow: () => line('?', w('what-are-the-two-parts-now', 'What are the two parts now')),
  /** "The total is 43.", the first line of a bond asked (`bondAsk`), said alone before "What are the two parts?". */
  theTotalIs: (total: number) => totalIs(total),
  shiftATen: () => line('.', w('shift-a-ten', 'Shift a ten')),
  /** The help after a wrong second step: the move itself (R49). */
  crossOutATen: () => line('.', w('cross-out-a-ten-and-move-it-over', 'Cross out a ten and move it over')),
  /** "40 and 3 is the same as 30 and 13." (R20). */
  sameAs: (a: number, b: number, c: number, d: number) => line('.', n(a), w('and', 'and'), n(b), w('is-the-same-as', 'is the same as'), n(c), w('and', 'and'), n(d)),

  /**
   * Grade 2 (docs/teaching/make-ten-mover.md and bond-builder.md, "Grade 2"). Two or three numbers added are read as
   * written; the tens and the ones are then asked as sums and take aways of their own.
   */
  hereAreAll: (numbers: readonly number[]) => line('.', w('here-are', 'Here are'), ...listed(numbers)),
  whatsSum: (numbers: readonly number[]) => line('?', w('whats', "What's"), ...added(numbers)),
  sumIs: (numbers: readonly number[], sum: number) => line('.', ...added(numbers), w('is', 'is'), n(sum)),
  whichTwoMakeTen: () => line('?', w('which-two-make', 'Which two make'), n(10)),
  whatsTakeAway: (a: number, b: number) => line('?', w('whats', "What's"), n(a), w('take-away', 'take away'), n(b)),
  /** "3 is not enough to take away 7." Then the ten is shifted. */
  notEnoughFor: (ones: number, take: number) => line('.', n(ones), w('is-not-enough-to-take-away', 'is not enough to take away'), n(take)),
  howManyOnesNow: () => line('?', w('how-many-ones-now', 'How many ones now')),
  /** "3 tens and 4 tens make 7 tens." */
  tensMake: (a: number, b: number) => line('.', n(a / 10), tensWord(a), w('and', 'and'), n(b / 10), tensWord(b), w('make', 'make'), n((a + b) / 10), w('tens', 'tens')),
  /** "8 tens take away 5 tens is 3 tens." */
  tensLeft: (total: number, take: number) => line('.', n(total / 10), tensWord(total), w('take-away', 'take away'), n(take / 10), tensWord(take), w('is', 'is'), n((total - take) / 10), tensWord(total - take)),

  letsLookTogether: () => line('.', w('lets-look-together', "Let's look together")),
  lookAtEmptyBoxes: () => line('.', w('look-at-empty-boxes', 'Look at the empty boxes')),
  itIs: (value: number) => line('.', w('its', "It's"), n(value)),
  makes: (a: number, b: number, total: number) => line('.', n(a), w('and', 'and'), n(b), w('make', 'make'), n(total)),
  nextOne: () => line('.', w('next-one', 'Next one')),
  flavour: (word: Piece) => line('!', word),

  playTime: (creatures: Piece): Utterance => [line('!', w('play-time', 'Play time')), line('!', w('tap-the', 'Tap the'), creatures)],
  backToGame: () => line('!', w('back-to-game', 'Back to the game')),
  /** The play break's run-up has stopped short of the end of the rainbow (docs/app/64-the-rainbow-flight.md). */
  takeOff: () => line('!', w('finish-to-take-off', 'Finish the questions to take off')),
  /** The same, where the session does not end with the flight: what comes is a surprise (docs/app/82-the-tigers-acts.md). */
  tigerNext: () => line('!', w('finish-to-see-the-tiger', 'Finish the questions to see what the tiger does next')),
  /** The tiger's acts: what to do in each, and the dance about to be danced back. */
  slideToStar: () => line('!', w('slide-to-the-glowing-star', 'Slide your finger to the glowing star')),
  tapACloud: (): Utterance => [line('!', w('stars-are-hiding', 'Stars are hiding')), line('!', w('tap-a-cloud-to-pounce', 'Tap a cloud to pounce'))],
  tapTheStones: () => line('!', w('tap-the-stones-to-dance', 'Tap the stones to make a dance')),
  watchYourDance: () => line('!', w('now-watch-your-dance', 'Now watch your dance')),
  /** The flying begins: how to steer. */
  dragToFly: () => line('!', w('drag-to-fly', 'Drag your finger to fly')),
  /** The session's constellation has snapped together, at the end of the flight or on the rest card (docs/app/65-a-constellation-from-each-flight.md). */
  starsMade: (name: Piece) => line('!', /^[aeiou]/.test(name.text) ? w('your-stars-made-an', 'Your stars made an') : w('your-stars-made-a', 'Your stars made a'), name),
  /** My sky opens; an empty one says what fills it. */
  mySky: (empty: boolean): Utterance => [
    line('!', w('your-night-sky', 'Your night sky')),
    ...(empty ? [line('!', w('finish-a-game-stars-shine-here', 'Finish a game, and your stars will shine here'))] : []),
  ],

  /** A constellation tapped in My sky says its name (docs/app/80-the-sky-places.md). */
  thisIs: (name: Piece) => line('!', name),
  skyPlace: (place: keyof typeof SKY_PLACE_NAMES) => line('!', w(`sky-${place}`, SKY_PLACE_NAMES[place])),
  /** Two constellations put together: what the pair says, or a hello from any other two. */
  skyPair: (pair: keyof typeof SKY_PAIR_LINES | null): Utterance =>
    pair === null ? [line('!', w('hello-there', 'Hello there'))] : SKY_PAIR_LINES[pair].map((text) => line('!', w(text.toLowerCase().replace(/[^a-z]+/g, '-'), text))),

  eggHatching: (): Utterance => [line('!', w('you-finished', 'You finished')), line('!', w('egg-hatching', 'Your egg is hatching'))],
  meet: (name: Piece) => line('!', w('meet', 'Meet'), name),
  specialFriend: (name: Piece) => line('!', w('special-friend', 'A special friend has come to stay'), name),

  askAGrownUp: (): Utterance => [line('.', w('ask-a-grown-up', 'Please ask a grown-up to help'))],

  offScreen: (kind: OffScreenKind, fact: Fact): Utterance => {
    if (fact.kind === 'teen') {
      const total = 10 + fact.ones;
      if (kind === 'cubes') return [line('!', w('build-a-ten-and', 'Build a 10 and'), article(fact.ones), n(fact.ones), w('with-real-cubes', 'with real cubes')), line('?', w('what-number', 'What number is that'))];
      if (kind === 'fingers') return [line('!', w('show-a-grown-up', 'Show a grown-up'), n(total), w('with-fingers', 'with fingers')), line('!', ...tenAndA(fact.ones))];
      return [line('!', w('tell-a-grown-up-what-a-ten-and', 'Tell a grown-up what a 10 and'), article(fact.ones), n(fact.ones), w('is-called', 'is called'))];
    }
    if (fact.kind === 'quantity') {
      // As the teens' prompts are, with the number in expanded form (30 and 7).
      if (kind === 'cubes') return [line('!', w('build', 'Build'), ...tensAndOnes(fact.n), w('with-real-cubes', 'with real cubes')), line('?', w('what-number', 'What number is that'))];
      if (kind === 'fingers') throw new Error(`no fingers prompt for ${fact.n}: see offScreenKinds`);
      return [line('.', w('tell-a-grown-up', 'Tell a grown-up')), ...LINES.numeralsQuantity(fact.n)];
    }
    if (fact.kind === 'join') {
      const ask = joinAsk(fact.a, fact.b);
      if (kind === 'fingers') return [line('!', w('show', 'Show'), n(fact.a), w('and', 'and'), n(fact.b), w('on-your-fingers', 'on your fingers')), ...ask];
      if (kind === 'cubes') return [line('!', w('build', 'Build'), n(fact.a), w('and', 'and'), n(fact.b), w('with-real-cubes', 'with real cubes')), ...ask];
      return [line('.', w('tell-a-grown-up', 'Tell a grown-up')), ...ask];
    }
    if (fact.kind === 'bond') {
      const ask = bondAsk(fact.total, fact.part);
      if (kind === 'fingers') return [line('!', w('show', 'Show'), n(fact.total), w('on-your-fingers', 'on your fingers')), ...ask];
      if (kind === 'cubes') return [line('!', w('build', 'Build'), n(fact.total), w('with-real-cubes', 'with real cubes')), ...ask];
      return [line('.', w('tell-a-grown-up', 'Tell a grown-up')), ...ask];
    }
    if (fact.kind !== 'see') return [line('!', w('tell-a-grown-up-game', 'Tell a grown-up about your game'))];
    const full = fact.count === fact.target;
    const ask = full ? LINES.howManyMoreNeed(fact.target) : line('?', w('how-many-more-make', 'How many more make'), n(fact.target));
    if (kind === 'fingers') return [line('!', w('show', 'Show'), n(fact.count), w('on-your-fingers', 'on your fingers')), ask];
    if (kind === 'cubes') return [line('!', w('build', 'Build'), n(fact.count), w('with-real-cubes', 'with real cubes')), ask];
    return [line('.', w('tell-a-grown-up', 'Tell a grown-up')), full ? ask : goesWith(fact.count, fact.target)];
  },
  // ---- Steady scale's lines (docs/teaching/steady-scale.md), for its game builder: start ----
  /**
   * A statement's side as it is read: "3 plus 2", or "5". The pieces only; a line says them. Every line that
   * reads a written statement says the equal sign "is the same as" (R20); a side is never called left or
   * right (R16), it is picked out by a highlight.
   */
  scaleSide: (side: readonly number[]): Piece[] => (side.length === 2 ? [n(side[0]!), w('plus', 'plus'), n(side[1]!)] : [n(side[0]!)]),
  /** "3 plus 2 is the same as 4.": a statement read aloud, as written, true or not. */
  statement: (first: readonly number[], second: readonly number[]): Line =>
    line('.', ...LINES.scaleSide(first), w('is-the-same-as', 'is the same as'), ...LINES.scaleSide(second)),
  /** "5 is not the same as 4." */
  notSameAs: (a: number, b: number) => line('.', n(a), w('is-not-the-same-as', 'is not the same as'), n(b)),
  /**
   * The verdict asked: "True, or false? 3 plus 2 is the same as 4." The question comes first, so a false
   * statement is never said as if it were so before it is asked about.
   */
  trueOrFalse: (first: readonly number[], second: readonly number[]): Utterance => [line('?', w('true-or-false', 'True, or false')), LINES.statement(first, second)],
  /** The verdict said with the scale let go: "True." or "False." (the statement's, never the child's). */
  verdict: (holds: boolean) => (holds ? line('.', w('true', 'True')) : line('.', w('false', 'False'))),
  /** A verdict shown after a second miss: "It's true." or "It's false." */
  itsVerdict: (holds: boolean) => (holds ? line('.', w('its-true', "It's true")) : line('.', w('its-false', "It's false"))),
  /**
   * The check, once the scale is let go, for a statement as written. True: "3 plus 2 is the same as 5.", and
   * where both sides add, each side worked out first ("2 plus 3 is 5. 4 plus 1 is 5. 2 plus 3 is the same as
   * 4 plus 1."). False: each side that adds worked out, then "5 is not the same as 4."
   */
  scaleCheck: (first: readonly number[], second: readonly number[]): Line[] => {
    const sum = (s: readonly number[]) => s.reduce((a, b) => a + b, 0);
    const sums = [first, second].filter((s) => s.length === 2).map((s) => LINES.plusIs(s[0]!, s[1]!, sum(s)));
    if (sum(first) !== sum(second)) return [...sums, LINES.notSameAs(sum(first), sum(second))];
    return first.length === 2 && second.length === 2 ? [...sums, LINES.statement(first, second)] : [LINES.statement(first, second)];
  },
  /**
   * The missing number, asked after the other side's worth (TG G1 U4: what the other side is worth, then the
   * number). In the first place of its side, as the statement reads: "3 plus 2 is the same as what, plus 1?",
   * "What, plus 2 is the same as 5?". In the second place, "4 plus what" is a phrasing to avoid (R8), so his
   * missing part is asked: "The total is 5. One part is 4. What's the other part?". `blank` is the side with
   * the missing number, the known number in it `known`, `blankFirst` whether the missing number comes first in
   * it, and `blankSideFirst` whether that side comes first in the statement.
   */
  missingAsk: (whole: readonly number[], known: number, blankFirst: boolean, blankSideFirst: boolean): Utterance => {
    const total = whole.reduce((a, b) => a + b, 0);
    if (!blankFirst) return bondAsk(total, known);
    return blankSideFirst
      ? [line('?', w('what-plus', 'What, plus'), n(known), w('is-the-same-as', 'is the same as'), ...LINES.scaleSide(whole))]
      : [line('?', ...LINES.scaleSide(whole), w('is-the-same-as-what-plus', 'is the same as what, plus'), n(known))];
  },
  // ---- Steady scale's lines: end ----
  // ---- Many ways' lines (docs/teaching/many-ways.md), for its game builder: start ----
  /** The match: "Which number bond matches the counters?" or "Which equation matches the counters?". */
  whichMatches: (card: 'bond' | 'equation') =>
    card === 'bond'
      ? line('?', w('which-number-bond-matches-the-counters', 'Which number bond matches the counters'))
      : line('?', w('which-equation-matches-the-counters', 'Which equation matches the counters')),
  /** The right card shown after a wrong fix of the match: "This one. 3 and 6." */
  thisOne: (a: number, b: number): Utterance => [line('.', w('this-one', 'This one')), line('.', n(a), w('and', 'and'), n(b))],
  // ---- Many ways' lines: end ----
  // ---- Story boxes' lines (docs/teaching/story-boxes.md): start ----
  /** "Is 3 a part, or the total?"; for the number the story does not give, "Is that a part, or the total?". */
  partOrTotal: (value: number | null) =>
    value === null ? line('?', w('is-that-a-part-or-the-total', 'Is that a part, or the total')) : line('?', w('is-start', 'Is'), n(value), w('a-part-or-the-total', 'a part, or the total')),
  /** The help after a wrong box: what the number stands for in the story. */
  storyHelp: (box: StoryBox) => (box === STORY_BOX.total ? line('.', w('that-is-all-of-them', 'That is all of them')) : line('.', w('that-is-only-some-of-them', 'That is only some of them'))),
  /** The box shown after a second miss: "It's the total." or "It's a part." */
  itsBox: (box: StoryBox) => (box === STORY_BOX.total ? line('.', w('its-the-total', "It's the total")) : line('.', w('its-a-part', "It's a part"))),
  // ---- Story boxes' lines: end ----
  // ---- Equal cuts' lines (docs/teaching/equal-cuts.md): start ----
  cutInto: (shape: CutShape, parts: CutCount) => line('?', w('can-you-cut-the', 'Can you cut the'), w(`cut-${shape}`, CUT_THINGS[shape]), w('into', 'into'), n(parts), w('equal-parts', 'equal parts')),
  /** The help after a miss. The picture shows which: the parts numbered, or the bigger and smaller ones coloured. */
  equalPartsAre: () => line('.', w('equal-parts-are-all-the-same-size', 'Equal parts are all the same size')),
  equalParts: (parts: CutCount) => line('.', n(parts), w('equal-parts', 'equal parts')),
  /** The three names are said in the order of their keys, for a child who does not read yet. */
  whatIsEachPart: () => line('?', w('is-each-part', 'Is each part'), ...onePart(2), w('or', 'or'), ...onePart(3), w('or', 'or'), ...onePart(4)),
  countTheParts: () => line('.', w('count-the-equal-parts', 'Count the equal parts')),
  eachPartIs: (parts: CutCount) => line('.', w('each-part-is', 'Each part is'), ...onePart(parts)),
  // ---- Equal cuts' lines: end ----
  // ---- Bridge builder's lines (docs/teaching/bridge-builder.md): start ----
  crossTheGap: (gap: number, most: 2 | 3) => line('?', w('can-you-use', 'Can you use'), n(2), ...(most === 3 ? [w('or', 'or'), n(3)] : []), w('planks-to-cross-a-gap-of', 'planks to cross a gap of'), n(gap)),
  /** The help after a miss. The picture shows which: the gap still open, or the planks past its end. */
  planksJustAsLong: () => line('.', w('the-planks-must-be-just-as-long-as-the-gap', 'The planks must be just as long as the gap')),
  itFits: () => line('!', w('it-fits', 'It fits')),
  crossAnotherWay: (gap: number) => line('?', w('can-you-find-another-way-to-cross-a-gap-of', 'Can you find another way to cross a gap of'), n(gap)),
  useDifferentPlanks: () => line('.', w('use-different-planks', 'Use different planks, just as long as the gap')),
  hereIsAnotherWay: () => line('.', w('here-is-another-way', 'Here is another way')),
  twoWaysToMake: (gap: number) => line('.', n(2), w('ways-to-make', 'ways to make'), n(gap)),
  // ---- Bridge builder's lines: end ----
} as const;

/** A sample of every line shape, for checks over the whole catalogue. */
export function allSampleUtterances(): Utterance[] {
  const name = themed('test', 'x', 'Pip the Leafback');
  const out: Utterance[] = [
    [LINES.whoIsPlaying()],
    [LINES.hello(nickname('rex', 'Rex'))],
    [LINES.helloThere()],
    [LINES.pickAGame()],
    [LINES.gameName('flash-frame')],
    [LINES.gameName('bond-builder')],
    [LINES.gameName('make-ten-mover')],
    [LINES.look()],
    [LINES.howMany()],
    [LINES.whatNumber()],
    [LINES.letsLookTogether()],
    [LINES.lookAtEmptyBoxes()],
    [LINES.nextOne()],
    [LINES.flavour(name)],
    LINES.playTime(name),
    [LINES.backToGame()],
    [LINES.takeOff()],
    [LINES.dragToFly()],
    [LINES.tigerNext()],
    [LINES.slideToStar()],
    LINES.tapACloud(),
    [LINES.tapTheStones()],
    [LINES.watchYourDance()],
    [LINES.starsMade(constellationName('paw-print', 'paw print'))],
    LINES.mySky(false),
    LINES.mySky(true),
    [LINES.starsMade(constellationName('owl', 'owl'))],
    [LINES.thisIs(constellationName('paw-print', 'paw print'))],
    ...(Object.keys(SKY_PLACE_NAMES) as (keyof typeof SKY_PLACE_NAMES)[]).map((p) => [LINES.skyPlace(p)]),
    ...(Object.keys(SKY_PAIR_LINES) as (keyof typeof SKY_PAIR_LINES)[]).map((p) => LINES.skyPair(p)),
    LINES.skyPair(null),
    LINES.eggHatching(),
    [LINES.meet(name)],
    [LINES.specialFriend(name)],
    LINES.askAGrownUp(),
  ];
  for (const target of [5, 10, 20]) {
    for (let count = 0; count <= target; count++) {
      out.push([LINES.howManyMore(target)], LINES.blankSee(count, target), LINES.numeralsSee(count, target));
      out.push(LINES.missingSee(count, target), [LINES.itIs(count)], [LINES.makes(count, target - count, target)]);
      for (const kind of ['fingers', 'cubes', 'grown-up'] as const) out.push(LINES.offScreen(kind, { kind: 'see', count, target }));
    }
    out.push([LINES.howManyMoreNeed(target)], [LINES.haveAlready(target), LINES.needZeroMore()], [LINES.itIs(0), LINES.haveAlready(target)]);
  }
  for (let total = 2; total <= 10; total++) {
    for (let a = 1; a < total; a++) {
      out.push(LINES.joinAsk(a, total - a), LINES.blankJoin(a, total - a), [LINES.letsLookTogether(), ...LINES.joinAsk(a, total - a)]);
      for (const kind of ['fingers', 'cubes', 'grown-up'] as const) out.push(LINES.offScreen(kind, { kind: 'join', a, b: total - a }));
    }
  }
  for (let total = 1; total <= 10; total++) {
    out.push([LINES.hereAre(total)]);
    for (let part = 0; part <= total; part++) {
      out.push(LINES.bondAsk(total, part), LINES.blankBond(total, part), [LINES.makes(part, total - part, total)]);
      if (part * 2 === total) out.push([LINES.groupsOf(part, total)]);
      for (const kind of ['fingers', 'cubes', 'grown-up'] as const) out.push(LINES.offScreen(kind, { kind: 'bond', total, part }));
    }
  }
  for (let a = 2; a <= 9; a++) {
    out.push([LINES.goesWith(a, 10)], [LINES.lookAtEmptyBoxes(), LINES.goesWith(a, 10)]);
    for (let b = 2; b <= 9; b++) {
      if (a + b <= 10) continue;
      const toTen = 10 - a;
      const rest = b - toTen;
      out.push([LINES.hereAreTwo(a, b), LINES.goesWith(a, 10)], [LINES.pictureTwo(a, b), LINES.whatsPlus(a, b)], [LINES.whatsPlus(a, b)], [LINES.whatIsTenCalled(rest)]);
      out.push([LINES.makes(a, b, a + b)], [LINES.makes(a, toTen, 10)], [LINES.itIs(a + b), LINES.tenIsCalled(rest)], LINES.bondAsk(a + b, a));
      out.push([LINES.plusIs(a, toTen, 10), LINES.plusIs(10, rest, a + b, true), LINES.plusIs(a, b, a + b)]);
      const moves = [LINES.breakApart(b, toTen, rest), LINES.goesWithIt(toTen, a), LINES.thatMakes(10)];
      out.push([LINES.letsLookTogether(), ...moves, LINES.whatIsTenCalled(rest)], [LINES.letsLookTogether(), ...moves, LINES.whatsPlus(a, b)]);
    }
  }
  // Five and five (R73): both numbers 6 to 9.
  for (let a = 6; a <= 9; a++) {
    out.push([LINES.isAnd(a, 5, a - 5)]);
    for (let b = 6; b <= 9; b++) {
      const left = a - 5 + (b - 5);
      out.push([LINES.hereAreTwo(a, b), LINES.topRowsMakeTen(), LINES.howManyBottomRows()], [LINES.lookAtBottomRows(), LINES.howManyBottomRows()]);
      out.push([LINES.itIs(left), LINES.makes(a - 5, b - 5, left)], [LINES.whatIsTenCalled(left)], [LINES.itIs(a + b), LINES.tenIsCalled(left)], LINES.bondAsk(a + b, a), [LINES.itIs(b), LINES.makes(a, b, a + b)]);
      out.push([LINES.plusIs(5, 5, 10), LINES.plusIs(a - 5, b - 5, left), LINES.plusIs(10, left, a + b, true), LINES.plusIs(a, b, a + b)]);
      const breaks = [LINES.isAnd(a, 5, a - 5), LINES.isAnd(b, 5, b - 5), LINES.makes(5, 5, 10), LINES.makes(a - 5, b - 5, left)];
      out.push([LINES.letsLookTogether(), ...breaks, LINES.whatIsTenCalled(left)], [LINES.letsLookTogether(), ...breaks, LINES.whatsPlus(a, b)]);
    }
  }
  // Within 100: the next ten (65 → 70) and adding across it (87 + 7).
  for (let value = 21; value <= 99; value++) {
    if (value % 10 === 0) continue;
    const ten = Math.ceil(value / 10) * 10;
    const more = ten - value;
    out.push([LINES.hereAre(value)], [LINES.pictureNumber(value), LINES.howManyMore(ten)], LINES.numeralsSee(value, ten), LINES.missingSee(value, ten));
    out.push([LINES.itIs(more)], [LINES.makes(value, more, ten)], [LINES.goesWith(value, ten)]);
    for (let b = more + 1; b <= 9 && value + b < 100; b++) {
      out.push([LINES.hereAreTwo(value, b), LINES.goesWith(value, ten)], [LINES.pictureTwo(value, b), LINES.whatsPlus(value, b)], [LINES.whatsPlus(value, b)], [LINES.whatsPlus(ten, b - more)]);
      out.push([LINES.makes(value, b, value + b)], [LINES.makes(ten, b - more, value + b)], LINES.bondAsk(value + b, value), [LINES.itIs(value + b)]);
      out.push([LINES.plusIs(value, more, ten), LINES.plusIs(ten, b - more, value + b, true), LINES.plusIs(value, b, value + b)]);
      const moves = [LINES.breakApart(b, more, b - more), LINES.goesWithIt(more, value), LINES.thatMakes(ten)];
      out.push([LINES.letsLookTogether(), ...moves, LINES.whatsPlus(ten, b - more)], [LINES.letsLookTogether(), ...moves, LINES.whatsPlus(value, b)]);
    }
  }
  // Shifting a ten: 21 to 49 in grade 1, 51 to 99 in grade 2, never a multiple of ten (43 is 40 and 3, then 30 and 13).
  for (let value = 21; value <= 99; value++) {
    if (value % 10 === 0) continue;
    const tens = value - (value % 10);
    const ones = value % 10;
    const first = LINES.otherPartAsk(tens);
    const second = [LINES.shiftATen(), ...LINES.otherPartAsk(tens - 10)];
    out.push([LINES.hereAre(value), ...first], [LINES.pictureNumber(value), ...first], LINES.bondAsk(value, tens), second);
    out.push([LINES.letsLookTogether(), LINES.hereAre(value), ...first], [LINES.letsLookTogether(), LINES.pictureNumber(value), ...first], [LINES.letsLookTogether(), ...LINES.bondAsk(value, tens)]);
    out.push([LINES.letsLookTogether(), LINES.crossOutATen(), ...LINES.otherPartAsk(tens - 10)]);
    out.push([LINES.itIs(ones), LINES.isAnd(value, tens, ones)], [LINES.itIs(ones + 10), LINES.isAnd(value, tens - 10, ones + 10)], [LINES.sameAs(tens, ones, tens - 10, ones + 10)]);
    // Both parts of each bond (issue #49): asked, helped, and a tens part's answer shown.
    const both = [LINES.whatAreTheTwoParts()];
    const now = [LINES.shiftATen(), LINES.whatAreTheTwoPartsNow()];
    out.push([LINES.hereAre(value), ...both], [LINES.pictureNumber(value), ...both], [LINES.theTotalIs(value), ...both], now, LINES.otherPartAsk(tens), LINES.otherPartAsk(tens - 10));
    out.push([LINES.letsLookTogether(), LINES.hereAre(value), ...both], [LINES.letsLookTogether(), LINES.pictureNumber(value), ...both], [LINES.letsLookTogether(), LINES.theTotalIs(value), ...both]);
    out.push([LINES.letsLookTogether(), ...LINES.otherPartAsk(tens)], [LINES.letsLookTogether(), LINES.crossOutATen(), LINES.whatAreTheTwoPartsNow()]);
    out.push([LINES.itIs(tens)], [LINES.itIs(tens - 10)]);
  }
  // Subtracting across 10: totals 11 to 18, take 2 to 9, the difference under 10.
  for (let total = 11; total <= 18; total++) {
    out.push([LINES.hereAre(total)], [LINES.pictureNumber(total)]);
    for (let take = total - 9; take <= 9; take++) {
      const left = total - take;
      out.push(LINES.takeAwayHowMany(total, take), LINES.bondAsk(total, take), LINES.bondAsk(total, left));
      out.push([LINES.letsLookTogether(), ...LINES.takeAwayHowMany(total, take)], [LINES.pictureNumber(total), ...LINES.takeAwayHowMany(total, take)]);
      out.push([LINES.itIs(left)], [LINES.itIs(take)], [LINES.makes(take, left, total)], [LINES.takeAwayIs(total, take, left)]);
    }
  }
  // Subtracting within 100: 21 to 98, take 2 to 9 more than the ones (25 − 6).
  for (let a = 21; a <= 98; a++) {
    if (a % 10 === 0) continue;
    const ones = a % 10;
    const ten = a - ones;
    out.push([LINES.hereAre(a)], [LINES.pictureNumber(a)]);
    for (let b = ones + 1; b <= 9; b++) {
      const left = a - b;
      out.push(LINES.takeAwayHowMany(a, b), LINES.bondAsk(a, left), [LINES.letsLookTogether(), ...LINES.takeAwayHowMany(a, b)], [LINES.pictureNumber(a), ...LINES.takeAwayHowMany(a, b)]);
      out.push([LINES.letsLookTogether(), ...LINES.bondAsk(a, left)], [LINES.itIs(left), LINES.makes(b, left, a)], [LINES.itIs(b), LINES.makes(b, left, a)]);
      out.push([LINES.takeAwayIs(a, ones, ten), LINES.takeAwayIs(ten, b - ones, left, true), LINES.takeAwayIs(a, b, left)]);
    }
  }
  // Quantities to 100: 21 to 99, never a multiple of ten.
  for (let value = 21; value <= 99; value++) {
    if (value % 10 === 0) continue;
    const [tens, ones] = tensOnes(value);
    out.push(LINES.blankQuantity(value), LINES.numeralsQuantity(value), LINES.missingQuantity(value), [LINES.letsLookTogether(), ...LINES.missingQuantity(value)]);
    out.push([LINES.makes(tens, ones, value)], [LINES.itIs(value), LINES.makes(tens, ones, value)], [LINES.itIs(ones), LINES.makes(tens, ones, value)]);
    for (const kind of offScreenKinds({ kind: 'quantity', n: value })) out.push(LINES.offScreen(kind, { kind: 'quantity', n: value }));
  }
  // Comparing: every pair to 20 the games ask (at most COMPARE_MOST_APART apart), asked with "more"
  // and with "fewer", and the same pairs.
  out.push([LINES.gameName('match-maker')], [LINES.theyAreTheSame()]);
  for (const ask of ['more', 'fewer'] as const) {
    out.push(LINES.compareAsk(ask), [LINES.letsLookTogether(), LINES.matchThemUp(), ...LINES.compareAsk(ask)]);
    for (const row of ['top', 'bottom'] as const) {
      out.push([LINES.howManyOn(ask, row)], [LINES.letsLookTogether(), LINES.matchThemUp(), LINES.howManyOn(ask, row)], [LINES.rowHas(ask, row)]);
    }
  }
  for (let big = 1; big <= 20; big++) {
    out.push([LINES.theyAreTheSame(), LINES.bothTheSame(big)]);
    for (let small = Math.max(1, big - COMPARE_MOST_APART); small < big; small++) {
      const d = big - small;
      out.push([LINES.itIs(d), LINES.moreThan(big, d, small)], [LINES.itIs(d), LINES.fewerThan(small, d, big)]);
      out.push([LINES.moreThan(big, d, small), LINES.fewerThan(small, d, big)], [LINES.fewerThan(small, d, big), LINES.moreThan(big, d, small)]);
    }
  }
  for (let ones = 1; ones <= 9; ones++) {
    out.push(LINES.blankTeen(ones), LINES.numeralsTeen(ones), LINES.missingTeen(ones), [LINES.tenIsCalled(ones)], [LINES.itIs(10 + ones), LINES.tenIsCalled(ones)]);
    for (const kind of ['fingers', 'cubes', 'grown-up'] as const) out.push(LINES.offScreen(kind, { kind: 'teen', ones }));
  }
  // ---- Steady scale's samples, for its game builder (steadyScaleSamples, below) ----
  out.push(...steadyScaleSamples());
  // ---- Many ways' samples, for its game builder: start ----
  out.push([LINES.gameName('many-ways')]);
  // Two parts within 10 and a ten and some ones: the match asked and helped, the right card shown; the blank's
  // questions, its fixes and the celebrations are the joins', bonds' and teens' samples above.
  for (const card of ['bond', 'equation'] as const) out.push([LINES.whichMatches(card)], [LINES.letsLookTogether(), LINES.whichMatches(card)]);
  for (let total = 2; total <= 19; total++) {
    for (let a = 1; a < total; a++) {
      const b = total - a;
      if (total > 10 && a !== 10) continue;
      out.push(LINES.thisOne(a, b), LINES.joinAsk(a, b), LINES.bondAsk(total, a), [LINES.letsLookTogether(), ...LINES.joinAsk(a, b)], [LINES.letsLookTogether(), ...LINES.bondAsk(total, a)]);
      // A teen is "is called", never "make" (R5).
      if (total <= 10) out.push([LINES.itIs(total), LINES.makes(a, b, total)], [LINES.itIs(b), LINES.makes(a, b, total)], [LINES.makes(a, b, total)]);
      else out.push([LINES.itIs(total), LINES.tenIsCalled(b)], [LINES.itIs(b), LINES.tenIsCalled(b)], [LINES.tenIsCalled(b)]);
    }
  }
  // ---- Many ways' samples: end ----
  // ---- Story boxes' samples ----
  out.push([LINES.gameName('story-boxes')]);
  for (const box of [STORY_BOX.part, STORY_BOX.total]) out.push([LINES.itsBox(box)]);
  for (const skill of ['k-story-to-5', 'k-story-to-10', 'g1-story-to-20', 'g1-story-change', 'g1-story-start'] as const) {
    for (const f of factsForSkill(skill)) {
      if (f.kind !== 'story') continue;
      const lines = storyLines(f);
      const question = lines.at(-1)!;
      storyNumbers(f).forEach((x, i) => {
        const ask = LINES.partOrTotal(x.known ? x.value : null);
        out.push([lines[i]!, ask], [LINES.letsLookTogether(), lines[i]!, LINES.storyHelp(x.box), ask]);
      });
      out.push([question], [LINES.letsLookTogether(), question]);
    }
  }
  // ---- Bridge builder's samples ----
  out.push([LINES.gameName('bridge-builder')], [LINES.itFits()], [LINES.hereIsAnotherWay()]);
  for (const [gap, most] of [[8, 2], [14, 3]] as const) {
    out.push([LINES.crossTheGap(gap, most)], [LINES.letsLookTogether(), LINES.planksJustAsLong(), LINES.crossTheGap(gap, most)]);
    out.push([LINES.crossAnotherWay(gap)], [LINES.letsLookTogether(), LINES.useDifferentPlanks(), LINES.crossAnotherWay(gap)], [LINES.twoWaysToMake(gap)]);
  }
  // ---- Equal cuts' samples ----
  out.push([LINES.gameName('equal-cuts')], [LINES.whatIsEachPart()]);
  for (const parts of [2, 3, 4] as const) {
    for (const shape of ['bar', 'square', 'circle'] as const) out.push([LINES.cutInto(shape, parts)], [LINES.letsLookTogether(), LINES.equalPartsAre(), LINES.cutInto(shape, parts)]);
    out.push([LINES.equalParts(parts)], [LINES.eachPartIs(parts)], [LINES.equalParts(parts), LINES.eachPartIs(parts)]);
    out.push([LINES.letsLookTogether(), LINES.countTheParts(), LINES.equalParts(parts), LINES.whatIsEachPart()]);
  }
  return out;
}

/**
 * Steady scale's own samples, in the order `allSampleUtterances` gives them: its name, and every statement its
 * skills ask, read as written and as true, with its checks and the missing number. Apart so a check over the
 * whole catalogue can tell its lines from another game's (catalogue.test.ts).
 */
export function steadyScaleSamples(): Utterance[] {
  const out: Utterance[] = [];
  out.push([LINES.gameName('steady-scale')]);
  // Every statement the scale's skills ask: as written (the totals and the verdict) and true (the missing number).
  for (const skill of ['k-balance-to-5', 'k-balance-to-10', 'g1-balance-to-20'] as const) {
    for (const f of factsForSkill(skill)) {
      if (f.kind !== 'balance') continue;
      const numbers = [...f.left, ...f.right].map((v, i) => (i === f.place && f.instead !== null ? f.instead : v));
      const written = [numbers.slice(0, f.left.length), numbers.slice(f.left.length)] as const;
      const truth = [f.left, f.right] as const;
      for (const [first, second] of [written, truth]) {
        for (const side of [first, second]) {
          if (side.length !== 2) continue;
          const [a, b] = side as [number, number];
          out.push([LINES.whatsPlus(a, b)], [LINES.letsLookTogether(), LINES.whatsPlus(a, b)], [LINES.itIs(a + b), LINES.plusIs(a, b, a + b)]);
        }
        const holds = first.reduce((x, y) => x + y, 0) === second.reduce((x, y) => x + y, 0);
        const check = LINES.scaleCheck(first, second);
        out.push(LINES.trueOrFalse(first, second), [LINES.letsLookTogether(), ...LINES.trueOrFalse(first, second)]);
        out.push([LINES.itsVerdict(holds), ...check], [LINES.verdict(holds), ...check], check);
      }
      // The missing number, at the marked place of the true statement.
      const blankFirstSide = f.place < f.left.length;
      const blankSide = blankFirstSide ? f.left : f.right;
      const at = blankFirstSide ? f.place : f.place - f.left.length;
      const ask = LINES.missingAsk(blankFirstSide ? f.right : f.left, blankSide[1 - at]!, at === 0, blankFirstSide);
      out.push(ask, [LINES.letsLookTogether(), ...ask], [LINES.itIs(blankSide[at]!), LINES.statement(f.left, f.right)]);
    }
  }
  return out;
}
