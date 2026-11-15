/**
 * A thin SVG renderer for the three subtracting-across-10 pictures (the layout
 * is take-across-ten.ts). It draws the way every frame picture does (render.ts):
 * the same board, wells and counters, in the shared tens and ones colours, with
 * Bond builder's plain cover (split.ts) and its dashed place.
 *
 * Where things sit: the two ten frames side by side, the ten on the left and
 * the ones on its right, exactly as two ten frames are drawn everywhere else, and
 * the taken counters' place above the first frame. Three ten-frame-sized regions
 * in one row are too wide for the picture panel: in portrait at 744 wide a box
 * would be about 41 px against Bond builder's 62. Stacked this way the picture
 * is as wide as Bond builder's, so in portrait its boxes are as big.
 *
 * The layout's header measured its paths with the place in line to the left of
 * the first frame. Here it sits above it instead, so they are measured again
 * (tested, for every fact and method): every group is still a pure slide; a group
 * leaving the ten goes straight up, and the ones' group goes up and to the left,
 * over the covered ten, with nothing in view on its way. No moving counter comes
 * within a whole box of a counter in view.
 *
 * Before it moves, each group is highlighted (owner decision, 2026-11-12, issue
 * #48; rules R49, R131): each of its counters on a square gold tile where it
 * stands, the group rising a little and staying raised (`highlighted`). Only the
 * group is marked, in front of the covers where its move starts; nothing that
 * stays covered is. Then each group moves as one (owner decision), its tiles
 * under it: still raised, a soft shadow under it, it travels and settles, every counter of it on one
 * timing set once on the group (`--move-ms`), each with its own offset (`--dx`,
 * `--dy`: where it starts, from where it lands). It is drawn last, in front of
 * the covers and of everything still, so a group leaving the ten comes out from
 * under its cover. The stylesheet runs the move; with reduced motion the app
 * draws `ms: null` and the next scene simply appears.
 *
 * Under a cover nothing is drawn: no counter, and nothing that carries how many
 * are there (tested). A cover over a whole frame has one shape whatever is under
 * it; a cover over some boxes (the missing part) has the shape of those boxes,
 * which the layout gives.
 *
 * The picture uses no ids, so any number of copies can share a page.
 */
import { STACK_GAP, type Arrangement } from './arrangement';
import { drawBond, drawStep, layoutBond, stepWidth, type PictureWork } from './bond';
import { FRAME_LINE, ONES_COLOUR, RIM_WIDTH, TENS_COLOUR, board, counter, highlightTile, well } from './render';
import { COVER_COLOUR } from './split';
import type { Box, Move } from './make-ten';
import type { Cover, TakeAcrossTenLayout, TakeFrame, TakeScene } from './take-across-ten';
import type { FrameRows } from './tens-and-ones';

/** What the take-across-ten picture shows. Only these states can be drawn. */
export type TakeAcrossTenState =
  /** The whole on two ten frames (a full ten in the tens colour beside the ones), the place empty, nothing covered. */
  | { readonly kind: 'before' }
  /**
   * Group `group` (0 first) before it moves (rules R49, R131): where it stands, each counter on a gold
   * tile, in front of the covers (as when it starts to move), rising a little in the first fifth of `ms`
   * and staying raised. Everything else as when it moves: nothing under a cover is drawn or marked.
   */
  | { readonly kind: 'highlighted'; readonly group: number; readonly ms: number }
  /**
   * Group `group` (0 first) moving from its frame to the place, for `ms`, with the
   * covers on; the groups before it have landed. `ms: null` (reduced motion): it
   * has landed too, and nothing moves.
   */
  | { readonly kind: 'moving'; readonly group: number; readonly ms: number | null }
  /** As the child is asked: every group landed, the covers on. `work`: see below. */
  | { readonly kind: 'covered'; readonly work?: PictureWork }
  /** The same with the covers lifted: the model, for the celebration and for help. */
  | { readonly kind: 'uncovered'; readonly work?: PictureWork }
  /** The frames and the place with nothing in them. */
  | { readonly kind: 'empty'; readonly work?: PictureWork };

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const ROW = 5;
const ROWS = 2;
const PAD = 8;
/** Between the two frames, as on two ten frames elsewhere (render.ts). */
const FRAME_GAP = 40;
/** Between the place and the first frame under it. */
const PLACE_GAP = 40;
/** How far a moving group lifts, in the picture's units. */
const LIFT = 12;

