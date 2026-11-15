/**
 * A thin SVG renderer for ten ten frames (the layout is frames-to-100.ts). It
 * draws the way render.ts draws every frame: the same board, wells and
 * counters, at the same size per box, in the shared tens and ones colours.
 *
 * The frames sit in two rows of five, with the same gap between frames as
 * two ten frames have, and a gap between the two rows of frames.
 *
 * Counters show and hide as one group. Only drawn counters are emitted, as in
 * render.ts: hidden, the counters group is empty, so the page says nothing of
 * the count, and the boards and wells (and so the viewBox) are the same for
 * every count.
 */
import type { FramesTo100Layout } from './frames-to-100';
import { ONES_COLOUR, TENS_COLOUR, board, counter, well, type RenderOptions } from './render';

const SVG_NS = 'http://www.w3.org/2000/svg';
/** A box: the size of a box in every other frame picture. */
const CELL = 100;
const FRAME_W = 5 * CELL;
const FRAME_H = 2 * CELL;
/** Between two frames in a row: as between two ten frames (render.ts). */
const GAP = 40;
/** Between the top row of frames and the bottom row. */
const ROW_GAP = 40;
const PAD = 6;
const WIDTH = 2 * PAD + 5 * FRAME_W + 4 * GAP;
const HEIGHT = 2 * PAD + 2 * FRAME_H + ROW_GAP;

/** The picture's measurements, for tests. */
export const FRAMES_TO_100_GEOMETRY = { width: WIDTH, height: HEIGHT, cell: CELL, frameW: FRAME_W, frameH: FRAME_H, gap: GAP, rowGap: ROW_GAP, pad: PAD } as const;

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/**
 * Stacked (arrangement.ts; owner decision 4 of issue #102): five rows of two frames, the two rows of five turned on their side.
 * The first five frames fill the left column, top to bottom, and the next five the right column, so a
 * full column is fifty as a full top row is (the grouping by fives of tens is kept).
 */
const STACKED_W = 2 * PAD + 2 * FRAME_W + GAP;
const STACKED_H = 2 * PAD + 5 * FRAME_H + 4 * ROW_GAP;

export function renderFramesTo100(doc: Document, layout: FramesTo100Layout, options: RenderOptions): SVGSVGElement {
  const stacked = (options.arrangement ?? 'wide') !== 'wide';
  const svg = el(doc, 'svg', { viewBox: stacked ? `0 0 ${STACKED_W} ${STACKED_H}` : `0 0 ${WIDTH} ${HEIGHT}`, role: 'img', class: 'frames frames-to-100' });
  svg.setAttribute('aria-hidden', 'true');
  const boxes = el(doc, 'g', { 'data-boxes': '' });
  const shown = options.counters === 'shown';
  // Hidden, the group is empty: only drawn counters are emitted.
  const group = el(doc, 'g', { 'data-counters': '', visibility: shown ? 'visible' : 'hidden' });
  layout.frameRows.forEach((row, r) => {
    row.forEach((f, c) => {
      // Stacked: frame f in column ⌊f / 5⌋, row f mod 5.
      const x0 = PAD + (stacked ? Math.floor(f / 5) : c) * (FRAME_W + GAP);
      const y0 = PAD + (stacked ? f % 5 : r) * (FRAME_H + ROW_GAP);
      const frame = el(doc, 'g', { 'data-frame': f });
      frame.appendChild(board(doc, x0, y0, FRAME_W, FRAME_H));
      layout.frames[f]!.forEach((cells, cr) => {
        cells.forEach((cell, cc) => {
          const x = x0 + cc * CELL;
          const y = y0 + cr * CELL;
          frame.appendChild(well(doc, x, y, CELL));
          if (cell === 'empty' || cell === 'more' || !shown) return;
          counter(doc, group, cell, x + CELL / 2, y + CELL / 2, CELL * 0.36, cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);
        });
      });
      boxes.appendChild(frame);
    });
  });
  svg.appendChild(boxes);
  svg.appendChild(group);
  return svg;
}
