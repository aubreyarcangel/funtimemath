/**
 * What every world's places share: the box, the sky made from a game's own
 * colour, and the tones of that colour a place may use. The places themselves
 * are each theme's own art (unicorns-places.ts, dinosaurs-places.ts).
 */
import { hexToHsl, hslToHex } from './colour';
import { linear, radial, svg } from './sky';

/** Tones of a game's colour, for the parts of a place that wear it. */
export interface Tones {
  readonly base: string;
  readonly light: string;
  readonly pale: string;
  readonly dark: string;
  readonly deep: string;
}

const clamp = (v: number) => Math.min(100, Math.max(0, v));

export function tones(base: string): Tones {
  const [h, s, l] = hexToHsl(base);
  const at = (dl: number) => hslToHex([h, s, clamp(l + dl)]);
  return { base: base.toLowerCase(), light: at(14), pale: hslToHex([h, s, Math.min(92, l + 30)]), dark: at(-10), deep: at(-24) };
}

/**
 * A place's whole drawing: 300 × 250, the tile's shape, filled edge to edge.
 * `name` marks which place it is (`data-place`), for tests and for reading the page.
 */
export function placeSvg(name: string, body: string): string {
  return svg('0 0 300 250', 'xMidYMid slice', body, { 'data-place': name });
}

/**
 * The sky: the game's colour at the top, paling toward the horizon, with a soft
 * light from the upper left (the worlds' modelling). `id` must carry the theme id.
 */
export function placeSky(id: string, t: Tones): string {
  return `<defs>${linear(`${id}-sky`, [[0, t.base], [0.55, t.light], [1, t.pale]])}
      ${radial(`${id}-light`, [[0, '#ffffff', 0.55], [1, '#ffffff', 0]], { cx: 0.5, cy: 0.5, r: 0.5 })}</defs>
    <rect width="300" height="250" fill="url(#${id}-sky)"/>
    <circle cx="40" cy="20" r="130" fill="url(#${id}-light)"/>`;
}
