/**
 * The constellations (docs/app/65-a-constellation-from-each-flight.md): the roster of original shapes a
 * child keeps one of from each finished session, and which comes next. Plain data and logic; no DOM.
 *
 * Each shape is drawn in a 100 × 100 square (x across, y down) as strokes: a stroke of two or more points
 * is stars joined by lines, a stroke of one point is a star on its own (a paw's toe, a cat's eye). A point
 * that appears in more than one stroke is one star. The shapes are the repo's own, drawn as a child draws
 * the thing, never as the figure of a real constellation (docs/originality/constellations.md).
 */

import { drawSkyPicture, skySerial } from './generated-sky';

export type Point = readonly [number, number];

export interface Constellation {
  readonly id: string;
  /** What it is called when it is said: "Your stars made a <name>!". */
  readonly name: string;
  /** Stable variation for generated pictures. */
  readonly serial?: number;
  readonly strokes: readonly (readonly Point[])[];
}

const shape = (id: string, name: string, ...strokes: Point[][]): Constellation => ({ id, name, strokes });

/** The roster, in the order a child earns them. */
export const CONSTELLATIONS: readonly Constellation[] = [
  shape('crown', 'crown', [
    [16, 74],
    [16, 34],
    [33, 54],
    [50, 22],
    [67, 54],
    [84, 34],
    [84, 74],
    [16, 74],
  ]),
  shape(
    'rocket',
    'rocket',
    [
      [50, 8],
      [62, 28],
      [62, 66],
      [38, 66],
      [38, 28],
      [50, 8],
    ],
    [
      [38, 50],
      [25, 76],
      [38, 66],
    ],
    [
      [62, 50],
      [75, 76],
      [62, 66],
    ],
    [
      [44, 66],
      [50, 90],
      [56, 66],
    ],
  ),
  shape(
    'kite',
    'kite',
    [
      [50, 8],
      [76, 36],
      [50, 70],
      [24, 36],
      [50, 8],
    ],
    [
      [24, 36],
      [76, 36],
    ],
    [
      [50, 8],
      [50, 70],
      [40, 80],
      [54, 87],
      [44, 95],
    ],
  ),
  shape(
    'paw-print',
    'paw print',
    [
      [33, 64],
      [50, 52],
      [67, 64],
      [62, 84],
      [38, 84],
      [33, 64],
    ],
    [[22, 40]],
    [[39, 24]],
    [[61, 24]],
    [[78, 40]],
  ),
  shape(
    'sailing-boat',
    'sailing boat',
    [
      [12, 70],
      [88, 70],
      [74, 87],
      [26, 87],
      [12, 70],
    ],
    [
      [50, 70],
      [50, 10],
      [80, 62],
      [50, 62],
    ],
    [
      [50, 22],
      [26, 62],
      [50, 62],
    ],
  ),
  shape(
    'fish',
    'fish',
    [
      [12, 50],
      [32, 32],
      [56, 30],
      [72, 50],
      [56, 70],
      [32, 68],
      [12, 50],
    ],
    [
      [72, 50],
      [92, 32],
      [92, 68],
      [72, 50],
    ],
    [[30, 46]],
  ),
  shape(
    'house',
    'house',
    [
      [20, 90],
      [20, 46],
      [50, 16],
      [80, 46],
      [80, 90],
      [20, 90],
    ],
    [
      [42, 90],
      [42, 66],
      [58, 66],
      [58, 90],
    ],
  ),
  shape(
    'flower',
    'flower',
    [
      [50, 10],
      [68, 22],
      [68, 42],
      [50, 54],
      [32, 42],
      [32, 22],
      [50, 10],
    ],
    [[50, 32]],
    [
      [50, 54],
      [50, 94],
    ],
    [
      [50, 80],
      [68, 68],
      [74, 74],
      [50, 80],
    ],
  ),
  shape(
    'cat',
    'cat',
    [
      [24, 40],
      [24, 72],
      [50, 88],
      [76, 72],
      [76, 40],
      [68, 12],
      [56, 32],
      [44, 32],
      [32, 12],
      [24, 40],
    ],
    [[38, 54]],
    [[62, 54]],
    [[50, 68]],
  ),
  shape(
    'butterfly',
    'butterfly',
    [
      [50, 30],
      [50, 76],
    ],
    [
      [50, 42],
      [28, 14],
      [10, 24],
      [16, 48],
      [50, 50],
    ],
    [
      [50, 50],
      [20, 64],
      [26, 86],
      [50, 62],
    ],
    [
      [50, 42],
      [72, 14],
      [90, 24],
      [84, 48],
      [50, 50],
    ],
    [
      [50, 50],
      [80, 64],
      [74, 86],
      [50, 62],
    ],
    [
      [50, 30],
      [42, 14],
    ],
    [
      [50, 30],
      [58, 14],
    ],
  ),
  shape(
    'balloon',
    'balloon',
    [
      [50, 8],
      [72, 18],
      [78, 40],
      [62, 62],
      [50, 68],
      [38, 62],
      [22, 40],
      [28, 18],
      [50, 8],
    ],
    [
      [50, 68],
      [44, 78],
      [56, 86],
      [48, 95],
    ],
  ),
  shape(
    'snail',
    'snail',
    [
      [12, 80],
      [86, 80],
      [92, 60],
    ],
    [
      [92, 60],
      [86, 44],
    ],
    [
      [92, 60],
      [96, 46],
    ],
    [
      [26, 80],
      [22, 56],
      [34, 34],
      [56, 30],
      [72, 46],
      [70, 66],
      [54, 72],
      [42, 62],
      [46, 48],
      [56, 50],
    ],
  ),
  shape(
    'tree',
    'tree',
    [
      [50, 8],
      [68, 32],
      [60, 32],
      [80, 60],
      [20, 60],
      [40, 32],
      [32, 32],
      [50, 8],
    ],
    [
      [44, 60],
      [44, 88],
      [56, 88],
      [56, 60],
    ],
  ),
  shape(
    'cupcake',
    'cupcake',
    [
      [28, 56],
      [72, 56],
      [64, 90],
      [36, 90],
      [28, 56],
    ],
    [
      [28, 56],
      [24, 42],
      [38, 30],
      [50, 22],
      [62, 30],
      [76, 42],
      [72, 56],
    ],
    [[50, 10]],
  ),
  shape(
    'duck',
    'duck',
    [
      [62, 52],
      [62, 36],
      [72, 26],
      [84, 32],
      [96, 38],
      [84, 44],
      [78, 50],
      [86, 62],
      [74, 80],
      [26, 80],
      [10, 56],
      [32, 62],
      [62, 52],
    ],
    [[74, 34]],
  ),
  shape(
    'key',
    'key',
    [
      [10, 40],
      [24, 26],
      [38, 40],
      [24, 54],
      [10, 40],
    ],
    [
      [38, 40],
      [90, 40],
      [90, 54],
    ],
    [
      [76, 40],
      [76, 52],
    ],
  ),
  shape(
    'bell',
    'bell',
    [
      [50, 12],
      [64, 22],
      [68, 50],
      [82, 72],
      [18, 72],
      [32, 50],
      [36, 22],
      [50, 12],
    ],
    [
      [50, 12],
      [50, 5],
    ],
    [[50, 86]],
  ),
  shape(
    'mushroom',
    'mushroom',
    [
      [12, 52],
      [22, 28],
      [50, 14],
      [78, 28],
      [88, 52],
      [12, 52],
    ],
    [
      [38, 52],
      [36, 88],
      [64, 88],
      [62, 52],
    ],
    [[38, 34]],
    [[62, 38]],
  ),
  shape(
    'car',
    'car',
    [
      [8, 64],
      [8, 48],
      [28, 46],
      [38, 28],
      [66, 28],
      [78, 46],
      [92, 50],
      [92, 64],
      [8, 64],
    ],
    [[28, 74]],
    [[72, 74]],
  ),
  shape('heart', 'heart', [
    [50, 88],
    [14, 52],
    [14, 30],
    [30, 16],
    [50, 30],
    [70, 16],
    [86, 30],
    [86, 52],
    [50, 88],
  ]),
  shape(
    'sun',
    'sun',
    [
      [50, 32],
      [63, 37],
      [68, 50],
      [63, 63],
      [50, 68],
      [37, 63],
      [32, 50],
      [37, 37],
      [50, 32],
    ],
    [
      [50, 32],
      [50, 10],
    ],
    [
      [68, 50],
      [90, 50],
    ],
    [
      [50, 68],
      [50, 90],
    ],
    [
      [32, 50],
      [10, 50],
    ],
  ),
  shape(
    'turtle',
    'turtle',
    [
      [18, 66],
      [26, 42],
      [50, 30],
      [74, 42],
      [82, 66],
      [18, 66],
    ],
    [
      [82, 60],
      [90, 50],
      [96, 58],
      [88, 66],
    ],
    [
      [30, 66],
      [28, 80],
    ],
    [
      [68, 66],
      [70, 80],
    ],
    [
      [18, 66],
      [8, 72],
    ],
  ),
  shape(
    'bunny',
    'bunny',
    [
      [30, 62],
      [36, 82],
      [50, 90],
      [64, 82],
      [70, 62],
      [60, 50],
      [40, 50],
      [30, 62],
    ],
    [
      [40, 50],
      [26, 14],
      [38, 8],
      [48, 50],
    ],
    [
      [52, 50],
      [62, 8],
      [74, 14],
      [60, 50],
    ],
    [[42, 66]],
    [[58, 66]],
  ),
  shape(
    'snowman',
    'snowman',
    [
      [50, 46],
      [64, 54],
      [68, 70],
      [60, 88],
      [40, 88],
      [32, 70],
      [36, 54],
      [50, 46],
    ],
    [
      [50, 46],
      [60, 40],
      [60, 26],
      [50, 20],
      [40, 26],
      [40, 40],
      [50, 46],
    ],
    [
      [38, 20],
      [62, 20],
      [58, 8],
      [42, 8],
      [38, 20],
    ],
  ),
];

