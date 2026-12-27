/**
 * Shifting a ten (docs/teaching/make-ten-mover.md): 43 is 40 and 3, then a ten
 * is shifted to the ones, and 43 is 30 and 13. Two pictures, both thin
 * additions to pictures the game already draws:
 *
 * - The tens and ones picture (tens-and-ones-render.ts), with the ten shifted:
 *   the last small ten stays where it was, faded and crossed out, and the ten
 *   is drawn again at full size in the picture's second place, beside the
 *   ones, as a full ten frame in the tens colour (a 10 and 3). Before it
 *   travels it is highlighted on a gold tile, as every group that moves is
 *   (rules R49, R131); it travels there as one group, as the make-ten group does. Hidden, it is the empty
 *   working frame alone, the same for every number and either step.
 * - The number bond (bond.ts), written over in place (owner decision,
 *   2026-11-12): the tens part holds 30, with the 40 it held crossed out beside
 *   it; the ones part holds the question mark, with the 3 crossed out beside
 *   it; an arrow marked 10 runs from the tens part to the ones part.
 *
 * Nothing here writes a number the question asks for: the crossed-out numbers
 * are the ones the child has already been told or has already answered.
 */
import { UNKNOWN_COLOUR, drawBond, bondLabel, type BondCell } from './bond';
import { TENS_COLOUR, board, counter, highlightBoard, well, type RenderOptions } from './render';
import { layoutTensAndOnes, type TensAndOnesLayout } from './tens-and-ones';
import { TENS_AND_ONES_GEOMETRY, renderTensAndOnes, smallTenX, tensAndOnesPlan } from './tens-and-ones-render';

const SVG_NS = 'http://www.w3.org/2000/svg';
/** The cross-out lines and the shift arrow: the app's pop colour, as a written unknown. */
export const SHIFT_ARROW_COLOUR = UNKNOWN_COLOUR;
/** A crossed-out number: quieter than the ink, still clear. */
const WAS_COLOUR = '#6b7590';

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export interface ShiftTenLayout {
  readonly total: number;
  readonly tens: number;
  readonly ones: number;
  /** The picture before the shift. */
  readonly base: TensAndOnesLayout;
  /** The ten that shifts: the last small ten of the row, where it stands and at what scale. */
  readonly last: { readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly scale: number };
}

/** n as tens and ones, for a shift: a ten must be left after the shift, and there must be ones for it to join. */
export function layoutShiftTen(total: number): ShiftTenLayout {
  if (!Number.isInteger(total) || total < 21 || total > 99 || total % 10 === 0) throw new RangeError(`cannot shift a ten in ${total}`);
  const base = layoutTensAndOnes(total);
  const { working, row, smallScale } = TENS_AND_ONES_GEOMETRY;
  // The row starts at the working frame's left edge and stands its gap above it (tens-and-ones-render.ts).
  const last = { x: working.x + smallTenX(base.tens - 1), y: working.y - row.gap - row.height, width: working.width * smallScale, height: working.height * smallScale, scale: smallScale };
  return { total, tens: base.tens, ones: base.ones, base, last };
}

export type ShiftTenState =
  /** As the number is: its tens in the row and its ones on the working frame. */
  | { readonly kind: 'before' }
  /**
   * Before it shifts (rules R49, R131): the last small ten where it stands, on a gold tile, rising a little in the
   * first fifth of `ms` and staying raised. Nothing is crossed out yet.
   */
  | { readonly kind: 'highlighted'; readonly ms: number }
  /** The last ten crossed out in the row and travelling, as one group, to the place beside the ones, for `ms`, its tile under it. */
  | { readonly kind: 'moving'; readonly ms: number }
  /** The last ten crossed out in the row and drawn beside the ones. */
  | { readonly kind: 'shifted' };

/**
 * What has been taken away, crossed out where it stands (grade 2, 53 − 27): `tens`, the last small tens still in the
 * row; `ones`, from the shifted ten when there is one (a single digit always fits in it, as taking from the ten does),
 * otherwise the last ones on the working frame.
 */
