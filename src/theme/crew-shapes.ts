/**
 * The shapes the Sky crew is drawn from (crew.ts): limbs swept along a curve, and marks laid
 * inside a limb by its own width, so a stripe or a belly never leaves the body it is on,
 * however the body is posed. Plain geometry to SVG path text; no clip paths and no ids, so a
 * drawing can be made flat (sticker.ts, flatSticker) and repeat on a page as it is.
 */

/** A point; the third number is the limb's half-width there. */
export type P = readonly [x: number, y: number, r: number];

const n1 = (n: number) => String(Math.round(n * 10) / 10);
const at = (p: P) => `${n1(p[0])} ${n1(p[1])}`;

/** Move, turn (degrees) and scale points. */
export const place = (x: number, y: number, deg = 0, s = 1) => {
  const c = Math.cos((deg * Math.PI) / 180) * s;
  const n = Math.sin((deg * Math.PI) / 180) * s;
  return (points: readonly P[]): P[] => points.map((p) => [x + p[0] * c - p[1] * n, y + p[0] * n + p[1] * c, p[2] * s]);
};
export type Placed = ReturnType<typeof place>;

/** A straight-sided closed shape. */
export const poly = (points: readonly P[]): string => `M${points.map(at).join('L')}Z`;

/** A smooth closed shape through the points, written in steps from each point to the next, which keeps the text short. */
export function smooth(points: readonly P[]): string {
  const n = points.length;
  const tenth = (v: number) => Math.round(v * 10) / 10;
  let [x, y] = [tenth(points[0]![0]), tenth(points[0]![1])];
  let d = `M${x} ${y}`;
  const step = (px: number, py: number) => `${n1(px - x)} ${n1(py - y)}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [points[(i + n - 1) % n]!, points[i]!, points[(i + 1) % n]!, points[(i + 2) % n]!];
    d += `c${step(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} ${step(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} ${step(c[0], c[1])}`;
    [x, y] = [tenth(c[0]), tenth(c[1])];
  }
  return `${d}Z`;
}

/** Points along a smooth curve through the control points, `k` to each stretch. */
export function sample(ctrl: readonly P[], k: number): P[] {
  const out: P[] = [];
  const last = ctrl.length - 1;
  for (let i = 0; i < last; i++) {
    const [a, b, c, e] = [ctrl[Math.max(0, i - 1)]!, ctrl[i]!, ctrl[i + 1]!, ctrl[Math.min(last, i + 2)]!];
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const mix = (q: 0 | 1 | 2) =>
        0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t * t * t);
      out.push([mix(0), mix(1), mix(2)]);
    }
  }
  return [...out, ctrl[last]!];
}

/** The unit normal of a sampled curve at a point: `side` 1 is to the right of its direction on the screen. */
function normal(s: readonly P[], i: number): readonly [number, number] {
  const a = s[Math.max(0, i - 1)]!;
  const b = s[Math.min(s.length - 1, i + 1)]!;
  const h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / h, (b[0] - a[0]) / h];
}

/** A limb: a tube along the curve, as wide as the points say, with round ends. */
export function limb(ctrl: readonly P[], k = 3): string {
  const s = sample(ctrl, k);
  const side = (m: 1 | -1) =>
    s.map((p, i): P => {
      const [nx, ny] = normal(s, i);
      const r = Math.max(0.6, p[2]) * m;
      return [p[0] + nx * r, p[1] + ny * r, 0];
    });
  const cap = (end: P, from: P): P[] => {
    const h = Math.hypot(end[0] - from[0], end[1] - from[1]) || 1;
    const [dx, dy] = [(end[0] - from[0]) / h, (end[1] - from[1]) / h];
    const r = Math.max(0.6, end[2]);
    return (r < 3 ? [0] : r < 12 ? [0.8, 0, -0.8] : [1, 0.5, 0, -0.5, -1]).map((t) => [
      end[0] + r * (dx * Math.cos(t) - dy * Math.sin(t)),
      end[1] + r * (dy * Math.cos(t) + dx * Math.sin(t)),
      0,
    ]);
  };
  return smooth([...side(1), ...cap(s.at(-1)!, s.at(-2)!), ...side(-1).reverse(), ...cap(s[0]!, s[1]!)]);
}

/** Half the ink line and a little: marks stop this far inside a limb's edge, so the line stays whole. */
const INSET = 3;
const FINE = 12;

/** The spot on a limb at `t` (0 to 1 along it), `out` of its half-width to one side (-1 to 1). */
function spot(s: readonly P[], t: number, out: number): P {
  const i = Math.max(0, Math.min(s.length - 1, Math.round(t * (s.length - 1))));
  const [nx, ny] = normal(s, i);
  const p = s[i]!;
  const r = out * Math.max(0, p[2] - INSET);
  return [p[0] + nx * r, p[1] + ny * r, 0];
}

/** A band along one side of a limb, from `t0` to `t1`, between two parts of its half-width: a belly, or the line round it. */
export function band(ctrl: readonly P[], t0: number, t1: number, from: number, to: number): string {
  const s = sample(ctrl, FINE);
  const steps = Array.from({ length: 9 }, (_, i) => t0 + ((t1 - t0) * i) / 8);
  const side = (out: number) => steps.map((t) => spot(s, t, out));
  return `M${[...side(from), ...side(to).reverse()].map(at).join('L')}Z`;
}

/** A brush stripe from a limb's edge inwards: wide at the edge, a point at its tip, which leans along the limb by `lean`. */
export function stripe(ctrl: readonly P[], t: number, side: 1 | -1, wide: number, deep: number, lean = 0): string {
  const s = sample(ctrl, FINE);
  const [a, b, tip] = [spot(s, t - wide / 2, side), spot(s, t + wide / 2, side), spot(s, t + lean, side * (1 - deep))];
  const mid = (p: P, w: number): P => [(p[0] + tip[0]) / 2 + (b[0] - a[0]) * w, (p[1] + tip[1]) / 2 + (b[1] - a[1]) * w, 0];
  return `M${at(a)}Q${at(mid(a, -0.1))} ${at(tip)}Q${at(mid(b, 0.3))} ${at(b)}Z`;
}

/** The end of a limb from `t` on, just inside its line: a muzzle. */
export function tip(ctrl: readonly P[], t: number): string {
  const s = sample(ctrl, 4);
  return limb(s.slice(Math.round(t * (s.length - 1))).map((p): P => [p[0], p[1], p[2] - INSET]), 1);
}

/** One spike standing on a limb's edge at `t`: a triangle, its base under the limb's line. */
export function spike(ctrl: readonly P[], t: number, side: 1 | -1, high: number): string {
  const s = sample(ctrl, FINE);
  const i = Math.round(t * (s.length - 1));
  const [nx, ny] = normal(s, i);
  const p = s[i]!;
  const e = p[2] - 8;
  const spot3 = (along: number, out: number): P => [p[0] + nx * side * (e + out) + ny * along, p[1] + ny * side * (e + out) - nx * along, 0];
  return poly([spot3(-high * 0.65, 0), spot3(-high * 0.2 * side, high + 6), spot3(high * 0.65, 0)]);
}

/** An open curve through the points. */
export const curve = (points: readonly P[]): string => `M${sample(points, 4).map(at).join('L')}`;

/** An ellipse's outline, as points to place. */
export const oval = (x: number, y: number, rx: number, ry: number): P[] =>
  Array.from({ length: 8 }, (_, i) => [x + rx * Math.cos((i * Math.PI) / 4), y + ry * Math.sin((i * Math.PI) / 4), 0]);

/** Locks of hair side by side along a curve, front lock first: each narrows to a point, and they end unevenly. */
export function locks(ctrl: readonly P[], count: number, wide: number, step: number): string[] {
  const s = sample(ctrl, 2);
  return Array.from({ length: count }, (_, i) => {
    const long = Math.max(4, Math.round(s.length * (1 - 0.05 * ((i * 2) % count))));
    return limb(
      s.slice(0, long).map((p, j): P => {
        const [nx, ny] = normal(s, j);
        const g = j / long;
        const o = i * step * Math.min(1, 0.35 + g * 1.6);
        return [p[0] + nx * o, p[1] + ny * o, wide * Math.max(0.05, Math.min(1, 0.7 + g) * (g > 0.6 ? (1 - g) / 0.4 : 1))];
      }),
      1,
    );
  });
}
