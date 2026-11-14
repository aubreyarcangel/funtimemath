/**
 * A thin SVG renderer for the make-ten picture (make-ten.ts): the ten frame on
 * the left, the second number's own place on its right (a + b, as it is read),
 * at one size in every state. Colours, the board, the wells and the counters are
 * the shared ones (render.ts); the place is drawn as Bond builder's part place is
 * (split.ts), a dashed outline the shape of a ten frame.
 *
 * The other way (9 + 6, the 9 broken to fill the 6's ten) swaps the two
 * spots: the place of the 9, the number broken, on the left, and the 6's ten
 * frame on the right, still as a + b is read. The picture is the same size, and
 * the group travels the other way along the same line (`makeTenPositions`).
 *
 * Within 100 (87 + 7) the frame is the working frame of the tens and ones
 * picture: the small tens stand in a row above it (tens-and-ones-render.ts),
 * and the picture is the same as 8 + 6's with that row on top, so the working
 * frame is exactly the size of 8 + 6's frame. Once the ten is made the working
 * frame becomes one more small ten: the row gains one and the working frame is
 * empty, beside the rest ("90 and 4").
 *
 * Before it moves, the group is highlighted (owner decision, 2026-11-12, issue #48;
 * rules R49, R131): each of its counters stands on a square gold tile, and the
 * group rises a little and stays raised (the `highlighted` state, held still for
 * a moment). Then it moves as one (owner decision, 2026-11-11), its tiles under
 * it: it travels and settles. Every counter of it shares one timing: still raised, with a
 * soft shadow under it (`--lift`), the whole group slides from the place to the
 * boxes it fills (`--dx`, `--dy`: where each counter starts, from where it
 * lands), and settles into them. It is drawn in front of everything, so where
 * it passes over counters that stay it reads as being carried over them.
 * Nothing moves one by one. Counters here are a little smaller than in the
 * other pictures (0.32 of a box, not 0.36), so that no two of the group ever
 * touch on the way, rims included: some pass within 1/√2 of a box of each
 * other (2 + 9 and five other facts; tested).
 */
import { STACK_GAP, type Arrangement } from './arrangement';
import type { MakeTenLayout } from './make-ten';
import { FRAME_LINE, ONES_COLOUR, RIM_WIDTH, TENS_COLOUR, board, counter, highlightTile, well } from './render';
import type { FrameRows } from './tens-and-ones';
import { ONE_ROW, ROWS_OF_FIVE_NARROW, ROWS_OF_FIVE_WIDE, TENS_AND_ONES_GEOMETRY, smallTensRow, type TensBlock } from './tens-and-ones-render';

/** What the make-ten picture shows. Only these states can be drawn. */
export type MakeTenState =
  /** a on the frame, b in its place. `more`: the empty boxes the ten needs are outlined (after a wrong first try). */
  | { readonly kind: 'before'; readonly more: boolean }
  /**
   * Before the move (rules R49, R131): the group where it stands in the place, each counter on a gold tile,
   * rising a little in the first fifth of `ms` (the move's own lift) and staying raised. The rest as when moving.
   */
  | { readonly kind: 'highlighted'; readonly ms: number }
  /** The group moving from the place to fill the frame, for `ms`, its tiles under it; the rest stays in the place. */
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
/** Within 100: the row of small tens, and the gap under it, above the frame and the place. */
const STRIP = TENS_AND_ONES_GEOMETRY.row.height + TENS_AND_ONES_GEOMETRY.row.gap;

/** Where things are drawn, in the picture's own units. Exported for tests. */
export const MAKE_TEN_GEOMETRY = {
  cell: CELL,
  /** The ten frame's left edge. */
  frameX: PAD,
  /** The place's left edge. */
  placeX: PAD + ROW * CELL + GAP,
  /** The top of both, for a + b within 20 (no small tens). */
  top: PAD,
  /** How much lower both stand within 100, under the row of small tens. */
  strip: STRIP,
  /** A counter's radius. */
  radius: CELL * 0.32,
  /** A counter's rim, as a share of its radius. */
  rim: RIM_WIDTH,
  /** How far the moving group rises before it travels, and settles after. */
  lift: CELL * 0.16,
} as const;

const { radius, lift } = MAKE_TEN_GEOMETRY;

