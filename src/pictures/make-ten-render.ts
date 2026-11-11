/**
 * A thin SVG renderer for the make-ten picture (make-ten.ts): the ten frame on
 * the left, the second number's own place on its right (a + b, as it is read),
 * at one size in every state. Colours, the board, the wells and the counters are
 * the shared ones (render.ts); the place is drawn as Bond builder's part place is
 * (split.ts), a dashed outline the shape of a ten frame.
 *
 * The group moves as one: every counter of it slides at the same time, over the
 * same time, with the same easing, from its box in the place to the frame box it
 * fills (`--dx`, `--dy`: where it starts, from where it lands). Nothing moves one
 * by one. Counters here are a little smaller than in the other pictures (0.32 of
 * a box, not 0.36), so that no two of the group ever touch on the way, rims
 * included: some pass within 1/√2 of a box of each other (2 + 9 and five other
 * facts; tested).
 *
 * Small tens (adding across the next ten, 87 + 7) are laid out but not drawn yet.
 */
import type { MakeTenLayout } from './make-ten';
import { FRAME_LINE, ONES_COLOUR, RIM_WIDTH, TENS_COLOUR, board, counter, well } from './render';
import type { FrameRows } from './tens-and-ones';

/** What the make-ten picture shows. Only these states can be drawn. */
export type MakeTenState =
  /** a on the frame, b in its place. `more`: the empty boxes the ten needs are outlined (after a wrong first try). */
  | { readonly kind: 'before'; readonly more: boolean }
  /** The group moving from the place to fill the frame, for `ms`; the rest stays in the place. */
  | { readonly kind: 'moving'; readonly ms: number }
  /** The ten made (the tens colour) and the rest beside it. */
  | { readonly kind: 'made' }
  /** The frame and the place with nothing in them. */
  | { readonly kind: 'empty' };

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const ROW = 5;
const ROWS = 2;
const GAP = 60;
const PAD = 8;

/** Where things are drawn, in the picture's own units. Exported for tests. */
export const MAKE_TEN_GEOMETRY = {
  cell: CELL,
  /** The ten frame's left edge. */
  frameX: PAD,
  /** The place's left edge. */
  placeX: PAD + ROW * CELL + GAP,
  /** The top of both. */
  top: PAD,
  /** A counter's radius. */
  radius: CELL * 0.32,
  /** A counter's rim, as a share of its radius. */
  rim: RIM_WIDTH,
} as const;

const { frameX, placeX, top, radius } = MAKE_TEN_GEOMETRY;

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

const centre = (x0: number, row: number, col: number) => ({ cx: x0 + col * CELL + CELL / 2, cy: top + row * CELL + CELL / 2 });
const colourOf = (cell: string) => (cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);

/** The counters of one ten-frame-shaped group, fives first, in their own colours. */
function counters(doc: Document, name: string, rows: FrameRows, x0: number): SVGGElement {
  const g = el(doc, 'g', { 'data-group': name });
  rows.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell !== 'one' && cell !== 'ten') return;
      const { cx, cy } = centre(x0, r, c);
      counter(doc, g, cell, cx, cy, radius, colourOf(cell));
    }),
  );
  return g;
}

export function renderMakeTen(doc: Document, layout: MakeTenLayout, state: MakeTenState): SVGSVGElement {
  if (layout.tens > 0) throw new RangeError(`small tens are not drawn yet (${layout.a} + ${layout.b})`);
  const width = placeX + ROW * CELL + PAD;
  const height = top + ROWS * CELL + PAD;
  const svg = el(doc, 'svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'make-ten' });
  svg.setAttribute('aria-hidden', 'true');

  // The ten frame, where a sits and the ten is made.
  const frame = el(doc, 'g', { 'data-frame': '' });
  frame.appendChild(board(doc, frameX, top, ROW * CELL, ROWS * CELL));
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < ROW; c++) frame.appendChild(well(doc, frameX + c * CELL, top + r * CELL, CELL));
  svg.appendChild(frame);
  // b's own place, beside it.
  svg.appendChild(
    el(doc, 'rect', { 'data-place': '', x: placeX, y: top, width: ROW * CELL, height: ROWS * CELL, fill: 'none', stroke: FRAME_LINE, 'stroke-width': 4, 'stroke-dasharray': '14 12', rx: 22, visibility: 'visible' }),
  );
  if (state.kind === 'empty') return svg;

  if (state.kind === 'before') {
    svg.appendChild(counters(doc, 'frame', layout.before.frame, frameX));
    svg.appendChild(counters(doc, 'place', layout.before.place, placeX));
    if (state.more) {
      // "How many fill the ten": the empty boxes outlined, as Flash frame outlines "how many more".
      const more = el(doc, 'g', { 'data-group': 'more' });
      layout.before.frame.forEach((row, r) =>
        row.forEach((cell, c) => {
          if (cell !== 'empty') return;
          more.appendChild(el(doc, 'circle', { 'data-cell': 'more', ...centre(frameX, r, c), r: CELL * 0.28, fill: 'none', stroke: ONES_COLOUR, 'stroke-width': 10 }));
        }),
      );
      svg.appendChild(more);
    }
    return svg;
  }

  if (state.kind === 'made') {
    svg.appendChild(counters(doc, 'frame', layout.after.frame, frameX));
    svg.appendChild(counters(doc, 'place', layout.after.place, placeX));
    return svg;
  }

  // Moving: a and the rest are already where they end; only the group is on its way.
  svg.appendChild(counters(doc, 'frame', layout.before.frame, frameX));
  svg.appendChild(counters(doc, 'place', layout.after.place, placeX));
  const group = el(doc, 'g', { 'data-group': 'group', class: 'moving', style: `--move-ms: ${state.ms}ms` });
  for (const m of layout.group) {
    const to = centre(frameX, m.to.row, m.to.col);
    const from = centre(placeX, m.from.row, m.from.col);
    const one = el(doc, 'g', { style: `--dx: ${from.cx - to.cx}px; --dy: ${from.cy - to.cy}px` });
    counter(doc, one, 'one', to.cx, to.cy, radius, ONES_COLOUR);
    group.appendChild(one);
  }
  // Drawn last, so the group passes in front of everything on its way.
  svg.appendChild(group);
  return svg;
}
