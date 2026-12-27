/**
 * The places of My sky (docs/app/80-the-sky-places.md): which constellations live where, each place's land, where the
 * pictures stand in it, and which two do something together. Plain data and logic; no DOM.
 */
import type { InSky } from '../rewards';

export type SkyPlaceId = 'sea' | 'garden' | 'town' | 'party' | 'snow' | 'space';

export interface SkyPlace {
  readonly id: SkyPlaceId;
  /** The constellations at home here, in the order of their spots. Each has its own spot for good, earned or not. */
  readonly homes: readonly string[];
  /** The glow over the land once something lives here. */
  readonly glow: string;
  /** The land, drawn in a 1000 × 300 box stretched along the foot of the screen. */
  readonly land: string;
}

const each = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');

export const SKY_PLACES: readonly SkyPlace[] = [
  {
    id: 'sea',
    homes: ['sailing-boat', 'fish', 'turtle', 'duck', 'whale', 'octopus', 'crab', 'seahorse', 'starfish', 'shell'],
    glow: '#0e6fb8',
    land:
      '<path fill="#1f7fc4" d="M0 120Q60 80 125 120T250 120T375 120T500 120T625 120T750 120T875 120T1000 120V300H0Z"/>' +
      '<path fill="#1660a8" d="M0 180Q80 135 165 180T330 180T500 180T665 180T830 180T1000 180V300H0Z"/>' +
      '<path fill="#0f4585" d="M0 240Q60 205 125 240T250 240T375 240T500 240T625 240T750 240T875 240T1000 240V300H0Z"/>',
  },
  {
    id: 'garden',
    homes: ['flower', 'butterfly', 'snail', 'tree', 'mushroom', 'bunny', 'kite', 'ladybug', 'bee', 'hedgehog', 'acorn'],
    glow: '#1b8a6b',
    land:
      '<path fill="#1f7f6e" d="M0 170Q180 40 420 140T1000 90V300H0Z"/><path fill="#17645c" d="M0 220Q300 120 600 210T1000 180V300H0Z"/>' +
      each(26, (i) => {
        const x = 20 + i * 38;
        const y = 235 + ((i * 53) % 40);
        return `<path d="M${x} 300V${y}" stroke="#0f4a47" stroke-width="5"/><circle cx="${x}" cy="${y}" r="9" fill="${['#ff8fc4', '#ffd76a', '#b79bff'][i % 3]}"/>`;
      }),
  },
  {
    id: 'town',
    homes: ['house', 'car', 'key', 'crown', 'cat', 'paw-print', 'train', 'dog', 'umbrella', 'bicycle'],
    glow: '#8a3f9e',
    land:
      each(12, (i) => {
        const x = i * 84;
        const t = 90 + ((i * 67) % 80);
        return (
          `<path fill="${['#5b3a96', '#6c3f95', '#4a3590'][i % 3]}" d="M${x} 300V${t + 40}L${x + 42} ${t}L${x + 84} ${t + 40}V300Z"/>` +
          `<path fill="#ffd76a" d="M${x + 20} ${t + 62}h16v20h-16zM${x + 48} ${t + 62}h16v20h-16z"/>`
        );
      }) + '<path fill="#33276b" d="M0 262H1000V300H0Z"/>',
  },
  {
    id: 'party',
    homes: ['balloon', 'cupcake', 'heart', 'bell', 'gift', 'ice-cream', 'drum', 'party-hat', 'lollipop'],
    glow: '#b8336f',
    land:
      each(3, (i) => {
        const x = 120 + i * 360;
        const t = 60 + i * 12;
        return (
          `<path fill="#d1467f" d="M${x - 130} 180L${x} ${t}L${x + 130} 180V300H${x - 130}Z"/><path fill="#ffb3cf" d="M${x - 44} 180L${x} ${t}L${x + 44} 180V300H${x - 44}Z"/>` +
          `<path stroke="#ffd76a" stroke-width="5" d="M${x} ${t}v-34"/><path fill="#ffd76a" d="M${x} ${t - 34}l34 11-34 11z"/>`
        );
      }) + '<path fill="#7c2565" d="M0 262Q250 232 500 262T1000 262V300H0Z"/>',
  },
  {
    id: 'snow',
    homes: ['snowman', 'sun', 'penguin', 'owl', 'igloo', 'snowflake', 'bear', 'mug', 'sled', 'mitten', 'mountain'],
    glow: '#4f7fd0',
    land:
      '<path fill="#5a78c9" d="M0 230L170 50L300 190L450 70L620 220L800 40L1000 210V300H0Z"/>' +
      '<path fill="#e8f2ff" d="M170 50L212 95L185 88L168 108L148 86L130 92ZM450 70L486 101L460 96L446 116L424 98ZM800 40L846 79L816 76L798 100L778 76L760 80Z"/>' +
      '<path fill="#c6dafb" d="M0 235Q250 190 520 240T1000 225V300H0Z"/>' +
      [60, 330, 390, 690, 930].map((x) => `<path fill="#22488c" d="M${x} 170l30 60h-18l24 45h-72l24-45h-18z"/>`).join(''),
  },
  {
    id: 'space',
    homes: ['rocket', 'planet', 'robot', 'flying-saucer', 'moon', 'astronaut', 'comet', 'telescope', 'satellite'],
    glow: '#4b2fae',
    land:
      '<path fill="#8f86c9" d="M0 210Q500 60 1000 210V300H0Z"/><g fill="#6c62ad"><ellipse cx="220" cy="215" rx="56" ry="17"/><ellipse cx="470" cy="170" rx="38" ry="11"/>' +
      '<ellipse cx="640" cy="235" rx="74" ry="20"/><ellipse cx="830" cy="200" rx="34" ry="10"/><ellipse cx="90" cy="262" rx="44" ry="12"/></g>',
  },
];

