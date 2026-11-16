/**
 * Drawing the constellations (docs/app/65-a-constellation-from-each-flight.md): one picture in SVG, used in three
 * places: snapping together over the flight's glide down to the moon, on the rest card where no flight was seen to its
 * end, and in My sky. Plus My sky's grid and its Sky Tiger. No 3D: My sky works where the flight cannot be drawn, and
 * nothing here loads the flight's chunk.
 *
 * The pure parts (where each star is at a moment of the glide, how many columns a sky takes) are exported for tests.
 */
import { linesOf, starsOf, type Constellation, type InSky, type Point } from '../rewards';

// ---------------------------------------------------------------- the glide

/** Seconds into the landing: the first star leaves the tiger... */
export const FIRST_STAR_S = 0.2;
/** ...the stars leave over this long, one after another... */
const LEAVING_S = 0.9;
/** ...each taking this long to reach its place... */
const STAR_FLIGHT_S = 0.8;
/** ...then the lines draw in... */
export const LINES_S = [1.9, 2.5] as const;
/** ...and the picture snaps: it flashes once, and its name is said. */
export const SNAP_S = 2.5;
const FLASH_S = 0.4;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** How far each star has flown from the tiger to its place (0 to 1), `seconds` into the landing. */
export function starProgress(seconds: number, stars: number): number[] {
  return Array.from({ length: stars }, (_, i) => easeOut((seconds - FIRST_STAR_S - (i * LEAVING_S) / Math.max(1, stars)) / STAR_FLIGHT_S));
}

/** How much of the lines is drawn (0 to 1), `seconds` into the landing. */
export function linesProgress(seconds: number): number {
  return clamp01((seconds - LINES_S[0]) / (LINES_S[1] - LINES_S[0]));
}

