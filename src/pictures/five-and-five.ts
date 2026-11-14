/**
 * The five-and-five picture (rules R73; issue #18): a + b with both numbers 6 to 9, each on its own
 * ten frame, fives first, side by side as a + b is read (the first on the left). Nothing moves: the
 * ten is the two top rows, five and five. Pure layout and a thin SVG renderer, at the make-ten
 * picture's size (make-ten-render.ts) so the screen around it is the same.
 *
 * - before: both numbers, every counter a one. `bottom`: the counters in the two bottom rows are
 *   outlined (after a wrong first try on "How many are in the bottom rows?").
 * - made: the ten seen; the two top rows are drawn in the tens colour, beside the ones left in the
 *   bottom rows (the shared colour rule: a full ten is the tens colour only beside more ones, and
 *   there are always more here). The counters do not move.
 * - empty: the two frames with nothing in them (the blank stage, and a written question's kept
 *   model place): the same for every fact, so a hidden picture holds no answer.
 */
import { STACK_GAP, type Arrangement } from './arrangement';
import type { Cell } from './layout';
import { MAKE_TEN_GEOMETRY } from './make-ten-render';
import { ONES_COLOUR, TENS_COLOUR, board, counter, well } from './render';
import { tenFrameRows, type FrameRows } from './tens-and-ones';

export interface FiveAndFiveLayout {
  readonly a: number;
  readonly b: number;
  /** What is left once the two fives make the ten: the two bottom rows together (4 + 1 for 9 + 6). */
  readonly left: number;
  /** a's frame and b's frame, fives first. */
  readonly frames: readonly [FrameRows, FrameRows];
}

export type FiveAndFiveState =
  | { readonly kind: 'before'; readonly bottom: boolean }
  | { readonly kind: 'made' }
  | { readonly kind: 'empty' };

const ROW = 5;

/** a + b by five and five: both 6 to 9. */
export function layoutFiveAndFive(a: number, b: number): FiveAndFiveLayout {
  const ok = (n: number) => Number.isInteger(n) && n >= 6 && n <= 9;
  if (!ok(a) || !ok(b)) throw new RangeError(`cannot lay out ${a} + ${b} as five and five`);
  return { a, b, left: a + b - 10, frames: [tenFrameRows(a), tenFrameRows(b)] };
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const { cell: CELL, frameX: LEFT_X, placeX: RIGHT_X, top: TOP, radius } = MAKE_TEN_GEOMETRY;
const PAD = LEFT_X;

/** Where things are drawn, in the picture's own units (the make-ten picture's). Exported for tests. */
export const FIVE_AND_FIVE_GEOMETRY = { cell: CELL, frames: [LEFT_X, RIGHT_X] as const, top: TOP, radius } as const;

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** `arrangement` (PROTOTYPE, phone upright): `stacked` (or `rows`) stands a's frame above b's, each the full width. Default `wide`. */
export function renderFiveAndFive(doc: Document, layout: FiveAndFiveLayout, state: FiveAndFiveState, arrangement: Arrangement = 'wide'): SVGSVGElement {
  const stacked = arrangement !== 'wide';
  const width = stacked ? LEFT_X + ROW * CELL + PAD : RIGHT_X + ROW * CELL + PAD;
  const height = stacked ? TOP + 4 * CELL + STACK_GAP + PAD : TOP + 2 * CELL + PAD;
  const svg = el(doc, 'svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'five-and-five' });
  svg.setAttribute('aria-hidden', 'true');
  layout.frames.forEach((rows, i) => {
    const x0 = stacked ? LEFT_X : FIVE_AND_FIVE_GEOMETRY.frames[i]!;
    const y0 = stacked ? TOP + i * (2 * CELL + STACK_GAP) : TOP;
    const centre = (r: number, c: number) => ({ cx: x0 + c * CELL + CELL / 2, cy: y0 + r * CELL + CELL / 2 });
    const g = el(doc, 'g', { 'data-frame': i === 0 ? 'a' : 'b' });
    g.appendChild(board(doc, x0, y0, ROW * CELL, 2 * CELL));
    for (let r = 0; r < 2; r++) for (let c = 0; c < ROW; c++) g.appendChild(well(doc, x0 + c * CELL, y0 + r * CELL, CELL));
    if (state.kind !== 'empty') {
      rows.forEach((row, r) =>
        row.forEach((cell: Cell, c) => {
          if (cell !== 'one') return;
          const { cx, cy } = centre(r, c);
          const ten = state.kind === 'made' && r === 0;
          counter(doc, g, ten ? 'ten' : 'one', cx, cy, radius, ten ? TENS_COLOUR : ONES_COLOUR);
          // "Look at the bottom rows": each counter there ringed in the ones colour, as Flash frame outlines boxes.
          if (state.kind === 'before' && state.bottom && r === 1) g.appendChild(el(doc, 'circle', { 'data-outline': '', cx, cy, r: CELL * 0.45, fill: 'none', stroke: ONES_COLOUR, 'stroke-width': 8 }));
        }),
      );
    }
    svg.appendChild(g);
  });
  return svg;
}
