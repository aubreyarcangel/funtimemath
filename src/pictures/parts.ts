/**
 * The frame with two parts (Many ways, docs/teaching/many-ways.md): counters on a five frame, a ten frame or
 * two ten frames, the first part and then the second straight after it, in the usual order, top row first.
 * Pure layout, exported geometry and a thin SVG renderer; plain numbers and flags in.
 *
 * Within 10 the second part's counters are the same round counter in a clearly lighter tint of the ones
 * colour, with a dark rim: the two fills differ mostly in lightness (at least 3:1, tested), which holds for
 * the common colour-vision differences too, and the tint keeps the ones colour's hue, far from the tens
 * colour and the highlight gold. A teen is a ten and some ones on two frames: no tint, the ten in the tens
 * colour and the ones in the ones colour, as everywhere. Empty boxes stay in view.
 *
 * The help model (after a wrong first try, and in the celebration) is a ring round each part, in the frame's
 * ink (never the ones colour's outline, which means "how many more make 10" elsewhere), and each part's
 * number beside its own ring, in the order a bond's parts and an equation are read: the first part's on the
 * left of the frame by the top row; the second part's on the right of the frame by a row of the part that
 * reaches the frame's right edge, or, for a part that stops short of it in one row (7 and 1, 5 and 3, a ten
 * and 2), in the empty box just after its last counter, so it never stands boxes away from its ring (each
 * number is as far from its ring's line as the others, and nearer its own ring than the other's: tested for
 * every split). Both are drawn into fixed groups, empty when the help is off, and the number columns are in
 * the picture from the start: nothing moves or changes size when the help appears.
 *
 * A ring follows its part's boxes, a little inside them, with round corners: round one counter it is a circle,
 * round a row a capsule. A part that wraps from the top row to the bottom row is still one closed ring: where
 * its two rows overlap it is one stepped shape; where they do not (4 and 2: the last box of the top row and the
 * first of the bottom row) a band joins them, running under the boxes between the rows, over the bottom
 * row's empty boxes, so it reads as one group and holds no other counter (tested). No part wraps from one
 * frame to the next: on two frames the parts are always the full first frame and the ones on the second.
 *
 * The board stands a little further out from its boxes than in the other pictures, so a ring along the frame's
 * edge keeps clear of the board's outline.
 */
import type { Arrangement } from './arrangement';
import { BOND_BLANK, bondNum, type Bond } from './bond';
import type { PictureKind } from './layout';
import { FRAME_LINE, ONES_COLOUR, TENS_COLOUR, board, counter, well } from './render';

/** The second part's tint: the ones colour made light (3.2:1 against it). */
export const PART_TINT = '#bdeae4';
/** The tint's rim: the ones counter's own dark rim, so the light counter holds on the light well. */
export const PART_TINT_RIM = '#08615a';
/** The ring round a part: the frame's ink. */
export const PARTS_RING = FRAME_LINE;

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const RADIUS = CELL * 0.36;
/** The tint's rim, as a share of the radius: a little heavier than the usual rim, to edge the light fill. */
const TINT_RIM_WIDTH = 0.12;
/** From the outer boxes to the board's edge. */
const BOARD_MARGIN = 8;
const BOARD_STROKE = 8;
/** Picture edge to board, above and below. */
const PAD = 6;
/** Board to board, between two frames. */
const GAP = 40;
/** A ring's line runs this far inside its part's boxes; two parts' rings are twice this apart. */
const RING_INSET = 6;
const RING_WIDTH = 6;
/** Round corners: outside corners hug the counter (a circle round one counter), inside corners are soft. */
const CONVEX_R = CELL / 2 - RING_INSET;
const CONCAVE_R = 14;
/** How far the band joining a wrapped part's two rows reaches down into the bottom row's empty boxes. */
const BAND = 16;
const NUMBER_FONT = 72;
/** From the board's edge to the nearer end of a number. */
const NUMBER_GAP = 14;
/** The columns beside the frame that hold the numbers: one digit, or the teen's 10 on the left. */
const SIDE_ONE = 66;
const SIDE_TEN = 110;
const ROW = 5;

