/**
 * The scale (Steady scale, docs/teaching/steady-scale.md): a two-pan scale that stands for a written
 * statement's equal sign. Pure layout and geometry, and a thin SVG renderer that a game view calls.
 *
 * A stand (a post on a foot, on a ground line) holds a beam that turns on a pivot at the top of the post. A
 * pan hangs from each end of the beam, by a rod, a bar and two cords, and stays flat while the beam turns.
 * Each pan carries that side's frame or frames (the skill's: a five frame, a ten frame, or two ten frames,
 * the full one first) with its counters in the shared colours, top row first, empty boxes in view; or
 * under a plain cover that shows nothing of what is beneath, not even how many (as split.ts covers).
 *
 * The beam has four states, given by the view:
 * - `held`: two stands prop the pans from the ground; the beam is flat and its pointer out of sight, so a
 *   held beam never says "the same".
 * - `balanced`: let go and flat; the pointer hangs straight down into a large mark on the post, and the mark
 *   is filled in the ink.
 * - `first`, `second`: let go and tipped toward that pan (it goes down), always by `TILT_DEGREES`, whatever
 *   the difference, so the picture says "more", never "how many more".
 * Every element is there in every state; a state is attributes only (`setBeam` changes them in place). The
 * moving groups carry the state as `data-beam` and inline transforms the stylesheet can transition.
 *
 * A band at the top is kept clear for the statement, which the view lays out with the shared tokens: each
 * side centred over its pan, the equal sign over the stand. Each side's total is written under the ground,
 * under its pan, in a slot kept whether or not a number is in it. A gold highlight sits behind one pan.
 *
 * In code the sides are `first` (drawn on the reader's first side) and `second`, never named by direction.
 */
import { capacity, layoutFrame, type FrameLayout, type PictureKind } from './layout';
import { FRAME_LINE, HIGHLIGHT_EDGE, HIGHLIGHT_FILL, ONES_COLOUR, TENS_COLOUR, WELL_FILL, board, counter, well } from './render';
import { COVER_COLOUR } from './split';

/** How a pan's two ten frames sit: one over the other (the full one on top), or side by side (the full one first). */
export type PanFrames = 'over' | 'beside';
/** The beam: held by the stands, let go and balanced, or let go and tipped toward the first or second pan. */
export type BeamState = 'held' | 'balanced' | 'first' | 'second';
export type Side = 'first' | 'second';

/** The beam's turn when tipped, in degrees: the same for every difference, every frame kind and both keys. */
export const TILT_DEGREES = 9;

/** One pan, as the view asks for it. */
export interface PanInput {
  /** Counters on the pan: the side's value, or (as help for a missing number) another number. */
  readonly count: number;
  /** Under a plain cover: nothing of the count is drawn. */
  readonly covered: boolean;
  /** The total written under the pan, once known. */
  readonly total: number | null;
}

export interface PanLayout extends PanInput {
  /** The pan's frames, each a list of rows of cells, the full frame first (layout.ts). */
  readonly frames: FrameLayout['frames'];
}

export interface BalanceLayout {
  readonly kind: PictureKind;
  /** How the frames sit; a single frame always `over`. */
  readonly frames: PanFrames;
  readonly first: PanLayout;
  readonly second: PanLayout;
}

export interface BalanceOptions {
  readonly beam: BeamState;
  /** The side being asked about, or shown as help: its pan in the shared highlight gold. */
  readonly highlight: Side | null;
}

// ---------------------------------------------------------------------------------------------------------
// Geometry, in the picture's units: a box is 100, as in every other picture.

