/**
 * One card drawn as an SVG: its form (counters on ten frames, a number bond, an equation or a numeral) and,
 * once shown, the same number as counters on ten frames beneath it. Every card on the table is drawn in the
 * same box, so the cards are the same size and their counters are the same size and in the same place.
 *
 * The frames, counters, bond and written steps are the shared pictures (src/pictures). Where a bond's or an
 * equation's second part starts, its counters carry a white centre dot (the prototypes' shared mark, ../shared/parts).
 */
import { BOND_BLANK, bondNum, drawBond, drawStep, layoutBond, layoutFrame, renderFrames, stepWidth, type MathItem } from '../../pictures';
import { markSecondPart } from '../shared/parts';
import { valueOf, type Card, type Range, type Totals } from './model';

const NS = 'http://www.w3.org/2000/svg';
/** The card's width, in its own units. */
export const CARD_W = 500;
const PAD = 22;
/** Height of the form alone (no counters beneath any card on the table). */
const PLAIN_H = 330;
/** With counters beneath: the form's band, then the frames' band (shorter within 20, where the frames stand two high). */
const formBand = (range: Range) => (range === 20 ? 160 : 190);
/** renderFrames' own units: a cell is 100, the pad 6, the gap between stacked frames 40. */
const R_CELL = 100;
const R_PAD = 6;
const R_GAP = 40;
const R_W = 5 * R_CELL + 2 * R_PAD;
const INK = '#23345c';

/** Frames per card: one ten frame within 10, two (one above the other) within 20. */
const framesFor = (range: Range) => (range === 20 ? 2 : 1);
const framesUnitsH = (frames: number) => frames * 2 * R_CELL + (frames - 1) * R_GAP + 2 * R_PAD;
/** How wide the counters beneath a form are drawn. */
const modelW = (range: Range) => (range === 20 ? 330 : 440);
const modelH = (range: Range) => (modelW(range) * framesUnitsH(framesFor(range))) / R_W;

/** The card's height for a table where counters show beneath some card (`withModel`) or none. */
export function cardHeight(range: Range, withModel: boolean): number {
  return withModel ? formBand(range) + modelH(range) + PAD * 2 : PLAIN_H;
}

export interface CardView {
  readonly card: Card;
  readonly range: Range;
  readonly totals: Totals;
  /** The card's number is shown as counters beneath its form. */
  readonly shown: boolean;
  /** Any blank (a bond's total, an equation's total) is written in. */
  readonly written: boolean;
  /** Some card on the table shows counters: draw in the taller box. */
  readonly tall: boolean;
}

function el<T extends keyof SVGElementTagNameMap>(doc: Document, tag: T, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[T] {
  const node = doc.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** Counters on the card's frames, fitted to a box; a second part's counters carry a white centre dot. */
function frames(doc: Document, parent: SVGElement, count: number, secondFrom: number | null, range: Range, box: { x: number; y: number; w: number; h: number }): void {
  const n = framesFor(range);
  const layout = layoutFrame(n === 2 ? 'two-ten-frames' : 'ten-frame', count);
  const pic = renderFrames(doc, layout, { counters: 'shown', arrangement: 'stacked' });
  const uh = framesUnitsH(n);
  const k = Math.min(box.w / R_W, box.h / uh);
  const w = R_W * k;
  const h = uh * k;
  pic.setAttribute('x', String(box.x + (box.w - w) / 2));
  pic.setAttribute('y', String(box.y + (box.h - h) / 2));
  pic.setAttribute('width', String(w));
  pic.setAttribute('height', String(h));
  if (secondFrom !== null) markSecondPart(pic, secondFrom, count);
  parent.append(pic);
}

/** The form, fitted to a band of the card. */
function form(doc: Document, parent: SVGElement, v: CardView, band: { y: number; h: number }): void {
  const { card } = v;
  const written = v.totals === 'shown' || v.written;
  const w = CARD_W - 2 * PAD;
  if (card.form === 'frame') {
    frames(doc, parent, card.n, null, v.range, { x: PAD, y: band.y, w, h: band.h });
    return;
  }
  if (card.form === 'numeral') {
    const size = Math.min(band.h * 0.82, 260);
    const t = el(doc, 'text', { x: CARD_W / 2, y: band.y + band.h / 2 + size * 0.36, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 900, fill: INK, class: 'numeral' });
    t.textContent = String(card.n);
    parent.append(t);
    return;
  }
  const total = valueOf(card);
  if (card.form === 'bond') {
    const geo = layoutBond('none');
    const k = Math.min(w / geo.width, band.h / geo.height);
    const x = (CARD_W - geo.width * k) / 2;
    const y = band.y + (band.h - geo.height * k) / 2;
    drawBond(doc, parent, { total: written ? bondNum(total) : BOND_BLANK, parts: [bondNum(card.parts[0]), bondNum(card.parts[1])], labels: 'none' }, x, y, k);
    return;
  }
  if (card.form !== 'equation') return;
  const [a, b] = card.parts;
  const t: MathItem = written ? total : 'box';
  const items: MathItem[] = card.order === 'total-last' ? [a, '+', b, '=', t] : [t, '=', a, '+', b];
  const font = Math.min(w / stepWidth(items), band.h * 0.7, 120);
  const width = stepWidth(items) * font;
  drawStep(doc, parent, items, (CARD_W - width) / 2, band.y + band.h / 2 + font * 0.36, font);
}

export function renderCard(doc: Document, v: CardView): SVGSVGElement {
  const height = cardHeight(v.range, v.tall);
  const svg = el(doc, 'svg', { viewBox: `0 0 ${CARD_W} ${height}`, class: 'card-svg', 'aria-hidden': 'true' });
  if (!v.tall) {
    form(doc, svg, v, { y: PAD, h: height - 2 * PAD });
    return svg;
  }
  // Taller box: the form in its band, the counters beneath. A frame card draws its counters in the counters
  // band, so they stand in line with, and at the size of, the counters beneath the other cards.
  const modelBox = { x: PAD, y: PAD + formBand(v.range), w: CARD_W - 2 * PAD, h: modelH(v.range) };
  if (v.card.form === 'frame') {
    frames(doc, svg, v.card.n, null, v.range, modelBox);
    return svg;
  }
  form(doc, svg, v, { y: PAD, h: formBand(v.range) - 14 });
  if (v.shown) {
    const first = v.card.form === 'bond' || v.card.form === 'equation' ? v.card.parts[0] : null;
    frames(doc, svg, valueOf(v.card), first, v.range, modelBox);
  }
  return svg;
}
