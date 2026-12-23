/**
 * Draws a shape being cut (cuts.ts): a fruit bar, a cake or a pizza, the child's cuts over it, and what helps after a
 * miss. Flat stickers with ink outlines. The toppings are short strokes, never circles, so nothing on it looks like a
 * counter; its colours are its own and stay clear of the tens and ones colours (tested).
 */
import { CUT_BOX, cutLine, cutParts, guideDots, wholeFrame, type Cut, type CutBoard, type CutPart } from './cuts';
import { el } from './render';

const INK = '#2b2340';
const FOOD = {
  bar: { base: '#f7a35c', bits: ['#c8323e', '#fff1d6', '#8a4a1f'] },
  square: { base: '#ffc2d8', bits: ['#ffffff', '#d9336f', '#fff06a'] },
  circle: { base: '#ffd873', bits: ['#d8402f', '#fff6dc', '#a8431f'] },
} as const;
/** After a miss: the biggest parts and the smallest, told apart by lightness as well as hue. */
export const CUT_BIGGER = '#4fb86a';
export const CUT_SMALLER = '#d3edff';
const GUIDE = '#2f5fc8';

export interface CutPicture {
  readonly board: CutBoard;
  readonly cuts: readonly Cut[];
  /** The lines can be moved: each has its dashed line and its handle. Otherwise the parts stand cut, spread apart. */
  readonly cutting: boolean;
  /** The dots that show where equal parts end. */
  readonly guides?: boolean;
  /** The next cut runs across: which way the dots go before any cut is made. */
  readonly across?: boolean;
  /** What to pick out: the biggest and smallest parts, or each part's number. */
  readonly mark?: 'sizes' | 'count' | null;
}

/** Where the toppings lie, as shares of the shape, each with its slant. Even all over, so no part looks emptier. */
const TOPPINGS = Array.from({ length: 28 }, (_, i) => [((i * 0.618 + 0.07) % 1) * 0.92 + 0.04, ((i + 0.5) / 28) * 0.9 + 0.05, (i * 67) % 180] as const);

function toppings(b: CutBoard): { x: number; y: number; slant: number; fill: string }[] {
  const f = wholeFrame(b);
  return TOPPINGS.map(([sx, sy, slant], i) => ({ x: f.x + sx * f.w, y: f.y + sy * f.h, slant, fill: FOOD[b.whole].bits[i % 3]! })).filter(
    (t) => b.whole !== 'circle' || Math.hypot(t.x - (f.x + f.w / 2), t.y - (f.y + f.h / 2)) < f.w / 2 - 12,
  );
}

function drawPart(doc: Document, b: CutBoard, p: CutPart, fill: string | null, gap: number): SVGGElement {
  const g = el(doc, 'g', { 'data-part': '', transform: `translate(${(p.away[0] * gap).toFixed(1)} ${(p.away[1] * gap).toFixed(1)})` });
  g.append(el(doc, 'path', { d: p.outline, fill: fill ?? FOOD[b.whole].base, stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round' }));
  if (!fill) {
    // Only toppings that lie wholly on one part, so none hangs over a cut.
    for (const t of toppings(b).filter((x) => [-9, 0, 9].every((d) => p.holds(x.x + d * Math.cos((x.slant * Math.PI) / 180), x.y + d * Math.sin((x.slant * Math.PI) / 180))))) {
      g.append(el(doc, 'path', { d: 'M-5 0H5', transform: `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${t.slant})`, stroke: t.fill, 'stroke-width': 4, 'stroke-linecap': 'round' }));
    }
  }
  return g;
}

/** The parts' fills after an unequal try: every biggest part and every smallest one. */
function sizeFills(parts: readonly CutPart[]): (string | null)[] {
  const shares = parts.map((p) => p.share);
  const [most, least] = [Math.max(...shares), Math.min(...shares)];
  return shares.map((s) => (s > most * 0.97 ? CUT_BIGGER : s < least * 1.03 ? CUT_SMALLER : null));
}

/** What the drawing holds, for a picture drawn again in place as a line moves. */
export function drawCuts(doc: Document, p: CutPicture): SVGElement[] {
  const parts = cutParts(p.board, p.cuts);
  const fills = p.mark === 'sizes' ? sizeFills(parts) : parts.map(() => null);
  const gap = p.cutting ? 0 : p.board.whole === 'circle' ? 8 : 9;
  const out: SVGElement[] = parts.map((x, i) => drawPart(doc, p.board, x, fills[i]!, gap));
  if (p.mark === 'count') {
    parts.forEach((x, i) => {
      const n = el(doc, 'text', { x: x.middle[0].toFixed(1), y: x.middle[1].toFixed(1), class: 'cut-count', 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: INK, stroke: '#ffffff', 'stroke-width': 8, 'paint-order': 'stroke' });
      n.textContent = String(i + 1);
      out.push(n);
    });
  }
  if (!p.cutting) return out;
  // A circle's middle, where every cut starts or passes.
  if (p.board.whole === 'circle') out.push(el(doc, 'circle', { cx: CUT_BOX.width / 2, cy: CUT_BOX.height / 2, r: 5, fill: INK }));
  for (const c of p.cuts) {
    const [[x1, y1], [x2, y2]] = cutLine(p.board, c);
    const at = { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1) };
    const g = el(doc, 'g', { 'data-cut': c.on });
    g.append(
      el(doc, 'line', { ...at, stroke: '#ffffff', 'stroke-width': 9 }),
      el(doc, 'line', { ...at, stroke: INK, 'stroke-width': 4, 'stroke-dasharray': '9 6' }),
      // The handle is a square stood on its corner, not a disc.
      el(doc, 'rect', { x: -9, y: -9, width: 18, height: 18, rx: 4, transform: `translate(${at.x1} ${at.y1}) rotate(45)`, fill: '#ffffff', stroke: INK, 'stroke-width': 4 }),
    );
    out.push(g);
  }
  if (p.guides) for (const [x, y] of guideDots(p.board, p.cuts, p.across)) out.push(el(doc, 'circle', { 'data-guide': '', cx: x.toFixed(1), cy: y.toFixed(1), r: 7, fill: GUIDE, stroke: '#ffffff', 'stroke-width': 3 }));
  return out;
}

export function renderCuts(doc: Document, p: CutPicture): SVGSVGElement {
  const svg = el(doc, 'svg', { viewBox: `0 0 ${CUT_BOX.width} ${CUT_BOX.height}`, class: 'cuts', 'aria-hidden': 'true' });
  svg.append(...drawCuts(doc, p));
  return svg;
}

/** A name key's little picture: a strip in that many equal parts, one of them filled in. The same for every question. */
export function renderNamePicture(doc: Document, parts: number): SVGSVGElement {
  const svg = el(doc, 'svg', { viewBox: '0 0 76 26', class: 'cut-name', 'aria-hidden': 'true' });
  for (let i = 0; i < parts; i++) svg.append(el(doc, 'rect', { x: 2 + (72 / parts) * i, y: 2, width: 72 / parts, height: 22, fill: i === 0 ? FOOD.bar.base : '#ffffff', stroke: INK, 'stroke-width': 3 }));
  return svg;
}