const CELL = 100;
const RADIUS = CELL * 0.36;
/** Between two frames on one pan, as between two ten frames elsewhere. */
const FRAME_GAP = 40;
/** A pan is this much wider than its frames on each side. */
const PAN_RIM = 20;
/** Between the two pans: room for the post and the mark, clear of both highlights however the beam turns. */
const MID = 220;
const MARGIN = 28;
/** The statement's band. */
const BAND_H = 150;
/** Clear space under the band, above the beam's highest point. */
const BAND_CLEAR = 14;
const BEAM_T = 24;
/** The beam runs this far past each pan's hanging point. */
const BEAM_CAP = 20;
const KNOB_R = 14;
const PIVOT_R = 24;
/** The hanging rod is at least this much longer than the tilt needs, so a pan's bar never meets the beam. */
const HANG_CLEAR = 34;
const BAR_T = 10;
/** From the bar down to the top of the frames. */
const BAR_TO_FRAMES = 30;
const FRAMES_TO_TRAY = 8;
const TRAY_T = 24;
const HIGHLIGHT_PAD = 18;
/** Under a pan's highlight at its lowest, above the ground. */
const GROUND_CLEAR = 8;
const GROUND_T = 8;
const STAND_W = 200;
const POST_W = 36;
const FOOT_W = 220;
const FOOT_H = 30;
/** The mark the pointer stands in when balanced: a plate on the post, and the slot in it. */
const PLATE = { top: 150, width: 140, height: 120 } as const;
const SLOT = { width: 44, inset: 16 } as const;
const TOTAL_GAP = 12;
const TOTAL_H = 110;
const TOTAL_FONT = 92;
const BOTTOM = 6;
const STROKE = 6;
/** The post and the stands: a quiet fill in the frame's ink family. */
export const STAND_FILL = '#dfe5f1';
const SIN = Math.sin((TILT_DEGREES * Math.PI) / 180);
const COS = Math.cos((TILT_DEGREES * Math.PI) / 180);

const ROWS: Readonly<Record<PictureKind, number>> = { 'five-frame': 1, 'ten-frame': 2, 'two-ten-frames': 2 };
const FRAMES: Readonly<Record<PictureKind, number>> = { 'five-frame': 1, 'ten-frame': 1, 'two-ten-frames': 2 };

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PanGeometry {
  /** The pan's centre line, under the beam's end. */
  readonly x: number;
  /** All of the pan's frames, their boards' edges. */
  readonly frames: Box;
  /** The gold behind the pan when it is highlighted. */
  readonly highlight: Box;
  /** The first corner (x and y least) of each frame's board, the full frame first. */
  readonly origins: readonly { readonly x: number; readonly y: number }[];
}

export interface BalanceGeometry {
  readonly width: number;
  readonly height: number;
  /** A box's side, and a counter's diameter, in units (a counter is `counter × scale` px on screen). */
  readonly cell: number;
  readonly counter: number;
  /** The statement's band, clear of the beam in every state: each side centred at firstX or secondX, the equal sign at equalsX. */
  readonly band: Box & { readonly firstX: number; readonly equalsX: number; readonly secondX: number };
  /** Where the beam turns. */
  readonly pivot: { readonly x: number; readonly y: number };
  /** From the pivot to each pan's hanging point. */
  readonly arm: number;
  /** From the pivot to the beam's end, and half its thickness. */
  readonly beamReach: number;
  readonly beamHalf: number;
  /** How far a pan goes down (or up) when the beam tips, and how far it moves in toward the stand. */
  readonly drop: number;
  readonly inward: number;
  readonly barY: number;
  readonly trayTop: number;
  readonly trayBottom: number;
  /** The ground line's centre: the stands and the foot stand on it. */
  readonly floorY: number;
  /** The plate on the post, and the mark in it (the slot the pointer stands in when balanced). */
  readonly plate: Box;
  readonly mark: Box;
  readonly pans: readonly [PanGeometry, PanGeometry];
  /** Each total's slot: its centre line, its top and its height; the number's baseline. */
  readonly totals: readonly [TotalSlot, TotalSlot];
}

export interface TotalSlot {
  readonly x: number;
  readonly y: number;
  readonly height: number;
  readonly baseline: number;
}