const FRAME_W = ROW * CELL;
const FRAME_H = ROWS * CELL;
const FRAMES_Y = PAD + FRAME_H + PLACE_GAP;

/** Where things are drawn, in the picture's own units. Exported for tests. */
export const TAKE_ACROSS_TEN_GEOMETRY = {
  width: PAD + FRAME_W + FRAME_GAP + FRAME_W + PAD,
  height: FRAMES_Y + FRAME_H + PAD,
  cell: CELL,
  /** The taken counters' place, above the first frame. */
  place: { x: PAD, y: PAD, width: FRAME_W, height: FRAME_H },
  /** The first ten frame (the ten). */
  first: { x: PAD, y: FRAMES_Y, width: FRAME_W, height: FRAME_H },
  /** The second ten frame (the ones), in line to the right of the first. */
  second: { x: PAD + FRAME_W + FRAME_GAP, y: FRAMES_Y, width: FRAME_W, height: FRAME_H },
  /** A counter's radius. */
  radius: CELL * 0.36,
  /** A counter's rim, as a share of its radius. */
  rim: RIM_WIDTH,
  /** How far a moving group lifts. */
  lift: LIFT,
} as const;

const G = TAKE_ACROSS_TEN_GEOMETRY;
type Region = TakeFrame | 'taken';
type Rect = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };

/** Where a picture's pieces stand in one arrangement (arrangement.ts): its size, each region's top-left corner, and the work's room. */
export interface TakeAcrossTenPlan {
  readonly width: number;
  readonly height: number;
  readonly origins: Readonly<Record<Region, { readonly x: number; readonly y: number }>>;
  readonly room: Rect;
}

/** The work's room when stacked: as tall as the work needs at the size it is drawn (two steps, a bond with labels). */
const STACKED_ROOM_H = 150;
/** Between the work's room and the place under it: less than between two frames, as nothing in the room moves. */
const STACKED_ROOM_GAP = 16;

/**
 * The plan of the picture in an arrangement. `wide` is the iPad's picture (TAKE_ACROSS_TEN_GEOMETRY). `stacked`
 * (and `rows`, which this picture draws as `stacked`) is one column, one ten frame wide: the work's room on top,
 * the taken counters' place under it, the first frame (the ten) under the place, and the second frame (the ones)
 * under the first. A group leaving the ten still goes straight up; the ones' group goes straight up too, over
 * the covered ten, where wide it goes up and to the left.
 */
export function takeAcrossTenPlan(arrangement: Arrangement = 'wide'): TakeAcrossTenPlan {
  if (arrangement === 'wide') return { width: G.width, height: G.height, origins: { first: G.first, second: G.second, taken: G.place }, room: WORK_ROOM };
  const placeY = PAD + STACKED_ROOM_H + STACKED_ROOM_GAP;
  const firstY = placeY + FRAME_H + STACK_GAP;
  const secondY = firstY + FRAME_H + STACK_GAP;
  return {
    width: PAD + FRAME_W + PAD,
    height: secondY + FRAME_H + PAD,
    origins: { taken: { x: PAD, y: placeY }, first: { x: PAD, y: firstY }, second: { x: PAD, y: secondY } },
    room: { x: PAD, y: PAD, width: FRAME_W, height: STACKED_ROOM_H },
  };
}

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

