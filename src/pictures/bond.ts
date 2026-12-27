/**
 * The number bond, drawn the standard way (docs/teaching/rules.md R52 to R55):
 * the total in a circle on top, the two parts in smaller circles below it, each
 * part joined to the total by a line. One symbol everywhere (R54). While a child
 * is learning it, the circles can be labelled "total" and "part" (R55), and an
 * unknown is a question mark.
 *
 * It is a plain joined bond in the app's own ink and type, one at a time,
 * nothing else from any worksheet page (ADR 0005, ADR 0010).
 *
 * Also here: the written steps of a method (8 + 2 = 10, then 10 + 4 = 14) drawn
 * as SVG text, for a picture that shows its work inside itself (the subtracting
 * picture has room above its second frame). Pure geometry plus a thin renderer;
 * nothing moves.
 */
import { FRAME_LINE } from './render';

/** What one circle of a bond holds. */
export type BondCell =
  | { readonly kind: 'num'; readonly value: number }
  /** Asked for: a question mark. */
  | { readonly kind: 'unknown' }
  /** Nothing written (the number is only said, or not yet known). */
  | { readonly kind: 'blank' };

/**
 * Which circles of a bond are labelled (R55): none; the two parts only ("part", "part"), where an
 * equation beside the bond already labels its total; or the total and the parts ("total", "part", "part").
 */
export type BondLabels = 'none' | 'parts' | 'total-and-parts';

export interface Bond {
  readonly total: BondCell;
  readonly parts: readonly [BondCell, BondCell];
  readonly labels: BondLabels;
}

export const bondNum = (value: number): BondCell => ({ kind: 'num', value });
export const BOND_UNKNOWN: BondCell = { kind: 'unknown' };
export const BOND_BLANK: BondCell = { kind: 'blank' };

interface Circle {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
}
interface Segment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}
export interface BondLabel {
  readonly text: 'total' | 'part';
  readonly x: number;
  readonly y: number;
  readonly anchor: 'start' | 'middle';
}
export interface BondGeometry {
  readonly width: number;
  readonly height: number;
  readonly total: Circle;
  readonly parts: readonly [Circle, Circle];
  /** From the total's circle to each part's circle, edge to edge. */
  readonly lines: readonly [Segment, Segment];
  readonly labels: readonly BondLabel[];
  /** Type sizes, in the bond's units. */
  readonly totalFont: number;
  readonly partFont: number;
  readonly labelFont: number;
}

const TOTAL_R = 46;
const PART_R = 38;
const LABEL_FONT = 40;

/** Where everything of a bond sits, in its own units (0 to width, 0 to height). */
export function layoutBond(labels: Bond['labels']): BondGeometry {
  const total: Circle = { cx: 150, cy: 8 + TOTAL_R, r: TOTAL_R };
  const partY = total.cy + 100;
  const parts: [Circle, Circle] = [
    { cx: 70, cy: partY, r: PART_R },
    { cx: 230, cy: partY, r: PART_R },
  ];
  const edge = (from: Circle, to: Circle): Segment => {
    const dx = to.cx - from.cx;
    const dy = to.cy - from.cy;
    const d = Math.hypot(dx, dy);
    return { x1: from.cx + (dx / d) * from.r, y1: from.cy + (dy / d) * from.r, x2: to.cx - (dx / d) * to.r, y2: to.cy - (dy / d) * to.r };
  };
  const partLabels: BondLabel[] = [
    { text: 'part', x: parts[0].cx, y: partY + PART_R + 8 + LABEL_FONT * 0.8, anchor: 'middle' },
    { text: 'part', x: parts[1].cx, y: partY + PART_R + 8 + LABEL_FONT * 0.8, anchor: 'middle' },
  ];
  const totalLabel: BondLabel = { text: 'total', x: total.cx + total.r + 10, y: total.cy + LABEL_FONT * 0.35, anchor: 'start' };
  const out: BondLabel[] = labels === 'total-and-parts' ? [totalLabel, ...partLabels] : labels === 'parts' ? partLabels : [];
  const height = labels !== 'none' ? partY + PART_R + 8 + LABEL_FONT + 6 : partY + PART_R + 8;
  // Labels at a size that reads well where the bond is drawn small (about 16 px or more at the iPad
  // sizes): the drawing widens on the right for "total" beside the top circle.
  const width = labels === 'total-and-parts' ? Math.ceil(totalLabel.x + 'total'.length * LABEL_FONT * 0.6 + 2) : 300;
  return {
    width,
    height,
    total,
    parts,
    lines: [edge(total, parts[0]), edge(total, parts[1])],
    labels: out,
    totalFont: 54,
    partFont: 46,
    labelFont: LABEL_FONT,
  };
}

const SVG_NS = 'http://www.w3.org/2000/svg';
/** The question mark's colour: the app's pop colour, as on a written unknown. */
export const UNKNOWN_COLOUR = '#e0457b';
const LABEL_COLOUR = '#4a5578';

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

