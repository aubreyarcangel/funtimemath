/**
 * A total split into two parts: the part that moves out, and the rest. Pure
 * layout plus a thin SVG renderer. Bond builder uses it; Make-ten mover can
 * move part of a number the same way.
 *
 * Each part sits in its own place, in rows of five, fives first, with as many
 * rows as the frame it came from. Both parts are ones (the ones colour); they
 * are told apart only by where they sit. The rest can sit under a plain,
 * neutral cover. The cover belongs to the pictures, not to any theme.
 */
import { capacity } from './layout';
import { FRAME_LINE, ONES_COLOUR } from './render';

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
  readonly visible: Group;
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
  return { kind, total, part, rest: total - part, visible: group(part, rows), covered: group(total - part, rows) };
}

export interface SplitRenderOptions {
  /** Both parts (and the cover) show or hide together. */
  readonly counters: 'shown' | 'hidden';
  readonly cover: 'on' | 'off';
  /** Draw the part moving out, as one group, over this long. Omit when it is already in place. */
  readonly moveMs?: number;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const GAP = 80;
const PAD = 8;

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export function renderSplit(doc: Document, layout: SplitLayout, options: SplitRenderOptions): SVGSVGElement {
  const rows = layout.visible.length;
  const trayW = ROW * CELL;
  const trayH = rows * CELL;
  const width = 2 * trayW + GAP + 2 * PAD;
  const height = trayH + 2 * PAD;
  const svg = el(doc, 'svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'split' });
  svg.setAttribute('aria-hidden', 'true');
  const visibility = options.counters === 'shown' ? 'visible' : 'hidden';
  const place = (name: 'visible' | 'covered', cells: Group, x0: number) => {
    svg.appendChild(
      el(doc, 'rect', { 'data-tray': name, x: x0, y: PAD, width: trayW, height: trayH, fill: 'none', stroke: FRAME_LINE, 'stroke-width': 4, 'stroke-dasharray': '14 12', rx: 18 }),
    );
    const g = el(doc, 'g', { 'data-group': name, visibility });
    cells.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell === 'one') g.appendChild(el(doc, 'circle', { 'data-cell': 'one', cx: x0 + c * CELL + CELL / 2, cy: PAD + r * CELL + CELL / 2, r: CELL * 0.38, fill: ONES_COLOUR }));
      }),
    );
    return g;
  };
  const left = PAD;
  const right = PAD + trayW + GAP;
  const moved = place('visible', layout.visible, left);
  if (options.moveMs !== undefined) {
    moved.setAttribute('class', 'moving');
    moved.setAttribute('style', `animation-duration: ${options.moveMs}ms`);
  }
  svg.appendChild(moved);
  svg.appendChild(place('covered', layout.covered, right));
  if (options.cover === 'on') {
    svg.appendChild(el(doc, 'rect', { 'data-cover': '', x: right - 6, y: PAD - 6, width: trayW + 12, height: trayH + 12, rx: 22, fill: COVER_COLOUR, visibility }));
  }
  return svg;
}
