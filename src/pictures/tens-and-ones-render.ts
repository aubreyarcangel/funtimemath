/**
 * A thin SVG renderer for the tens and ones picture (owner decision; the
 * layout is tens-and-ones.ts). It draws the way render.ts draws every frame:
 * the same board, wells and counters, in the shared tens and ones colours.
 *
 * - Each full ten is a small filled ten frame: the very same ten frame, drawn
 *   smaller, every box holding a counter in the tens colour. The small tens sit
 *   in one row along the top, left to right, with a wider gap after the fifth,
 *   so nine read as five and four (fives first, as counters do in a frame).
 * - The ones sit on the working frame, a normal-size ten frame under the row,
 *   at its left: its empty boxes are in view, and "how many more" boxes are
 *   outlined counters, as on any frame.
 *
 * One picture size for every total (21 to 100), with the working frame always
 * in the same place, so nothing moves between questions, or when the working
 * frame becomes one more small ten (87 + 3 is 90). The picture is exactly as
 * wide as two ten frames, so wherever it is drawn as wide as they are its
 * working frame is the same size as their frames. The space to the right of
 * the working frame is where a second number's place can go (87 + 7).
 *
 * Counters show and hide as one group, and the small tens are counters: a
 * hidden picture is the empty working frame alone, as a hidden ten frame is.
 * Only drawn counters are emitted, as in split.ts: hidden, the counters group is
 * empty (no small ten, no counter, no "more" outline), so the page says nothing
 * of the total, and the viewBox is the one size every total has.
 */
import { ONES_COLOUR, TENS_COLOUR, board, counter, well, type RenderOptions } from './render';
import type { TensAndOnesLayout } from './tens-and-ones';

const SVG_NS = 'http://www.w3.org/2000/svg';
/** A working-frame box: the size of a box in every other frame picture. */
const CELL = 100;
const FRAME_W = 5 * CELL;
const FRAME_H = 2 * CELL;
const PAD = 6;
/** How much smaller a small ten is than the working frame (90 × 36 against 500 × 200). */
const SMALL = 0.18;
/** Between two small tens, and the wider gap after the fifth. */
const TEN_GAP = 12;
const FIVES_GAP = 44;
/** Between the row of small tens and the working frame. */
const ROW_GAP = 28;
/** Room for ten small tens (100, the end of "99 needs 1"). */
const MAX_TENS = 10;

const SMALL_W = FRAME_W * SMALL;
const SMALL_H = FRAME_H * SMALL;
const ROW_W = MAX_TENS * SMALL_W + (MAX_TENS - 2) * TEN_GAP + FIVES_GAP;
const WIDTH = ROW_W + 2 * PAD;
const FRAME_Y = PAD + SMALL_H + ROW_GAP;
const HEIGHT = FRAME_Y + FRAME_H + PAD;

/** The picture's measurements, for tests and for a renderer that adds to it. */
export const TENS_AND_ONES_GEOMETRY = {
  width: WIDTH,
  height: HEIGHT,
  cell: CELL,
  smallScale: SMALL,
  /** The working frame's board. */
  working: { x: PAD, y: FRAME_Y, width: FRAME_W, height: FRAME_H },
  /** The row of small tens: as wide as ten of them with their gaps, and how far it stands above the working frame. */
  row: { width: ROW_W, height: SMALL_H, gap: ROW_GAP },
} as const;

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** Where the i-th small ten (from 0) starts, from the row's left edge: in order, with the wider gap after the fifth. */
export function smallTenX(i: number): number {
  return i * (SMALL_W + TEN_GAP) + (i >= 5 ? FIVES_GAP - TEN_GAP : 0);
}

/** One full ten: a ten frame at full size, every box holding a ten, placed small. */
function smallTen(doc: Document, i: number, x0: number, y0: number): SVGGElement {
  const g = el(doc, 'g', { 'data-small-ten': '', transform: `translate(${x0 + smallTenX(i)} ${y0}) scale(${SMALL})` });
  g.appendChild(board(doc, 0, 0, FRAME_W, FRAME_H));
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      g.appendChild(well(doc, c * CELL, r * CELL, CELL));
      counter(doc, g, 'ten', c * CELL + CELL / 2, r * CELL + CELL / 2, CELL * 0.36, TENS_COLOUR);
    }
  }
  return g;
}

/**
 * `count` small tens in a row, left to right from (x0, y0), with the wider gap
 * after the fifth: the row this picture draws, for a picture that adds to it
 * (Make-ten mover's 87 + 7 draws its small tens with it).
 */
export function smallTensRow(doc: Document, count: number, x0: number, y0: number): SVGGElement[] {
  if (!Number.isInteger(count) || count < 0 || count > MAX_TENS) throw new RangeError(`cannot draw ${count} small tens`);
  return Array.from({ length: count }, (_, i) => smallTen(doc, i, x0, y0));
}

export function renderTensAndOnes(doc: Document, layout: TensAndOnesLayout, options: RenderOptions): SVGSVGElement {
  const svg = el(doc, 'svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, role: 'img', class: 'tens-and-ones' });
  svg.setAttribute('aria-hidden', 'true');

  const working = el(doc, 'g', { 'data-working': '' });
  working.appendChild(board(doc, PAD, FRAME_Y, FRAME_W, FRAME_H));
  const shown = options.counters === 'shown';
  // Hidden, the group is empty: only drawn counters are emitted.
  const group = el(doc, 'g', { 'data-counters': '', visibility: shown ? 'visible' : 'hidden' });
  if (shown) for (const ten of smallTensRow(doc, layout.tens, PAD, PAD)) group.appendChild(ten);

  layout.working.forEach((row, r) => {
    row.forEach((cell, c) => {
      const x = PAD + c * CELL;
      const y = FRAME_Y + r * CELL;
      working.appendChild(well(doc, x, y, CELL));
      if (cell === 'empty' || !shown) return;
      const cx = x + CELL / 2;
      const cy = y + CELL / 2;
      if (cell === 'more') {
        group.appendChild(el(doc, 'circle', { 'data-cell': 'more', cx, cy, r: CELL * 0.31, fill: 'none', stroke: ONES_COLOUR, 'stroke-width': 10 }));
      } else {
        counter(doc, group, cell, cx, cy, CELL * 0.36, cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);
      }
    });
  });
  svg.appendChild(working);
  svg.appendChild(group);
  return svg;
}