function geometry(kind: PictureKind, frames: PanFrames): BalanceGeometry {
  const rows = ROWS[kind];
  const two = FRAMES[kind] === 2;
  const beside = two && frames === 'beside';
  const frameW = 5 * CELL;
  const frameH = rows * CELL;
  const framesW = beside ? 2 * frameW + FRAME_GAP : frameW;
  const framesH = two && !beside ? 2 * frameH + FRAME_GAP : frameH;
  const panW = framesW + 2 * PAN_RIM;
  const arm = panW / 2 + MID / 2;
  const drop = arm * SIN;
  const inward = arm * (1 - COS);
  const width = 2 * arm + panW + 2 * MARGIN;
  const cx = width / 2;
  const beamReach = arm + BEAM_CAP;
  const pivotY = Math.ceil(BAND_H + BAND_CLEAR + beamReach * SIN + (BEAM_T / 2) * COS);
  // The bar stays flat under a tipped beam, so at its inner end it must clear the beam's rise across half a pan.
  const hang = Math.ceil((panW / 2) * SIN) + HANG_CLEAR;
  const barY = pivotY + hang;
  const framesTop = barY + BAR_TO_FRAMES;
  const trayTop = framesTop + framesH + FRAMES_TO_TRAY;
  const trayBottom = trayTop + TRAY_T;
  const floorY = Math.ceil(trayBottom + HIGHLIGHT_PAD + drop + GROUND_CLEAR);
  const totalY = floorY + GROUND_T / 2 + TOTAL_GAP;
  const height = totalY + TOTAL_H + BOTTOM;
  const plateTop = pivotY + PLATE.top;
  const pan = (x: number): PanGeometry => {
    const fx = x - framesW / 2;
    return {
      x,
      frames: { x: fx, y: framesTop, width: framesW, height: framesH },
      highlight: { x: x - panW / 2 - HIGHLIGHT_PAD, y: framesTop - HIGHLIGHT_PAD, width: panW + 2 * HIGHLIGHT_PAD, height: trayBottom + HIGHLIGHT_PAD - (framesTop - HIGHLIGHT_PAD) },
      origins: two ? [{ x: fx, y: framesTop }, beside ? { x: fx + frameW + FRAME_GAP, y: framesTop } : { x: fx, y: framesTop + frameH + FRAME_GAP }] : [{ x: fx, y: framesTop }],
    };
  };
  const total = (x: number): TotalSlot => ({ x, y: totalY, height: TOTAL_H, baseline: totalY + TOTAL_H * 0.78 });
  return {
    width,
    height,
    cell: CELL,
    counter: 2 * RADIUS,
    band: { x: 0, y: 0, width, height: BAND_H, firstX: cx - arm, equalsX: cx, secondX: cx + arm },
    pivot: { x: cx, y: pivotY },
    arm,
    beamReach,
    beamHalf: BEAM_T / 2,
    drop,
    inward,
    barY,
    trayTop,
    trayBottom,
    floorY,
    plate: { x: cx - PLATE.width / 2, y: plateTop, width: PLATE.width, height: PLATE.height },
    mark: { x: cx - SLOT.width / 2, y: plateTop + SLOT.inset, width: SLOT.width, height: PLATE.height - 2 * SLOT.inset },
    pans: [pan(cx - arm), pan(cx + arm)],
    totals: [total(cx - arm), total(cx + arm)],
  };
}

function both(kind: PictureKind): Readonly<Record<PanFrames, BalanceGeometry>> {
  const over = geometry(kind, 'over');
  return { over, beside: FRAMES[kind] === 2 ? geometry(kind, 'beside') : over };
}

/**
 * The scale's size and places for each skill's frame and each way two frames sit (one frame sits one way:
 * `beside` is the same as `over`). For the game view and the measure tool.
 */
export const BALANCE_GEOMETRY: Readonly<Record<PictureKind, Readonly<Record<PanFrames, BalanceGeometry>>>> = {
  'five-frame': both('five-frame'),
  'ten-frame': both('ten-frame'),
  'two-ten-frames': both('two-ten-frames'),
};

/**
 * How a box `width` by `height` px holds the scale best: the way the frames sit that draws the counters
 * largest (within 20, side by side on a wide, low box; one over the other on a tall one), the scale in px
 * per unit, and a counter's diameter in px.
 */
export function fitBalance(kind: PictureKind, width: number, height: number): { readonly frames: PanFrames; readonly scale: number; readonly counter: number } {
  const fit = (f: PanFrames) => {
    const g = BALANCE_GEOMETRY[kind][f];
    const scale = Math.min(width / g.width, height / g.height);
    return { frames: f, scale, counter: g.counter * scale };
  };
  const over = fit('over');
  if (FRAMES[kind] === 1) return over;
  const beside = fit('beside');
  return beside.scale > over.scale ? beside : over;
}