export interface ShiftTaken {
  readonly tens: number;
  readonly ones: number;
}

export interface ShiftTenOptions extends RenderOptions {
  readonly state: ShiftTenState;
  /** Only with `before` or `shifted`, where nothing is on the move. */
  readonly taken?: ShiftTaken;
}

const CELL = TENS_AND_ONES_GEOMETRY.cell;
/** How far the moving ten rises before it travels, as the make-ten group does. */
const LIFT = 14;
/** Stacked: the lane on the right of the frames where the shift's arrow runs down towards the ten's new place. */
const LANE = 44;

/**
 * The tens and ones picture of a shift. One size for every number and state.
 *
 * `options.arrangement` (arrangement.ts): `rows`, the small tens in two rows of five and the ten shifted
 * beside the ones, as `wide`; `stacked`, the small tens in two rows of five, the working frame under them and
 * the ten shifted under the working frame, the arrow running down a lane on the right and in over the top of
 * the ten's new place, where `wide`'s ends. Default `wide`.
 */
export function renderShiftTen(doc: Document, layout: ShiftTenLayout, options: ShiftTenOptions): SVGSVGElement {
  const arrangement = options.arrangement ?? 'wide';
  const stacked = arrangement === 'stacked';
  const svg = renderTensAndOnes(doc, layout.base, { counters: options.counters, arrangement, withPlace: stacked, lane: stacked ? LANE : 0 });
  if (options.counters !== 'shown') return svg;
  if (options.state.kind === 'before') {
    if (options.taken) crossOut(doc, svg, options.taken);
    return svg;
  }
  const plan = tensAndOnesPlan(arrangement, stacked, stacked ? LANE : 0);
  const working = plan.working;
  /** The second place: right of the working frame, where 87 + 7 puts its 7 (stacked: under it). */
  const MOVED_X = plan.place.x;
  const MOVED_Y = plan.place.y;
  const group = svg.querySelector('[data-counters]')!;
  const row = group.querySelectorAll('[data-small-ten]');
  const last = row[row.length - 1]!;
  const block = plan.tens.block;
  const at = block.at(layout.tens - 1);
  const { x: fx, y: fy, width: fw, height: fh, scale: s } =
    arrangement === 'wide' ? layout.last : { x: plan.tens.x + at.x, y: plan.tens.y + at.y, width: working.width * block.scale, height: working.height * block.scale, scale: block.scale };
  if (options.state.kind === 'highlighted') {
    const held = el(doc, 'g', { 'data-group': 'group', class: 'held', style: `--move-ms: ${options.state.ms}ms; --lift: ${LIFT}px` });
    held.appendChild(highlightBoard(doc, fx, fy, fw, fh, block.tile.pad, block.tile.edge));
    last.replaceWith(held);
    held.appendChild(last);
    return svg;
  }

  // Crossed out where it was, and drawn again in its new place (rules R49).
  last.setAttribute('data-crossed', '');
  last.setAttribute('opacity', '0.35');
  group.appendChild(el(doc, 'line', { 'data-cross': '', x1: fx - 4, y1: fy + fh + 4, x2: fx + fw + 4, y2: fy - 4, stroke: SHIFT_ARROW_COLOUR, 'stroke-width': 8, 'stroke-linecap': 'round' }));

  // The way it went: from the crossed-out ten to the top of its new place.
  if (arrangement === 'wide' && fx + fw > MOVED_X + 180) {
    // From 70 up (grade 2) the last ten already stands over its new place: a short arrow straight down onto it.
    const x = fx + fw / 2;
    const [top, tip] = [fy + fh + 3, working.y - 4];
    group.appendChild(el(doc, 'path', { 'data-shift-path': '', d: `M${x - 14} ${top}L${x} ${tip}L${x + 14} ${top}Z`, fill: SHIFT_ARROW_COLOUR }));
  } else if (arrangement === 'wide') {
    const endX = MOVED_X + 250;
    const endY = working.y - 12;
    group.appendChild(
      el(doc, 'path', {
        'data-shift-path': '',
        d: `M${fx + fw + 12} ${fy + fh / 2} C ${endX - 130} ${fy + 4}, ${endX - 30} ${fy + 4}, ${endX} ${endY - 14}`,
        fill: 'none',
        stroke: SHIFT_ARROW_COLOUR,
        'stroke-width': 7,
        'stroke-linecap': 'round',
      }),
    );
    group.appendChild(el(doc, 'path', { d: `M${endX - 14} ${endY - 20}L${endX} ${endY + 4}L${endX + 14} ${endY - 20}Z`, fill: SHIFT_ARROW_COLOUR }));
  } else if (arrangement === 'rows') {
    // Down from the crossed-out ten to the top of the place beside the ones: straight down when the ten stands
    // over the place, else a soft S across to it. Nothing stands under the last small ten, so it crosses nothing.
    const sx = fx + fw / 2;
    const sy = fy + fh + 10;
    const endX = Math.min(Math.max(sx, MOVED_X + 60), MOVED_X + working.width - 60);
    const endY = MOVED_Y - 10;
    const d = (endY - 22 - sy) / 2;
    group.appendChild(el(doc, 'path', { 'data-shift-path': '', d: `M${sx} ${sy} C ${sx} ${sy + d}, ${endX} ${endY - 22 - d}, ${endX} ${endY - 20}`, fill: 'none', stroke: SHIFT_ARROW_COLOUR, 'stroke-width': 7, 'stroke-linecap': 'round' }));
    group.appendChild(el(doc, 'path', { d: `M${endX - 14} ${endY - 22}L${endX} ${endY + 2}L${endX + 14} ${endY - 22}Z`, fill: SHIFT_ARROW_COLOUR }));
  } else {
    // Out to the right of the crossed-out ten, down the lane beside the working frame, across the gap under it
    // and down onto the top of the ten's new place, the head where wide's is: at the middle of its top.
    const laneX = working.x + working.width + LANE / 2;
    const sx = fx + fw + 8;
    const sy = fy + fh / 2;
    const runY = working.y + working.height + 22;
    const endX = MOVED_X + working.width / 2;
    const tipY = MOVED_Y - 8;
    const d = `M${sx} ${sy} C ${laneX} ${sy}, ${laneX} ${sy}, ${laneX} ${sy + 30} L${laneX} ${runY - 22} Q ${laneX} ${runY}, ${laneX - 22} ${runY} L${endX + 22} ${runY} Q ${endX} ${runY}, ${endX} ${runY + 22} L${endX} ${tipY - 22}`;
    group.appendChild(el(doc, 'path', { 'data-shift-path': '', d, fill: 'none', stroke: SHIFT_ARROW_COLOUR, 'stroke-width': 7, 'stroke-linecap': 'round' }));
    group.appendChild(el(doc, 'path', { d: `M${endX - 14} ${tipY - 24}L${endX} ${tipY}L${endX + 14} ${tipY - 24}Z`, fill: SHIFT_ARROW_COLOUR }));
  }

  // The ten, full size, beside the ones.
  const moved = el(doc, 'g', { 'data-shifted-ten': '' });
  const ten = el(doc, 'g', {});
  // On the move, its gold tile under it grows with it from the held tile's size around the small ten.
  if (options.state.kind === 'moving') ten.appendChild(highlightBoard(doc, MOVED_X, MOVED_Y, working.width, working.height, block.tile.pad / s, block.tile.edge / s));
  ten.appendChild(board(doc, MOVED_X, MOVED_Y, working.width, working.height));
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      ten.appendChild(well(doc, MOVED_X + c * CELL, MOVED_Y + r * CELL, CELL));
      counter(doc, ten, 'ten', MOVED_X + c * CELL + CELL / 2, MOVED_Y + r * CELL + CELL / 2, CELL * 0.36, TENS_COLOUR);
    }
  }
  if (options.state.kind === 'moving') {
    moved.setAttribute('class', 'moving');
    moved.setAttribute('style', `--move-ms: ${options.state.ms}ms; --lift: ${LIFT}px`);
    // It starts as the small ten, where and as small as it stands, and grows to full size as it lands:
    // scaled from its own top-left corner, as subtracting within 100's ten comes down (take-within-100-render.ts).
    ten.setAttribute('style', `--dx: ${fx - MOVED_X}px; --dy: ${fy - MOVED_Y}px; --s: ${s}; transform-origin: ${MOVED_X}px ${MOVED_Y}px`);
  }
  moved.appendChild(ten);
  group.appendChild(moved);
  if (options.taken && options.state.kind === 'shifted') crossOut(doc, svg, options.taken);
  return svg;
}