const SHAPE: Readonly<Record<PictureKind, { frames: number; rows: number }>> = {
  'five-frame': { frames: 1, rows: 1 },
  'ten-frame': { frames: 1, rows: 2 },
  'two-ten-frames': { frames: 2, rows: 2 },
};

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** How a counter is filled: the ones colour, the second part's tint, or the tens colour. */
export type PartFill = 'ones' | 'tint' | 'tens';

export interface PartsBox {
  readonly frame: number;
  readonly row: number;
  readonly col: number;
  /** The box's top-left corner and its size. */
  readonly x: number;
  readonly y: number;
  readonly size: number;
}
export interface PartsCounter {
  readonly part: 0 | 1;
  readonly fill: PartFill;
  readonly frame: number;
  readonly row: number;
  readonly col: number;
  readonly cx: number;
  readonly cy: number;
}
export interface PartsRing {
  readonly part: 0 | 1;
  /** The ring's straight-cornered outline; drawn with round corners (`ringOutline`, `d`). */
  readonly points: readonly Point[];
  readonly d: string;
}
export interface PartsNumber {
  readonly part: 0 | 1;
  readonly text: string;
  readonly x: number;
  /** The baseline. */
  readonly y: number;
  readonly anchor: 'start' | 'end';
}

export interface PartsLayout {
  readonly kind: PictureKind;
  /** One frame is the same in either; two frames stand side by side (`wide`) or one above the other. */
  readonly arrangement: 'wide' | 'stacked';
  readonly parts: readonly [number, number];
  readonly total: number;
  /** A ten and some ones: no tint. */
  readonly teen: boolean;
  readonly width: number;
  readonly height: number;
  readonly boards: readonly Rect[];
  /** Every box, in the order counters fill them. */
  readonly boxes: readonly PartsBox[];
  /** Every counter, in fill order: the first part, then the second. */
  readonly counters: readonly PartsCounter[];
  readonly rings: readonly [PartsRing, PartsRing];
  readonly numbers: readonly [PartsNumber, PartsNumber];
}

function size(kind: PictureKind, arrangement: 'wide' | 'stacked') {
  const { frames, rows } = SHAPE[kind];
  const boardW = ROW * CELL + 2 * BOARD_MARGIN;
  const boardH = rows * CELL + 2 * BOARD_MARGIN;
  const left = kind === 'two-ten-frames' ? SIDE_TEN : SIDE_ONE;
  const stacked = arrangement === 'stacked' && frames > 1;
  const width = left + SIDE_ONE + (stacked ? boardW : frames * boardW + (frames - 1) * GAP);
  const height = 2 * PAD + (stacked ? frames * boardH + (frames - 1) * GAP : boardH);
  const boards: Rect[] = Array.from({ length: frames }, (_, f) => ({
    x: left + (stacked ? 0 : f * (boardW + GAP)),
    y: PAD + (stacked ? f * (boardH + GAP) : 0),
    width: boardW,
    height: boardH,
  }));
  return { width, height, boards };
}

const sized = (kind: PictureKind) => {
  const at = (a: 'wide' | 'stacked') => {
    const { width, height } = size(kind, a);
    return { width, height };
  };
  return { wide: at('wide'), stacked: at('stacked') };
};

/**
 * The picture's size for each frame kind and arrangement (its viewBox), and the sizes in it, in its units: a box
 * is `cell` square.
 */
export const PARTS_GEOMETRY = {
  'five-frame': sized('five-frame'),
  'ten-frame': sized('ten-frame'),
  'two-ten-frames': sized('two-ten-frames'),
  cell: CELL,
  counterRadius: RADIUS,
  tintRimWidth: TINT_RIM_WIDTH,
  ringWidth: RING_WIDTH,
  boardStroke: BOARD_STROKE,
  numberFont: NUMBER_FONT,
} as const;