// ---------------------------------------------------------------------------------------------------------
// Layout

function checkCount(n: number, what: string): void {
  if (!Number.isInteger(n) || n < 0) throw new RangeError(`${what} must be a whole number, not ${n}`);
}

function panLayout(kind: PictureKind, p: PanInput): PanLayout {
  checkCount(p.count, 'a pan’s count');
  if (p.count > capacity(kind)) throw new RangeError(`a ${kind} pan cannot hold ${p.count}`);
  if (p.total !== null) checkCount(p.total, 'a total');
  return { count: p.count, covered: p.covered, total: p.total, frames: layoutFrame(kind, p.count).frames };
}

export function layoutBalance(kind: PictureKind, first: PanInput, second: PanInput, frames: PanFrames = 'over'): BalanceLayout {
  return { kind, frames: FRAMES[kind] === 2 ? frames : 'over', first: panLayout(kind, first), second: panLayout(kind, second) };
}

/** The beam let go: tipped toward the side with more, or balanced. */
export function beamFor(first: number, second: number): Exclude<BeamState, 'held'> {
  return first > second ? 'first' : first < second ? 'second' : 'balanced';
}

// ---------------------------------------------------------------------------------------------------------
// Drawing

const SVG_NS = 'http://www.w3.org/2000/svg';

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** A number for an attribute or a style: two decimals at most, never "-0". */
function n(v: number): string {
  return String(Math.round(v * 100) / 100 + 0);
}

function trayPath(x: number, top: number, bottom: number, w: number): string {
  const inset = (bottom - top) * 1.2;
  return `M${n(x - w / 2)} ${n(top)} L${n(x + w / 2)} ${n(top)} L${n(x + w / 2 - inset)} ${n(bottom)} L${n(x - w / 2 + inset)} ${n(bottom)} Z`;
}

function drawPan(doc: Document, g: BalanceGeometry, side: Side, p: PanLayout, lit: boolean): SVGGElement {
  const pg = g.pans[side === 'first' ? 0 : 1];
  const x = pg.x;
  const panW = pg.highlight.width - 2 * HIGHLIGHT_PAD;
  const group = el(doc, 'g', { 'data-pan': side, class: 'balance-pan' });
  const h = pg.highlight;
  group.appendChild(
    el(doc, 'rect', { 'data-highlight': '', x: n(h.x), y: n(h.y), width: n(h.width), height: n(h.height), rx: 30, fill: HIGHLIGHT_FILL, stroke: HIGHLIGHT_EDGE, 'stroke-width': 5, visibility: lit ? 'visible' : 'hidden' }),
  );
  // The hanger: a rod from the beam's end down to a bar, and a cord from each end of the bar to the tray.
  group.appendChild(el(doc, 'line', { x1: n(x), y1: g.pivot.y, x2: n(x), y2: g.barY, stroke: FRAME_LINE, 'stroke-width': STROKE, 'stroke-linecap': 'round' }));
  group.appendChild(el(doc, 'rect', { x: n(x - panW / 2), y: g.barY - BAR_T / 2, width: n(panW), height: BAR_T, rx: BAR_T / 2, fill: FRAME_LINE }));
  for (const dx of [-1, 1]) {
    const cx = x + dx * (panW / 2 - 8);
    group.appendChild(el(doc, 'line', { x1: n(cx), y1: g.barY, x2: n(cx), y2: g.trayTop, stroke: FRAME_LINE, 'stroke-width': 4 }));
  }
  group.appendChild(el(doc, 'path', { d: trayPath(x, g.trayTop, g.trayBottom, panW), fill: '#ffffff', stroke: FRAME_LINE, 'stroke-width': STROKE, 'stroke-linejoin': 'round' }));
  // The frames: every box, the empty ones too.
  const rows = p.frames[0]?.length ?? 1;
  const boxes = el(doc, 'g', { 'data-boxes': '' });
  const counters = el(doc, 'g', { 'data-counters': '' });
  p.frames.forEach((frame, f) => {
    const o = pg.origins[f]!;
    boxes.appendChild(board(doc, o.x, o.y, 5 * CELL, rows * CELL));
    frame.forEach((row, r) =>
      row.forEach((cell, c) => {
        const bx = o.x + c * CELL;
        const by = o.y + r * CELL;
        boxes.appendChild(well(doc, bx, by, CELL));
        // Under a cover nothing is drawn: the group is there, empty, whatever the count.
        if (p.covered || cell === 'empty' || cell === 'more') return;
        counter(doc, counters, cell, bx + CELL / 2, by + CELL / 2, RADIUS, cell === 'ten' ? TENS_COLOUR : ONES_COLOUR);
      }),
    );
  });
  group.appendChild(boxes);
  group.appendChild(counters);
  const fr = pg.frames;
  group.appendChild(el(doc, 'rect', { 'data-cover': '', x: n(fr.x - 8), y: n(fr.y - 8), width: n(fr.width + 16), height: n(fr.height + 16), rx: 26, fill: COVER_COLOUR, visibility: p.covered ? 'visible' : 'hidden' }));
  return group;
}

