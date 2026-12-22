import { describe, expect, it } from 'vitest';
import { band, limb, stripe, type P } from './crew-shapes';
import { skyDragon, skyUnicorn } from './crew';
import * as kinds from './crew-kinds';
import { CREW_VIEWBOX, type CrewPalette } from './crew-pieces';

const LEG: readonly P[] = [[0, 0, 20], [40, 10, 18], [80, -20, 12], [100, 20, 14]];
/** The numbers of a path, two by two: every point it names (its curves' handles too). */
const points = (d: string) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
/** A path in steps (limb, smooth), walked: where each curve ends. */
function ends(d: string): (readonly [number, number])[] {
  const start = points(d)[0]!;
  let [x, y] = start;
  return [start, ...d.split('c').slice(1).map((c) => ([x, y] = [x + points(c)[2]![0], y + points(c)[2]![1]] as const))];
}

const palette: CrewPalette = {
  body: '#3cb54a', far: '#2f9a3c', light: '#8be38a', belly: '#fff2d7', trim: '#f5c542',
  wing: ['#f5c542', '#ffe48a', '#fff3c0'], accent: '#f5c542', mane: ['#ff4b5c', '#ff9330', '#ffd23f', '#5fd068', '#38b6ff', '#ff74bd'],
};

describe('the Sky crew’s shapes', () => {
  it('keeps a belly or a stripe inside the limb it is on: no point further from the limb’s middle line than its widest', () => {
    const far = (d: string) => Math.max(...points(d).map(([x, y]) => Math.min(...LEG_LINE.map(([a, b]) => Math.hypot(x - a, y - b)))));
    // The middle line, straight between the control points: the curve bows a little off it, so 4 is allowed.
    const LEG_LINE = LEG.slice(1).flatMap((p, i) => Array.from({ length: 20 }, (_, j) => [LEG[i]![0] + ((p[0] - LEG[i]![0]) * j) / 19, LEG[i]![1] + ((p[1] - LEG[i]![1]) * j) / 19] as const));
    for (const side of [1, -1] as const) {
      expect(far(band(LEG, 0, 1, 0.2, side))).toBeLessThanOrEqual(24);
      for (const t of [0.1, 0.5, 0.9]) expect(far(stripe(LEG, t, side, 0.1, 1, 0.05))).toBeLessThanOrEqual(24);
    }
  });

  it('keeps every mark off the ink line: 3 inside the limb’s edge', () => {
    const straight: readonly P[] = [[0, 0, 20], [50, 0, 20], [100, 0, 20]];
    for (const side of [1, -1] as const) {
      for (const d of [band(straight, 0, 1, 0.2, side), stripe(straight, 0.5, side, 0.1, 0.8)]) {
        expect(Math.max(...points(d).map(([, y]) => y * side))).toBeCloseTo(17, 5);
      }
    }
  });

  it('closes a limb where it began, though it is written in steps', () => {
    const e = ends(limb(LEG));
    expect(e.at(-1)![0]).toBeCloseTo(e[0]![0], 0);
    expect(e.at(-1)![1]).toBeCloseTo(e[0]![1], 0);
  });
});

/** Every white-edged shape's path in a drawing. */
const edges = (markup: string) => [...markup.matchAll(/<path d="([^"]*)" fill="#fff" stroke="#fff"/g)].map((m) => m[1]!);

/** Each drawing by name: the two in both poses, and the eight newcomers. */
const DRAWINGS: readonly (readonly [string, () => string])[] = [
  ...(['calm', 'happy'] as const).flatMap((pose) => [
    [`dragon, ${pose}`, () => skyDragon(pose, palette, 'url(#d)')] as const,
    [`unicorn, ${pose}`, () => skyUnicorn(pose, palette, 'url(#d)')] as const,
  ]),
  ...Object.entries(kinds).map(([name, draw]) => [name, () => draw('url(#d)')] as const),
];

describe.each(DRAWINGS)('the Sky crew: %s', (name, draw) => {
  it('every piece is wholly inside its box, white edge and all', () => {
    const [x0, y0, w, h] = CREW_VIEWBOX.split(' ').map(Number) as [number, number, number, number];
    const markup = draw();
    const [, tx, ty, s] = /translate\((\S+) (\S+)\) scale\((\S+)\)/.exec(markup)!.map(Number) as [number, number, number, number];
    const edge = (17 / 2) * s;
    // Every white-edged shape: smooth ones in steps, straight ones (horn, spikes, fin) and the wing's sheet in full.
    const shapes = edges(markup);
    const spots = shapes.flatMap((d) => (d.includes('c') ? ends(d) : points(d)));
    expect(spots.length).toBeGreaterThan(50);
    for (const [x, y] of spots) {
      expect(x * s + tx - edge).toBeGreaterThanOrEqual(x0);
      expect(x * s + tx + edge).toBeLessThanOrEqual(x0 + w);
      expect(y * s + ty - edge).toBeGreaterThanOrEqual(y0);
      expect(y * s + ty + edge).toBeLessThanOrEqual(y0 + h);
    }
  });

  it('finds the straight shapes as well as the smooth ones, so the box check misses neither', () => {
    // Bramble alone has no straight, white-edged shape: every edge of its is smooth.
    if (name !== 'thornfrill') expect(edges(draw()).some((d) => !d.includes('c'))).toBe(true);
    expect(edges(draw()).some((d) => d.includes('c'))).toBe(true);
  });

  it('is short enough to draw many at once, as the play break does: under 60 kB', () => {
    expect(draw().length).toBeLessThan(60_000);
  });
});