const centre = (p: TakeAcrossTenPlan, region: Region, b: Box) => ({ cx: p.origins[region].x + b.col * CELL + CELL / 2, cy: p.origins[region].y + b.row * CELL + CELL / 2 });
const colourOf = (cell: string) => (cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);
const key = (b: Box) => b.row * ROW + b.col;
const rowsOf = (s: TakeScene, region: Region): FrameRows => (region === 'first' ? s.first : region === 'second' ? s.second : s.taken);

/** The counters of one region, fives first, in their own colours, leaving out the boxes in `skip`. */
function counters(doc: Document, p: TakeAcrossTenPlan, region: Region, rows: FrameRows, skip: ReadonlySet<number>): SVGGElement {
  const g = el(doc, 'g', { 'data-group': region });
  rows.forEach((row, r) =>
    row.forEach((cell, c) => {
      if ((cell !== 'one' && cell !== 'ten') || skip.has(r * ROW + c)) return;
      const { cx, cy } = centre(p, region, { row: r, col: c });
      counter(doc, g, cell, cx, cy, G.radius, colourOf(cell));
    }),
  );
  return g;
}

/** How strongly the revealed mark shows: the cover's own colour, lighter, under the counters. */
const REVEALED_OPACITY = 0.5;

/**
 * A cover: over a whole frame, a little larger than its board (as Bond builder's);
 * over some boxes, one piece per row over exactly those boxes, the pieces joined
 * where both rows are covered. Only its frame is written on it, never its count.
 *
 * `revealed`: the same shape once the cover has lifted, as the mark of where it
 * was, drawn under the counters and see-through (one opacity for the whole
 * shape, so where its pieces join it is no darker), so the part it hid is told
 * from the rest by more than where it sits. No new colour, nothing moves.
 */
function coverOf(doc: Document, p: TakeAcrossTenPlan, cover: Cover, revealed = false): SVGGElement {
  const g = revealed ? el(doc, 'g', { 'data-revealed': cover.frame, opacity: REVEALED_OPACITY }) : el(doc, 'g', { 'data-cover': cover.frame });
  const { x, y } = p.origins[cover.frame];
  const OUT = 6;
  const R = 26;
  if (cover.boxes.length === ROW * ROWS) {
    g.appendChild(el(doc, 'rect', { x: x - OUT, y: y - OUT, width: FRAME_W + 2 * OUT, height: FRAME_H + 2 * OUT, rx: R, fill: COVER_COLOUR }));
    return g;
  }
  const covered = new Set(cover.boxes.map(key));
  const rowCovered = (r: number) => [...Array(ROW).keys()].filter((c) => covered.has(r * ROW + c));
  for (let r = 0; r < ROWS; r++) {
    const cols = rowCovered(r);
    if (cols.length === 0) continue;
    const c0 = Math.min(...cols);
    const c1 = Math.max(...cols);
    const left = c0 === 0 ? x - OUT : x + c0 * CELL + 2;
    const right = c1 === ROW - 1 ? x + FRAME_W + OUT : x + (c1 + 1) * CELL - 2;
    const top = r === 0 ? y - OUT : y + r * CELL + 2;
    // Joined to the row under it when that row is covered too, so the two read as one cover.
    const joined = r < ROWS - 1 && rowCovered(r + 1).length > 0;
    const bottom = r === ROWS - 1 ? y + FRAME_H + OUT : y + (r + 1) * CELL - 2 + (joined ? R + 4 : 0);
    g.appendChild(el(doc, 'rect', { x: left, y: top, width: right - left, height: bottom - top, rx: R, fill: COVER_COLOUR }));
  }
  return g;
}

