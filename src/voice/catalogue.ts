/**
 * Every spoken line in the app, built from sentence pieces. Nothing else
 * builds spoken text. Words that come from a theme (names, flavour words) are
 * passed in as pieces made with `themed`.
 */
import type { Fact } from '../engine';
import type { Line, Piece, Utterance } from './line';

const w = (key: string, text: string): Piece => ({ key: `w:${key}`, text });
const n = (value: number): Piece => ({ key: `n:${value}`, text: String(value) });
const line = (end: Line['end'], ...pieces: Piece[]): Line => ({ pieces, end });

/** A piece whose words come from a theme (a creature's name, a flavour word). */
export function themed(themeId: string, id: string, text: string): Piece {
  return { key: `theme:${themeId}:${id}`, text };
}

/** A profile's nickname as a piece. Nicknames only. */
export function nickname(profileId: string, text: string): Piece {
  return { key: `nick:${profileId}`, text };
}

export type OffScreenKind = 'fingers' | 'cubes' | 'grown-up';

const GAME_NAMES = { 'flash-frame': 'Flash frame', 'bond-builder': 'Bond builder', 'make-ten-mover': 'Make-ten mover' } as const;
export type NamedGame = keyof typeof GAME_NAMES;

/** "counter" for one, "counters" otherwise. */
const counterWord = (count: number): Piece => (count === 1 ? w('counter', 'counter') : w('counters', 'counters'));

/** "5 is 2 and how many?": every number bond is asked this way. */
const bondAsk = (total: number, part: number): Line => line('?', n(total), w('is', 'is'), n(part), w('and-how-many', 'and how many'));

