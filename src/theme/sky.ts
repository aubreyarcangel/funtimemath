/**
 * Shared, original drawing pieces for the themes' worlds (clouds, sparkles,
 * flowers, hills), and the picker's world, which belongs to no one theme.
 * Everything is inline SVG markup: nothing is fetched and nothing animates by
 * itself. Pieces carry no ids, so they can repeat on a page.
 */
import type { World } from './types';

type Attrs = Record<string, string | number>;
const attrs = (a: Attrs) =>
  Object.entries(a)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join('');

/** A complete <svg> with a viewBox and how it fits its box. */
export function svg(viewBox: string, fit: string, body: string, extra: Attrs = {}): string {
  // No whitespace between tags: the markup is written across lines, but carries no text.
  const tight = body.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
  return `<svg viewBox="${viewBox}" preserveAspectRatio="${fit}" aria-hidden="true" focusable="false"${attrs(extra)}>${tight}</svg>`;
}

/** Gradient stops: [offset, colour] or [offset, colour, opacity]. */
type Stop = readonly [number, string] | readonly [number, string, number];
const stops = (list: readonly Stop[]) =>
  list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');

/** A radial gradient lit from the upper left (the style's soft modelling). */
export function radial(id: string, list: readonly Stop[], at: Attrs = { cx: 0.45, cy: 0.32, r: 0.72, fx: 0.4, fy: 0.22 }): string {
  return `<radialGradient id="${id}"${attrs(at)}>${stops(list)}</radialGradient>`;
}

export function linear(id: string, list: readonly Stop[], at: Attrs = { x1: 0, y1: 0, x2: 0, y2: 1 }): string {
  return `<linearGradient id="${id}"${attrs(at)}>${stops(list)}</linearGradient>`;
}

/** A four-pointed sparkle with soft, curved sides (the characters' style). */
export function twinkle(x: number, y: number, r: number, fill: string): string {
  const k = r * 0.2;
  return `<path fill="${fill}" d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z"/>`;
}

/** A puffy cloud with a soft, flat-bottomed shadow under it. Centred on x, y. */
export function cloud(x: number, y: number, s: number, fill = '#ffffff', under = '#cfe3f5', opacity = 0.95): string {
  const puffs = (dy: number, colour: string) =>
    `<g fill="${colour}" transform="translate(0 ${dy})"><rect x="-120" y="-28" width="240" height="56" rx="28"/><circle cx="-52" cy="-30" r="46"/><circle cx="16" cy="-52" r="60"/><circle cx="78" cy="-24" r="38"/></g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}">${puffs(10, under)}${puffs(0, fill)}</g>`;
}

/** A four-pointed sparkle. */
export function sparkle(x: number, y: number, s: number, fill = '#ffffff', opacity = 0.9): string {
  return `<path transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}" fill="${fill}" d="M0-20C3-6 6-3 20 0C6 3 3 6 0 20C-3 6-6 3-20 0C-6-3-3-6 0-20Z"/>`;
}

/** A soft sun: a bright disc in two pale halos. */
export function sun(x: number, y: number, r: number, core = '#fff1a6', halo = '#fffbe0'): string {
  return `<g><circle cx="${x}" cy="${y}" r="${r * 2.3}" fill="${halo}" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r * 1.55}" fill="${halo}" opacity=".45"/><circle cx="${x}" cy="${y}" r="${r}" fill="${core}"/></g>`;
}

/** A faint rainbow arc standing on y. */
export function rainbow(cx: number, y: number, r: number, band: number, opacity: number, colours = ['#ff8a8a', '#ffc178', '#ffe680', '#9be08a', '#86c8f0', '#b49af0']): string {
  return `<g fill="none" opacity="${opacity}" stroke-width="${band + 1}">${colours
    .map((c, i) => {
      const rr = r - i * band;
      return `<path stroke="${c}" d="M${cx - rr} ${y}A${rr} ${rr} 0 0 1 ${cx + rr} ${y}"/>`;
    })
    .join('')}</g>`;
}

/** A five-petal flower. */
export function flower(x: number, y: number, s: number, petal: string, centre = '#ffd84a'): string {
  const petals = [0, 72, 144, 216, 288]
    .map((a) => {
      const r = (a * Math.PI) / 180;
      return `<circle cx="${(Math.sin(r) * 7).toFixed(1)}" cy="${(-Math.cos(r) * 7).toFixed(1)}" r="6"/>`;
    })
    .join('');
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 6V22" stroke="#4c9a3a" stroke-width="3" stroke-linecap="round"/><g fill="${petal}">${petals}</g><circle r="4.5" fill="${centre}"/></g>`;
}

/** A tuft of grass. */
export function tuft(x: number, y: number, s: number, colour: string): string {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M-10 0Q-12-14-16-20M0 0Q0-16 2-24M10 0Q12-12 18-18" fill="none" stroke="${colour}" stroke-width="4" stroke-linecap="round"/>`;
}

/** Flowers and tufts scattered along a band, the same every time (no randomness). */
export function meadow(y0: number, y1: number, petals: readonly string[], grass: string, count = 26): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = 30 + ((i * 617) % 1540);
    const y = y0 + (((i * 37) % 100) / 100) * (y1 - y0);
    out += i % 3 === 2 ? tuft(x, y, 1.1, grass) : flower(x, y, 1 + ((i * 13) % 5) / 10, petals[i % petals.length]!);
  }
  return out;
}

/** Rolling hills: back, middle and front, each with a lighter top edge. */
export function hills(back: string, middle: string, front: string, highlight: string): string {
  return [
    `<path fill="${back}" d="M0 150C220 70 420 60 640 120S1080 60 1300 90 1600 120 1600 120V400H0Z"/>`,
    `<path fill="${middle}" d="M0 220C260 140 520 150 760 200S1240 150 1600 190V400H0Z"/>`,
    `<path fill="none" stroke="${highlight}" stroke-width="6" opacity=".55" stroke-linecap="round" d="M60 204C280 150 520 158 740 204"/>`,
    `<path fill="${front}" d="M0 300C300 240 620 250 900 290S1400 260 1600 280V400H0Z"/>`,
    `<path fill="none" stroke="${highlight}" stroke-width="6" opacity=".5" stroke-linecap="round" d="M880 288C1100 258 1340 256 1560 278"/>`,
  ].join('');
}

/** The picker's world: a bright sky and a green meadow that belong to everyone. */
export const pickerWorld: Pick<World, 'sky' | 'heavens' | 'ground'> = {
  sky: ['#6fc0f4', '#e4f4ff'],
  heavens: svg(
    '0 0 1600 640',
    'xMidYMin slice',
    [
      sun(1180, 120, 62),
      rainbow(800, 700, 520, 24, 0.32),
      cloud(330, 150, 1),
      cloud(820, 110, 0.75),
      cloud(1350, 300, 0.8),
      cloud(560, 360, 0.6),
      sparkle(960, 210, 1.1),
      sparkle(260, 330, 0.8),
      sparkle(1440, 170, 0.9),
      sparkle(700, 250, 0.6),
    ].join(''),
  ),
  ground: svg('0 0 1600 400', 'xMidYMax slice', hills('#a4dc84', '#7fca5c', '#62b84a', '#c9f0a8') + meadow(300, 390, ['#ffffff', '#ffb3c7', '#ffe27a', '#c9b6ff'], '#3f8f34')),
};
