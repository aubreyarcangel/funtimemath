/**
 * A thin SVG renderer for frame layouts. The ten frame and counters look the
 * same in every game, so their colours are constants of this module, not part
 * of any theme (docs/adr/0009). They are chosen to stay clear of the profile
 * colours (red and blue).
 *
 * Counters show and hide as one group. Only drawn counters are emitted, as in
 * split.ts: a hidden picture is its frames with an empty counters group, the
 * same element for element whatever the count, at the shown picture's size (its
 * viewBox depends only on the kind of picture: how many frames and rows).
 */
import type { Arrangement } from './arrangement';
import type { FrameLayout } from './layout';

/** A full ten. The same everywhere. */
export const TENS_COLOUR = '#7a3fc2';
/** Ones. The same everywhere. "How many more" counters are outlined in this colour. */
export const ONES_COLOUR = '#0f8a7e';
export const FRAME_LINE = '#2a3150';
export const FRAME_FILL = '#ffffff';
/** Each box is a soft well inside the board, so the rows of five read at a glance. */
export const WELL_FILL = '#edf1f8';
export const WELL_LINE = '#bcc6da';
/** A darker rim on each counter, in its own colour, so it reads as a solid piece. */
const RIM: Readonly<Record<string, string>> = { [TENS_COLOUR]: '#55279a', [ONES_COLOUR]: '#08615a' };

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const GAP = 40; // between frames
const PAD = 6;

export interface RenderOptions {
  /**
   * Counters are shown or hidden together, as one group, never one at a time.
   * Hidden, none is emitted: the group is there, empty, so the page holds nothing
   * that tells how many (no counter, no shine, no "more" outline).
   */
  readonly counters: 'shown' | 'hidden';
  /** PROTOTYPE: where the pieces stand (arrangement.ts). Two ten frames stacked: one above the other. Default `wide`. */
  readonly arrangement?: Arrangement;
}

function el<K extends keyof SVGElementTagNameMap>(
  doc: Document,
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** The board a frame's boxes sit in: rounded, with a firm outline. */
export function board(doc: Document, x: number, y: number, width: number, height: number): SVGRectElement {
  return el(doc, 'rect', { x, y, width, height, fill: FRAME_FILL, stroke: FRAME_LINE, 'stroke-width': 8, rx: 22 });
}

/** One box of a frame, drawn as a soft rounded well. */
export function well(doc: Document, x: number, y: number, size: number): SVGRectElement {
  const inset = size * 0.08;
  return el(doc, 'rect', { 'data-box': '', x: x + inset, y: y + inset, width: size - 2 * inset, height: size - 2 * inset, rx: size * 0.16, fill: WELL_FILL, stroke: WELL_LINE, 'stroke-width': 3 });
}

/**
 * The highlight on a group about to move (rules R49, R131; issue #48): the app's "look here" gold, the hub's
 * suggested tile (`--look-here` in styles.css, tested equal), with a darker edge so it holds on white and on a
 * cover. It is far from the tens and ones colours (tested), and it is drawn as square tiles under the
 * group's boxes, never as a circle, so nothing about it looks like a counter.
 */
export const HIGHLIGHT_FILL = '#ffd23f';
export const HIGHLIGHT_EDGE = '#b8860b';

/** One gold tile under a counter about to move, centred on it, a little smaller than its box. */
export function highlightTile(doc: Document, cx: number, cy: number, cell: number): SVGRectElement {
  const size = cell * 0.9;
  return el(doc, 'rect', { 'data-highlight': '', x: cx - size / 2, y: cy - size / 2, width: size, height: size, rx: cell * 0.18, fill: HIGHLIGHT_FILL, stroke: HIGHLIGHT_EDGE, 'stroke-width': cell * 0.04 });
}

/** One gold tile under a whole ten about to move (its board at x, y), `pad` wider on every side. */
export function highlightBoard(doc: Document, x: number, y: number, width: number, height: number, pad: number, edge: number): SVGRectElement {
  return el(doc, 'rect', { 'data-highlight': '', x: x - pad, y: y - pad, width: width + 2 * pad, height: height + 2 * pad, rx: pad * 1.4, fill: HIGHLIGHT_FILL, stroke: HIGHLIGHT_EDGE, 'stroke-width': edge });
}

/** The gold tile around a small ten about to move, in the picture's units: it fits the gap between two small tens. */
export const SMALL_TEN_TILE = { pad: 5, edge: 2.5 } as const;

/** A counter's rim, as a share of its radius; half of it lies outside the radius. */
export const RIM_WIDTH = 0.1;

/**
 * A solid counter: its colour with a darker rim and a small shine. Only the
 * circle carries `data-cell`; the shine is part of the same counter.
 */
export function counter(doc: Document, group: Element, cell: string, cx: number, cy: number, r: number, fill: string): void {
  group.appendChild(el(doc, 'circle', { 'data-cell': cell, cx, cy, r, fill, stroke: RIM[fill] ?? fill, 'stroke-width': r * RIM_WIDTH }));
  group.appendChild(el(doc, 'ellipse', { cx: cx - r * 0.32, cy: cy - r * 0.36, rx: r * 0.36, ry: r * 0.22, fill: '#ffffff', opacity: 0.45, transform: `rotate(-30 ${cx - r * 0.32} ${cy - r * 0.36})` }));
}

export function renderFrames(doc: Document, layout: FrameLayout, options: RenderOptions): SVGSVGElement {
  const rows = layout.frames[0]?.length ?? 1;
  const frameW = 5 * CELL;
  const n = layout.frames.length;
  // Stacked (phone upright), two ten frames stand one above the other, each the full width.
  const stacked = (options.arrangement ?? 'wide') !== 'wide' && n > 1;
  const width = stacked ? frameW + 2 * PAD : n * frameW + (n - 1) * GAP + 2 * PAD;
  const height = stacked ? n * rows * CELL + (n - 1) * GAP + 2 * PAD : rows * CELL + 2 * PAD;
  const svg = el(doc, 'svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'frames' });
  svg.setAttribute('aria-hidden', 'true');
  const boxes = el(doc, 'g', { 'data-boxes': '' });
  const shown = options.counters === 'shown';
  // Hidden, the counters group is empty: only drawn counters are emitted. The boards and wells, and so
  // the viewBox, come from the frames alone, so a hidden picture keeps the shown one's size and place.
  const group = el(doc, 'g', { 'data-counters': '', visibility: shown ? 'visible' : 'hidden' });
  layout.frames.forEach((frame, f) => {
    const x0 = stacked ? PAD : PAD + f * (frameW + GAP);
    const y0 = stacked ? PAD + f * (rows * CELL + GAP) : PAD;
    boxes.appendChild(board(doc, x0, y0, frameW, rows * CELL));
    frame.forEach((row, r) => {
      row.forEach((cell, c) => {
        const x = x0 + c * CELL;
        const y = y0 + r * CELL;
        boxes.appendChild(well(doc, x, y, CELL));
        if (cell === 'empty' || !shown) return;
        const cx = x + CELL / 2;
        const cy = y + CELL / 2;
        if (cell === 'more') {
          group.appendChild(
            el(doc, 'circle', { 'data-cell': 'more', cx, cy, r: CELL * 0.31, fill: 'none', stroke: ONES_COLOUR, 'stroke-width': 10 }),
          );
        } else {
          counter(doc, group, cell, cx, cy, CELL * 0.36, cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);
        }
      });
    });
  });
  svg.appendChild(boxes);
  svg.appendChild(group);
  return svg;
}
