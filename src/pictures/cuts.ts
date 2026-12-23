/**
 * A shape a child cuts into parts (Equal cuts; docs/teaching/equal-cuts.md): the maths of the cuts, with no drawing.
 *
 * A bar or a square is cut by lines right across it, down (`x`) or across (`y`). A circle is cut from its middle:
 * for thirds a cut runs from the middle to the edge, and for halves and fourths it runs right through the middle, as
 * a child draws them. All places are in the drawing's own units (CUT_BOX).
 */
export type CutWhole = 'bar' | 'square' | 'circle';

/** One cut: `x` and `y` are how far across or down the shape, 0 to 1; `turn` is an angle, in degrees clockwise from the top. */
export interface Cut {
  readonly on: 'x' | 'y' | 'turn';
  readonly at: number;
}

export interface CutBoard {
  readonly whole: CutWhole;
  /** How many equal parts are asked for. */
  readonly parts: 2 | 3 | 4;
  /** How big the shape is drawn: 1 the smallest, 3 the largest. */
  readonly size: 1 | 2 | 3;
}

export interface CutPart {
  /** Its share of the shape: all the parts' shares make 1. */
  readonly share: number;
  /** Its outline, as path data. */
  readonly outline: string;
  readonly middle: readonly [number, number];
  /** The way it moves when the parts are spread, as a unit or so each way. */
  readonly away: readonly [number, number];
  holds(x: number, y: number): boolean;
}

/** The drawing's box; the shape is centred in it, with room round it for the ends of the cuts. */
export const CUT_BOX = { width: 360, height: 226 } as const;
const MIDDLE = [CUT_BOX.width / 2, CUT_BOX.height / 2] as const;
const SCALE = { 1: 0.76, 2: 0.88, 3: 1 } as const;
const FULL = { bar: [300, 92], square: [178, 178], circle: [178, 178] } as const;

/** How far a part may be from its equal share and still count as equal (judgement: a child's finger is not a ruler). */
export const EQUAL_WITHIN = 0.16;
/** The most cuts a shape takes: one more than any question needs, so a miscount can be made and seen. */
export const MOST_CUTS = 5;

