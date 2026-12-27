/**
 * Drawing the constellations (docs/app/65-a-constellation-from-each-flight.md): one picture in SVG, used in three
 * places: snapping together over the flight's glide down to the moon, on the rest card where no flight was seen to its
 * end, and in My sky. Plus My sky's Sky Tiger; its places are sky-places.ts and sky-view.ts. No 3D: My sky works where the flight cannot be drawn, and
 * nothing here loads the flight's chunk.
 *
 * The pure parts (where each star is at a moment of the glide) are exported for tests.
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

/** Each family shares the same light at the top and a deeper, contrasting colour below. */
const colours = {
  solar: ['#fff585', '#ff9938', '#fa3979'],
  tide: ['#91fff1', '#31beff', '#5644ef'],
  rose: ['#ffefa0', '#ff73bc', '#a443f4'],
  mint: ['#ddff80', '#39f5be', '#148de9'],
  violet: ['#ffb8fc', '#a781ff', '#386bff'],
} as const;

const families: Record<string, keyof typeof colours> = {
  crown: 'solar', rocket: 'tide', kite: 'rose', 'paw-print': 'violet', 'sailing-boat': 'mint', fish: 'tide',
  house: 'rose', flower: 'violet', cat: 'solar', butterfly: 'rose', balloon: 'mint', snail: 'tide',
  tree: 'mint', cupcake: 'rose', duck: 'solar', key: 'violet', bell: 'solar', mushroom: 'rose',
  car: 'tide', heart: 'rose', sun: 'solar', turtle: 'mint', bunny: 'violet', snowman: 'tide',
  penguin: 'tide', planet: 'solar', whale: 'violet', gift: 'rose', owl: 'solar', robot: 'mint', ladybug: 'rose',
  train: 'solar', octopus: 'rose', 'ice-cream': 'mint', snowflake: 'violet', 'flying-saucer': 'mint', bee: 'solar',
  dog: 'tide', crab: 'solar', drum: 'tide', igloo: 'tide', moon: 'solar', hedgehog: 'violet', umbrella: 'mint',
  starfish: 'solar', 'party-hat': 'violet', bear: 'violet', astronaut: 'tide', acorn: 'solar', bicycle: 'rose',
  seahorse: 'mint', mug: 'rose', comet: 'rose', lollipop: 'solar', sled: 'mint', telescope: 'violet',
  shell: 'rose', mitten: 'solar', satellite: 'tide', mountain: 'violet',
};

function paints(c: Constellation, id: string): string {
  const [light, mid, deep] = colours[families[c.id] ?? 'tide'];
  return `<defs>` +
    `<linearGradient id="${id}-glass" x1="25%" y1="0%" x2="75%" y2="100%">` +
      `<stop stop-color="${light}"/><stop offset=".47" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/>` +
    `</linearGradient>` +
    `<radialGradient id="${id}-halo">` +
      `<stop stop-color="#fff"/><stop offset=".23" stop-color="${light}" stop-opacity=".95"/>` +
      `<stop offset=".46" stop-color="${mid}" stop-opacity=".52"/><stop offset="1" stop-color="${mid}" stop-opacity="0"/>` +
    `</radialGradient>` +
    `</defs>`;
}

/** The strokes that bend but enclose nothing (a kite's string, a mug's handle), by their place in the shape: no glass. */
const OPEN: Readonly<Record<string, readonly number[]>> = {
  kite: [2], key: [1], planet: [1], whale: [2], owl: [4], robot: [5, 6], octopus: [3, 4, 5, 6], snowflake: [3, 4, 5, 6, 7, 8],
  drum: [2], igloo: [3], umbrella: [1], bicycle: [2, 3, 4], seahorse: [1], mug: [1, 2, 3], comet: [1, 2, 3], lollipop: [1], sled: [1],
};

/** Tint the panels inside the drawing. The connecting lines still follow just the original strokes. */
function glass(c: Constellation, id: string): string {
  // Strings, arms and handles stay open. A single clip lets the facets span adjacent panels.
  const panels = c.strokes.flatMap((stroke, i) => {
    if (stroke.length < 3 || OPEN[c.id]?.includes(i)) return [];
    return [`<polygon points="${stroke.map((p) => p.join(',')).join(' ')}"/>`];
  }).join('');
  const outline = c.strokes.filter((s) => s.length > 1).map((s) => 'M' + s.map((p) => p.join(' ')).join('L')).join('');
  return `<defs><clipPath id="${id}-cut">${panels}</clipPath></defs>` +
    `<g clip-path="url(#${id}-cut)">` +
    `<rect width="100" height="100" fill="url(#${id}-glass)" opacity=".74"/>` +
    `<path fill="#fff" opacity=".17" d="M0 4L50 54 19 69Z M50 54L91 9 75 65Z M19 69L50 54 38 100Z M75 65L100 47 85 94Z"/>` +
    `<path fill="#311275" opacity=".21" d="M50 54L75 65 60 100Z M0 4L50 54 34 0Z M50 54L60 0 91 9Z M0 85L19 69 38 100Z"/>` +
    `<path fill="#fff" opacity=".16" d="M-2 38L98 4 98 11-2 45Z M0 48L100 14 100 16 0 50Z"/>` +
    `</g>` +
    `<path d="${outline}" fill="none" stroke="url(#${id}-glass)" stroke-width="4.2" stroke-linejoin="round" opacity=".44"/>`;
}