/** The ids in the order they are earned. */
export const CONSTELLATION_ORDER: readonly string[] = CONSTELLATIONS.map((c) => c.id);

export function constellationById(id: string): Constellation | undefined {
  const serial = skySerial(id);
  return serial === undefined ? CONSTELLATIONS.find((c) => c.id === id) : drawSkyPicture(id, serial);
}

/** Every star of a shape once, in the order its strokes first reach it. */
export function starsOf(c: Constellation): readonly Point[] {
  const seen = new Map<string, Point>();
  for (const s of c.strokes) for (const p of s) if (!seen.has(`${p[0]},${p[1]}`)) seen.set(`${p[0]},${p[1]}`, p);
  return [...seen.values()];
}

/** Every line of a shape, as two stars. */
export function linesOf(c: Constellation): readonly (readonly [Point, Point])[] {
  return c.strokes.flatMap((s) => s.slice(1).map((p, i): readonly [Point, Point] => [s[i]!, p]));
}

// Custom rosters supplied by callers retain their own repeating order. The
// app's original roster continues with generated pictures after its last ID.
export function nextConstellation(ids: readonly string[], had: readonly string[]): string {
  const have = new Set(had);
  const missing = ids.find((id) => !have.has(id));
  if (missing) return missing;
  if (ids.length !== CONSTELLATION_ORDER.length || !ids.every((id, i) => id === CONSTELLATION_ORDER[i])) {
    return ids[had.length % ids.length] ?? 'unknown';
  }
  let serial = 1;
  while (have.has(`sky1-${serial}`)) serial++;
  return `sky1-${serial}`;
}

/** One shape in a child's sky: whether it was earned more than once (never how many times), and whether it is the newest. */
export interface InSky {
  readonly id: string;
  readonly again: boolean;
  readonly newest: boolean;
}

/**
 * What My sky shows: each shape once, in the order first earned, whether it was earned again (shown as one small
 * star, however many times: owner, 2026-11-16, ADR 0012) and whether it is the one earned last. No count leaves
 * here, so none can grow with how much a child plays (ADR 0008); the collection still keeps every earning. Ids not
 * in the roster are kept in the collection but not drawn.
 */
export function skyOf(had: readonly string[]): readonly InSky[] {
  const again = new Map<string, boolean>();
  for (const id of had) if (skySerial(id) !== undefined || CONSTELLATION_ORDER.includes(id)) again.set(id, again.has(id));
  const last = had.at(-1);
  return [...again].map(([id, twice]) => ({ id, again: twice, newest: id === last }));
}
