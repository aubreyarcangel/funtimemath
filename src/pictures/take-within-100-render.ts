/**
 * A thin SVG renderer for subtracting a single digit across a ten within 100
 * (the layout is take-within-100.ts). It is 87 + 7's picture (make-ten-render.ts)
 * with the second number's place holding the taken counters instead: the row of
 * small tens along the top, the working frame under it on the left, the dashed
 * place on its right, the same size in every state and for every fact, so the
 * working frame is exactly the size of every other ten frame within 100.
 *
 * Before it moves, each group is highlighted (owner decision, 2026-11-12, issue
 * #48; rules R49, R131): square gold tiles under it where it stands (one under
 * the small ten that comes down), the group rising a little and staying raised.
 * Then each group moves as one (owner decision, for every group move in the game),
 * on the make-ten picture's one timing (the stylesheet's `.make-ten .moving`):
 * it lifts a little, travels and settles, every piece from its own offset
 * (`--dx`, `--dy`). The ten that comes down is one piece: a whole ten frame of
 * ones that starts at the size and place of the last small ten (`--s`, from
 * its top-left corner) and lands on the working frame. Moving pieces are drawn
 * last, in front of everything, so the last group comes out from under the cover.
 *
 * Under the cover nothing is drawn: no counter and nothing that says how many
 * (tested). A hidden picture (`empty`) is the working frame and the place
 * alone, the same markup for every fact. The picture uses no ids.
 */
import type { Arrangement } from './arrangement';
import type { Move } from './make-ten';
import { MAKE_TEN_GEOMETRY, makeTenPlan, type MakeTenPlan } from './make-ten-render';
import { FRAME_LINE, ONES_COLOUR, board, counter, highlightBoard, highlightTile, well } from './render';
import { COVER_COLOUR } from './split';
import type { TakeWithin100Layout, TakeWithin100Scene } from './take-within-100';
import type { FrameRows } from './tens-and-ones';
import { smallTensRow } from './tens-and-ones-render';

/** What the picture shows. Only these states can be drawn. */
export type TakeWithin100State =
  /** The whole: the small tens and the ones on the working frame, the place empty. */
  | { readonly kind: 'before' }
  /**
   * Group `group` (0 to 2) before it moves (rules R49, R131): where it stands, on gold tiles (the ten that comes
   * down: the small ten in the row, on one tile), in front of the cover, rising a little in the first fifth of
   * `ms` and staying raised. Nothing that stays covered is drawn or marked.
   */
  | { readonly kind: 'highlighted'; readonly group: number; readonly ms: number }
  /** Group `group` (0 to 2) on its way for `ms`, its tiles under it; the groups before it have landed. `ms: null` (reduced motion): it has landed too. */
  | { readonly kind: 'moving'; readonly group: number; readonly ms: number | null }
  /** As the child is asked: every group landed, the working frame covered. */
  | { readonly kind: 'covered' }
  /** The same with the cover lifted, where it was marked under the counters: the model. */
  | { readonly kind: 'uncovered' }
  /** The working frame and the place with nothing in them. */
  | { readonly kind: 'empty' };

const SVG_NS = 'http://www.w3.org/2000/svg';
const { cell: CELL, radius, lift } = MAKE_TEN_GEOMETRY;
const ROW = 5;
const ROWS = 2;
const FRAME_W = ROW * CELL;
const FRAME_H = ROWS * CELL;
const TOP = MAKE_TEN_GEOMETRY.top;
const Y = TOP + MAKE_TEN_GEOMETRY.strip;

/** Where things are drawn, in the picture's own units. Exported for tests. */
export const TAKE_WITHIN_100_GEOMETRY = {
  width: MAKE_TEN_GEOMETRY.placeX + FRAME_W + MAKE_TEN_GEOMETRY.frameX,
  height: Y + FRAME_H + TOP,
  /** The working frame, as 87 + 7's. */
  working: { x: MAKE_TEN_GEOMETRY.frameX, y: Y, width: FRAME_W, height: FRAME_H },
  /** The taken counters' place, where 87 + 7's second number stands. */
  place: { x: MAKE_TEN_GEOMETRY.placeX, y: Y, width: FRAME_W, height: FRAME_H },
  /** The top of the row of small tens. */
  row: TOP,
} as const;

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

type Region = 'working' | 'taken';
/** Where the pieces stand: 87 + 7's plan in the arrangement asked (make-ten-render.ts), its frame the working frame. */
type Plan = MakeTenPlan;
const origin = (p: Plan, region: Region) => (region === 'working' ? p.frame : p.place);
const centre = (p: Plan, region: Region, row: number, col: number) => ({ cx: origin(p, region).x + col * CELL + CELL / 2, cy: origin(p, region).y + row * CELL + CELL / 2 });
const key = (b: { row: number; col: number }) => b.row * ROW + b.col;

