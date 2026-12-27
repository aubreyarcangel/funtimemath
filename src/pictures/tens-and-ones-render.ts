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
import type { Arrangement } from './arrangement';
import { ONES_COLOUR, SMALL_TEN_TILE, TENS_COLOUR, board, counter, well, type RenderOptions } from './render';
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

/**
 * Within 100 on a phone held upright (arrangement.ts): the small tens in two rows of five, the first five on top, so each can be
 * larger than in one row and the five-and-the-rest grouping is kept (the rows stand for the wider gap).
 * `scale` against the working frame; `at(i)`: where the i-th stands from the block's top-left corner.
 */
export interface TensBlock {
  readonly scale: number;
  readonly width: number;
  readonly height: number;
  readonly at: (i: number) => { readonly x: number; readonly y: number };
  /** The gold tile round a small ten about to move, in the picture's units. */
  readonly tile: { readonly pad: number; readonly edge: number };
}

function tensBlock(scale: number, colGap: number, rowGap: number, tile: TensBlock['tile']): TensBlock {
  const w = FRAME_W * scale;
  const h = FRAME_H * scale;
  return { scale, width: 5 * w + 4 * colGap, height: 2 * h + rowGap, at: (i) => ({ x: (i % 5) * (w + colGap), y: Math.floor(i / 5) * (h + rowGap) }), tile };
}

/** The one row along the top: the iPad's picture. */
export const ONE_ROW: TensBlock = { scale: SMALL, width: ROW_W, height: SMALL_H, at: (i) => ({ x: smallTenX(i), y: 0 }), tile: SMALL_TEN_TILE };
/** Two rows of five across a picture as wide as two ten frames (1038 by 166 units): each small ten 0.38 of the working frame. */
export const ROWS_OF_FIVE_WIDE: TensBlock = tensBlock(0.38, 22, 14, { pad: 9, edge: 4 });
/** Two rows of five across one ten frame's width (498 by 82 units): each small ten 0.18 of the working frame, as in one row. */
export const ROWS_OF_FIVE_NARROW: TensBlock = tensBlock(SMALL, 12, 10, SMALL_TEN_TILE);

