/**
 * The comparing picture (Match maker): two numbers, each as one strip of
 * boxes, one strip over the other, box over box, so every counter has its
 * partner straight beneath it and the extras stand out at the end of the
 * longer strip (rules R48, R51). The owner chose the strip on 2026-11-12, for
 * the question and the help alike: on a two-by-five ten frame a matching line
 * ran through the frame's second row and a column read as one chain.
 *
 * A strip is the skill's frame laid in one row: 5 boxes within 5 (the five
 * frame, which already is one row), 10 within 10 and 20 within 20. Each five
 * is its own board, the boxes in render.ts's wells, with a gap after every
 * five and a wider gap after ten, so a child still reads five and five (R40,
 * R44; his grade 1 sheet marks five the same way). Empty boxes stay in view.
 * Counters fill left to right in the shared ones colour; where a strip holds
 * 20, a full first ten is in the tens colour on both strips, so 10 over 14
 * matches a ten to a ten (the shared frame layout draws exactly 10 in the
 * ones colour; this picture alone differs, and no other picture changes).
 *
 * As asked, the picture is the two strips and nothing else. As the help model
 * (after a wrong first try, with a shown answer and in the celebration) a line
 * drops from each counter to the one beneath it, crossing only the gap between
 * the strips, and a ring goes round each extra. Both are drawn into fixed
 * groups, empty when not matched, so the picture has one size and every
 * counter one place: nothing moves when the help appears, and the page holds
 * no line or ring before it does.
 */
import type { PictureKind } from './layout';
import { FRAME_LINE, ONES_COLOUR, TENS_COLOUR, board, counter, well } from './render';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const PAD = 6;
/** Between two fives of one strip. */
const FIVE_GAP = 30;
/** Between two tens of a strip of 20: wider, so the tens read as tens. */
const TEN_GAP = 80;
/** Between the top strip and the bottom strip: what the matching lines cross. */
const ROW_GAP = 40;
/** The joining lines: a quiet slate. */
export const MATCH_LINE = '#5b6a8c';
/** The ring round an extra: the frame's ink, never the ones colour's "how many more" outline. */
export const RING_COLOUR = FRAME_LINE;
const RADIUS = CELL * 0.36;

/** How many boxes a strip has for each skill's frame. */
const BOXES: Readonly<Record<PictureKind, number>> = { 'five-frame': 5, 'ten-frame': 10, 'two-ten-frames': 20 };

/** The left edge of box `i` of a strip. */
function boxX(i: number): number {
  const five = Math.floor(i / 5);
  const tens = Math.floor(five / 2);
  return PAD + i * CELL + (five - tens) * FIVE_GAP + tens * TEN_GAP;
}

function geometry(kind: PictureKind) {
  const n = BOXES[kind];
  return {
    width: boxX(n - 1) + CELL + PAD,
    height: 2 * PAD + 2 * CELL + ROW_GAP,
    /** From a box in the top strip to the one straight beneath it. */
    rowStep: CELL + ROW_GAP,
  };
}

/** The picture's size for each skill's frame, and the step from a box to the one beneath it. */
export const COMPARE_GEOMETRY: Readonly<Record<PictureKind, ReturnType<typeof geometry>>> = {
  'five-frame': geometry('five-frame'),
  'ten-frame': geometry('ten-frame'),
  'two-ten-frames': geometry('two-ten-frames'),
};

export type StripCell = 'one' | 'ten' | 'empty';

/** One number as a strip: its count and each box, left to right. */
export interface StripLayout {
  readonly count: number;
  readonly cells: readonly StripCell[];
}

export interface CompareLayout {
  /** The skill's frame, which decides the strip's length. */
  readonly kind: PictureKind;
  /** Boxes in each strip: 5, 10 or 20. */
  readonly boxes: number;
  readonly top: StripLayout;
  readonly bottom: StripLayout;
  /** How many counters are joined one to one: the smaller number. */
  readonly matched: number;
  /** The extras, in the strip that has more; none when the two are the same. */
  readonly extras: { readonly row: 'top' | 'bottom' | null; readonly count: number };
}

function strip(n: number, boxes: number): StripLayout {
  const tens = boxes === 20 && n >= 10;
  return { count: n, cells: Array.from({ length: boxes }, (_, i): StripCell => (i >= n ? 'empty' : tens && i < 10 ? 'ten' : 'one')) };
}

export function layoutCompare(kind: PictureKind, top: number, bottom: number): CompareLayout {
  const boxes = BOXES[kind];
  for (const n of [top, bottom]) {
    if (!Number.isInteger(n) || n < 1 || n > boxes) throw new RangeError(`cannot compare ${top} and ${bottom} on a strip of ${boxes}`);
  }
  const extra = Math.abs(top - bottom);
  return {
    kind,
    boxes,
    top: strip(top, boxes),
    bottom: strip(bottom, boxes),
    matched: Math.min(top, bottom),
    extras: { row: extra === 0 ? null : top > bottom ? 'top' : 'bottom', count: extra },
  };
}

export interface CompareOptions {
  /** Draw the matching: the lines one to one and a ring round each extra. */
  readonly matched: boolean;
}

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export function renderCompare(doc: Document, layout: CompareLayout, options: CompareOptions): SVGSVGElement {
  const g = COMPARE_GEOMETRY[layout.kind];
  const svg = el(doc, 'svg', { viewBox: `0 0 ${g.width} ${g.height}`, role: 'img', class: 'frames compare' });
  svg.setAttribute('aria-hidden', 'true');
  const rows = [
    { name: 'top' as const, y: PAD, strip: layout.top },
    { name: 'bottom' as const, y: PAD + g.rowStep, strip: layout.bottom },
  ];
  const groups = rows.map(({ name, y }) => {
    const boxes = el(doc, 'g', { 'data-boxes': name });
    for (let f = 0; f < layout.boxes; f += 5) boxes.appendChild(board(doc, boxX(f), y, 5 * CELL, CELL));
    for (let i = 0; i < layout.boxes; i++) boxes.appendChild(well(doc, boxX(i), y, CELL));
    return boxes;
  });
  const centre = (i: number, y: number) => ({ x: boxX(i) + CELL / 2, y: y + CELL / 2 });
  const lines = el(doc, 'g', { 'data-lines': '' });
  const rings = el(doc, 'g', { 'data-rings': '' });
  if (options.matched) {
    for (let i = 0; i < layout.matched; i++) {
      const a = centre(i, rows[0]!.y);
      const b = centre(i, rows[1]!.y);
      lines.appendChild(el(doc, 'line', { x1: a.x, y1: a.y + RADIUS, x2: b.x, y2: b.y - RADIUS, stroke: MATCH_LINE, 'stroke-width': 7, 'stroke-linecap': 'round' }));
    }
    const longer = rows.find((r) => r.name === layout.extras.row);
    if (longer) {
      for (let i = layout.matched; i < longer.strip.count; i++) {
        const p = centre(i, longer.y);
        rings.appendChild(el(doc, 'circle', { 'data-ring': '', cx: p.x, cy: p.y, r: CELL * 0.45, fill: 'none', stroke: RING_COLOUR, 'stroke-width': 8 }));
      }
    }
  }
  const counters = rows.map(({ name, y, strip: s }) => {
    const grp = el(doc, 'g', { 'data-row': name });
    s.cells.forEach((cell, i) => {
      if (cell === 'empty') return;
      const p = centre(i, y);
      counter(doc, grp, cell, p.x, p.y, RADIUS, cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);
    });
    return grp;
  });
  svg.append(...groups, lines, ...counters, rings);
  return svg;
}
