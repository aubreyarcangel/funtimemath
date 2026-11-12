/**
 * The comparing picture (Match maker): two numbers, one above the other, each
 * on its own frames, box over box, so the counters line up one to one and the
 * extras stand out at the end of the longer row (rules R48, R51).
 *
 * Each number is laid out exactly as layout.ts lays out any frame (top row
 * first, left to right; a full ten in the tens colour only beside more ones),
 * and drawn with render.ts's board, wells and counters, so the frames look the
 * same as in every game.
 *
 * As asked, the picture is the two numbers and nothing else. As the help model
 * (after a wrong first try, with a shown answer and in the celebration) a line
 * joins each counter to the one beneath it and a ring goes round each extra.
 * Both are always drawn into the same, fixed groups, empty when not matched, so
 * the picture has one size and every counter one place: nothing moves when the
 * help appears, and the page holds no line or ring before it does.
 */
import { capacity, layoutFrame, type FrameLayout, type PictureKind } from './layout';
import { FRAME_LINE, ONES_COLOUR, TENS_COLOUR, board, counter, well } from './render';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const PAD = 6;
/** Between two frames of one number, as render.ts puts them. */
const FRAME_GAP = 40;
/** Between the top number's frames and the bottom number's. */
const ROW_GAP = 40;
/** The joining lines: a quiet slate, under the counters. */
export const MATCH_LINE = '#5b6a8c';
/** The ring round an extra: the frame's ink, never the ones colour's "how many more" outline. */
export const RING_COLOUR = FRAME_LINE;

const ROWS: Readonly<Record<PictureKind, { frames: number; rows: number }>> = {
  'five-frame': { frames: 1, rows: 1 },
  'ten-frame': { frames: 1, rows: 2 },
  'two-ten-frames': { frames: 2, rows: 2 },
};

function geometry(kind: PictureKind) {
  const { frames, rows } = ROWS[kind];
  const frameH = rows * CELL;
  return {
    width: 2 * PAD + frames * 5 * CELL + (frames - 1) * FRAME_GAP,
    height: 2 * PAD + 2 * frameH + ROW_GAP,
    /** From a counter in the top number to the one straight beneath it. */
    rowStep: frameH + ROW_GAP,
  };
}

/** The picture's size for each frame kind, and the step from a counter to the one beneath it. */
export const COMPARE_GEOMETRY: Readonly<Record<PictureKind, ReturnType<typeof geometry>>> = {
  'five-frame': geometry('five-frame'),
  'ten-frame': geometry('ten-frame'),
  'two-ten-frames': geometry('two-ten-frames'),
};

export interface CompareLayout {
  readonly kind: PictureKind;
  readonly top: FrameLayout;
  readonly bottom: FrameLayout;
  /** How many counters are joined one to one: the smaller number. */
  readonly matched: number;
  /** The extras, in the row that has more; none when the two are the same. */
  readonly extras: { readonly row: 'top' | 'bottom' | null; readonly count: number };
}

/**
 * Where each number has two frames, a full first frame is a ten on both rows,
 * so 10 over 14 matches a ten to a ten in one colour. The shared layout draws
 * exactly 10 in the ones colour (a ten is in the tens colour only beside more
 * ones); this copy changes only the comparing picture, never other games'.
 */
function tenAlike(layout: FrameLayout): FrameLayout {
  if (layout.kind !== 'two-ten-frames' || layout.count < 10) return layout;
  const [first, ...rest] = layout.frames;
  return { ...layout, frames: [first!.map((row) => row.map((c) => (c === 'one' ? 'ten' : c))), ...rest] };
}

export function layoutCompare(kind: PictureKind, top: number, bottom: number): CompareLayout {
  for (const n of [top, bottom]) {
    if (!Number.isInteger(n) || n < 1 || n > capacity(kind)) throw new RangeError(`cannot compare ${top} and ${bottom} on a ${kind}`);
  }
  const extra = Math.abs(top - bottom);
  return {
    kind,
    top: tenAlike(layoutFrame(kind, top)),
    bottom: tenAlike(layoutFrame(kind, bottom)),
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

/** Counter centres of one number, in counting order (frame, then row, then box). */
function centres(layout: FrameLayout, y0: number): { x: number; y: number; cell: 'one' | 'ten' }[] {
  const out: { x: number; y: number; cell: 'one' | 'ten' }[] = [];
  layout.frames.forEach((frame, f) =>
    frame.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (cell !== 'one' && cell !== 'ten') return;
        out.push({ x: PAD + f * (5 * CELL + FRAME_GAP) + c * CELL + CELL / 2, y: y0 + r * CELL + CELL / 2, cell });
      }),
    ),
  );
  return out;
}

export function renderCompare(doc: Document, layout: CompareLayout, options: CompareOptions): SVGSVGElement {
  const g = COMPARE_GEOMETRY[layout.kind];
  const { frames, rows } = ROWS[layout.kind];
  const svg = el(doc, 'svg', { viewBox: `0 0 ${g.width} ${g.height}`, role: 'img', class: 'frames compare' });
  svg.setAttribute('aria-hidden', 'true');
  const boxes = el(doc, 'g', { 'data-boxes': '' });
  const tops = [PAD, PAD + g.rowStep];
  for (const y of tops) {
    for (let f = 0; f < frames; f++) {
      const x0 = PAD + f * (5 * CELL + FRAME_GAP);
      boxes.appendChild(board(doc, x0, y, 5 * CELL, rows * CELL));
      for (let r = 0; r < rows; r++) for (let c = 0; c < 5; c++) boxes.appendChild(well(doc, x0 + c * CELL, y + r * CELL, CELL));
    }
  }
  const top = centres(layout.top, tops[0]!);
  const bottom = centres(layout.bottom, tops[1]!);
  const lines = el(doc, 'g', { 'data-lines': '' });
  const rings = el(doc, 'g', { 'data-rings': '' });
  if (options.matched) {
    for (let i = 0; i < layout.matched; i++) {
      lines.appendChild(el(doc, 'line', { x1: top[i]!.x, y1: top[i]!.y, x2: bottom[i]!.x, y2: bottom[i]!.y, stroke: MATCH_LINE, 'stroke-width': 7, 'stroke-linecap': 'round' }));
    }
    const longer = layout.extras.row === 'top' ? top : layout.extras.row === 'bottom' ? bottom : [];
    for (const p of longer.slice(layout.matched)) {
      rings.appendChild(el(doc, 'circle', { 'data-ring': '', cx: p.x, cy: p.y, r: CELL * 0.45, fill: 'none', stroke: RING_COLOUR, 'stroke-width': 8 }));
    }
  }
  const row = (name: 'top' | 'bottom', list: typeof top) => {
    const grp = el(doc, 'g', { 'data-row': name });
    for (const p of list) counter(doc, grp, p.cell, p.x, p.y, CELL * 0.36, p.cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);
    return grp;
  };
  svg.append(boxes, lines, row('top', top), row('bottom', bottom), rings);
  return svg;
}
