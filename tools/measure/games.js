/**
 * What the measuring script looks at: one small table per game, and a fixed
 * question for every skill. A new game is one entry in GAME_BOXES and one
 * entry per skill in SKILL_PLANS (measure.test.js fails until both are there).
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
 * whose diameter is reported, the boxes that must not change between the states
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
};

/**
 * Figures worked out from a screen's boxes, per game, besides the common ones
 * (measure-lib.js `derived`): Match maker's white band between its two lanes.
 */
export const GAME_DERIVED = {
  'match-maker': (b) => (b.laneTop && b.laneBottom ? { band: b.laneBottom.y - (b.laneTop.y + b.laneTop.h) } : {}),
};

/**
 * The question each skill is measured on (its counters stage unless --stage says
 * otherwise), and any further questions (`also`): a same pair for Match maker.
 * `wrong` overrides --wrong for that question.
 */
export const SKILL_PLANS = {
  'k-see-to-5': { fact: { kind: 'see', count: 3, target: 5 } },
  'k-see-6-to-10': { fact: { kind: 'see', count: 7, target: 10 } },
  'k-more-to-10': { fact: { kind: 'see', count: 6, target: 10 } },
  'k-join-to-5': { fact: { kind: 'join', a: 3, b: 1 } },
  'k-split-to-5': { fact: { kind: 'bond', total: 5, part: 3 } },
  'k-join-to-10': { fact: { kind: 'join', a: 6, b: 3 } },
  'k-split-to-10': { fact: { kind: 'bond', total: 8, part: 5 } },
  'k-teens': { fact: { kind: 'teen', ones: 4 } },
  'k-see-21-to-50': { fact: { kind: 'quantity', n: 37 } },
  'k-see-51-to-100': { fact: { kind: 'quantity', n: 68 } },
  'k-compare-to-5': {
    fact: { kind: 'compare', top: 4, bottom: 2, ask: 'more' },
    also: [{ name: 'same', fact: { kind: 'compare', top: 3, bottom: 3, ask: 'more' }, wrong: 'none' }],
  },
  'k-compare-to-10': {
    fact: { kind: 'compare', top: 7, bottom: 4, ask: 'more' },
    also: [{ name: 'same', fact: { kind: 'compare', top: 6, bottom: 6, ask: 'more' }, wrong: 'none' }],
  },
  'g1-pairs-to-10': { fact: { kind: 'bond', total: 7, part: 5 } },
  'g1-see-to-20': { fact: { kind: 'see', count: 14, target: 20 } },
  'g1-compare-to-20': {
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
];

/** The four iPad sizes, in CSS px. */
export const SIZES = [
  { w: 1180, h: 820 },
  { w: 1024, h: 768 },
  { w: 820, h: 1180 },
  { w: 744, h: 1133 },
];

/** Bottom safe-area insets tried by default: 0 everywhere, and 20 and 34 px at 1024×768 (as Interpretation 60 did). */
export const DEFAULT_INSETS = { '1024x768': [0, 20, 34] };

export const WORLDS = ['rex', 'sparkle'];
