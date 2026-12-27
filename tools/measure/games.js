/**
 * What the measuring script looks at: one small table per game, and a fixed
 * question for every skill. A new game is one entry in GAME_BOXES and one
 * entry per skill in SKILL_PLANS (measure.test.js fails until both are there),
 * added when it is built: a game still being built (IN_PROGRESS_GAMES in
 * src/games/registry.ts) has neither, so no run measures a screen not yet drawn.
 *
 * A selector is a string, or a list tried in order (the first that matches).
 */

/** Boxes on every question screen, whatever the game. */
export const COMMON_BOXES = {
  topbar: '.screen.session > .topbar',
  character: '.screen.session > .character',
  characterDrawing: '.screen.session > .character svg',
  // The pad's kept place: the slot that holds two pad sizes, else the pad (shown or kept empty).
  pad: ['.screen.session .main .pad-slot', '.screen.session .main .pad'],
  celebration: '.screen.session .main .celebrate',
};

/** Every key of the pad that is shown. */
export const KEYS = '.screen.session .main .pad:not(.off) .num-btn';

/**
 * The top bar's controls (its buttons and the name tag). The bar's own box is a
 * full-width row, mostly empty; what must not be covered is what is in it.
 */
export const CONTROLS = '.screen.session > .topbar > :not(.spacer)';

/**
 * Per game: its boxes, the lanes drawn as a `::before` inside a box, the counter
 * whose diameter is reported (and a small ten's, where the game draws small tens), the boxes that must not change between the states
 * of one question, and names for the answer parts (part 2 onwards).
 */