/** The snap's flash, 1 at the moment of the snap down to 0. */
export function flash(seconds: number): number {
  return seconds < SNAP_S ? 0 : 1 - clamp01((seconds - SNAP_S) / FLASH_S);
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

/**
 * Where the picture stands over the flight's view of `w` × `h` px: a square in the sky under the top bar, clear of
 * where the tiger lands by the nest (the middle of the view, from about a quarter of its height down). On a wide view
 * it stands to the left of the tiger, in the open sky; on a tall one, above it.
 */
export function glideBox(w: number, h: number): Box {
  const top = Math.max(h * 0.08, Math.min(w, h) < 600 ? 64 : 96);
  if (w > h) {
    const size = Math.max(40, Math.min(w * 0.26, h * 0.6 - top, 360));
    return { x: Math.max(w * 0.04, 16), y: top, size };
  }
  const size = Math.max(40, Math.min(w * 0.6, h * 0.25 - top, 360));
  return { x: (w - size) / 2, y: top, size };
}

/** A point of the shape's square, placed in the box. */
const place = (b: Box, [x, y]: Point) => ({ x: b.x + (x / 100) * b.size, y: b.y + (y / 100) * b.size });

// ---------------------------------------------------------------- one picture

const SVG = 'http://www.w3.org/2000/svg';
const f1 = (n: number) => Math.round(n * 10) / 10;

/** A star: a small four-pointed sparkle with a round glow. */
function starMarkup(x: number, y: number, r: number, cls = 'sky-star'): string {
  const k = r * 0.32;
  return (
    `<g class="${cls}" transform="translate(${f1(x)} ${f1(y)})"><circle r="${f1(r * 1.25)}" class="sky-glow"/>` +
    `<path d="M0 ${f1(-r * 1.6)}L${f1(k)} ${f1(-k)}L${f1(r * 1.6)} 0L${f1(k)} ${f1(k)}L0 ${f1(r * 1.6)}L${f1(-k)} ${f1(k)}L${f1(-r * 1.6)} 0L${f1(-k)} ${f1(-k)}Z" class="sky-point"/></g>`
  );
}

/** One constellation, still and whole, in a 100 × 100 square. */
export function constellationMarkup(c: Constellation): string {
  const lines = linesOf(c)
    .map(([a, b]) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`)
    .join('');
  const stars = starsOf(c)
    .map(([x, y], i) => starMarkup(x, y, 3.2, `sky-star s${i % 3}`))
    .join('');
  return `<svg class="constellation" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><g class="sky-lines">${lines}</g>${stars}</svg>`;
}

/** What the glide's picture does each frame of the flight: given the seconds into the landing, it draws that moment. */
export type GlideFrame = (seconds: number) => void;

/**
 * The constellation snapping together over the flight's view: drawn into `host` (the flight's 3D view), the stars
 * starting at the tiger (`from`, fractions of the host). `snapped` is called once, when the picture is whole.
 */
export function createGlideShow(doc: Document, host: HTMLElement, c: Constellation, from: { readonly x: number; readonly y: number }, snapped: () => void): GlideFrame {
  const w = host.clientWidth || 1024;
  const h = host.clientHeight || 768;
  const box = glideBox(w, h);
  const start = { x: clamp01(from.x) * w, y: clamp01(from.y) * h };
  const r = Math.max(3, box.size * 0.03);
  const svg = doc.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'flight-constellation');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('aria-hidden', 'true');
  const stars = starsOf(c);
  const targets = stars.map((p) => place(box, p));
  const lines = linesOf(c).map(([a, b]) => [place(box, a), place(box, b)] as const);
  svg.innerHTML =
    `<g class="sky-lines" stroke-width="${f1(r * 0.55)}">${lines
      .map(([a, b]) => `<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>`)
      .join('')}</g>` + stars.map(() => starMarkup(start.x, start.y, r)).join('');
  host.append(svg);
  const lineGroup = svg.querySelector<SVGGElement>('.sky-lines')!;
  const lineEls = [...svg.querySelectorAll('line')];
  const starEls = [...svg.querySelectorAll<SVGGElement>('.sky-star')];
  let said = false;
  return (seconds) => {
    const p = starProgress(seconds, stars.length);
    starEls.forEach((el, i) => {
      const t = p[i]!;
      const to = targets[i]!;
      // Out of the tiger and up, on a slight arc.
      const x = start.x + (to.x - start.x) * t;
      const y = start.y + (to.y - start.y) * t - Math.sin(Math.PI * t) * h * 0.06;
      const twinkle = seconds > SNAP_S ? 0.82 + 0.18 * Math.sin(seconds * 3 + i * 1.7) : 1;
      el.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) scale(${f1((t > 0 ? 1 : 0) * twinkle * (1 + 0.5 * flash(seconds)) * 100) / 100})`);
    });
    const l = linesProgress(seconds);
    for (const el of lineEls) el.setAttribute('stroke-dashoffset', String(f1((1 - l) * 100) / 100));
    lineGroup.setAttribute('opacity', String(f1((0.55 + 0.45 * flash(seconds)) * 100) / 100));
    if (!said && seconds >= SNAP_S) {
      said = true;
      snapped();
    }
  };
}

// ---------------------------------------------------------------- My sky

/**
 * How many columns and rows a sky of `n` shapes takes in a field of `w` × `h` px: the layout whose square cells are
 * largest, so a few shapes are big and many are smaller, and the whole sky always fits without scrolling.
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

/**
 * One shape in My sky: its picture, and under it one small gold star when it was earned more than once, never more
 * (owner, 2026-11-16: no tally that grows with play, ADR 0012).
 */
export function skyShapeMarkup(c: Constellation, s: InSky): string {
  const again = s.again ? '<i class="sky-again"></i>' : '';
  return `<div class="sky-shape${s.newest ? ' newest' : ''}" data-constellation="${c.id}"><span class="sky-picture">${constellationMarkup(c)}</span>${again}</div>`;
}

/** The faint, fixed stars of the night behind My sky (the same every time: no randomness). */
export function backgroundStarsMarkup(): string {
  let a = 7;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const dots = Array.from({ length: 70 }, () => `<circle cx="${f1(r() * 100)}" cy="${f1(r() * 100)}" r="${f1(0.12 + r() * 0.22)}"/>`).join('');
  return `<svg class="sky-night" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${dots}</svg>`;
}