export const LINES = {
  whoIsPlaying: () => line('?', w('whos-playing', "Who's playing")),
  hello: (name: Piece) => line('!', w('hi', 'Hi'), name),
  pickAGame: () => line('!', w('pick-a-game', 'Pick a game')),
  gameName: (game: NamedGame) => line('!', w(`game-${game}`, GAME_NAMES[game])),

  look: () => line('!', w('look', 'Look')),
  howMany: () => line('?', w('how-many', 'How many')),
  howManyMore: (target: number) => line('?', w('how-many-more-make', 'How many more make'), n(target)),
  whatNumber: () => line('?', w('what-number', 'What number is that')),
  /** Blank stage: the quantity is only spoken. */
  blankSee: (count: number, target: number): Utterance => [
    line('.', w('picture', 'Picture'), n(count), counterWord(count)),
    line('?', w('how-many-more-make', 'How many more make'), n(target)),
  ],
  blankTeen: (ones: number): Utterance => [
    line('.', w('picture-ten-and', 'Picture 10 and'), n(ones), w('more', 'more')),
    line('?', w('what-number', 'What number is that')),
  ],
  numeralsSee: (count: number, target: number): Utterance => [
    line('.', w('you-have', 'You have'), n(count)),
    line('?', w('how-many-more-make', 'How many more make'), n(target)),
  ],
  numeralsTeen: (ones: number): Utterance => [
    line('.', w('ten-and', '10 and'), n(ones)),
    line('?', w('what-number', 'What number is that')),
  ],
  missingSee: (count: number, target: number): Utterance => [
    line('?', n(count), w('and-what-make', 'and what make'), n(target)),
  ],
  missingTeen: (ones: number): Utterance => [line('?', w('ten-and-what-make', '10 and what make'), n(10 + ones))],

  /** Bond builder, counters stage: the whole, before it is split. */
  hereAre: (total: number) => (total === 1 ? line('.', w('here-is', 'Here is'), n(total)) : line('.', w('here-are', 'Here are'), n(total))),
  bondAsk: (total: number, part: number): Utterance => [bondAsk(total, part)],
  /** Blank stage: the total and the part are only spoken. */
  blankBond: (total: number, part: number): Utterance => [
    line('.', w('picture', 'Picture'), n(total), counterWord(total)),
    bondAsk(total, part),
  ],
  /** Equal parts, said as groups (no multiplication). There are always two. */
  groupsOf: (part: number, total: number) => line('.', w('two-groups-of', 'Two groups of'), n(part), w('make', 'make'), n(total)),

  /** Subtracting across 10, the take methods: "14 take away 6 is how many?" (the teaching page's line). */
  takeAwayHowMany: (total: number, take: number): Utterance => [line('?', n(total), w('take-away', 'take away'), n(take), w('is-how-many', 'is how many'))],
  /** Subtracting across 10, the take methods' celebration, as the card shows it (14 − 6 = 8): "14 take away 6 is 8." */
  takeAwayIs: (total: number, take: number, left: number) => line('.', n(total), w('take-away', 'take away'), n(take), w('is', 'is'), n(left)),
  /** Subtracting across 10, the missing part: "6 and how many make 14?" (the teaching page's line). */
  andHowManyMake: (part: number, total: number): Utterance => [line('?', n(part), w('and-how-many-make', 'and how many make'), n(total))],
  /** ☐ + 8 = 14 read aloud: "How many and 8 make 14?" */
  howManyAndMake: (part: number, total: number): Utterance => [line('?', w('how-many-and', 'How many and'), n(part), w('make', 'make'), n(total))],

  /** Make-ten mover, counters stage: both numbers, as the question starts. */
  hereAreTwo: (a: number, b: number) => line('.', w('here-are', 'Here are'), n(a), w('and', 'and'), n(b)),
  /** "8 needs how many to make 10?": how many of the second number fill the ten. */
  needsToMake: (a: number, ten: number) => line('?', n(a), w('needs-how-many-to-make', 'needs how many to make'), n(ten)),
  /** "8 and 6 make how many?": a total. */
  makeHowMany: (a: number, b: number) => line('?', n(a), w('and', 'and'), n(b), w('make-how-many', 'make how many')),
  /** Blank stage: both numbers are only spoken. */
  pictureTwo: (a: number, b: number) => line('.', w('picture', 'Picture'), n(a), w('and', 'and'), n(b)),
  /** Make-ten mover's next ten, blank stage: "Picture 65." */
  pictureNumber: (value: number) => line('.', w('picture', 'Picture'), n(value)),

  letsLookTogether: () => line('.', w('lets-look-together', "Let's look together")),
  lookAtEmptyBoxes: () => line('.', w('look-at-empty-boxes', 'Look at the empty boxes')),
  itIs: (value: number) => line('.', w('its', "It's"), n(value)),
  makes: (a: number, b: number, total: number) => line('.', n(a), w('and', 'and'), n(b), w('make', 'make'), n(total)),
  nextOne: () => line('.', w('next-one', 'Next one')),
  flavour: (word: Piece) => line('!', word),

  playTime: (creatures: Piece): Utterance => [line('!', w('play-time', 'Play time')), line('!', w('tap-the', 'Tap the'), creatures)],
  backToGame: () => line('!', w('back-to-game', 'Back to the game')),

  eggHatching: (): Utterance => [line('!', w('you-finished', 'You finished')), line('!', w('egg-hatching', 'Your egg is hatching'))],
  meet: (name: Piece) => line('!', w('meet', 'Meet'), name),
  specialFriend: (name: Piece) => line('!', w('special-friend', 'A special friend has come to stay'), name),

  askAGrownUp: (): Utterance => [line('.', w('ask-a-grown-up', 'Please ask a grown-up to help'))],

  offScreen: (kind: OffScreenKind, fact: Fact): Utterance => {
    if (fact.kind === 'teen') {
      const total = 10 + fact.ones;
      if (kind === 'cubes') return [line('!', w('build-with-cubes', 'Build 10 and'), n(fact.ones), w('with-real-cubes', 'with real cubes')), line('?', w('what-number', 'What number is that'))];
      if (kind === 'fingers') return [line('!', w('show-a-grown-up', 'Show a grown-up'), n(total), w('with-fingers', 'with fingers')), line('!', w('ten-and', '10 and'), n(fact.ones), w('more', 'more'))];
      return [line('?', w('tell-a-grown-up-what', 'Tell a grown-up what 10 and'), n(fact.ones), w('make', 'make'))];
    }
    if (fact.kind === 'bond') {
      const ask = bondAsk(fact.total, fact.part);
      if (kind === 'fingers') return [line('!', w('show', 'Show'), n(fact.total), w('on-your-fingers', 'on your fingers')), ask];
      if (kind === 'cubes') return [line('!', w('build', 'Build'), n(fact.total), w('with-real-cubes', 'with real cubes')), ask];
      return [line('.', w('tell-a-grown-up', 'Tell a grown-up')), ask];
    }
    if (fact.kind !== 'see') return [line('!', w('tell-a-grown-up-game', 'Tell a grown-up about your game'))];
    const ask = line('?', w('how-many-more-make', 'How many more make'), n(fact.target));
    if (kind === 'fingers') return [line('!', w('show', 'Show'), n(fact.count), w('on-your-fingers', 'on your fingers')), ask];
    if (kind === 'cubes') return [line('!', w('build', 'Build'), n(fact.count), w('with-real-cubes', 'with real cubes')), ask];
    return [line('.', w('tell-a-grown-up', 'Tell a grown-up')), line('?', n(fact.count), w('and-how-many-more-make', 'and how many more make'), n(fact.target))];
  },
} as const;