export const GAME_BOXES = {
  'flash-frame': {
    boxes: {
      panel: '.ff-stage > .picture',
      drawing: '.ff-stage > .picture > svg',
      written: '.ff-stage > .numerals',
    },
    counter: '.ff-stage > .picture [data-cell]:not([data-cell="more"])',
    steady: ['panel', 'drawing', 'pad'],
  },
  'bond-builder': {
    boxes: {
      panel: '.bb-stage .picture',
      drawing: '.bb-stage .picture > svg',
      written: ['.bb-stage > .numerals', '.bb-stage > .bond-numerals'],
    },
    counter: '.bb-stage .picture [data-cell]:not([data-cell="more"])',
    steady: ['panel', 'drawing', 'pad'],
  },
  'make-ten-mover': {
    boxes: {
      panel: '.mtm-stage .picture',
      drawing: '.mtm-stage .picture > svg',
      written: '.mtm-stage > .numerals',
      work: '.mtm-stage > .numerals .work:not(.place)',
    },
    counter: '.mtm-stage .picture [data-cell]:not([data-cell="more"])',
    // Within 100 the small tens come first in the drawing: a counter inside one is reported apart.
    smallTen: '[data-small-ten]',
    steady: ['panel', 'drawing', 'written', 'pad'],
  },
  'match-maker': {
    boxes: {
      panel: '.picture.compare',
      drawing: '.picture.compare > svg',
      same: '.mm-stage .same-key',
      halfTop: '.picture.compare .choice.top',
      halfBottom: '.picture.compare .choice.bottom',
    },
    lanes: {
      laneTop: '.picture.compare .choice.top',
      laneBottom: '.picture.compare .choice.bottom',
    },
    counter: '.picture.compare [data-cell]',
    steady: ['panel', 'drawing', 'same', 'halfTop', 'halfBottom', 'laneTop', 'laneBottom', 'pad'],
    parts: ['how-many'],
  },
  'steady-scale': {
    boxes: {
      panel: '.ss-stage > .picture.ss-panel',
      drawing: '.ss-stage .ss-scale > svg',
      written: '.ss-stage .ss-statement',
      verdict: '.ss-answer .ss-verdict',
    },
    counter: '.ss-stage .ss-scale [data-counters] > circle',
    steady: ['panel', 'drawing', 'written', 'pad'],
    parts: ['second', 'third'],
  },
  'many-ways': {
    boxes: {
      panel: '.mw-stage > .picture.parts',
      drawing: '.mw-stage > .picture.parts > svg',
      // The row of three cards: held to the rules of written maths (under the top bar, over the pad, under the card).
      written: '.mw-stage > .mw-cards',
      cardFirst: '.mw-cards > .mw-card.first',
      cardSecond: '.mw-cards > .mw-card.second',
      cardThird: '.mw-cards > .mw-card.third',
    },
    counter: '.picture.parts [data-cell]',
    // From 21 to 99 the small tens come first in the drawing.
    smallTen: '[data-small-ten]',
    steady: ['panel', 'drawing', 'written', 'cardFirst', 'cardSecond', 'cardThird', 'pad'],
    parts: ['blank'],
  },
  'story-boxes': {
    boxes: {
      panel: '.sb-stage > .sb-diagram',
      drawing: '.sb-diagram .sb-box.total',
      // The story: held to the rules of written maths (under the top bar, over the pad, clear of the card).
      written: '.sb-stage > .sb-story',
      partFirst: '.sb-diagram .sb-box.part',
      partSecond: '.sb-diagram .sb-box.part + .sb-box.part',
      // The number being placed, and the second equation at the end.
      chip: '.sb-slot > .sb-chip',
      equation: '.sb-slot > .sb-eq',
    },
    counter: '.story-boxes [data-cell]',
    // Its sentences, each on one line that never wraps.
    text: '.sb-story > .sb-line',
    steady: ['panel', 'drawing', 'written', 'partFirst', 'partSecond', 'pad'],
    parts: ['second-number', 'third-number', 'missing-number'],
  },
  'equal-cuts': {
    boxes: {
      panel: '.ec-stage > .picture.ec-board',
      drawing: '.ec-stage > .picture.ec-board > svg',
      // What is asked, over the picture; the celebration card takes its place.
      written: '.ec-stage .ec-ask',
    },
    // It draws no counters.
    counter: null,
    steady: ['panel', 'drawing', 'pad'],
    parts: ['name'],
  },
  'bridge-builder': {
    boxes: {
      panel: '.ec-stage > .picture.br-board',
      drawing: '.ec-stage > .picture.br-board svg.bridge',
      written: '.ec-stage .ec-ask',
    },
    // It draws no counters.
    counter: null,
    steady: ['panel', 'drawing', 'pad'],
    parts: ['another-way'],
  },
};

/**
 * Figures worked out from a screen's boxes, per game, besides the common ones
 * (measure-lib.js `derived`): Match maker's white band between its two lanes.
 */
export const GAME_DERIVED = {
  'match-maker': (b) => (b.laneTop && b.laneBottom ? { band: b.laneBottom.y - (b.laneTop.y + b.laneTop.h) } : {}),
};

/** The stages `--stages all` measures, in order of fading support (`fast` is asked by name only). */
export const STAGES = ['counters', 'blank', 'numerals', 'missing'];
/** Every stage a skill can have (src/engine/skills.ts). */
export const KNOWN_STAGES = [...STAGES, 'fast'];
const WITH_FAST = [...STAGES, 'fast'];

/**
 * The question each skill is measured on (at its counters stage unless --stages says
 * otherwise), and any further questions (`also`): a same pair for Match maker.
 * `wrong` overrides --wrong for that question. `stages`: the skill's stages, when they
 * are not the four of STAGES (measure.test.js checks them against the engine); a stage
 * asked that the skill does not have is skipped.
 */