export interface Frame {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export function wholeFrame({ whole, size }: CutBoard): Frame {
  const [w, h] = FULL[whole].map((v) => v * SCALE[size]) as [number, number];
  return { x: MIDDLE[0] - w / 2, y: MIDDLE[1] - h / 2, w, h };
}

/** Whether a circle's cuts run right through the middle, making two spokes each. */
const through = (b: CutBoard) => b.parts !== 3;
const turned = (a: number) => ((a % 360) + 360) % 360;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** The point at angle `a` and distance `r` from the circle's middle. */
export function onCircle(a: number, r: number): [number, number] {
  const t = ((a - 90) * Math.PI) / 180;
  return [MIDDLE[0] + r * Math.cos(t), MIDDLE[1] + r * Math.sin(t)];
}

/** Two cuts in one place are one cut: the places cut, in order. */
function places(list: readonly number[]): number[] {
  return [...list].sort((a, b) => a - b).filter((v, i, all) => i === 0 || v - all[i - 1]! > 1e-6);
}

function spokes(b: CutBoard, cuts: readonly Cut[]): number[] {
  return places(cuts.filter((c) => c.on === 'turn').flatMap((c) => (through(b) ? [turned(c.at), turned(c.at + 180)] : [turned(c.at)])));
}

/** The parts the cuts make. */
export function cutParts(b: CutBoard, cuts: readonly Cut[]): CutPart[] {
  const f = wholeFrame(b);
  if (b.whole === 'circle') {
    const r = f.w / 2;
    const at = spokes(b, cuts);
    const [cx, cy] = MIDDLE;
    if (at.length < 2) {
      const [x, y] = [r1(cx), r1(cy)];
      return [{ share: 1, outline: `M${x} ${r1(cy - r)}A${r1(r)} ${r1(r)} 0 1 1 ${x} ${r1(cy + r)}A${r1(r)} ${r1(r)} 0 1 1 ${x} ${r1(cy - r)}Z`, middle: [x, y], away: [0, 0], holds: () => true }];
    }
    return at.map((from, i) => {
      const to = i + 1 < at.length ? at[i + 1]! : at[0]! + 360;
      const [p, q] = [onCircle(from, r), onCircle(to, r)];
      const [mx, my] = onCircle((from + to) / 2, r * 0.58);
      const [ax, ay] = onCircle((from + to) / 2, 1);
      return {
        share: (to - from) / 360,
        outline: `M${r1(cx)} ${r1(cy)}L${r1(p[0])} ${r1(p[1])}A${r1(r)} ${r1(r)} 0 ${to - from > 180 ? 1 : 0} 1 ${r1(q[0])} ${r1(q[1])}Z`,
        middle: [mx, my],
        away: [ax - cx, ay - cy],
        holds: (x, y) => turned(angleAt(x, y) - from) < to - from,
      };
    });
  }
  const xs = [0, ...places(cuts.filter((c) => c.on === 'x').map((c) => c.at)), 1];
  const ys = [0, ...places(cuts.filter((c) => c.on === 'y').map((c) => c.at)), 1];
  const out: CutPart[] = [];
  for (let row = 0; row + 1 < ys.length; row++) {
    for (let col = 0; col + 1 < xs.length; col++) {
      const [x0, x1, y0, y1] = [f.x + xs[col]! * f.w, f.x + xs[col + 1]! * f.w, f.y + ys[row]! * f.h, f.y + ys[row + 1]! * f.h];
      out.push({
        share: (xs[col + 1]! - xs[col]!) * (ys[row + 1]! - ys[row]!),
        outline: `M${r1(x0)} ${r1(y0)}H${r1(x1)}V${r1(y1)}H${r1(x0)}Z`,
        middle: [(x0 + x1) / 2, (y0 + y1) / 2],
        away: [col - (xs.length - 2) / 2, row - (ys.length - 2) / 2],
        holds: (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1,
      });
    }
  }
  return out;
}

export type CutVerdict = 'equal' | 'unequal' | 'other-count';

/** What the cuts make: the parts asked for and all the same size, the right number but not equal, or another number. */
export function judgeCuts(b: CutBoard, cuts: readonly Cut[]): CutVerdict {
  const parts = cutParts(b, cuts);
  if (parts.length !== b.parts) return 'other-count';
  return parts.every((p) => Math.abs(p.share * b.parts - 1) <= EQUAL_WITHIN) ? 'equal' : 'unequal';
}

/** Equal cuts made exactly equal, kept the way the child made them (across or down, and a circle's first cut). */
export function tidyCuts(b: CutBoard, cuts: readonly Cut[]): Cut[] {
  if (b.whole === 'circle') {
    const at = spokes(b, cuts);
    const first = at[0] ?? 0;
    const each = 360 / b.parts;
    return Array.from({ length: through(b) ? b.parts / 2 : b.parts }, (_, i) => ({ on: 'turn', at: turned(first + i * each) }));
  }
  return (['x', 'y'] as const).flatMap((on) => {
    const n = places(cuts.filter((c) => c.on === on).map((c) => c.at)).length;
    return Array.from({ length: n }, (_, i) => ({ on, at: (i + 1) / (n + 1) }));
  });
}

/** The cuts the game itself shows: a bar cut down, a square's fourths across and down, a circle's from the top. */
export function standardCuts(b: CutBoard, across = false): Cut[] {
  if (b.whole === 'circle') return tidyCuts(b, []);
  if (b.whole === 'square' && b.parts === 4 && !across) return [{ on: 'x', at: 0.5 }, { on: 'y', at: 0.5 }];
  return Array.from({ length: b.parts - 1 }, (_, i) => ({ on: across ? 'y' : 'x', at: (i + 1) / b.parts }));
}

/** The angle of a point round the circle's middle. */
export function angleAt(x: number, y: number): number {
  return turned((Math.atan2(y - MIDDLE[1], x - MIDDLE[0]) * 180) / Math.PI + 90);
}

/** A cut's line: its handle end first, then its other end. Both reach a little past the shape (a third's ends in the middle). */
export function cutLine(b: CutBoard, c: Cut): readonly [readonly [number, number], readonly [number, number]] {
  const f = wholeFrame(b);
  const past = 9;
  if (c.on === 'turn') {
    const r = f.w / 2 + past;
    return [onCircle(c.at, r), through(b) ? onCircle(c.at + 180, r) : MIDDLE];
  }
  if (c.on === 'x') return [[f.x + c.at * f.w, f.y + f.h + past], [f.x + c.at * f.w, f.y - past]];
  return [[f.x + f.w + past, f.y + c.at * f.h], [f.x - past, f.y + c.at * f.h]];
}

/** Whether a point is on the shape, or near enough to be meant for it. */
export function onWhole(b: CutBoard, x: number, y: number): boolean {
  const f = wholeFrame(b);
  const near = 26;
  if (b.whole === 'circle') {
    const r = Math.hypot(x - MIDDLE[0], y - MIDDLE[1]);
    return r >= 12 && r <= f.w / 2 + near;
  }
  return x >= f.x - near && x <= f.x + f.w + near && y >= f.y - near && y <= f.y + f.h + near;
}

/** The cut a press or a drag at a point means, along `on` (a circle has only turns). Kept off the very edge. */
export function cutAt(b: CutBoard, on: 'x' | 'y', x: number, y: number): Cut {
  if (b.whole === 'circle') return { on: 'turn', at: angleAt(x, y) };
  const f = wholeFrame(b);
  const share = on === 'x' ? (x - f.x) / f.w : (y - f.y) / f.h;
  return { on, at: Math.min(0.96, Math.max(0.04, share)) };
}

/** How far a point is from a cut, in the drawing's units. */
export function farFrom(b: CutBoard, c: Cut, x: number, y: number): number {
  const f = wholeFrame(b);
  if (c.on === 'x') return Math.abs(f.x + c.at * f.w - x);
  if (c.on === 'y') return Math.abs(f.y + c.at * f.h - y);
  const all = through(b) ? 180 : 360;
  const d = Math.abs(turned(c.at) - angleAt(x, y)) % all;
  return (Math.min(d, all - d) * Math.PI * Math.hypot(x - MIDDLE[0], y - MIDDLE[1])) / 180;
}

/**
 * How near a line let go beside another is taken to be the same cut, in the drawing's units along the edge: closer, and
 * the two are drawn as one line, so the child would see fewer parts than the cuts make.
 */
export const SAME_CUT = 12;

/** The cuts once the one at `i` is let go: it goes if it was put on top of another. The same list when none does. */
export function settleCut(b: CutBoard, cuts: readonly Cut[], i: number): readonly Cut[] {
  const c = cuts[i];
  if (!c) return cuts;
  const f = wholeFrame(b);
  const [x, y] = c.on === 'turn' ? onCircle(c.at, f.w / 2) : [f.x + c.at * f.w, f.y + c.at * f.h];
  return cuts.some((o, j) => j !== i && o.on === c.on && farFrom(b, o, x, y) < SAME_CUT) ? cuts.filter((_, j) => j !== i) : cuts;
}

/**
 * The cuts that would make equal parts, for the dots that help. They run the way the child's own cuts do or, with none
 * made, the way the next one will (`next`). A circle has one for each end of a cut.
 */
export function guideCuts(b: CutBoard, cuts: readonly Cut[], next = false): Cut[] {
  if (b.whole === 'circle') return Array.from({ length: b.parts }, (_, i) => ({ on: 'turn', at: (i * 360) / b.parts }));
  const across = cuts.length === 0 ? next : cuts.every((c) => c.on === 'y');
  const mixed = b.whole === 'square' && b.parts === 4 && (cuts.length < 2 || new Set(cuts.map((c) => c.on)).size > 1);
  return standardCuts(b, across && !mixed);
}

/** The dots that mark where equal parts end: on the edge, one for each of guideCuts. */
export function guideDots(b: CutBoard, cuts: readonly Cut[], next = false): (readonly [number, number])[] {
  const f = wholeFrame(b);
  return guideCuts(b, cuts, next).map((c) => (c.on === 'turn' ? onCircle(c.at, f.w / 2) : c.on === 'x' ? [f.x + c.at * f.w, f.y] : [f.x, f.y + c.at * f.h]));
}