/**
 * The Sky Tiger sitting on a little moon, drawn flat after the owner's print (as the flight's is in 3D): an orange tiger
 * with black stripes and a cream muzzle, gold wings raised behind it, a gold spiral horn and flat gold sunglasses,
 * outlined in ink.
 */
export const SKY_TIGER = `<svg class="sky-tiger-art" viewBox="0 0 200 220" aria-hidden="true" focusable="false">
<g stroke="#2b2340" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path d="M14 214 Q100 166 186 214 Z" fill="#f4ecd2"/>
<circle cx="64" cy="200" r="7" fill="#e2d6b4" stroke-width="3"/><circle cx="134" cy="198" r="5" fill="#e2d6b4" stroke-width="3"/>
<path d="M86 116 Q64 62 16 20 Q18 38 30 46 Q12 50 10 64 Q28 68 40 68 Q24 78 26 92 Q46 92 58 86 Q54 100 66 108 Z" fill="#f6c94a"/>
<path d="M24 34 Q52 58 76 98 M18 58 Q46 72 70 104 M30 82 Q50 86 66 106" fill="none" stroke="#c9902a" stroke-width="3"/>
<path d="M114 116 Q136 62 184 20 Q182 38 170 46 Q188 50 190 64 Q172 68 160 68 Q176 78 174 92 Q154 92 142 86 Q146 100 134 108 Z" fill="#f6c94a"/>
<path d="M176 34 Q148 58 124 98 M182 58 Q154 72 130 104 M170 82 Q150 86 134 106" fill="none" stroke="#c9902a" stroke-width="3"/>
<path d="M64 196 Q54 150 70 116 Q100 96 130 116 Q146 150 136 196 Z" fill="#f08a2c"/>
<path d="M82 196 Q78 150 100 128 Q122 150 118 196 Z" fill="#fbe8c6"/>
<path d="M136 186 Q170 186 166 150 Q164 136 174 128" fill="none" stroke-width="10"/>
<path d="M136 186 Q170 186 166 150 Q164 136 174 128" fill="none" stroke="#f08a2c" stroke-width="4"/>
<path d="M66 150 l12 4 M68 168 l12 2 M134 150 l-12 4 M132 168 l-12 2" fill="none" stroke-width="5"/>
<ellipse cx="80" cy="198" rx="15" ry="9" fill="#f08a2c"/><ellipse cx="120" cy="198" rx="15" ry="9" fill="#f08a2c"/>
<path d="M60 72 Q56 46 74 44 L84 58 Z M140 72 Q144 46 126 44 L116 58 Z" fill="#f08a2c"/>
<path d="M58 84 Q58 54 100 52 Q142 54 142 84 Q142 118 100 122 Q58 118 58 84 Z" fill="#f08a2c"/>
<path d="M80 100 Q100 90 120 100 Q122 118 100 120 Q78 118 80 100 Z" fill="#fbe8c6"/>
<path d="M86 58 l2 9 M114 58 l-2 9 M60 86 l12 2 M140 86 l-12 2 M62 100 l10 -2 M138 100 l-10 -2" fill="none" stroke-width="4"/>
<path d="M93 104 h14 l-7 7 Z" fill="#2b2340" stroke-width="2"/>
<path d="M100 111 q-6 6 -11 3 M100 111 q6 6 11 3" fill="none" stroke-width="3"/>
<path d="M64 76 h72 v6 Q136 98 118 98 Q106 98 103 86 h-6 Q94 98 82 98 Q64 98 64 82 Z" fill="#f6c94a"/>
<path d="M72 82 h18 M110 82 h18" stroke="#fff6d8" stroke-width="3"/>
<path d="M92 54 L100 14 L108 54 Z" fill="#f6c94a"/>
<path d="M94 44 L106 38 M96 32 L104 28" fill="none" stroke="#c9902a" stroke-width="3"/>
</g></svg>`;