const said = (c: BondCell) => (c.kind === 'num' ? String(c.value) : c.kind === 'unknown' ? 'what' : 'blank');

/** A short description for a screen reader. */
export function bondLabel(b: Bond): string {
  return `number bond: total ${said(b.total)}, parts ${said(b.parts[0])} and ${said(b.parts[1])}`;
}

/** Draws a bond into `parent` (an SVG element), its top-left at (x, y), scaled by `scale`. */
export function drawBond(doc: Document, parent: Element, b: Bond, x = 0, y = 0, scale = 1): SVGGElement {
  const geo = layoutBond(b.labels);
  const g = el(doc, 'g', { class: 'bond-shape', transform: `translate(${x} ${y}) scale(${scale})`, 'data-bond': '' });
  for (const [i, l] of geo.lines.entries()) g.appendChild(el(doc, 'line', { 'data-line': i, ...l, stroke: FRAME_LINE, 'stroke-width': 6, 'stroke-linecap': 'round' }));
  const circle = (c: Circle, cell: BondCell, size: number, role: string) => {
    // Three digits (100) are set smaller, so they stand inside the circle.
    const font = cell.kind === 'num' && cell.value > 99 ? size * 0.74 : size;
    g.appendChild(el(doc, 'circle', { 'data-circle': role, cx: c.cx, cy: c.cy, r: c.r, fill: '#ffffff', stroke: FRAME_LINE, 'stroke-width': 6 }));
    if (cell.kind === 'blank') return;
    const t = el(doc, 'text', {
      'data-value': role,
      x: c.cx,
      y: c.cy + font * 0.36,
      'text-anchor': 'middle',
      'font-size': font,
      'font-weight': 900,
      fill: cell.kind === 'unknown' ? UNKNOWN_COLOUR : FRAME_LINE,
    });
    t.textContent = cell.kind === 'num' ? String(cell.value) : '?';
    g.appendChild(t);
  };
  circle(geo.total, b.total, geo.totalFont, 'total');
  circle(geo.parts[0], b.parts[0], geo.partFont, 'part-0');
  circle(geo.parts[1], b.parts[1], geo.partFont, 'part-1');
  for (const l of geo.labels) {
    const t = el(doc, 'text', { 'data-label': l.text, x: l.x, y: l.y, 'text-anchor': l.anchor, 'font-size': geo.labelFont, 'font-weight': 700, fill: LABEL_COLOUR });
    t.textContent = l.text;
    g.appendChild(t);
  }
  parent.appendChild(g);
  return g;
}

/** A bond on its own, as an SVG sized by the stylesheet (its width; the height follows). */
export function renderBond(doc: Document, b: Bond): SVGSVGElement {
  const geo = layoutBond(b.labels);
  const svg = el(doc, 'svg', { class: 'bond', viewBox: `0 0 ${geo.width} ${geo.height}`, role: 'img', 'aria-label': bondLabel(b) });
  drawBond(doc, svg, b);
  return svg;
}

/** One written step, as items: numbers, signs, and a box for the number asked. */
export type MathItem = number | '+' | '−' | '=' | 'box';

/** A bond and the written steps beside it: the work of a method, shown with its picture. */
export interface PictureWork {
  readonly bond: Bond;
  readonly steps: readonly (readonly MathItem[])[];
}

/** How wide a written step is, in units of its font size (digits about 0.6, signs and gaps more). */
export function stepWidth(items: readonly MathItem[]): number {
  return items.reduce<number>((w, it) => w + (typeof it === 'number' ? String(it).length * 0.6 : it === 'box' ? 0.8 : 0.7) + 0.25, -0.25);
}

/** Draws one written step, its left end at x and its baseline at y. Returns how wide it was drawn. */
export function drawStep(doc: Document, parent: Element, items: readonly MathItem[], x: number, y: number, font: number): number {
  let at = x;
  const g = el(doc, 'g', { 'data-step': '' });
  for (const it of items) {
    if (it === 'box') {
      const s = font * 0.8;
      g.appendChild(el(doc, 'rect', { 'data-box': '', x: at, y: y - font * 0.72, width: s, height: s, rx: s * 0.18, fill: '#ffffff', stroke: FRAME_LINE, 'stroke-width': font * 0.08 }));
      at += s;
    } else {
      const text = typeof it === 'number' ? String(it) : it;
      const w = (typeof it === 'number' ? text.length * 0.6 : 0.7) * font;
      const t = el(doc, 'text', { x: at + w / 2, y, 'text-anchor': 'middle', 'font-size': font, 'font-weight': 900, fill: typeof it === 'number' ? FRAME_LINE : UNKNOWN_COLOUR });
      t.textContent = text;
      g.appendChild(t);
      at += w;
    }
    at += font * 0.25;
  }
  parent.appendChild(g);
  return at - font * 0.25 - x;
}