/** Drops repeated points and points on a straight run. */
function tidy(points: Point[]): Point[] {
  const out = points.filter((p, i) => {
    const q = points[(i + points.length - 1) % points.length]!;
    return p.x !== q.x || p.y !== q.y;
  });
  return out.filter((p, i) => {
    const a = out[(i + out.length - 1) % out.length]!;
    const b = out[(i + 1) % out.length]!;
    return (p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x) !== 0;
  });
}

/**
 * The outline of the boxes from `p` to `q` (fill order, end excluded) of one frame, `RING_INSET` inside them, in
 * the frame's own units (its top-left box at 0, 0).
 */
function partOutline(p: number, q: number): Point[] {
  const C = CELL;
  const d = RING_INSET;
  const rect = (row: number, c0: number, c1: number): Point[] => [
    { x: c0 * C + d, y: row * C + d },
    { x: c1 * C - d, y: row * C + d },
    { x: c1 * C - d, y: (row + 1) * C - d },
    { x: c0 * C + d, y: (row + 1) * C - d },
  ];
  if (q <= ROW) return rect(0, p, q);
  if (p >= ROW) return rect(1, p - ROW, q - ROW);
  // From the top row into the bottom row: the top row from column u, the bottom row up to column w.
  const u = p;
  const w = q - ROW;
  // Where the two rows overlap, the shape steps down between them; where they do not, a band under the boxes
  // between the rows joins them, reaching into the bottom row's empty boxes (the part is the last on the frame).
  const join = u < w ? C - d : C + d + BAND;
  return tidy([
    { x: u * C + d, y: d },
    { x: ROW * C - d, y: d },
    { x: ROW * C - d, y: join },
    { x: w * C - d, y: join },
    { x: w * C - d, y: 2 * C - d },
    { x: d, y: 2 * C - d },
    { x: d, y: C + d },
    { x: u * C + d, y: C + d },
  ]);
}

/** Each corner of a ring: where its curve starts and ends, and the curve's two control points. */
function corners(points: readonly Point[]): { a: Point; c1: Point; c2: Point; b: Point }[] {
  const n = points.length;
  const area = points.reduce((s, p, i) => s + p.x * points[(i + 1) % n]!.y - points[(i + 1) % n]!.x * p.y, 0);
  const k = 0.5523; // a quarter circle as one cubic
  return points.map((v, i) => {
    const prev = points[(i + n - 1) % n]!;
    const next = points[(i + 1) % n]!;
    const lp = Math.hypot(prev.x - v.x, prev.y - v.y);
    const ln = Math.hypot(next.x - v.x, next.y - v.y);
    const turn = (v.x - prev.x) * (next.y - v.y) - (v.y - prev.y) * (next.x - v.x);
    const convex = Math.sign(turn) === Math.sign(area);
    const r = Math.min(convex ? CONVEX_R : CONCAVE_R, lp / 2, ln / 2);
    const a = { x: v.x + ((prev.x - v.x) / lp) * r, y: v.y + ((prev.y - v.y) / lp) * r };
    const b = { x: v.x + ((next.x - v.x) / ln) * r, y: v.y + ((next.y - v.y) / ln) * r };
    return { a, c1: { x: a.x + (v.x - a.x) * k, y: a.y + (v.y - a.y) * k }, c2: { x: b.x + (v.x - b.x) * k, y: b.y + (v.y - b.y) * k }, b };
  });
}

const fmt = (n: number) => String(Math.round(n * 100) / 100);
const pt = (p: Point) => `${fmt(p.x)} ${fmt(p.y)}`;