/** One region's counters, fives first, all ones (small tens are drawn apart), leaving out the boxes in `skip`. */
function counters(doc: Document, p: Plan, region: Region, rows: FrameRows, skip: ReadonlySet<number> = new Set()): SVGGElement {
  const g = el(doc, 'g', { 'data-group': region });
  rows.forEach((row, r) =>
    row.forEach((c, col) => {
      if ((c !== 'one' && c !== 'ten') || skip.has(r * ROW + col)) return;
      const { cx, cy } = centre(p, region, r, col);
      counter(doc, g, 'one', cx, cy, radius, ONES_COLOUR);
    }),
  );
  return g;
}

/** The cover over the whole working frame, a little larger than its board; `revealed`, its see-through mark once lifted. */
function cover(doc: Document, p: Plan, revealed: boolean): SVGGElement {
  const g = revealed ? el(doc, 'g', { 'data-revealed': 'working', opacity: 0.5 }) : el(doc, 'g', { 'data-cover': 'working' });
  const OUT = 6;
  g.appendChild(el(doc, 'rect', { x: p.frame.x - OUT, y: p.frame.y - OUT, width: FRAME_W + 2 * OUT, height: FRAME_H + 2 * OUT, rx: 26, fill: COVER_COLOUR }));
  return g;
}

/** The working frame's board and wells, and the dashed place: the same in every state. */
function frames(doc: Document, p: Plan, svg: SVGSVGElement): void {
  const frame = el(doc, 'g', { 'data-frame': '' });
  frame.appendChild(board(doc, p.frame.x, p.frame.y, FRAME_W, FRAME_H));
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < ROW; c++) frame.appendChild(well(doc, p.frame.x + c * CELL, p.frame.y + r * CELL, CELL));
  svg.appendChild(frame);
  svg.appendChild(el(doc, 'rect', { 'data-place': '', x: p.place.x, y: p.place.y, width: FRAME_W, height: FRAME_H, fill: 'none', stroke: FRAME_LINE, 'stroke-width': 4, 'stroke-dasharray': '14 12', rx: 22 }));
}

/**
 * A scene: the small tens, the revealed mark (cover lifted), the working frame's counters unless covered, the
 * taken counters (less `away`, still on their way), then the cover. `withoutWorking`: the ten is still coming down.
 */
function scene(doc: Document, p: Plan, svg: SVGSVGElement, s: TakeWithin100Scene, opts: { revealed?: boolean; away?: readonly Move[]; withoutWorking?: boolean; covered?: boolean } = {}): void {
  const tens = el(doc, 'g', { 'data-group': 'tens' });
  for (const t of smallTensRow(doc, s.tens, p.tens.x, p.tens.y, p.tens.block)) tens.appendChild(t);
  svg.appendChild(tens);
  const covered = opts.covered ?? s.covered;
  if (opts.revealed) svg.appendChild(cover(doc, p, true));
  svg.appendChild(covered || opts.withoutWorking ? el(doc, 'g', { 'data-group': 'working' }) : counters(doc, p, 'working', s.working));
  svg.appendChild(counters(doc, p, 'taken', s.taken, new Set((opts.away ?? []).map((m) => key(m.to)))));
  if (covered) svg.appendChild(cover(doc, p, false));
}

/** Counters on their way from the working frame to the place, each drawn where it lands with its offset back. */
function slideGroup(doc: Document, p: Plan, moves: readonly Move[], ms: number): SVGGElement {
  const group = el(doc, 'g', { 'data-group': 'group', class: 'moving', style: `--move-ms: ${ms}ms; --lift: ${lift}px` });
  for (const m of moves) {
    const to = centre(p, 'taken', m.to.row, m.to.col);
    const from = centre(p, 'working', m.from.row, m.from.col);
    const one = el(doc, 'g', { style: `--dx: ${from.cx - to.cx}px; --dy: ${from.cy - to.cy}px` });
    // The gold tile travels with its counter, under it.
    one.appendChild(highlightTile(doc, to.cx, to.cy, CELL));
    counter(doc, one, 'one', to.cx, to.cy, radius, ONES_COLOUR);
    group.appendChild(one);
  }
  return group;
}

