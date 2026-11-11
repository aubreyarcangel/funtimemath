/**
 * A total split into two parts: the part that moves out, and the rest. Pure
 * layout plus a thin SVG renderer. Bond builder uses it; Make-ten mover can
 * move part of a number the same way.
 *
 * Before the split the whole sits in the skill's frame. On the split the part
 * (the first counters, so it keeps its shape) leaves the frame as one group for
 * its own place beside it, and the rest stays in the frame. Each sits in rows
 * of five, fives first, at the same size throughout. Both parts are ones (the
 * ones colour); they are told apart only by where they sit. The rest can sit
 * under a plain, neutral cover, which belongs to the pictures, not to any theme.
 */
import { capacity } from './layout';
import { FRAME_FILL, FRAME_LINE, ONES_COLOUR } from './render';

export type SplitFrame = 'five-frame' | 'ten-frame';
export type SplitCell = 'one' | 'empty';
type Group = readonly (readonly SplitCell[])[];

export interface SplitLayout {
  readonly kind: SplitFrame;
  readonly total: number;
  /** The part that moves out (the given part). */
  readonly part: number;
  /** total − part: what stays, under the cover while it is asked. */
  readonly rest: number;
  /** All of the total, in the frame, before it is split. */
  readonly whole: Group;
  /** The part that moves out. */
  readonly visible: Group;
  /** The rest. */
  readonly covered: Group;
}

/** A plain cover, clear of the tens, ones and profile colours. */
export const COVER_COLOUR = '#b8b2a7';

const ROW = 5;
const ROWS: Readonly<Record<SplitFrame, number>> = { 'five-frame': 1, 'ten-frame': 2 };

function group(count: number, rows: number): SplitCell[][] {
  return Array.from({ length: rows }, (_, r) => Array.from({ length: ROW }, (_, c): SplitCell => (r * ROW + c < count ? 'one' : 'empty')));
}

export function layoutSplit(kind: SplitFrame, total: number, part: number): SplitLayout {
  if (!Number.isInteger(total) || !Number.isInteger(part) || part < 0 || part > total || total > capacity(kind)) {
    throw new RangeError(`cannot split ${total} into ${part} and the rest on a ${kind}`);
  }
  const rows = ROWS[kind];
  return { kind, total, part, rest: total - part, whole: group(total, rows), visible: group(part, rows), covered: group(total - part, rows) };
}

/** What the split picture shows. Only these states can be drawn. */
export type SplitState =
  /** All the counters in the frame. `tap`: the picture is what the child taps to split it (drawn the same). */
  | { readonly kind: 'whole'; readonly tap: boolean }
  /** The frame with nothing in it; the part's place not shown yet. */
  | { readonly kind: 'empty' }
  /** Split, the rest under the cover (nothing of it drawn). `moveMs`: the part is moving out of the frame. */
  | { readonly kind: 'covered'; readonly moveMs: number | null }
  /** Split, nothing covered: the model. */
  | { readonly kind: 'uncovered' }
  /** Split, with no counters shown and the cover hidden: before and after a flash. */
  | { readonly kind: 'hidden' };

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const GAP = 60;
const PAD = 8;

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export function renderSplit(doc: Document, layout: SplitLayout, state: SplitState): SVGSVGElement {
  const rows = layout.whole.length;
  const placeW = ROW * CELL;
  const placeH = rows * CELL;
  const trayX = PAD;
  const frameX = PAD + placeW + GAP;
  const svg = el(doc, 'svg', { viewBox: `0 0 ${2 * placeW + GAP + 2 * PAD} ${placeH + 2 * PAD}`, role: 'img', class: 'split' });
  svg.setAttribute('aria-hidden', 'true');
  const shown = state.kind !== 'empty' && state.kind !== 'hidden';
  const visibility = shown ? 'visible' : 'hidden';
  const split = state.kind !== 'whole' && state.kind !== 'empty';
  /** A group of counters at x0. Only drawn counters are emitted, so an undrawn group says nothing about its count. */
  const counters = (name: string, cells: Group, x0: number, draw: boolean) => {
    const g = el(doc, 'g', { 'data-group': name, visibility });
    if (!draw) return g;
    cells.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell === 'one') g.appendChild(el(doc, 'circle', { 'data-cell': 'one', cx: x0 + c * CELL + CELL / 2, cy: PAD + r * CELL + CELL / 2, r: CELL * 0.38, fill: ONES_COLOUR }));
      }),
    );
    return g;
  };

  // The part's own place, shown once the whole is split.
  svg.appendChild(
    el(doc, 'rect', { 'data-tray': 'part', x: trayX, y: PAD, width: placeW, height: placeH, fill: 'none', stroke: FRAME_LINE, 'stroke-width': 4, 'stroke-dasharray': '14 12', rx: 18, visibility: split ? 'visible' : 'hidden' }),
  );
  // The skill's frame, where the whole sits and the rest stays.
  const frame = el(doc, 'g', { 'data-frame': '' });
  frame.appendChild(el(doc, 'rect', { x: frameX, y: PAD, width: placeW, height: placeH, fill: FRAME_FILL, stroke: FRAME_LINE, 'stroke-width': 8, rx: 6 }));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < ROW; c++) {
      frame.appendChild(el(doc, 'rect', { 'data-box': '', x: frameX + c * CELL, y: PAD + r * CELL, width: CELL, height: CELL, fill: 'none', stroke: FRAME_LINE, 'stroke-width': 4 }));
    }
  }
  svg.appendChild(frame);

  if (!split) {
    svg.appendChild(counters('whole', layout.whole, frameX, shown));
    return svg;
  }
  const covered = state.kind === 'covered' || state.kind === 'hidden';
  svg.appendChild(counters('rest', layout.covered, frameX, shown && !covered));
  if (covered) {
    svg.appendChild(el(doc, 'rect', { 'data-cover': '', x: frameX - 6, y: PAD - 6, width: placeW + 12, height: placeH + 12, rx: 14, fill: COVER_COLOUR, visibility }));
  }
  // The part is drawn last, so it is seen leaving the frame in front of the cover.
  const part = counters('part', layout.visible, trayX, shown);
  if (state.kind === 'covered' && state.moveMs !== null) {
    part.setAttribute('class', 'moving');
    // Where the same counters sat in the frame; the stylesheet slides the group from there.
    part.setAttribute('style', `--split-from: ${frameX - trayX}px; animation-duration: ${state.moveMs}ms`);
  }
  svg.appendChild(part);
  return svg;
}