export const SKILL_PLANS = {
  'k-see-to-5': { fact: { kind: 'see', count: 3, target: 5 }, stages: WITH_FAST },
  'k-see-6-to-10': { fact: { kind: 'see', count: 7, target: 10 } },
  'k-more-to-10': { fact: { kind: 'see', count: 6, target: 10 } },
  'k-join-to-5': { fact: { kind: 'join', a: 3, b: 1 } },
  'k-split-to-5': { fact: { kind: 'bond', total: 5, part: 3 }, stages: WITH_FAST },
  'k-join-to-10': { fact: { kind: 'join', a: 6, b: 3 } },
  'k-split-to-10': { fact: { kind: 'bond', total: 8, part: 5 } },
  'k-teens': { fact: { kind: 'teen', ones: 4 } },
  'k-see-21-to-50': { fact: { kind: 'quantity', n: 37 } },
  'k-see-51-to-100': { fact: { kind: 'quantity', n: 68 } },
  'k-compare-to-5': {
    stages: ['counters'],
    fact: { kind: 'compare', top: 4, bottom: 2, ask: 'more' },
    also: [{ name: 'same', fact: { kind: 'compare', top: 3, bottom: 3, ask: 'more' }, wrong: 'none' }],
  },
  'k-compare-to-10': {
    stages: ['counters'],
    fact: { kind: 'compare', top: 7, bottom: 4, ask: 'more' },
    also: [{ name: 'same', fact: { kind: 'compare', top: 6, bottom: 6, ask: 'more' }, wrong: 'none' }],
  },
  'g1-pairs-to-10': { fact: { kind: 'bond', total: 7, part: 5 }, stages: WITH_FAST },
  'g1-see-to-20': { fact: { kind: 'see', count: 14, target: 20 } },
  'g1-compare-to-20': {
    stages: ['counters'],
    fact: { kind: 'compare', top: 13, bottom: 9, ask: 'more' },
    also: [{ name: 'same', fact: { kind: 'compare', top: 12, bottom: 12, ask: 'more' }, wrong: 'none' }],
  },
  'g1-add-across-10': { fact: { kind: 'add', a: 8, b: 6 } },
  'g1-add-across-10-other-way': { fact: { kind: 'add', a: 6, b: 9, split: 'first' } },
  'g1-add-across-10-five-and-five': { fact: { kind: 'add', a: 8, b: 6, split: 'fives' } },
  'g1-subtract-across-10': { fact: { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' } },
  'g1-subtract-from-ten': { fact: { kind: 'subtract', total: 14, take: 6, method: 'take-from-ten' } },
  'g1-subtract-missing-part': { fact: { kind: 'subtract', total: 14, take: 6, method: 'missing-part' } },
  'g1-next-ten': { fact: { kind: 'next-ten', n: 65 } },
  'g1-add-across-next-ten': { fact: { kind: 'add-across', a: 65, b: 8 } },
  'g1-shift-a-ten': { fact: { kind: 'shift-ten', n: 43 } },
  'g1-subtract-within-100': { fact: { kind: 'subtract-across', a: 25, b: 6 } },
  // A false statement within 5 (2 + 1 = 4), the trap within 10 (3 + 2 = 5 + 1) and within 20 (8 + 3 = 11 + 1).
  'k-balance-to-5': { stages: ['counters', 'numerals', 'missing'], fact: { kind: 'balance', left: [2, 2], right: [4], place: 1, instead: 1 } },
  'k-balance-to-10': { stages: ['counters', 'numerals', 'missing'], fact: { kind: 'balance', left: [3, 2], right: [4, 1], place: 2, instead: 5 } },
  'g1-balance-to-20': { stages: ['counters', 'numerals', 'missing'], fact: { kind: 'balance', left: [8, 3], right: [10, 1], place: 2, instead: 11 } },
  'k-forms-to-5': { stages: ['counters'], fact: { kind: 'forms', a: 3, b: 2, card: 'bond', cards: [[1, 4], [3, 2], [3, 1]] } },
  'k-forms-to-10': {
    stages: ['counters'],
    fact: { kind: 'forms', a: 3, b: 6, card: 'bond', cards: [[7, 2], [3, 6], [3, 5]] },
    also: [{ name: 'equation', fact: { kind: 'forms', a: 5, b: 3, card: 'equation', cards: [[4, 4], [5, 3], [5, 2]] } }],
  },
  'k-forms-teens': {
    stages: ['counters'],
    fact: { kind: 'forms', a: 10, b: 4, card: 'bond', cards: [[1, 4], [10, 4], [10, 3]] },
    also: [{ name: 'ones', fact: { kind: 'forms', a: 10, b: 4, card: 'bond-part', cards: [[1, 13], [10, 4], [10, 3]] } }],
  },
  // Its longest sentence, "How many ducks are on the pond now?", is the longest of any story.
  'k-story-to-5': { stages: ['counters', 'numerals'], fact: { kind: 'story', story: 'come', a: 3, b: 1, unknown: 'end' } },
  'k-story-to-10': {
    stages: ['counters', 'numerals'],
    fact: { kind: 'story', story: 'leave', a: 5, b: 4, unknown: 'end' },
    also: [{ name: 'together', fact: { kind: 'story', story: 'together', a: 6, b: 3, unknown: 'end' } }],
  },
  'g1-story-to-20': { stages: ['counters', 'numerals'], fact: { kind: 'story', story: 'come', a: 8, b: 5, unknown: 'end' } },
  'g1-story-change': { stages: ['counters', 'numerals'], fact: { kind: 'story', story: 'come', a: 9, b: 5, unknown: 'change' } },
  'g1-story-start': { stages: ['counters', 'numerals'], fact: { kind: 'story', story: 'leave', a: 9, b: 8, unknown: 'start' } },
  // A square's cutting has one key more.
  'k-cut-bars': { stages: ['counters'], fact: { kind: 'cut', shape: 'bar', parts: 4, size: 1 } },
  'k-cut-squares': { stages: ['counters'], fact: { kind: 'cut', shape: 'square', parts: 3, size: 3 } },
  'g1-cut-circles': { stages: ['counters'], fact: { kind: 'cut', shape: 'circle', parts: 3, size: 3 } },
  'k-bridge-to-10': { stages: ['counters', 'numerals'], fact: { kind: 'bridge', gap: 10, most: 2 } },
  'g1-bridge-to-20': { stages: ['counters', 'numerals'], fact: { kind: 'bridge', gap: 20, most: 3 } },
  // Grade 2: the fullest pictures and the longest written lines.
  'g2-forms-two-digit': {
    stages: ['counters'],
    fact: { kind: 'forms', a: 90, b: 8, card: 'bond', cards: [[9, 8], [80, 9], [90, 8]] },
    also: [{ name: 'ones', fact: { kind: 'forms', a: 40, b: 6, card: 'bond-part', cards: [[4, 42], [40, 6], [60, 4]] } }],
  },
  'g2-shift-a-ten-to-100': { stages: ['counters', 'blank', 'numerals'], fact: { kind: 'shift-ten', n: 98 } },
  'g2-three-addends': { stages: ['counters', 'numerals'], fact: { kind: 'add-three', numbers: [6, 9, 4] } },
  'g2-add-tens': { stages: ['counters', 'numerals', 'missing'], fact: { kind: 'join-tens', a: 40, b: 60 } },
  'g2-subtract-tens': { stages: ['counters', 'numerals', 'missing'], fact: { kind: 'take-tens', total: 100, take: 60 } },
  'g2-add-two-digit': { stages: ['counters', 'numerals'], fact: { kind: 'add-places', numbers: [33, 56] } },
  'g2-add-two-digit-regroup': { stages: ['counters', 'numerals'], fact: { kind: 'add-places', numbers: [28, 69] } },
  'g2-add-three-two-digit': { stages: ['counters', 'numerals'], fact: { kind: 'add-places', numbers: [32, 49, 15] } },
  'g2-subtract-two-digit': {
    stages: ['counters', 'numerals'],
    fact: { kind: 'take-places', a: 93, b: 47 },
    also: [{ name: 'no-shift', fact: { kind: 'take-places', a: 88, b: 17 } }],
  },
};

/** The game each skill is played in (src/engine/skills.ts; measure.test.js checks it). */
export const SKILL_GAMES = {
  'k-see-to-5': 'flash-frame',
  'k-see-6-to-10': 'flash-frame',
  'k-more-to-10': 'flash-frame',
  'k-join-to-5': 'bond-builder',
  'k-split-to-5': 'bond-builder',
  'k-join-to-10': 'bond-builder',
  'k-split-to-10': 'bond-builder',
  'k-teens': 'flash-frame',
  'k-see-21-to-50': 'flash-frame',
  'k-see-51-to-100': 'flash-frame',
  'k-compare-to-5': 'match-maker',
  'k-compare-to-10': 'match-maker',
  'g1-pairs-to-10': 'bond-builder',
  'g1-see-to-20': 'flash-frame',
  'g1-compare-to-20': 'match-maker',
  'g1-add-across-10': 'make-ten-mover',
  'g1-add-across-10-other-way': 'make-ten-mover',
  'g1-add-across-10-five-and-five': 'make-ten-mover',
  'g1-subtract-across-10': 'make-ten-mover',
  'g1-subtract-from-ten': 'make-ten-mover',
  'g1-subtract-missing-part': 'make-ten-mover',
  'g1-next-ten': 'make-ten-mover',
  'g1-add-across-next-ten': 'make-ten-mover',
  'g1-shift-a-ten': 'make-ten-mover',
  'g1-subtract-within-100': 'make-ten-mover',
  'k-balance-to-5': 'steady-scale',
  'k-balance-to-10': 'steady-scale',
  'g1-balance-to-20': 'steady-scale',
  'k-forms-to-5': 'many-ways',
  'k-forms-to-10': 'many-ways',
  'k-forms-teens': 'many-ways',
  'k-story-to-5': 'story-boxes',
  'k-story-to-10': 'story-boxes',
  'g1-story-to-20': 'story-boxes',
  'g1-story-change': 'story-boxes',
  'g1-story-start': 'story-boxes',
  'k-cut-bars': 'equal-cuts',
  'k-cut-squares': 'equal-cuts',
  'g1-cut-circles': 'equal-cuts',
  'k-bridge-to-10': 'bridge-builder',
  'g1-bridge-to-20': 'bridge-builder',
  'g2-forms-two-digit': 'many-ways',
  'g2-shift-a-ten-to-100': 'make-ten-mover',
  'g2-three-addends': 'make-ten-mover',
  'g2-add-tens': 'bond-builder',
  'g2-subtract-tens': 'bond-builder',
  'g2-add-two-digit': 'make-ten-mover',
  'g2-add-two-digit-regroup': 'make-ten-mover',
  'g2-add-three-two-digit': 'make-ten-mover',
  'g2-subtract-two-digit': 'make-ten-mover',
};

/**
 * The default set: each game, each kind of pad (0 to 5, 0 to 10, 0 to 20, two
 * sizes in one question, tens and ones) and each picture size of Match maker
 * but the smallest.
 */
export const DEFAULT_SKILLS = [
  'k-see-to-5',
  'k-split-to-10',
  'k-see-51-to-100',
  'g1-add-across-10',
  'g1-subtract-within-100',
  'k-compare-to-10',
  'g1-compare-to-20',
  'g1-balance-to-20',
  'k-forms-teens',
  'g1-story-change',
  'g1-cut-circles',
  'g1-bridge-to-20',
  'g2-three-addends',
  'g2-add-three-two-digit',
  'g2-subtract-two-digit',
];

/** The four iPad sizes, in CSS px. */
export const SIZES = [
  { w: 1180, h: 820 },
  { w: 1024, h: 768 },
  { w: 820, h: 1180 },
  { w: 744, h: 1133 },
];

/**
 * The four phone sizes (`--phone`), in CSS px: an iPhone 16 upright in Safari and opened from the
 * Home Screen, and sideways, without and with Safari's tab bar (issue #102).
 */
export const PHONE_SIZES = [
  { w: 393, h: 659 },
  { w: 393, h: 852 },
  { w: 852, h: 393 },
  { w: 852, h: 283 },
];

/**
 * Bottom safe-area insets tried at a size unless --insets says otherwise (0 at any size not
 * listed): 20 and 34 px at 1024×768 (as Interpretation 60 did), and a phone's own, 34 px
 * upright and 21 px sideways.
 */
export const DEFAULT_INSETS = {
  '1024x768': [0, 20, 34],
  '393x659': [0, 34],
  '393x852': [0, 34],
  '852x393': [0, 21],
  '852x283': [0, 21],
};

export const WORLDS = ['rex', 'sparkle'];

/**
 * The known small screens: counters under their floor (lib.js FLOORS) that the owner has
 * accepted, each recorded in an Interpretation. A run lists them in one line and does not
 * fail them; one that no longer measures under the floor is reported, so the list stays true.
 * An entry names the skills, stages, size, insets and counter (`counter`, or `small ten`) it
 * covers, every state and world of them, and `least`, the smallest size accepted (in px, to
 * 0.1): smaller still is a problem. Add an entry only with the owner's agreement and an
 * Interpretation that records it (docs/agents/measuring.md).
 */
const FRAMES_TO_100 = ['k-see-21-to-50', 'k-see-51-to-100'];
const GRADE_2_IN_ROWS = ['g2-add-two-digit', 'g2-add-two-digit-regroup', 'g2-add-three-two-digit'];
const GRADE_2_SHIFTING = ['g2-shift-a-ten-to-100', 'g2-subtract-two-digit'];
export const KNOWN_SMALL = [
  // Ten frames to 100, a phone upright in Safari: limited by the height above the tens and ones pad.
  { skills: FRAMES_TO_100, stages: ['numerals'], size: '393x659', insets: [0, 34], what: 'counter', least: 9.3, record: 'Interpretation 61' },
  { skills: FRAMES_TO_100, stages: ['counters', 'blank'], size: '393x659', insets: [34], what: 'counter', least: 10.6, record: 'Interpretation 63' },
  // A phone held sideways with Safari's tab bar is not rearranged: the pictures to 100 stay small.
  { skills: FRAMES_TO_100, stages: ['counters', 'blank', 'numerals'], size: '852x283', insets: [0, 21], what: 'counter', least: 4.2, record: 'Interpretation 62' },
  { skills: ['g1-add-across-next-ten', 'g1-subtract-within-100'], stages: ['counters', 'blank', 'numerals'], size: '852x283', insets: [0, 21], what: 'counter', least: 5.9, record: 'Interpretation 62' },
  { skills: ['g1-shift-a-ten'], stages: STAGES, size: '852x283', insets: [21], what: 'counter', least: 6.8, record: 'Interpretation 62' },
  { skills: ['g1-next-ten', 'g1-add-across-next-ten', 'g1-shift-a-ten', 'g1-subtract-within-100'], stages: STAGES, size: '852x283', insets: [0, 21], what: 'small ten', least: 1.2, record: 'Interpretation 62' },
  // Within 20, sideways with the tab bar and the inset: not rearranged either.
  { skills: ['g1-add-across-10', 'g1-add-across-10-other-way', 'g1-add-across-10-five-and-five'], stages: ['counters', 'blank', 'numerals'], size: '852x283', insets: [21], what: 'counter', least: 7.7, record: 'Interpretation 63' },
  { skills: ['g1-compare-to-20'], stages: ['counters'], size: '852x283', insets: [21], what: 'counter', least: 9.3, record: 'Interpretation 63' },
  { skills: ['k-teens'], stages: ['numerals'], size: '852x283', insets: [21], what: 'counter', least: 8.9, record: 'Interpretation 63' },
  { skills: ['g1-see-to-20'], stages: ['numerals', 'missing'], size: '852x283', insets: [21], what: 'counter', least: 8.9, record: 'Interpretation 63' },
  // Small tens upright at the numerals stage with the bottom inset.
  { skills: ['g1-shift-a-ten'], stages: ['numerals'], size: '393x659', insets: [34], what: 'small ten', least: 5.9, record: 'Interpretation 63' },
  { skills: ['g1-shift-a-ten'], stages: ['numerals'], size: '393x852', insets: [34], what: 'small ten', least: 5.3, record: 'Interpretation 63' },
  // Grade 2: the same pictures to 100, and numbers in rows, which are fullest with three (docs/app/79).
  { skills: GRADE_2_IN_ROWS, stages: ['counters', 'numerals'], size: '852x283', insets: [0, 21], what: 'counter', least: 2.6, record: 'Interpretation 79' },
  { skills: ['g2-forms-two-digit'], stages: ['counters'], size: '852x283', insets: [0, 21], what: 'counter', least: 7.7, record: 'Interpretation 79' },
  { skills: GRADE_2_SHIFTING, stages: ['counters', 'numerals'], size: '852x283', insets: [21], what: 'counter', least: 6.8, record: 'Interpretation 79' },
  { skills: ['g2-three-addends'], stages: ['counters', 'numerals'], size: '852x283', insets: [21], what: 'counter', least: 8.7, record: 'Interpretation 79' },
  { skills: ['g2-shift-a-ten-to-100'], stages: ['blank'], size: '852x283', insets: [21], what: 'counter', least: 6.8, record: 'Interpretation 79' },
  { skills: [...GRADE_2_IN_ROWS, ...GRADE_2_SHIFTING], stages: ['counters', 'numerals'], size: '852x283', insets: [0, 21], what: 'small ten', least: 1.1, record: 'Interpretation 79' },
  { skills: ['g2-shift-a-ten-to-100'], stages: ['blank'], size: '852x283', insets: [0, 21], what: 'small ten', least: 1.1, record: 'Interpretation 79' },
  { skills: ['g2-forms-two-digit'], stages: ['counters'], size: '852x283', insets: [0, 21], what: 'small ten', least: 1.1, record: 'Interpretation 79' },
  { skills: ['g2-add-three-two-digit'], stages: ['counters', 'numerals'], size: '393x659', insets: [34], what: 'counter', least: 9.6, record: 'Interpretation 79' },
  { skills: ['g2-add-three-two-digit'], stages: ['counters', 'numerals'], size: '393x659', insets: [0, 34], what: 'small ten', least: 4.1, record: 'Interpretation 79' },
  { skills: ['g2-add-two-digit', 'g2-add-two-digit-regroup'], stages: ['counters', 'numerals'], size: '393x659', insets: [0, 34], what: 'small ten', least: 5.1, record: 'Interpretation 79' },
  { skills: ['g2-forms-two-digit'], stages: ['counters'], size: '393x659', insets: [34], what: 'small ten', least: 5.8, record: 'Interpretation 79' },
  { skills: ['g2-shift-a-ten-to-100'], stages: ['numerals'], size: '393x659', insets: [34], what: 'small ten', least: 5.8, record: 'Interpretation 79' },
  { skills: GRADE_2_SHIFTING, stages: ['numerals'], size: '393x852', insets: [34], what: 'small ten', least: 5.3, record: 'Interpretation 79' },
  { skills: ['g2-subtract-two-digit'], stages: ['counters'], size: '393x852', insets: [34], what: 'small ten', least: 5.5, record: 'Interpretation 79' },
  { skills: ['g1-add-across-next-ten', 'g1-subtract-within-100'], stages: ['numerals'], size: '393x852', insets: [34], what: 'small ten', least: 5.9, record: 'Interpretation 63' },
];
