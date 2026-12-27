/**
 * Draws a bridge being built (bridge.ts): two banks, the water, the planks and the ways already found. Flat stickers
 * with ink outlines. A plank carries its number and no counters; the colours are the picture's own and stay clear of the
 * tens and ones colours (tested).
 */
import { BRIDGE_BOX, bridgePlaces, lengthOf, unitOf, type BridgeBoard, type Planks } from './bridge';
import { el } from './render';

const INK = '#2b2340';
const WOOD = ['#f7b267', '#ffd9a0'] as const;
const LAND = '#a9d86e';
const WATER = '#bfe6ff';
const LOOK = '#ffd23f';
const { width: W, height: H, bank: BANK, top: TOP, plank: THICK } = BRIDGE_BOX;

export interface BridgePicture {
  readonly board: BridgeBoard;
  readonly planks: Planks;
  /** The planks lie over the gap at their own length, over marks one unit apart. Otherwise only their numbers show. */
  readonly laid: boolean;
  /** Ways already found, written over the picture. */
  readonly ways: readonly Planks[];
  /** Pick out what a miss left: the open gap, the planks past its end, or the way used before. */
  readonly mark?: boolean;
}

const f = (v: number) => String(Math.round(v * 10) / 10);

function text(doc: Document, x: number, y: number, size: number, words: string, cls: string): SVGElement {
  const t = el(doc, 'text', { x: f(x), y: f(y), class: cls, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: INK });
  t.textContent = words;
  return t;
}

function plank(doc: Document, i: number, value: number, x: number, y: number, width: number): SVGElement {
  // A plank that runs off the picture keeps its number in the part that is seen.
  const seen = Math.min(width, W - x);
  const g = el(doc, 'g', { 'data-plank': i, class: 'br-plank' });
  g.append(el(doc, 'rect', { x: f(x), y, width: f(width), height: THICK, rx: 4, fill: WOOD[i % 2]!, stroke: INK, 'stroke-width': 3 }));
  g.append(text(doc, x + seen / 2, y + THICK / 2 + 1, width > 14 ? 20 : 12, String(value), 'br-number'));
  return g;
}

export function drawBridge(doc: Document, p: BridgePicture): SVGElement[] {
  const { board, planks } = p;
  const unit = unitOf(board);
  const far = BANK + board.gap * unit;
  const land = (x: number, width: number, side: string) => el(doc, 'rect', { 'data-bank': side, x: f(x), y: TOP, width: f(width), height: H, fill: LAND, stroke: INK, 'stroke-width': 3 });
  const out: SVGElement[] = [
    el(doc, 'rect', { x: 0, y: H - 36, width: W, height: 36, fill: WATER }),
    land(-6, BANK + 6, 'near'),
    land(far, W - far + 6, 'far'),
    // How long the gap is, from bank to bank.
    el(doc, 'path', { d: `M${BANK + 6} ${H - 18}H${f(far - 6)}M${BANK + 12} ${H - 24}l-6 6l6 6M${f(far - 12)} ${H - 24}l6 6l-6 6`, fill: 'none', stroke: INK, 'stroke-width': 2.5, 'stroke-linecap': 'round' }),
    el(doc, 'rect', { x: f((BANK + far) / 2 - 18), y: H - 32, width: 36, height: 28, rx: 9, fill: '#ffffff', stroke: INK, 'stroke-width': 2.5 }),
    text(doc, (BANK + far) / 2, H - 17, 20, String(board.gap), 'br-number'),
  ];
  if (p.laid) {
    const marks = Array.from({ length: board.gap - 1 }, (_, i) => `M${f(BANK + (i + 1) * unit)} ${TOP + 3}v9`).join('');
    out.push(el(doc, 'path', { 'data-marks': '', d: marks, stroke: INK, 'stroke-width': 1.5, fill: 'none' }));
    out.push(...bridgePlaces(board, planks).map((q, i) => plank(doc, i, q.value, q.x, TOP - THICK, q.width)));
    const end = BANK + lengthOf(planks) * unit;
    if (p.mark && end !== far) {
      const [x, to] = end < far ? [end, far] : [far, Math.min(end, W - 3)];
      out.push(el(doc, 'rect', { 'data-mark': end < far ? 'short' : 'long', x: f(x), y: TOP - THICK - 5, width: f(to - x), height: THICK + 10, rx: 5, fill: LOOK, 'fill-opacity': end < far ? 0.9 : 0.35, stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '6 5' }));
    }
  } else {
    // Only the numbers, all one size: whether they fit is worked out, not seen.
    const size = 46;
    const x = (W - board.most * (size + 10) + 10) / 2 + 20;
    for (let i = 0; i < board.most; i++) {
      const at = x + i * (size + 10);
      if (planks[i] === undefined) out.push(el(doc, 'rect', { x: f(at), y: TOP - THICK - 26, width: size, height: THICK, rx: 4, fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '5 5', opacity: 0.5 }));
      else out.push(plank(doc, i, planks[i]!, at, TOP - THICK - 26, size));
    }
  }
  p.ways.forEach((way, i) => {
    const used = Boolean(p.mark) && lengthOf(planks) === board.gap;
    const x = p.ways.length === 1 ? W / 2 : W / 4 + (i * W) / 2;
    const g = el(doc, 'g', { 'data-way': way.join('+') });
    g.append(el(doc, 'rect', { x: f(x - 80), y: 4, width: 160, height: 32, rx: 12, fill: used ? LOOK : '#ffffff', stroke: INK, 'stroke-width': 2.5 }));
    g.append(text(doc, x, 21, 20, `${way.join(' + ')} = ${board.gap}`, 'br-number'));
    out.push(g);
  });
  return out;
}

export function renderBridge(doc: Document, p: BridgePicture): SVGSVGElement {
  const svg = el(doc, 'svg', { viewBox: `0 0 ${W} ${H}`, class: 'bridge', 'aria-hidden': 'true' });
  svg.append(...drawBridge(doc, p));
  return svg;
}