/** One full ten: a ten frame at full size, every box holding a ten, placed small. */
function smallTen(doc: Document, i: number, x0: number, y0: number, block: TensBlock = ONE_ROW): SVGGElement {
  const at = block.at(i);
  const g = el(doc, 'g', { 'data-small-ten': '', transform: `translate(${x0 + at.x} ${y0 + at.y}) scale(${block.scale})` });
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
export function smallTensRow(doc: Document, count: number, x0: number, y0: number, block: TensBlock = ONE_ROW): SVGGElement[] {
  if (!Number.isInteger(count) || count < 0 || count > MAX_TENS) throw new RangeError(`cannot draw ${count} small tens`);
  return Array.from({ length: count }, (_, i) => smallTen(doc, i, x0, y0, block));
}

/** Where the picture's pieces stand in one arrangement (arrangement.ts). `place`: the second place, beside or under the working frame. */
export interface TensAndOnesPlan {
  readonly width: number;
  readonly height: number;
  readonly working: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly place: { readonly x: number; readonly y: number };
  readonly tens: { readonly x: number; readonly y: number; readonly block: TensBlock };
}

/** The gap between the working frame and a second place beside it (shift-ten.ts, as 87 + 7's). */
const PLACE_GAP = 40;
/** Stacked, between the working frame and the second place under it: room for the shift's arrow to turn onto the place's top. */
const PLACE_GAP_UNDER = 80;

/**
 * The plan of the tens and ones picture in an arrangement. `wide` is the iPad's picture. `rows`: two rows of
 * five larger small tens over the working frame, as wide as `wide`, the second place beside the working frame.
 * `stacked`: two rows of five over the working frame, one ten frame wide; `withPlace` adds the second place
 * under the working frame (a shift draws its ten there), and `lane` units on the right for the shift's arrow to
 * run down beside the frames.
 */
export function tensAndOnesPlan(arrangement: Arrangement = 'wide', withPlace = false, lane = 0): TensAndOnesPlan {
  if (arrangement === 'wide') {
    return { width: WIDTH, height: HEIGHT, working: { x: PAD, y: FRAME_Y, width: FRAME_W, height: FRAME_H }, place: { x: PAD + FRAME_W + PLACE_GAP, y: FRAME_Y }, tens: { x: PAD, y: PAD, block: ONE_ROW } };
  }
  const block = arrangement === 'rows' ? ROWS_OF_FIVE_WIDE : ROWS_OF_FIVE_NARROW;
  const y = PAD + block.height + ROW_GAP;
  const working = { x: PAD, y, width: FRAME_W, height: FRAME_H };
  const tens = { x: PAD, y: PAD, block };
  if (arrangement === 'rows') return { width: WIDTH, height: y + FRAME_H + PAD, working, place: { x: PAD + FRAME_W + PLACE_GAP, y }, tens };
  const placeY = y + FRAME_H + PLACE_GAP_UNDER;
  return { width: FRAME_W + 2 * PAD + lane, height: (withPlace ? placeY + FRAME_H : y + FRAME_H) + PAD, working, place: { x: PAD, y: placeY }, tens };
}

export interface TensAndOnesOptions extends RenderOptions {
  /** Stacked only: room for a second place under the working frame, and `lane` units on the right (tensAndOnesPlan). */
  readonly withPlace?: boolean;
  readonly lane?: number;
}

export function renderTensAndOnes(doc: Document, layout: TensAndOnesLayout, options: TensAndOnesOptions): SVGSVGElement {
  const plan = tensAndOnesPlan(options.arrangement, options.withPlace, options.lane);
  const { x: WX, y: WY } = plan.working;
  const svg = el(doc, 'svg', { viewBox: `0 0 ${plan.width} ${plan.height}`, role: 'img', class: 'tens-and-ones' });
  svg.setAttribute('aria-hidden', 'true');

  const working = el(doc, 'g', { 'data-working': '' });
  working.appendChild(board(doc, WX, WY, FRAME_W, FRAME_H));
  const shown = options.counters === 'shown';
  // Hidden, the group is empty: only drawn counters are emitted.
  const group = el(doc, 'g', { 'data-counters': '', visibility: shown ? 'visible' : 'hidden' });
  if (shown) for (const ten of smallTensRow(doc, layout.tens, plan.tens.x, plan.tens.y, plan.tens.block)) group.appendChild(ten);

  layout.working.forEach((row, r) => {
    row.forEach((cell, c) => {
      const x = WX + c * CELL;
      const y = WY + r * CELL;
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

/** The parts' numbers: their type size, and how far each stands from what it counts. */
const PART_FONT = 92;
const PART_GAP = 20;

/**
 * Many ways, 21 to 99: the small tens in two rows of five (as within 100 on a phone, so each is large enough beside the
 * three cards) over the ones, and with `help` each part's number written beside it: the tens after the last small ten
 * (at most nine, and after the fifth the next row is free, so there is always room), the ones after the working frame.
 * The numbers go in one group, empty when the help is off, so nothing else changes.
 */
export function renderTensAndOnesParts(doc: Document, layout: TensAndOnesLayout, options: { readonly help: boolean }): SVGSVGElement {
  if (layout.tens > 9 || layout.ones === 0) throw new RangeError(`${layout.total} is not two parts to match`);
  const svg = renderTensAndOnes(doc, layout, { counters: 'shown', arrangement: 'rows' });
  const group = el(doc, 'g', { 'data-part-numbers': '' });
  svg.appendChild(group);
  if (!options.help) return svg;
  const { working, tens } = tensAndOnesPlan('rows');
  const write = (value: number, x: number, middle: number, fill: string) => {
    const t = el(doc, 'text', { x, y: middle + PART_FONT * 0.36, 'font-size': PART_FONT, 'font-weight': 900, fill });
    t.textContent = String(value);
    group.appendChild(t);
  };
  const next = tens.block.at(layout.tens);
  write(layout.tens * 10, tens.x + next.x + PART_GAP, tens.y + next.y + (FRAME_H * tens.block.scale) / 2, TENS_COLOUR);
  write(layout.ones, working.x + working.width + PART_GAP, working.y + working.height / 2, ONES_COLOUR);
  return svg;
}
