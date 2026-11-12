/**
 * PROTOTYPE, throwaway. Three candidate drawings of Match maker's comparing picture, to set beside the
 * current one (src/pictures/compare.ts, "Now"). The rule being tried: each number is one unbroken shape,
 * and what separates the two numbers is always clearly stronger than anything that marks five or ten
 * inside a number.
 *
 * - A: one board per number. Five is marked inside it (a small extra gap and a light dashed divider), ten
 *   more strongly (a wider gap and a firm divider), never by a break in the outline. The gap between the
 *   two strips is at least twice the widest gap inside a strip.
 * - B: A, with one dashed line at five (and at ten, heavier, and fifteen in a strip of 20) running straight
 *   down through both strips and the gap between them, in place of A's dividers.
 * - C: A, drawn the same; the panel's two tap halves become visible lanes (styles in main.ts).
 * - D: C, but in a strip of 20 the mark at ten is B's heavier dashed through-line (butt-ended, so its dashes
 *   stay apart), running down through both strips, both lanes and the white band (main.ts stretches it to
 *   the lanes' edges). Fives stay C's dividers. On strips of 5 and 10, D is C.
 * - D2: D with that line solid.
 *
 * Boxes stay column over column; counters keep their colours and size (radius 0.36 of a box, as now);
 * nothing depends on which number is larger.
 */
import type { CompareLayout } from '../../src/pictures';
import { FRAME_LINE, ONES_COLOUR, TENS_COLOUR } from '../../src/pictures';
import { board, counter, well } from '../../src/pictures/render';
import { MATCH_LINE, RING_COLOUR } from '../../src/pictures/compare';

export type Variant = 'A' | 'B' | 'C' | 'D' | 'D2';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const PAD_X = 6;
/** Room above and below for B's through-lines, which run a little past the boards; the same for A and C. */
const PAD_Y = 18;
/** Extra space at five, added to the 16 between two wells (8 + 8 inset). */
export const FIVE_EXTRA = 14;
/** Extra space at ten, in a strip of 20. */
export const TEN_EXTRA = 34;
/** Board edge to board edge between the two strips, per strip length. */
export const STRIP_GAP: Readonly<Record<number, number>> = { 5: 44, 10: 64, 20: 104 };
const RADIUS = CELL * 0.36;

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function boxX(i: number): number {
  const five = Math.floor(i / 5);
  const tens = Math.floor(five / 2);
  return PAD_X + i * CELL + (five - tens) * FIVE_EXTRA + tens * TEN_EXTRA;
}

/** The middle of the space before box `i` (a multiple of five). */
function markX(i: number): number {
  return (boxX(i - 1) + CELL + boxX(i)) / 2;
}

export function geometry(boxes: number) {
  const gap = STRIP_GAP[boxes]!;
  return { width: boxX(boxes - 1) + CELL + PAD_X, height: 2 * PAD_Y + 2 * CELL + gap, rowStep: CELL + gap, gap };
}

export function renderVariant(doc: Document, variant: Variant, layout: CompareLayout, matched: boolean): SVGSVGElement {
  const n = layout.boxes;
  const g = geometry(n);
  const svg = el(doc, 'svg', { viewBox: `0 0 ${g.width} ${g.height}`, role: 'img', class: `frames compare proto-${variant}` });
  svg.setAttribute('aria-hidden', 'true');
  const rows = [
    { name: 'top' as const, y: PAD_Y, strip: layout.top },
    { name: 'bottom' as const, y: PAD_Y + g.rowStep, strip: layout.bottom },
  ];
  const stripW = boxX(n - 1) + CELL - PAD_X;
  const marks = [5, 10, 15].filter((m) => m < n);
  /** A strip of 20 is drawn at about half the scale, so its marks are drawn heavier to stay visible. */
  const k = n === 20 ? 1.6 : 1;
  /** D and D2: in a strip of 20 the ten is a line through everything, not a divider in each strip. */
  const tenThrough = (variant === 'D' || variant === 'D2') && n === 20;

  const boards = el(doc, 'g', { 'data-boxes': '' });
  for (const { y } of rows) {
    boards.appendChild(board(doc, PAD_X, y, stripW, CELL));
    for (let i = 0; i < n; i++) boards.appendChild(well(doc, boxX(i), y, CELL));
    if (variant !== 'B') {
      for (const m of marks.filter((m) => !(tenThrough && m === 10))) {
        const ten = m === 10;
        boards.appendChild(
          el(doc, 'line', {
            x1: markX(m), x2: markX(m), y1: y + 14, y2: y + CELL - 14,
            stroke: ten ? FRAME_LINE : '#7d89a8', 'stroke-width': (ten ? 6 : 4) * k,
            'stroke-dasharray': ten ? 'none' : '9 8', 'stroke-linecap': 'round',
          }),
        );
      }
    }
  }

  const through = el(doc, 'g', { 'data-through': '' });
  if (variant === 'B') {
    const y1 = rows[0]!.y - 12;
    const y2 = rows[1]!.y + CELL + 12;
    for (const m of marks) {
      const ten = m === 10;
      through.appendChild(
        el(doc, 'line', {
          x1: markX(m), x2: markX(m), y1, y2,
          stroke: ten ? FRAME_LINE : '#6f7c9e', 'stroke-width': (ten ? 7 : 4.5) * k,
          'stroke-dasharray': ten ? '16 9' : '10 9', 'stroke-linecap': 'round',
        }),
      );
    }
  }
  if (tenThrough) {
    through.appendChild(
      el(doc, 'line', {
        'data-ten': '', x1: markX(10), x2: markX(10), y1: rows[0]!.y - 12, y2: rows[1]!.y + CELL + 12,
        stroke: FRAME_LINE, 'stroke-width': 7 * k,
        'stroke-dasharray': variant === 'D2' ? 'none' : '16 9', 'stroke-linecap': 'butt',
      }),
    );
  }

  const centre = (i: number, y: number) => ({ x: boxX(i) + CELL / 2, y: y + CELL / 2 });
  const lines = el(doc, 'g', { 'data-lines': '' });
  const rings = el(doc, 'g', { 'data-rings': '' });
  if (matched) {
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
  const counters = rows.map(({ name, y, strip }) => {
    const grp = el(doc, 'g', { 'data-row': name });
    strip.cells.forEach((cell, i) => {
      if (cell === 'empty') return;
      const p = centre(i, y);
      counter(doc, grp, cell, p.x, p.y, RADIUS, cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);
    });
    return grp;
  });
  svg.append(boards, through, lines, ...counters, rings);
  return svg;
}
