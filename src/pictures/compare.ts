/**
 * The comparing picture (Match maker): two numbers, each as one strip of
 * boxes, one strip over the other, box over box, so every counter has its
 * partner straight beneath it and the extras stand out at the end of the
 * longer strip (rules R48, R51). The owner chose the strip on 2026-11-12, for
 * the question and the help alike: on a two-by-five ten frame a matching line
 * ran through the frame's second row and a column read as one chain.
 *
 * A strip is the skill's frame laid in one row: 5 boxes within 5 (the five
 * frame, which already is one row), 10 within 10 and 20 within 20. The rule
 * the owner accepted on 2026-11-12: each number is one unbroken shape, and
 * what separates the two numbers is always clearly stronger than anything
 * that marks five or ten inside a number (with fives as separate boards, ten
 * over ten read as a grid of four frames). So each number is one board round
 * all its boxes (render.ts's board and wells), never broken. Five is marked
 * inside it, a little extra space after the fifth box (and the fifteenth)
 * and a light dashed divider that stays clear of the outline, so a child
 * still reads five and five (R40, R44). In a strip of 20, ten has more extra
 * space and one heavier dashed line in the frame's ink, with flat dash ends,
 * that runs straight down through both strips and the gap between them and
 * ends just outside their outlines; the marks of a strip of 20 are drawn
 * heavier because it is drawn at about half the scale. The gap between the
 * strips is at least twice the widest gap inside a strip (tested). The line
 * at ten and the dividers are the same whatever the numbers. Empty boxes
 * stay in view.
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
/** Left and right of the boards. */
const PAD_X = 6;
/** Above and below the boards; a strip of 20 has more, room for its line at ten, which runs a little past them. */
const PAD_Y: Readonly<Record<number, number>> = { 5: 6, 10: 6, 20: 18 };
/** Extra space at five, beyond the 16 between two neighbouring wells. */
const FIVE_EXTRA = 14;
/** Extra space at ten, in a strip of 20: more than at five, so the tens read as tens. */
const TEN_EXTRA = 34;
/**
 * Board edge to board edge between the top strip and the bottom strip, for each strip length: what the
 * matching lines cross. It is at least twice the widest gap inside a strip (tested), so what separates
 * the two numbers is always clearly stronger than what marks five or ten inside one.
 */
const STRIP_GAP: Readonly<Record<number, number>> = { 5: 40, 10: 64, 20: 104 };
/** The joining lines: a quiet slate. */
export const MATCH_LINE = '#5b6a8c';
/** The ring round an extra: the frame's ink, never the ones colour's "how many more" outline. */
export const RING_COLOUR = FRAME_LINE;
const RADIUS = CELL * 0.36;
/** The divider at five: a light dashed line inside the board. */
export const FIVE_MARK = '#7d89a8';
/** The divider at five: its width, dash and gap, and how far it stays from the board's top and bottom edges. */
const FIVE_STYLE = { width: 4, dash: 9, gap: 8, inset: 14 } as const;
/**
 * The line at ten: its width, its dash and gap (the dash is stretched a little so the line starts and ends
 * on a whole dash), and how far it runs past the boards' outlines, from the outline's centre line: 12, that
 * is 8 beyond the outline's ink (the board's stroke is 8).
 */
const TEN_STYLE = { width: 7, dash: 16, gap: 9, overhang: 12 } as const;
/** A strip of 20 is drawn at about half the scale of a strip of 10, so its marks are drawn this much heavier to stay as visible. */
const HEAVIER_AT_20 = 1.6;

/** How many boxes a strip has for each skill's frame. */
const BOXES: Readonly<Record<PictureKind, number>> = { 'five-frame': 5, 'ten-frame': 10, 'two-ten-frames': 20 };

/** The left edge of box `i` of a strip. */
function boxX(i: number): number {
  const five = Math.floor(i / 5);
  const tens = Math.floor(five / 2);
  return PAD_X + i * CELL + (five - tens) * FIVE_EXTRA + tens * TEN_EXTRA;
}

function geometry(kind: PictureKind) {
  const n = BOXES[kind];
  const gap = STRIP_GAP[n]!;
  const padY = PAD_Y[n]!;
  return {
    width: boxX(n - 1) + CELL + PAD_X,
    height: 2 * padY + 2 * CELL + gap,
    /** The top strip's board's top edge. */
    padY,
    /** From a box in the top strip to the one straight beneath it. */
    rowStep: CELL + gap,
    /** Board edge to board edge between the two strips. */
    gap,
  };
}

/** The picture's size for each skill's frame, and the step from a box to the one beneath it. */
export const COMPARE_GEOMETRY: Readonly<Record<PictureKind, ReturnType<typeof geometry>>> = {
  'five-frame': geometry('five-frame'),
  'ten-frame': geometry('ten-frame'),
  'two-ten-frames': geometry('two-ten-frames'),
};

/** The middle of the space before box `i` (a multiple of five). */
function markX(i: number): number {
  return (boxX(i - 1) + CELL + boxX(i)) / 2;
}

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
    { name: 'top' as const, y: g.padY, strip: layout.top },
    { name: 'bottom' as const, y: g.padY + g.rowStep, strip: layout.bottom },
  ];
  const heavier = layout.boxes === 20 ? HEAVIER_AT_20 : 1;
  const groups = rows.map(({ name, y }) => {
    const boxes = el(doc, 'g', { 'data-boxes': name });
    boxes.appendChild(board(doc, PAD_X, y, g.width - 2 * PAD_X, CELL));
    for (let i = 0; i < layout.boxes; i++) boxes.appendChild(well(doc, boxX(i), y, CELL));
    for (const m of [5, 15].filter((m) => m < layout.boxes)) {
      boxes.appendChild(
        el(doc, 'line', {
          'data-mark': 'five', x1: markX(m), x2: markX(m), y1: y + FIVE_STYLE.inset, y2: y + CELL - FIVE_STYLE.inset,
          stroke: FIVE_MARK, 'stroke-width': FIVE_STYLE.width * heavier, 'stroke-dasharray': `${FIVE_STYLE.dash} ${FIVE_STYLE.gap}`, 'stroke-linecap': 'round',
        }),
      );
    }
    return boxes;
  });
  // Ten, in a strip of 20 only: one line through both strips and the gap between them, ending just outside
  // the outlines. Flat dash ends, so its dashes stay apart at this scale.
  const through = el(doc, 'g', { 'data-through': '' });
  if (layout.boxes === 20) {
    const y1 = rows[0]!.y - TEN_STYLE.overhang;
    const y2 = rows[1]!.y + CELL + TEN_STYLE.overhang;
    // A whole number of dashes, one fewer gaps between them: the dash nearest 16 that fills the line exactly.
    const dashes = Math.round((y2 - y1 + TEN_STYLE.gap) / (TEN_STYLE.dash + TEN_STYLE.gap));
    const tenDash = (y2 - y1 - (dashes - 1) * TEN_STYLE.gap) / dashes;
    through.appendChild(
      el(doc, 'line', {
        'data-mark': 'ten', x1: markX(10), x2: markX(10), y1, y2,
        stroke: FRAME_LINE, 'stroke-width': TEN_STYLE.width * heavier, 'stroke-dasharray': `${tenDash} ${TEN_STYLE.gap}`, 'stroke-linecap': 'butt',
      }),
    );
  }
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
  svg.append(...groups, through, lines, ...counters, rings);
  return svg;
}