/** Fades each piece taken and draws one line through it, in the pop colour, as the shifted ten's old place is crossed out. */
function crossOut(doc: Document, svg: SVGSVGElement, taken: ShiftTaken): void {
  const group = svg.querySelector('[data-counters]')!;
  const tens = [...group.querySelectorAll<SVGGElement>('[data-small-ten]')].filter((t) => t.getAttribute('data-crossed') === null);
  const from = group.querySelector('[data-shifted-ten]');
  // Without a shifted ten, the ones on the working frame: the counters straight in the group, not a small ten's.
  const ones = [...(from ?? group).querySelectorAll<SVGCircleElement>('[data-cell]')].filter((c) => from !== null || c.parentNode === group);
  if (taken.tens > tens.length || taken.ones > ones.length || taken.tens < 0 || taken.ones < 0) throw new RangeError(`cannot take ${taken.tens} tens and ${taken.ones} ones away here`);
  for (const ten of tens.slice(tens.length - taken.tens)) {
    ten.setAttribute('data-taken', '');
    ten.setAttribute('opacity', '0.35');
    const line = el(doc, 'line', { 'data-cross': '', x1: -20, y1: 220, x2: 520, y2: -20, stroke: SHIFT_ARROW_COLOUR, 'stroke-width': 32, 'stroke-linecap': 'round' });
    line.setAttribute('transform', ten.getAttribute('transform')!);
    group.appendChild(line);
  }
  for (const one of ones.slice(ones.length - taken.ones)) {
    one.setAttribute('data-taken', '');
    one.setAttribute('opacity', '0.35');
    // The shine is part of the same counter.
    [...(from ?? group).querySelectorAll('circle')].find((c) => c.previousElementSibling === one)?.setAttribute('opacity', '0.15');
    const [cx, cy] = [Number(one.getAttribute('cx')), Number(one.getAttribute('cy'))];
    group.appendChild(el(doc, 'line', { 'data-cross': '', x1: cx - 34, y1: cy + 34, x2: cx + 34, y2: cy - 34, stroke: SHIFT_ARROW_COLOUR, 'stroke-width': 9, 'stroke-linecap': 'round' }));
  }
}