/**
 * Where the frame and the place stand: the first way, the frame on the left (a) and the place on
 * its right (b); the other way, the place on the left (a, broken) and the frame on its right (b).
 */
export function makeTenPositions(split: 'first' | 'second'): { readonly frameX: number; readonly placeX: number } {
  const { frameX, placeX } = MAKE_TEN_GEOMETRY;
  return split === 'first' ? { frameX: placeX, placeX: frameX } : { frameX, placeX };
}

/**
 * PROTOTYPE: where the frame, the place and the small tens stand in an arrangement (arrangement.ts), for the
 * make-ten picture and for subtracting within 100, which is the same picture (take-within-100-render.ts).
 *
 * - `wide`: today's picture.
 * - Within 20, `stacked` or `rows`: the two one above the other, each the full width, as a + b is read
 *   from the top (the first way: the frame above, b's place under it; the other way: a's place above, b's
 *   frame under it). The group travels up or down between them.
 * - Within 100, `rows`: two rows of five larger small tens, the frame and the place side by side under them.
 * - Within 100, `stacked`: two rows of five small tens, the frame under them, the place under the frame.
 */
export interface MakeTenPlan {
  readonly width: number;
  readonly height: number;
  readonly frame: { readonly x: number; readonly y: number };
  readonly place: { readonly x: number; readonly y: number };
  readonly tens: { readonly x: number; readonly y: number; readonly block: TensBlock };
}

export function makeTenPlan(split: 'first' | 'second', within100: boolean, arrangement: Arrangement = 'wide'): MakeTenPlan {
  const W = ROW * CELL;
  const H = ROWS * CELL;
  if (arrangement === 'wide') {
    const { frameX, placeX } = makeTenPositions(split);
    const top = PAD + (within100 ? STRIP : 0);
    return { width: MAKE_TEN_GEOMETRY.placeX + W + PAD, height: top + H + PAD, frame: { x: frameX, y: top }, place: { x: placeX, y: top }, tens: { x: frameX, y: PAD, block: ONE_ROW } };
  }
  if (!within100) {
    const upper = { x: PAD, y: PAD };
    const lower = { x: PAD, y: PAD + H + STACK_GAP };
    const [frame, place] = split === 'first' ? [lower, upper] : [upper, lower];
    return { width: W + 2 * PAD, height: lower.y + H + PAD, frame, place, tens: { x: PAD, y: PAD, block: ONE_ROW } };
  }
  const block = arrangement === 'rows' ? ROWS_OF_FIVE_WIDE : ROWS_OF_FIVE_NARROW;
  const y = PAD + block.height + TENS_AND_ONES_GEOMETRY.row.gap;
  const tens = { x: PAD, y: PAD, block };
  if (arrangement === 'rows') return { width: MAKE_TEN_GEOMETRY.placeX + W + PAD, height: y + H + PAD, frame: { x: PAD, y }, place: { x: MAKE_TEN_GEOMETRY.placeX, y }, tens };
  const placeY = y + H + STACK_GAP;
  return { width: W + 2 * PAD, height: placeY + H + PAD, frame: { x: PAD, y }, place: { x: PAD, y: placeY }, tens };
}

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

const colourOf = (cell: string) => (cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);