/** The boards, wells and the dashed place: the same in every state. */
function frames(doc: Document, p: TakeAcrossTenPlan, svg: SVGSVGElement): void {
  for (const f of ['first', 'second'] as const) {
    const { x, y } = p.origins[f];
    const frame = el(doc, 'g', { 'data-frame': f });
    frame.appendChild(board(doc, x, y, FRAME_W, FRAME_H));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < ROW; c++) frame.appendChild(well(doc, x + c * CELL, y + r * CELL, CELL));
    svg.appendChild(frame);
  }
  svg.appendChild(
    el(doc, 'rect', { 'data-place': '', x: p.origins.taken.x, y: p.origins.taken.y, width: FRAME_W, height: FRAME_H, fill: 'none', stroke: FRAME_LINE, 'stroke-width': 4, 'stroke-dasharray': '14 12', rx: 22 }),
  );
}

/**
 * A scene's counters (none under its covers when they are on, none in `away` of the place), then its covers.
 * `revealed`: the covers have lifted; where each was is marked under the counters.
 */
function scene(doc: Document, p: TakeAcrossTenPlan, svg: SVGSVGElement, s: TakeScene, coversOn: boolean, away: readonly Box[] = [], revealed = false): void {
  if (revealed) for (const c of s.covers) svg.appendChild(coverOf(doc, p, c, true));
  for (const region of ['first', 'second', 'taken'] as const) {
    const skip = new Set<number>(coversOn ? s.covers.filter((c) => c.frame === region).flatMap((c) => c.boxes.map(key)) : []);
    if (region === 'taken') for (const b of away) skip.add(key(b));
    svg.appendChild(counters(doc, p, region, rowsOf(s, region), skip));
  }
  if (coversOn) for (const c of s.covers) svg.appendChild(coverOf(doc, p, c));
}

/**
 * The moving group: each counter drawn where it lands in the place, in the
 * colour the layout gives it there, with its offset back to its frame box. All
 * the shadows first, then all the counters, so no shadow falls on the group.
 */
function movingGroup(doc: Document, p: TakeAcrossTenPlan, from: TakeFrame, moves: readonly Move[], after: TakeScene, ms: number): SVGGElement {
  const group = el(doc, 'g', { 'data-group': 'group', 'data-from': from, class: 'moving', style: `--move-ms: ${ms}ms; --lift: ${LIFT}px` });
  const shadows = el(doc, 'g', { 'data-shadows': '' });
  const pieces = el(doc, 'g', { 'data-pieces': '' });
  for (const m of moves) {
    const to = centre(p, 'taken', m.to);
    const start = centre(p, from, m.from);
    const offset = `--dx: ${start.cx - to.cx}px; --dy: ${start.cy - to.cy}px`;
    // The shadow stays on the ground under the lifted counter: two soft discs, seen only while it moves.
    const shadow = el(doc, 'g', { class: 'shadow', style: offset, opacity: 0 });
    shadow.appendChild(el(doc, 'circle', { cx: to.cx + 2, cy: to.cy + 4, r: G.radius * 1.1, fill: FRAME_LINE, opacity: 0.12 }));
    shadow.appendChild(el(doc, 'circle', { cx: to.cx + 2, cy: to.cy + 4, r: G.radius * 0.95, fill: FRAME_LINE, opacity: 0.16 }));
    shadows.appendChild(shadow);
    const piece = el(doc, 'g', { class: 'piece', style: offset });
    const cell = after.taken[m.to.row]![m.to.col]!;
    // The gold tile travels with its counter, under it.
    piece.appendChild(highlightTile(doc, to.cx, to.cy, CELL));
    counter(doc, piece, cell, to.cx, to.cy, G.radius, colourOf(cell));
    pieces.appendChild(piece);
  }
  group.append(shadows, pieces);
  return group;
}

/**
 * The group before it moves: each counter where it stands, on a gold tile, drawn in front of the covers
 * exactly where the move will start it (only boxes the group leaves, never one that stays covered).
 */
function heldGroup(doc: Document, p: TakeAcrossTenPlan, from: TakeFrame, moves: readonly Move[], after: TakeScene, ms: number): SVGGElement {
  const group = el(doc, 'g', { 'data-group': 'group', 'data-from': from, class: 'held', style: `--move-ms: ${ms}ms; --lift: ${LIFT}px` });
  for (const m of moves) {
    const start = centre(p, from, m.from);
    const cell = after.taken[m.to.row]![m.to.col]!;
    group.appendChild(highlightTile(doc, start.cx, start.cy, CELL));
    counter(doc, group, cell, start.cx, start.cy, G.radius, colourOf(cell));
  }
  return group;
}