/** Where a constellation lives (its index in SKY_PLACES), or -1 for one with no home. */
export function placeOf(constellation: string): number {
  return SKY_PLACES.findIndex((p) => p.homes.includes(constellation));
}

/** The place My sky opens at: the newest constellation's, else the last earned one's that is drawn. */
export function openingPlace(sky: readonly InSky[]): number {
  const at = sky.find((s) => s.newest) ?? sky.at(-1);
  return at ? Math.max(0, placeOf(at.id)) : 0;
}

/**
 * Two that do something together when one is dropped on the other, whichever is dragged. Both always live in the same
 * place, since a picture is only ever carried about the place on the screen.
 */
export const SKY_PAIRS = [
  ['fish', 'sailing-boat'],
  ['duck', 'turtle'],
  ['octopus', 'whale'],
  ['bunny', 'mushroom'],
  ['butterfly', 'flower'],
  ['kite', 'tree'],
  ['acorn', 'hedgehog'],
  ['crown', 'cat'],
  ['key', 'house'],
  ['dog', 'bicycle'],
  ['car', 'train'],
  ['balloon', 'gift'],
  ['party-hat', 'cupcake'],
  ['drum', 'bell'],
  ['sun', 'snowman'],
  ['penguin', 'sled'],
  ['bear', 'mug'],
  ['rocket', 'planet'],
  ['robot', 'flying-saucer'],
  ['astronaut', 'moon'],
] as const;
type PairKey<P> = P extends readonly [infer A extends string, infer B extends string] ? `${A}+${B}` : never;
export type SkyPairId = PairKey<(typeof SKY_PAIRS)[number]>;

/** The pair two pictures make, and whether `a` is its first; null when they are only friends. */
export function pairOf(a: string, b: string): { readonly id: SkyPairId; readonly aFirst: boolean } | null {
  for (const [x, y] of SKY_PAIRS) {
    if ((a === x && b === y) || (a === y && b === x)) return { id: `${x}+${y}` as SkyPairId, aFirst: a === x };
  }
  return null;
}

export interface Spot {
  /** The picture's centre and side, px. */
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

/**
 * How many columns and rows `n` square pictures take in a field of `w` × `h` px: the layout whose square cells are
 * largest.
 */
export function skyGrid(n: number, w: number, h: number): { readonly cols: number; readonly rows: number } {
  let best = { cols: 1, rows: 1, cell: -1 };
  for (let cols = 1; cols <= Math.max(1, n); cols++) {
    const rows = Math.max(1, Math.ceil(n / cols));
    const cell = Math.min(w / cols, h / rows);
    if (cell > best.cell + 0.01) best = { cols, rows, cell };
  }
  return { cols: best.cols, rows: best.rows };
}

/** How much of its cell a picture takes: the rest is sky, and room for the stars' halos. */
const FILL = 0.8;

/**
 * Where `n` pictures stand in a field: on the grid, nudged off it so they look scattered (the same way every time),
 * never touching and never outside. Neighbours in the list stand apart, so a place with few pictures is not bunched up.
 */
export function skySpots(n: number, field: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }): readonly Spot[] {
  const { cols, rows } = skyGrid(n, field.w, field.h);
  const cw = field.w / cols;
  const ch = field.h / rows;
  const size = Math.max(1, Math.min(cw, ch) * FILL);
  let a = 97 * n + 5;
  const nudge = (room: number) => ((a = (a * 16807) % 2147483647) / 2147483647 - 0.5) * Math.max(0, room);
  const cells = Array.from({ length: n }, (_, i): Spot => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    return {
      size,
      x: field.x + (field.w - inRow * cw) / 2 + ((i % cols) + 0.5) * cw + nudge(cw - size),
      y: field.y + (row + 0.5) * ch + nudge(ch - size),
    };
  });
  // A step with no factor in common with n visits every cell once.
  const common = (p: number, q: number): number => (q === 0 ? p : common(q, p % q));
  let step = 3;
  while (common(step, n) > 1) step++;
  return cells.map((_, i) => cells[(i * step) % n]!);
}