/** A white-hot centre, four long rays and a soft halo. No per-star blur passes. */
function starMarkup(id: string, x: number, y: number, r: number, i: number): string {
  return `<g class="sky-star s${i % 3}" transform="translate(${f1(x)} ${f1(y)})"><g transform="scale(${f1(r)})">` +
    `<circle r="3.4" fill="url(#${id}-halo)"/>` +
    `<path class="sky-point" fill="#fff" d="M0-1.85Q.18-.23 1.55 0Q.18.23 0 1.85Q-.18.23-1.55 0Q-.18-.23 0-1.85Z"/>` +
    `<circle r=".43" fill="#fffde4"/>` +
    `</g></g>`;
}

/** One constellation, still and whole, in a 100 × 100 square. */
export function constellationMarkup(c: Constellation): string {
  const id = 'sky-' + c.id;
  const lines = linesOf(c)
    .map(([a, b]) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`)
    .join('');
  const stars = starsOf(c).map(([x, y], i) => starMarkup(id, x, y, 3.1, i)).join('');
  return `<svg class="constellation" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${paints(c, id)}<g class="sky-gem">${glass(c, id)}</g><g class="sky-lines">${lines}</g>${stars}</svg>`;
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
  const id = 'glide-' + c.id;
  svg.innerHTML = paints(c, id) +
    `<g class="sky-gem" opacity="0" transform="translate(${box.x} ${box.y}) scale(${box.size / 100})">${glass(c, id)}</g>` +
    `<g class="sky-lines" stroke-width="${f1(r * 0.55)}">${lines
      .map(([a, b]) => `<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>`)
      .join('')}</g>` + stars.map((_, i) => starMarkup(id, start.x, start.y, r, i)).join('');
  host.append(svg);
  const gem = svg.querySelector('.sky-gem')!;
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
    gem.setAttribute('opacity', String(f1(l * l * 100) / 100));
    for (const el of lineEls) el.setAttribute('stroke-dashoffset', String(f1((1 - l) * 100) / 100));
    lineGroup.setAttribute('opacity', String(f1((0.85 + 0.15 * flash(seconds)) * 100) / 100));
    if (!said && seconds >= SNAP_S) {
      said = true;
      snapped();
    }
  };
}

// ---------------------------------------------------------------- My sky

/**
 * One shape in My sky, a button that wakes it: its picture, and under it one small gold star when it was earned more than once, never more
 * (owner, 2026-11-16: no tally that grows with play, ADR 0012).
 */
export function skyShapeMarkup(c: Constellation, s: InSky): string {
  const again = s.again ? '<i class="sky-again"></i>' : '';
  return `<button type="button" class="sky-shape${s.newest ? ' newest' : ''}" data-constellation="${c.id}" aria-label="${c.name}"><span class="sky-picture">${constellationMarkup(c)}</span>${again}</button>`;
}

/** The faint, fixed stars of the night behind My sky (the same every time: no randomness). */
export function backgroundStarsMarkup(): string {
  let a = 7;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  // A ribbon of stardust, drawn in a single path behind all the earned pictures.
  const dust = Array.from({ length: 1050 }, () => {
    const x = r() * 100;
    const y = 74 - x * 0.48 + Math.sin(x * 0.09) * 9 + (r() + r() - 1) * 21;
    return `M${f1(x)} ${f1(y)}h.04`;
  }).join('');
  const dots = Array.from({ length: 240 }, (_, i) => {
    const x = f1(r() * 100);
    const y = f1(r() * 100);
    if (i % 16 === 0) return `<path transform="translate(${x} ${y})" d="M0-.9L.09-.1 .56 0 .09.1 0 .9-.09.1-.56 0-.09-.1Z"/>`;
    return `<circle cx="${x}" cy="${y}" r="${0.055 + r() * 0.1}" opacity="${f1(0.2 + r() * 0.7)}"/>`;
  }).join('');
  const ribbon = ['#ff5798', '#ffad56', '#fff671', '#46ffbb', '#1ed6ff', '#956aff'].map((color, i) =>
    `<path d="M-4 ${70 + i * 1.2} Q14 ${98 + i} 43 ${105 + i}" stroke="${color}" stroke-width="1.3" fill="none"/>`
  ).join('');
  return `<svg class="sky-night" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><g opacity=".68">${ribbon}</g><path d="${dust}" stroke="#b4cfff" stroke-width=".13" stroke-linecap="round" opacity=".43"/>${dots}</svg>`;
}

/**
 * The Sky Tiger sitting on a little moon, drawn flat after the owner's print (as the flight's is in 3D): an orange tiger
 * with black stripes and a cream muzzle, gold wings raised behind it, a gold spiral horn and flat gold sunglasses,
 * outlined in ink.
 */
export const SKY_TIGER = `<svg class="sky-tiger-art" viewBox="0 0 200 220" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="sky-gold" x2="30%" y2="95%">
<stop stop-color="#fffece"/><stop offset=".28" stop-color="#ffb428"/><stop offset=".5" stop-color="#fff59c"/><stop offset=".8" stop-color="#ff9c19"/><stop offset="1" stop-color="#b83c20"/>
</linearGradient>
<radialGradient id="sky-fur" cx=".38" cy=".25" r=".8">
<stop stop-color="#ffbc3c"/><stop offset=".65" stop-color="#ff7426"/><stop offset="1" stop-color="#d63e37"/>
</radialGradient>
</defs>
<g stroke="#2b2340" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path d="M14 214 Q100 166 186 214 Z" fill="#f4ecd2"/>
<circle cx="64" cy="200" r="7" fill="#e2d6b4" stroke-width="3"/><circle cx="134" cy="198" r="5" fill="#e2d6b4" stroke-width="3"/>
<path d="M86 116 Q64 62 16 20 Q18 38 30 46 Q12 50 10 64 Q28 68 40 68 Q24 78 26 92 Q46 92 58 86 Q54 100 66 108 Z" fill="url(#sky-gold)"/>
<path d="M24 34 Q52 58 76 98 M18 58 Q46 72 70 104 M30 82 Q50 86 66 106" fill="none" stroke="#c9902a" stroke-width="3"/>
<path d="M114 116 Q136 62 184 20 Q182 38 170 46 Q188 50 190 64 Q172 68 160 68 Q176 78 174 92 Q154 92 142 86 Q146 100 134 108 Z" fill="url(#sky-gold)"/>
<path d="M176 34 Q148 58 124 98 M182 58 Q154 72 130 104 M170 82 Q150 86 134 106" fill="none" stroke="#c9902a" stroke-width="3"/>
<path d="M64 196 Q54 150 70 116 Q100 96 130 116 Q146 150 136 196 Z" fill="url(#sky-fur)"/>
<path d="M82 196 Q78 150 100 128 Q122 150 118 196 Z" fill="#fbe8c6"/>
<path d="M136 186 Q170 186 166 150 Q164 136 174 128" fill="none" stroke-width="10"/>
<path d="M136 186 Q170 186 166 150 Q164 136 174 128" fill="none" stroke="#f08a2c" stroke-width="4"/>
<path d="M66 150 l12 4 M68 168 l12 2 M134 150 l-12 4 M132 168 l-12 2" fill="none" stroke-width="5"/>
<ellipse cx="80" cy="198" rx="15" ry="9" fill="url(#sky-fur)"/><ellipse cx="120" cy="198" rx="15" ry="9" fill="url(#sky-fur)"/>
<path d="M60 72 Q56 46 74 44 L84 58 Z M140 72 Q144 46 126 44 L116 58 Z" fill="url(#sky-fur)"/>
<path d="M58 84 Q58 54 100 52 Q142 54 142 84 Q142 118 100 122 Q58 118 58 84 Z" fill="url(#sky-fur)"/>
<path d="M80 100 Q100 90 120 100 Q122 118 100 120 Q78 118 80 100 Z" fill="#fbe8c6"/>
<path d="M86 58 l2 9 M114 58 l-2 9 M60 86 l12 2 M140 86 l-12 2 M62 100 l10 -2 M138 100 l-10 -2" fill="none" stroke-width="4"/>
<path d="M93 104 h14 l-7 7 Z" fill="#2b2340" stroke-width="2"/>
<path d="M100 111 q-6 6 -11 3 M100 111 q6 6 11 3" fill="none" stroke-width="3"/>
<path d="M64 76 h72 v6 Q136 98 118 98 Q106 98 103 86 h-6 Q94 98 82 98 Q64 98 64 82 Z" fill="url(#sky-gold)"/>
<path d="M72 82 h18 M110 82 h18" stroke="#fff6d8" stroke-width="3"/>
<path d="M92 54 L100 14 L108 54 Z" fill="url(#sky-gold)"/>
<path d="M94 44 L106 38 M96 32 L104 28" fill="none" stroke="#c9902a" stroke-width="3"/>
</g></svg>`;