function ringPath(points: readonly Point[]): string {
  const cs = corners(points);
  return `M ${pt(cs[0]!.a)} ${cs.map((c, i) => `${i === 0 ? '' : `L ${pt(c.a)} `}C ${pt(c.c1)} ${pt(c.c2)} ${pt(c.b)}`).join(' ')} Z`;
}

/** A ring's outline as drawn, round corners and all, as a closed run of points (for measuring it). */
export function ringOutline(points: readonly Point[], steps = 12): Point[] {
  const out: Point[] = [];
  for (const { a, c1, c2, b } of corners(points)) {
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const m = 1 - t;
      out.push({
        x: m * m * m * a.x + 3 * m * m * t * c1.x + 3 * m * t * t * c2.x + t * t * t * b.x,
        y: m * m * m * a.y + 3 * m * m * t * c1.y + 3 * m * t * t * c2.y + t * t * t * b.y,
      });
    }
  }
  return out;
}

/**
 * Lays out `first` and `second` on the frame: on a five frame totals up to 5, on a ten frame up to 10 (each part at
 * least 1); on two ten frames a ten and some ones (`first` 10, `second` 1 to 9). `rows` is drawn as `stacked`.
 */
export function layoutParts(kind: PictureKind, first: number, second: number, arrangement: Arrangement = 'wide'): PartsLayout {
  const { frames, rows } = SHAPE[kind];
  const perFrame = rows * ROW;
  const teen = frames > 1;
  const whole = (n: number) => Number.isInteger(n) && n >= 1;
  const fits = teen ? first === perFrame && second < perFrame : first + second <= perFrame;
  if (!whole(first) || !whole(second) || !fits) throw new RangeError(`cannot lay out ${first} and ${second} as two parts on a ${kind}`);
  const arranged = arrangement === 'wide' || !teen ? 'wide' : 'stacked';
  const { width, height, boards } = size(kind, arranged);
  const total = first + second;
  const origin = (f: number) => ({ x: boards[f]!.x + BOARD_MARGIN, y: boards[f]!.y + BOARD_MARGIN });

  const boxes: PartsBox[] = [];
  for (let i = 0; i < frames * perFrame; i++) {
    const frame = Math.floor(i / perFrame);
    const row = Math.floor((i % perFrame) / ROW);
    const col = i % ROW;
    const o = origin(frame);
    boxes.push({ frame, row, col, x: o.x + col * CELL, y: o.y + row * CELL, size: CELL });
  }
  const counters: PartsCounter[] = boxes.slice(0, total).map((b, i) => {
    const part = i < first ? 0 : 1;
    const fill: PartFill = teen ? (part === 0 ? 'tens' : 'ones') : part === 0 ? 'ones' : 'tint';
    return { part, fill, frame: b.frame, row: b.row, col: b.col, cx: b.x + CELL / 2, cy: b.y + CELL / 2 };
  });

  const ring = (part: 0 | 1, from: number, to: number): PartsRing => {
    const frame = Math.floor(from / perFrame);
    const o = origin(frame);
    const points = partOutline(from - frame * perFrame, to - frame * perFrame).map((p) => ({ x: p.x + o.x, y: p.y + o.y }));
    return { part, points, d: ringPath(points) };
  };
  const rings: [PartsRing, PartsRing] = [ring(0, 0, first), ring(1, first, total)];

  const number = (part: 0 | 1, value: number): PartsNumber => {
    const mine = counters.filter((c) => c.part === part);
    const start = mine[0]!;
    const end = mine[mine.length - 1]!;
    const bd = boards[start.frame]!;
    const baseline = (cy: number) => cy + NUMBER_FONT * 0.36;
    // The first part starts at the frame's left edge: its number stands on the left, by the top row.
    if (part === 0) return { part, text: String(value), x: bd.x - NUMBER_GAP, y: baseline(start.cy), anchor: 'end' };
    // The second part's number stands on the right of the frame by a row of the part that reaches the frame's right
    // edge; a part that stops short of that edge, in one row, has it in the empty box just after its last counter.
    const edge = mine.find((c) => c.col === ROW - 1);
    if (edge) return { part, text: String(value), x: bd.x + bd.width + NUMBER_GAP, y: baseline(edge.cy), anchor: 'start' };
    const ringEnd = end.cx + CELL / 2 - RING_INSET;
    return { part, text: String(value), x: ringEnd + (RING_INSET + BOARD_MARGIN + NUMBER_GAP), y: baseline(end.cy), anchor: 'start' };
  };

  return {
    kind,
    arrangement: arranged,
    parts: [first, second],
    total,
    teen,
    width,
    height,
    boards,
    boxes,
    counters,
    rings,
    numbers: [number(0, first), number(1, second)],
  };
}