/** Draws the scale in a beam state, with one side highlighted or none. */
export function renderBalance(doc: Document, layout: BalanceLayout, options: BalanceOptions): SVGSVGElement {
  const g = BALANCE_GEOMETRY[layout.kind][layout.frames];
  const cx = g.pivot.x;
  const svg = el(doc, 'svg', { viewBox: `0 0 ${n(g.width)} ${n(g.height)}`, role: 'img', class: 'balance', 'data-kind': layout.kind, 'data-frames': layout.frames });
  svg.setAttribute('aria-hidden', 'true');

  // The ground.
  const ground = el(doc, 'g', { 'data-ground': '' });
  ground.appendChild(el(doc, 'rect', { x: MARGIN / 2, y: g.floorY - GROUND_T / 2, width: n(g.width - MARGIN), height: GROUND_T, rx: GROUND_T / 2, fill: STAND_FILL }));
  svg.appendChild(ground);

  // The two stands that prop the pans while the beam is held.
  for (const [i, side] of (['first', 'second'] as const).entries()) {
    const stand = el(doc, 'g', { 'data-stand': side, class: 'balance-stand' });
    stand.appendChild(el(doc, 'rect', { x: n(g.pans[i]!.x - STAND_W / 2), y: g.trayBottom, width: STAND_W, height: g.floorY - g.trayBottom, rx: 10, fill: STAND_FILL, stroke: FRAME_LINE, 'stroke-width': STROKE }));
    svg.appendChild(stand);
  }

  // The post on its foot, and the plate with the mark the pointer stands in when balanced.
  const post = el(doc, 'g', { 'data-post': '' });
  post.appendChild(el(doc, 'rect', { x: n(cx - POST_W / 2), y: g.pivot.y, width: POST_W, height: g.floorY - g.pivot.y, fill: STAND_FILL, stroke: FRAME_LINE, 'stroke-width': STROKE }));
  post.appendChild(
    el(doc, 'path', { d: `M${n(cx - FOOT_W / 2)} ${g.floorY} L${n(cx - FOOT_W / 2 + 40)} ${g.floorY - FOOT_H} L${n(cx + FOOT_W / 2 - 40)} ${g.floorY - FOOT_H} L${n(cx + FOOT_W / 2)} ${g.floorY} Z`, fill: FRAME_LINE, 'stroke-linejoin': 'round' }),
  );
  post.appendChild(el(doc, 'rect', { x: n(g.plate.x), y: g.plate.y, width: g.plate.width, height: g.plate.height, rx: 20, fill: '#ffffff', stroke: FRAME_LINE, 'stroke-width': STROKE }));
  post.appendChild(el(doc, 'rect', { 'data-mark': '', x: n(g.mark.x), y: n(g.mark.y), width: g.mark.width, height: g.mark.height, rx: 10, fill: WELL_FILL, stroke: FRAME_LINE, 'stroke-width': 5 }));
  svg.appendChild(post);

  svg.appendChild(drawPan(doc, g, 'first', layout.first, options.highlight === 'first'));
  svg.appendChild(drawPan(doc, g, 'second', layout.second, options.highlight === 'second'));

  // The beam, with the pointer that hangs from the pivot into the mark. It turns as one.
  const beam = el(doc, 'g', { 'data-beam-arm': '', class: 'balance-beam' });
  const tipY = g.mark.y + g.mark.height - 8;
  beam.appendChild(
    el(doc, 'path', { class: 'balance-pointer', d: `M${n(cx - 11)} ${g.pivot.y} L${n(cx + 11)} ${g.pivot.y} L${n(cx)} ${n(tipY)} Z`, fill: '#ffffff', stroke: FRAME_LINE, 'stroke-width': 5, 'stroke-linejoin': 'round' }),
  );
  beam.appendChild(el(doc, 'rect', { x: n(cx - g.beamReach), y: g.pivot.y - BEAM_T / 2, width: n(2 * g.beamReach), height: BEAM_T, rx: BEAM_T / 2, fill: FRAME_LINE }));
  for (const x of [g.pans[0].x, g.pans[1].x]) beam.appendChild(el(doc, 'circle', { cx: n(x), cy: g.pivot.y, r: KNOB_R, fill: '#ffffff', stroke: FRAME_LINE, 'stroke-width': 5 }));
  svg.appendChild(beam);
  svg.appendChild(el(doc, 'circle', { 'data-pivot': '', cx: n(cx), cy: g.pivot.y, r: PIVOT_R, fill: '#ffffff', stroke: FRAME_LINE, 'stroke-width': STROKE }));

  // Each total's slot under its pan: there whether or not a number is in it.
  const totals = el(doc, 'g', { 'data-totals': '' });
  for (const [i, side] of (['first', 'second'] as const).entries()) {
    const t = g.totals[i]!;
    const text = el(doc, 'text', { 'data-total': side, class: 'balance-total', x: n(t.x), y: n(t.baseline), 'font-size': TOTAL_FONT, 'font-weight': 800, 'text-anchor': 'middle', fill: FRAME_LINE });
    const value = side === 'first' ? layout.first.total : layout.second.total;
    text.textContent = value === null ? '' : String(value);
    totals.appendChild(text);
  }
  svg.appendChild(totals);

  setBeam(svg, options.beam);
  return svg;
}