/** A sample of every line shape, for checks over the whole catalogue. */
export function allSampleUtterances(): Utterance[] {
  const name = themed('test', 'x', 'Pip the Leafback');
  const out: Utterance[] = [
    [LINES.whoIsPlaying()],
    [LINES.hello(nickname('rex', 'Rex'))],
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
    out.push([LINES.needsToMake(a, 10)]);
    for (let b = 2; b <= 9; b++) {
      if (a + b <= 10) continue;
      const toTen = 10 - a;
      out.push([LINES.hereAreTwo(a, b)], [LINES.pictureTwo(a, b)], [LINES.makeHowMany(a, b)], [LINES.makeHowMany(10, b - toTen)]);
      out.push([LINES.makes(a, b, a + b)], [LINES.makes(a, toTen, 10)], [LINES.makes(10, b - toTen, a + b)], LINES.missingSee(a, a + b));
    }
  }
  // Within 100: the next ten (65 → 70) and adding across it (87 + 7).
  for (let value = 21; value <= 99; value++) {
    if (value % 10 === 0) continue;
    const ten = Math.ceil(value / 10) * 10;
    const more = ten - value;
    out.push([LINES.hereAre(value)], [LINES.pictureNumber(value), LINES.howManyMore(ten)], LINES.numeralsSee(value, ten), LINES.missingSee(value, ten));
    out.push([LINES.itIs(more)], [LINES.makes(value, more, ten)], [LINES.needsToMake(value, ten)]);
    for (let b = more + 1; b <= 9 && value + b < 100; b++) {
      out.push([LINES.hereAreTwo(value, b)], [LINES.pictureTwo(value, b)], [LINES.makeHowMany(value, b)], [LINES.makeHowMany(ten, b - more)]);
      out.push([LINES.makes(value, b, value + b)], [LINES.makes(ten, b - more, value + b)], LINES.missingSee(value, value + b), [LINES.itIs(value + b)]);
    }
  }
  // Subtracting across 10: totals 11 to 18, take 2 to 9, the difference under 10.
  for (let total = 11; total <= 18; total++) {
    out.push([LINES.hereAre(total)], [LINES.pictureNumber(total)]);
    for (let take = total - 9; take <= 9; take++) {
      const left = total - take;
      out.push(LINES.takeAwayHowMany(total, take), LINES.andHowManyMake(take, total), LINES.howManyAndMake(left, total), LINES.bondAsk(total, left));
      out.push([LINES.letsLookTogether(), ...LINES.takeAwayHowMany(total, take)], [LINES.pictureNumber(total), ...LINES.takeAwayHowMany(total, take)]);
      out.push([LINES.itIs(left)], [LINES.itIs(take)], [LINES.makes(take, left, total)], [LINES.takeAwayIs(total, take, left)]);
    }
  }
  for (let ones = 1; ones <= 9; ones++) {
    out.push(LINES.blankTeen(ones), LINES.numeralsTeen(ones), LINES.missingTeen(ones));
    for (const kind of ['fingers', 'cubes', 'grown-up'] as const) out.push(LINES.offScreen(kind, { kind: 'teen', ones }));
  }
  return out;
}