/** A shift's bond: the total, the tens part and the ones part, and (after the shift) what the parts were. */
export interface ShiftBond {
  readonly total: number;
  readonly tens: BondCell;
  readonly ones: BondCell;
  /** After the shift: the parts as they were, crossed out beside the new ones. */
  readonly was?: { readonly tens: number; readonly ones: number };
  /** Of two question marks, the part asked now: ringed in the pop colour (issue #49). */
  readonly asking?: 'tens' | 'ones';
}

/** Where the bond itself is drawn in the shift bond's picture, with room for what is crossed out and the arrow. */
const BOND_X = 110;
const BOND_Y = 10;
const WIDTH = 520;
const HEIGHT = 290;
/** The ring round the part asked now (a part's circle is radius 38). */
export const ASKING_R = 46;
/** Where the shift arrow's ends stand from their part's centre: below it, and towards the other part. */
const ARROW_END = { dx: 25, dy: 52 } as const;
/** The arrow's head: its length along the curve and its half width. */
const HEAD = { length: 22, half: 10 } as const;

/** The shift's bond, written over in place (owner decision, 2026-11-12). One size before and after the shift. */
export function renderShiftBond(doc: Document, b: ShiftBond): SVGSVGElement {
  const bond = { total: { kind: 'num', value: b.total } as const, parts: [b.tens, b.ones] as const, labels: 'none' as const };
  const svg = el(doc, 'svg', { class: 'bond shift-bond', viewBox: `0 0 ${WIDTH} ${HEIGHT}`, role: 'img', 'aria-label': bondLabel(bond) });
  drawBond(doc, svg, bond, BOND_X, BOND_Y);
  // The parts' centres, as bond.ts lays them out: (70, 154) and (230, 154), radius 38.
  const partY = BOND_Y + 154;
  // The part asked now, of two: a dashed ring round its circle, clear of the crossed-out numbers beside it.
  // The same markup for either part but its centre, so it says which part is asked and nothing about the answer.
  if (b.asking) {
    const cx = BOND_X + (b.asking === 'tens' ? 70 : 230);
    svg.appendChild(el(doc, 'circle', { 'data-asking': '', cx, cy: partY, r: ASKING_R, fill: 'none', stroke: SHIFT_ARROW_COLOUR, 'stroke-width': 6, 'stroke-dasharray': '13 9' }));
    // For a screen reader: which part is asked now, never its value.
    svg.setAttribute('aria-label', `${bondLabel(bond)}; the ${b.asking === 'tens' ? 'first' : 'second'} part is asked now`);
  }
  if (!b.was) return svg;
  const was = (value: number, cx: number) => {
    const g = el(doc, 'g', { 'data-was': '' });
    const t = el(doc, 'text', { x: cx, y: partY + 16, 'text-anchor': 'middle', 'font-size': 44, 'font-weight': 900, fill: WAS_COLOUR });
    t.textContent = String(value);
    g.appendChild(t);
    const w = String(value).length * 26 + 6;
    g.appendChild(el(doc, 'line', { 'data-cross': '', x1: cx - w / 2, y1: partY + 18, x2: cx + w / 2, y2: partY - 18, stroke: SHIFT_ARROW_COLOUR, 'stroke-width': 6, 'stroke-linecap': 'round' }));
    svg.appendChild(g);
  };
  was(b.was.tens, BOND_X - 22);
  was(b.was.ones, BOND_X + 300);
  // The ten shifted: an arrow from the tens part to the ones part, under them, marked 10. Its ends stand
  // below and inside the parts, ARROW_CLEAR from each part's centre, so a ring round either part
  // (ASKING_R) never meets the arrow or its head.
  const arrow = el(doc, 'g', { 'data-shift-arrow': '' });
  const [sx, sy] = [BOND_X + 70 + ARROW_END.dx, partY + ARROW_END.dy];
  const [tx, ty] = [BOND_X + 230 - ARROW_END.dx, partY + ARROW_END.dy];
  const [cx, cy] = [BOND_X + 150, partY + 112];
  // The head points along the curve's end: from the control point to the tip.
  const len = Math.hypot(tx - cx, ty - cy);
  const [ux, uy] = [(tx - cx) / len, (ty - cy) / len];
  const [bx, by] = [tx - ux * HEAD.length, ty - uy * HEAD.length];
  const r = (v: number) => Math.round(v * 10) / 10;
  arrow.appendChild(el(doc, 'path', { d: `M${sx} ${sy} Q ${cx} ${cy} ${r(bx)} ${r(by)}`, fill: 'none', stroke: SHIFT_ARROW_COLOUR, 'stroke-width': 6, 'stroke-linecap': 'round' }));
  const head = `M${tx} ${ty}L${r(bx - uy * HEAD.half)} ${r(by + ux * HEAD.half)}L${r(bx + uy * HEAD.half)} ${r(by - ux * HEAD.half)}Z`;
  arrow.appendChild(el(doc, 'path', { 'data-head': '', d: head, fill: SHIFT_ARROW_COLOUR }));
  const ten = el(doc, 'text', { x: BOND_X + 150, y: partY + 118, 'text-anchor': 'middle', 'font-size': 36, 'font-weight': 900, fill: SHIFT_ARROW_COLOUR });
  ten.textContent = '10';
  arrow.appendChild(ten);
  svg.appendChild(arrow);
  return svg;
}