export function renderMakeTen(doc: Document, layout: MakeTenLayout, state: MakeTenState, arrangement: Arrangement = 'wide'): SVGSVGElement {
  // Within 100 the frame and the place stand under the row of small tens.
  const within100 = layout.tens > 0;
  const plan = makeTenPlan(layout.split, within100, arrangement);
  const { x: frameX, y: frameY } = plan.frame;
  const { x: placeX, y: placeY } = plan.place;
  const top = frameY;
  const centre = (o: { readonly x: number; readonly y: number }, row: number, col: number) => ({ cx: o.x + col * CELL + CELL / 2, cy: o.y + row * CELL + CELL / 2 });
  /** The counters of one ten-frame-shaped group, fives first, in their own colours. */
  const counters = (name: string, rows: FrameRows, o: { readonly x: number; readonly y: number }): SVGGElement => {
    const g = el(doc, 'g', { 'data-group': name });
    rows.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell !== 'one' && cell !== 'ten') return;
        const { cx, cy } = centre(o, r, c);
        counter(doc, g, cell, cx, cy, radius, colourOf(cell));
      }),
    );
    return g;
  };
  /** The row of small tens: the tens of a, or one more once the ten is made. Always the tens colour. */
  const smallTens = (count: number): SVGGElement => {
    const g = el(doc, 'g', { 'data-group': 'tens' });
    for (const ten of smallTensRow(doc, count, plan.tens.x, plan.tens.y, plan.tens.block)) g.appendChild(ten);
    return g;
  };

  const svg = el(doc, 'svg', { viewBox: `0 0 ${plan.width} ${plan.height}`, role: 'img', class: 'make-ten' });
  svg.setAttribute('aria-hidden', 'true');

  // The ten frame, where a sits and the ten is made.
  const frame = el(doc, 'g', { 'data-frame': '' });
  frame.appendChild(board(doc, frameX, top, ROW * CELL, ROWS * CELL));
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < ROW; c++) frame.appendChild(well(doc, frameX + c * CELL, top + r * CELL, CELL));
  svg.appendChild(frame);
  // b's own place, beside it.
  svg.appendChild(
    el(doc, 'rect', { 'data-place': '', x: placeX, y: placeY, width: ROW * CELL, height: ROWS * CELL, fill: 'none', stroke: FRAME_LINE, 'stroke-width': 4, 'stroke-dasharray': '14 12', rx: 22, visibility: 'visible' }),
  );
  if (state.kind === 'empty') return svg;

  if (state.kind === 'made' && within100) {
    // The working frame has become one more small ten (90), beside the rest (4).
    svg.appendChild(smallTens(layout.tens + 1));
    svg.appendChild(counters('place', layout.after.place, plan.place));
    return svg;
  }
  if (within100) svg.appendChild(smallTens(layout.tens));

  if (state.kind === 'before') {
    svg.appendChild(counters('frame', layout.before.frame, plan.frame));
    svg.appendChild(counters('place', layout.before.place, plan.place));
    if (state.more) {
      // "How many fill the ten": the empty boxes outlined, as Flash frame outlines "how many more".
      const more = el(doc, 'g', { 'data-group': 'more' });
      layout.before.frame.forEach((row, r) =>
        row.forEach((cell, c) => {
          if (cell !== 'empty') return;
          more.appendChild(el(doc, 'circle', { 'data-cell': 'more', ...centre(plan.frame, r, c), r: CELL * 0.28, fill: 'none', stroke: ONES_COLOUR, 'stroke-width': 10 }));
        }),
      );
      svg.appendChild(more);
    }
    return svg;
  }

  if (state.kind === 'made') {
    svg.appendChild(counters('frame', layout.after.frame, plan.frame));
    svg.appendChild(counters('place', layout.after.place, plan.place));
    return svg;
  }

  // Highlighted and moving: a and the rest are already where they end; only the group is apart.
  svg.appendChild(counters('frame', layout.before.frame, plan.frame));
  svg.appendChild(counters('place', layout.after.place, plan.place));
  if (state.kind === 'highlighted') {
    // Before it moves, the group stands where it is, each counter on a gold tile, and rises a little (rules R49, R131).
    const held = el(doc, 'g', { 'data-group': 'group', class: 'held', style: `--move-ms: ${state.ms}ms; --lift: ${lift}px` });
    for (const m of layout.group) {
      const from = centre(plan.place, m.from.row, m.from.col);
      held.appendChild(highlightTile(doc, from.cx, from.cy, CELL));
      counter(doc, held, 'one', from.cx, from.cy, radius, ONES_COLOUR);
    }
    svg.appendChild(held);
    return svg;
  }
  const group = el(doc, 'g', { 'data-group': 'group', class: 'moving', style: `--move-ms: ${state.ms}ms; --lift: ${lift}px` });
  for (const m of layout.group) {
    const to = centre(plan.frame, m.to.row, m.to.col);
    const from = centre(plan.place, m.from.row, m.from.col);
    const one = el(doc, 'g', { style: `--dx: ${from.cx - to.cx}px; --dy: ${from.cy - to.cy}px` });
    // The tile travels with its counter, under it.
    one.appendChild(highlightTile(doc, to.cx, to.cy, CELL));
    counter(doc, one, 'one', to.cx, to.cy, radius, ONES_COLOUR);
    group.appendChild(one);
  }
  // Drawn last, so the group is carried over everything on its way.
  svg.appendChild(group);
  return svg;
}