/** The free room above the second frame, beside the taken counters' place: the work is drawn there. Exported for tests. */
export const WORK_ROOM = { x: G.second.x, y: G.place.y, width: FRAME_W, height: FRAME_H } as const;
const STEP_FONT = 40;

/**
 * The method's work (`work` on a state), in the room above the second frame:
 * its number bond (rules R52 to R55), and to its right the written steps, one
 * under the other, in order (R57, R58). Nothing in it moves; it never covers a
 * counter or a frame (tested).
 */
function drawWork(doc: Document, svg: SVGSVGElement, work: PictureWork, room: Rect): void {
  const g = el(doc, 'g', { 'data-work': '' });
  const geo = layoutBond(work.bond.labels);
  const scale = Math.min(room.height / geo.height, 0.9);
  const stepsW = work.steps.length === 0 ? 0 : Math.max(...work.steps.map((st) => stepWidth(st))) * STEP_FONT;
  const gap = stepsW > 0 ? 16 : 0;
  const totalW = geo.width * scale + gap + stepsW;
  const x0 = room.x + (room.width - totalW) / 2;
  drawBond(doc, g, work.bond, x0, room.y + (room.height - geo.height * scale) / 2, scale);
  const rowH = room.height / Math.max(1, work.steps.length);
  work.steps.forEach((st, i) => drawStep(doc, g, st, x0 + geo.width * scale + gap, room.y + rowH * i + rowH / 2 + STEP_FONT * 0.36, STEP_FONT));
  svg.appendChild(g);
}

/** `arrangement`: where the pieces stand (takeAcrossTenPlan). Default `wide`. */
export function renderTakeAcrossTen(doc: Document, layout: TakeAcrossTenLayout, state: TakeAcrossTenState, arrangement: Arrangement = 'wide'): SVGSVGElement {
  const p = takeAcrossTenPlan(arrangement);
  const svg = draw(doc, p, layout, state);
  if ((state.kind === 'covered' || state.kind === 'uncovered' || state.kind === 'empty') && state.work) drawWork(doc, svg, state.work, p.room);
  return svg;
}

function draw(doc: Document, p: TakeAcrossTenPlan, layout: TakeAcrossTenLayout, state: TakeAcrossTenState): SVGSVGElement {
  const svg = el(doc, 'svg', { viewBox: `0 0 ${p.width} ${p.height}`, role: 'img', class: 'take-across-ten' });
  svg.setAttribute('aria-hidden', 'true');
  frames(doc, p, svg);
  switch (state.kind) {
    case 'empty':
      return svg;
    case 'before':
      scene(doc, p, svg, layout.before, false);
      return svg;
    case 'covered':
      scene(doc, p, svg, layout.asked, true);
      return svg;
    case 'uncovered':
      scene(doc, p, svg, layout.asked, false, [], true);
      return svg;
    case 'highlighted':
    case 'moving': {
      const g = Number.isInteger(state.group) ? layout.groups[state.group] : undefined;
      if (!g) throw new RangeError(`${layout.total} − ${layout.take} by ${layout.method} has no group ${state.group}`);
      if (state.kind === 'moving' && state.ms === null) {
        scene(doc, p, svg, g.after, true);
        return svg;
      }
      // Everything else is already where this move leaves it; only the group is apart, in front of all of it.
      scene(doc, p, svg, g.after, true, g.moves.map((m) => m.to));
      svg.appendChild(state.kind === 'highlighted' ? heldGroup(doc, p, g.from, g.moves, g.after, state.ms) : movingGroup(doc, p, g.from, g.moves, g.after, state.ms!));
      return svg;
    }
  }
}