/**
 * Puts a drawn scale in a beam state in place: only attributes change (the state as `data-beam` on the
 * picture and on each moving group, and their inline transforms and opacities), so a stylesheet can
 * transition them. The result is the page `renderBalance` draws in that state.
 */
export function setBeam(svg: SVGSVGElement, beam: BeamState): void {
  const kind = svg.getAttribute('data-kind') as PictureKind;
  const frames = svg.getAttribute('data-frames') as PanFrames;
  const g = BALANCE_GEOMETRY[kind][frames];
  const deg = beam === 'first' ? -TILT_DEGREES : beam === 'second' ? TILT_DEGREES : 0;
  const rad = (deg * Math.PI) / 180;
  const held = beam === 'held';
  svg.setAttribute('data-beam', beam);
  const arm = svg.querySelector('.balance-beam')!;
  arm.setAttribute('data-beam', beam);
  arm.setAttribute('style', `transform-origin: ${n(g.pivot.x)}px ${n(g.pivot.y)}px; transform: rotate(${deg}deg)`);
  for (const [i, side] of (['first', 'second'] as const).entries()) {
    // The pan's hanging point turns with the beam; the pan follows it and stays flat.
    const s = i === 0 ? -1 : 1;
    const pan = svg.querySelector(`[data-pan="${side}"]`)!;
    pan.setAttribute('data-beam', beam);
    pan.setAttribute('style', `transform: translate(${n(s * g.arm * (Math.cos(rad) - 1))}px, ${n(s * g.arm * Math.sin(rad))}px)`);
    // Let go, the stand folds down into the ground and fades.
    const stand = svg.querySelector(`[data-stand="${side}"]`)!;
    stand.setAttribute('data-beam', beam);
    stand.setAttribute('style', `transform-origin: ${n(g.pans[i]!.x)}px ${n(g.floorY)}px; transform: scale(1, ${held ? 1 : 0}); opacity: ${held ? 1 : 0}`);
  }
  const pointer = svg.querySelector('.balance-pointer')!;
  pointer.setAttribute('data-beam', beam);
  pointer.setAttribute('style', `opacity: ${held ? 0 : 1}`);
  svg.querySelector('[data-mark]')!.setAttribute('fill', beam === 'balanced' ? FRAME_LINE : WELL_FILL);
}

