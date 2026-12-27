/**
 * Two or three two-digit numbers added by tens and ones (grade 2; docs/teaching/make-ten-mover.md, "Tens, then ones"):
 * 47 + 25, one number to a row, its small tens on the left and its ones on a ten frame on the right. The tens are then
 * put together in one block, then the ones: 6 tens and 12, which is a new ten (a full frame, the tens colour) and 2.
 * A pure layout and a thin renderer. One size in every state of a question, set by how many numbers it adds.
 */
import type { Arrangement } from './arrangement';
import { ONES_COLOUR, TENS_COLOUR, board, counter, highlightBoard, well } from './render';

export interface PlacesLayout {
  /** Each number's tens (as how many tens) and ones, in the order written. */
  readonly rows: readonly { readonly tens: number; readonly ones: number }[];
  /** All the tens (as how many) and all the ones. */
  readonly tens: number;
  readonly ones: number;
}

export function layoutPlaces(numbers: readonly number[]): PlacesLayout {
  if (numbers.length < 2 || numbers.length > 3 || numbers.some((x) => !Number.isInteger(x) || x < 11 || x > 89 || x % 10 === 0)) {
    throw new RangeError(`cannot lay out ${numbers.join(', ')} by tens and ones`);
  }
  const rows = numbers.map((x) => ({ tens: Math.floor(x / 10), ones: x % 10 }));
  const tens = rows.reduce((t, r) => t + r.tens, 0);
  const ones = rows.reduce((t, r) => t + r.ones, 0);
  if (tens > (rows.length === 3 ? 8 : 9) || ones > 19) throw new RangeError(`${numbers.join(' + ')} is too many to draw`);
  return { rows, tens, ones };
}

export interface PlacesState {
  /** `none`: nothing drawn (a written question's model place). `rows`: as written. `tens`: the tens together. `all`: the ones too. */
  readonly together: 'none' | 'rows' | 'tens' | 'all';
  /** The place being asked, on a gold tile. */
  readonly asking: 'tens' | 'ones' | null;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const PAD = 14;
/** Between the tens and the ones, and between two rows. */
const PLACE_GAP = 60;
const ROW_GAP = 20;

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/**
 * Small tens stand in two lines of five, the fives on top. Stacked (a phone held upright) with three numbers, whose tens
 * come to 8 at most, in two of four, so the drawing is narrower and each is larger.
 */
export function placesGeometry(rows: number, arrangement: Arrangement = 'wide') {
  const wide = arrangement === 'wide';
  const perRow = !wide && rows === 3 ? 4 : 5;
  const ten = wide ? { w: 130, h: 52, gap: 12 } : rows === 3 ? { w: 120, h: 48, gap: 10 } : { w: 128, h: 51, gap: 10 };
  const cell = wide ? 60 : rows === 3 ? 56 : 60;
  const placeGap = wide ? PLACE_GAP : 36;
  const tensW = perRow * ten.w + (perRow - 1) * ten.gap;
  const tensH = 2 * ten.h + ten.gap;
  const frame = { w: 5 * cell, h: 2 * cell };
  const rowH = Math.max(tensH, frame.h);
  const height = rows * rowH + (rows - 1) * ROW_GAP + 2 * PAD;
  const width = tensW + placeGap + frame.w + 2 * PAD;
  return { width, height, perRow, ten, cell, tensW, tensH, frame, rowH, onesX: PAD + tensW + placeGap, rowY: (r: number) => PAD + r * (rowH + ROW_GAP) };
}

export function renderPlaces(doc: Document, layout: PlacesLayout, state: PlacesState, arrangement: Arrangement = 'wide'): SVGSVGElement {
  const n = layout.rows.length;
  const g = placesGeometry(n, arrangement);
  const svg = el(doc, 'svg', { viewBox: `0 0 ${g.width} ${g.height}`, role: 'img', class: 'places' });
  svg.setAttribute('aria-hidden', 'true');
  const frameY = (r: number) => g.rowY(r) + (g.rowH - g.frame.h) / 2;
  if (state.asking) {
    const [x, w] = state.asking === 'tens' ? [PAD, g.tensW] : [g.onesX, g.frame.w];
    svg.appendChild(highlightBoard(doc, x, PAD, w, g.height - 2 * PAD, 10, 4));
  }
  const group = el(doc, 'g', { 'data-counters': '' });
  const frame = (r: number) => {
    svg.appendChild(board(doc, g.onesX, frameY(r), g.frame.w, g.frame.h));
    for (let i = 0; i < 10; i++) svg.appendChild(well(doc, g.onesX + (i % 5) * g.cell, frameY(r) + Math.floor(i / 5) * g.cell, g.cell));
  };
  const ones = (r: number, count: number) => {
    const full = count === 10 && state.together === 'all';
    for (let i = 0; i < count; i++) {
      counter(doc, group, full ? 'ten' : 'one', g.onesX + (i % 5) * g.cell + g.cell / 2, frameY(r) + Math.floor(i / 5) * g.cell + g.cell / 2, g.cell * 0.36, full ? TENS_COLOUR : ONES_COLOUR);
    }
  };
  /** A small ten: a full ten frame, as every picture within 100 draws one. */
  const smallTen = (x: number, y: number) => {
    const c = g.ten.w / 5;
    const t = el(doc, 'g', { 'data-small-ten': '' });
    t.appendChild(board(doc, x, y, g.ten.w, g.ten.h));
    for (let i = 0; i < 10; i++) counter(doc, t, 'ten', x + (i % 5) * c + c / 2, y + Math.floor(i / 5) * c + c / 2, c * 0.36, TENS_COLOUR);
    group.appendChild(t);
  };
  const tens = (r: number, count: number) => {
    for (let i = 0; i < count; i++) smallTen(PAD + (i % g.perRow) * (g.ten.w + g.ten.gap), g.rowY(r) + Math.floor(i / g.perRow) * (g.ten.h + g.ten.gap));
  };
  for (let r = 0; r < n; r++) frame(r);
  if (state.together !== 'none') {
    if (state.together === 'rows') layout.rows.forEach((row, r) => tens(r, row.tens));
    else tens(0, layout.tens);
    if (state.together === 'all') {
      ones(0, Math.min(10, layout.ones));
      if (layout.ones > 10) ones(1, layout.ones - 10);
    } else layout.rows.forEach((row, r) => ones(r, row.ones));
  }
  svg.appendChild(group);
  return svg;
}