export interface PartsOptions {
  /** Draw the help model: a ring round each part and its number beside the frame. */
  readonly help: boolean;
}

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

const COLOUR: Readonly<Record<PartFill, string>> = { ones: ONES_COLOUR, tint: PART_TINT, tens: TENS_COLOUR };
const CELL_NAME: Readonly<Record<PartFill, string>> = { ones: 'one', tint: 'tint', tens: 'ten' };

export function renderParts(doc: Document, layout: PartsLayout, options: PartsOptions): SVGSVGElement {
  const svg = el(doc, 'svg', { viewBox: `0 0 ${layout.width} ${layout.height}`, role: 'img', class: 'frames parts' });
  svg.setAttribute('aria-hidden', 'true');
  const boxes = el(doc, 'g', { 'data-boxes': '' });
  for (const b of layout.boards) boxes.appendChild(board(doc, b.x, b.y, b.width, b.height));
  for (const b of layout.boxes) boxes.appendChild(well(doc, b.x, b.y, b.size));
  const group = el(doc, 'g', { 'data-counters': '' });
  for (const c of layout.counters) {
    counter(doc, group, CELL_NAME[c.fill], c.cx, c.cy, RADIUS, COLOUR[c.fill]);
    const circle = group.lastElementChild!.previousElementSibling!;
    circle.setAttribute('data-part', String(c.part));
    if (c.fill === 'tint') {
      circle.setAttribute('stroke', PART_TINT_RIM);
      circle.setAttribute('stroke-width', String(RADIUS * TINT_RIM_WIDTH));
    }
  }
  const rings = el(doc, 'g', { 'data-rings': '' });
  const numbers = el(doc, 'g', { 'data-numbers': '' });
  if (options.help) {
    for (const r of layout.rings) {
      rings.appendChild(el(doc, 'path', { 'data-ring': r.part, d: r.d, fill: 'none', stroke: PARTS_RING, 'stroke-width': RING_WIDTH, 'stroke-linejoin': 'round' }));
    }
    for (const n of layout.numbers) {
      const t = el(doc, 'text', { 'data-number': n.part, x: n.x, y: n.y, 'text-anchor': n.anchor, 'font-size': NUMBER_FONT, 'font-weight': 900, fill: FRAME_LINE });
      t.textContent = n.text;
      numbers.appendChild(t);
    }
  }
  svg.append(boxes, group, rings, numbers);
  return svg;
}

/**
 * A card's bond: the app's one bond (bond.ts), labelled "total", "part", "part" (R55), with the total or one
 * part left blank for the child to fill in, or none once it is complete. The numbers are as given, so a trap
 * card need not add up (a teen's digits read as its parts). Draw it with `renderBond`, which the stylesheet
 * sizes by its width.
 */
export function partsBond(total: number, first: number, second: number, blank: 'total' | 'first' | 'second' | 'none'): Bond {
  return {
    total: blank === 'total' ? BOND_BLANK : bondNum(total),
    parts: [blank === 'first' ? BOND_BLANK : bondNum(first), blank === 'second' ? BOND_BLANK : bondNum(second)],
    labels: 'total-and-parts',
  };
}