/** The last small ten coming down onto the working frame as ten ones: one piece, drawn where it lands, starting small where it stood. */
function tenGroup(doc: Document, p: Plan, index: number, ms: number): SVGGElement {
  const group = el(doc, 'g', { 'data-group': 'group', class: 'moving', style: `--move-ms: ${ms}ms; --lift: ${lift}px` });
  const { block } = p.tens;
  const s = block.scale;
  // From the working frame's top-left corner to the small ten's.
  const at = block.at(index);
  const dx = p.tens.x + at.x - p.frame.x;
  const dy = p.tens.y + at.y - p.frame.y;
  const piece = el(doc, 'g', { 'data-ten': '', style: `--dx: ${dx}px; --dy: ${dy}px; --s: ${s}; transform-origin: ${p.frame.x}px ${p.frame.y}px` });
  // Its gold tile, under it, grows with it: as wide around the small ten when it starts as the held one's.
  piece.appendChild(highlightBoard(doc, p.frame.x, p.frame.y, FRAME_W, FRAME_H, block.tile.pad / s, block.tile.edge / s));
  piece.appendChild(board(doc, p.frame.x, p.frame.y, FRAME_W, FRAME_H));
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < ROW; c++) {
      piece.appendChild(well(doc, p.frame.x + c * CELL, p.frame.y + r * CELL, CELL));
      const { cx, cy } = centre(p, 'working', r, c);
      counter(doc, piece, 'one', cx, cy, radius, ONES_COLOUR);
    }
  }
  group.appendChild(piece);
  return group;
}

/** The group before it moves: its counters where they stand on gold tiles, or the small ten in the row on one. */
function heldGroup(doc: Document, p: Plan, g: TakeWithin100Layout['groups'][number], ms: number): SVGGElement {
  const group = el(doc, 'g', { 'data-group': 'group', class: 'held', style: `--move-ms: ${ms}ms; --lift: ${lift}px` });
  if (g.kind === 'ten') {
    const { block } = p.tens;
    const s = block.scale;
    const at = block.at(g.index);
    group.appendChild(highlightBoard(doc, p.tens.x + at.x, p.tens.y + at.y, FRAME_W * s, FRAME_H * s, block.tile.pad, block.tile.edge));
    group.appendChild(smallTensRow(doc, g.index + 1, p.tens.x, p.tens.y, block)[g.index]!);
    return group;
  }
  for (const m of g.moves) {
    const from = centre(p, 'working', m.from.row, m.from.col);
    group.appendChild(highlightTile(doc, from.cx, from.cy, CELL));
    counter(doc, group, 'one', from.cx, from.cy, radius, ONES_COLOUR);
  }
  return group;
}

/** `arrangement` (PROTOTYPE, phone upright): as 87 + 7's (make-ten-render.ts, `makeTenPlan`). Default `wide`. */
export function renderTakeWithin100(doc: Document, layout: TakeWithin100Layout, state: TakeWithin100State, arrangement: Arrangement = 'wide'): SVGSVGElement {
  const p = makeTenPlan('second', true, arrangement);
  const svg = el(doc, 'svg', { viewBox: `0 0 ${p.width} ${p.height}`, role: 'img', class: 'make-ten take-within-100' });
  svg.setAttribute('aria-hidden', 'true');
  frames(doc, p, svg);
  switch (state.kind) {
    case 'empty':
      return svg;
    case 'before':
      scene(doc, p, svg, layout.before);
      return svg;
    case 'covered':
      scene(doc, p, svg, layout.asked);
      return svg;
    case 'uncovered':
      scene(doc, p, svg, layout.asked, { revealed: true, covered: false });
      return svg;
    case 'highlighted':
    case 'moving': {
      const g = Number.isInteger(state.group) ? layout.groups[state.group as 0 | 1 | 2] : undefined;
      if (!g) throw new RangeError(`${layout.a} − ${layout.b} has no group ${state.group}`);
      if (state.kind === 'highlighted') {
        // As the move starts: the ten coming down has left the row; slid counters have left their boxes.
        if (g.kind === 'ten') scene(doc, p, svg, g.after, { withoutWorking: true });
        else scene(doc, p, svg, g.after, { away: g.moves });
        svg.appendChild(heldGroup(doc, p, g, state.ms));
        return svg;
      }
      if (state.ms === null) {
        scene(doc, p, svg, g.after);
        return svg;
      }
      if (g.kind === 'ten') {
        scene(doc, p, svg, g.after, { withoutWorking: true });
        svg.appendChild(tenGroup(doc, p, g.index, state.ms));
      } else {
        scene(doc, p, svg, g.after, { away: g.moves });
        svg.appendChild(slideGroup(doc, p, g.moves, state.ms));
      }
      return svg;
    }
  }
}