// ---------------------------------------------------------------------------------------------------------
// The verdict keys' small scales: always the same, whatever the question.

function keyPicture(tipped: boolean): string {
  const W = 140;
  const H = 96;
  const cx = W / 2;
  const py = 24;
  const arm = 48;
  const half = 21;
  const barY = py + 16;
  const trayTop = barY + 14;
  const floor = H - 4;
  const deg = tipped ? -TILT_DEGREES : 0;
  const rad = (deg * Math.PI) / 180;
  const ink = FRAME_LINE;
  const pan = (s: number) => {
    const x = cx + s * arm;
    const dx = s * arm * (Math.cos(rad) - 1);
    const dy = s * arm * Math.sin(rad);
    return (
      `<g transform="translate(${n(dx)} ${n(dy)})">` +
      `<line x1="${x}" y1="${py}" x2="${x}" y2="${barY}" stroke="${ink}" stroke-width="2.5"/>` +
      `<rect x="${x - half}" y="${barY - 1.5}" width="${2 * half}" height="3" rx="1.5" fill="${ink}"/>` +
      `<line x1="${x - half + 2}" y1="${barY}" x2="${x - half + 2}" y2="${trayTop}" stroke="${ink}" stroke-width="2"/>` +
      `<line x1="${x + half - 2}" y1="${barY}" x2="${x + half - 2}" y2="${trayTop}" stroke="${ink}" stroke-width="2"/>` +
      `<path d="${trayPath(x, trayTop, trayTop + 7, 2 * half + 4)}" fill="#ffffff" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>` +
      `</g>`
    );
  };
  const plateTop = py + 14;
  return (
    `<svg xmlns="${SVG_NS}" viewBox="0 0 ${W} ${H}" class="balance-key" data-key="${tipped ? 'tipped' : 'balanced'}" aria-hidden="true" focusable="false">` +
    `<rect x="${cx - 3.5}" y="${py}" width="7" height="${floor - py}" fill="${STAND_FILL}" stroke="${ink}" stroke-width="2.5"/>` +
    `<path d="M${cx - 26} ${floor} L${cx - 18} ${floor - 7} L${cx + 18} ${floor - 7} L${cx + 26} ${floor} Z" fill="${ink}"/>` +
    `<rect x="${cx - 11}" y="${plateTop}" width="22" height="24" rx="5" fill="#ffffff" stroke="${ink}" stroke-width="2.5"/>` +
    `<rect data-mark="" x="${cx - 4.5}" y="${plateTop + 4}" width="9" height="16" rx="3" fill="${tipped ? WELL_FILL : ink}" stroke="${ink}" stroke-width="2"/>` +
    pan(-1) +
    pan(1) +
    `<g data-key-beam="" transform="rotate(${deg} ${cx} ${py})">` +
    `<path d="M${cx - 3.5} ${py} L${cx + 3.5} ${py} L${cx} ${plateTop + 18} Z" fill="#ffffff" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>` +
    `<rect x="${cx - arm - 5}" y="${py - 3.5}" width="${2 * arm + 10}" height="7" rx="3.5" fill="${ink}"/>` +
    `</g>` +
    `<circle cx="${cx}" cy="${py}" r="5" fill="#ffffff" stroke="${ink}" stroke-width="2.5"/>` +
    `</svg>`
  );
}

const KEY_BALANCED = keyPicture(false);
const KEY_TIPPED = keyPicture(true);

/** The small balanced scale for the "true" key: flat, its pointer in the filled mark. SVG markup, sized by the key's stylesheet. */
export function balanceKeyBalanced(): string {
  return KEY_BALANCED;
}

/** The small tipped scale for the "false" key: always tipped the same way, by `TILT_DEGREES`. SVG markup. */
export function balanceKeyTipped(): string {
  return KEY_TIPPED;
}
