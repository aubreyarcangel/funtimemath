/**
 * The flight's canvas paint: the Sky Tiger's printed fur and stripes, the gold feathers, the
 * clouds, the moon, the nest and the egg. Each painter returns a canvas; materials.ts makes it a
 * texture. Everything is drawn in code; no image is loaded.
 */

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};
export const ease = (t: number) => {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

/** The print's colours: orange fur, cream, a gold edge between them, ink, and the gold foil of the wings, horn and glasses. */
export const COL = {
  orange: '#ff681b',
  cream: '#fff2d7',
  gold: '#f0c443',
  ink: '#17110f',
  foil: '#dcc185',
  foilLt: '#f3e3b0',
  foilDk: '#b8964f',
} as const;

type Ctx = CanvasRenderingContext2D;
type Pt = readonly [number, number];

export interface Painter {
  readonly canvas: (w: number, h: number) => { readonly c: HTMLCanvasElement; readonly x: Ctx };
}

export function painter(doc: Document): Painter {
  return {
    canvas(w, h) {
      const c = doc.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d');
      if (!x) throw new Error('no 2D canvas');
      return { c, x };
    },
  };
}

/** Screen-print grain: paper specks in the ink, ink specks in the paper. */
function grain(x: Ctx, w: number, h: number, amt: number, seed: number) {
  const r = rng(seed);
  const id = x.getImageData(0, 0, w, h);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const v = r();
    if (v < amt) {
      const k = 0.18 + 0.3 * r();
      d[i] = d[i]! + (255 - d[i]!) * k;
      d[i + 1] = d[i + 1]! + (246 - d[i + 1]!) * k;
      d[i + 2] = d[i + 2]! + (226 - d[i + 2]!) * k;
    } else if (v > 1 - amt * 0.7) {
      const k = 0.72 + 0.2 * r();
      d[i] = d[i]! * k;
      d[i + 1] = d[i + 1]! * k;
      d[i + 2] = d[i + 2]! * k;
    }
  }
  x.putImageData(id, 0, 0);
}

/** A tapered brush stroke along a polyline; `prof(t)` scales the width. */
function taper(x: Ctx, pts: readonly Pt[], w: number, prof?: (t: number) => number) {
  const n = pts.length;
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(n - 1, i + 1)]!;
    let dx = b[0] - a[0];
    let dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    const hw = (w * (prof ? prof(t) : 1)) / 2;
    const p = pts[i]!;
    L.push([p[0] - dy * hw, p[1] + dx * hw]);
    R.push([p[0] + dy * hw, p[1] - dx * hw]);
  }
  x.beginPath();
  x.moveTo(L[0]![0], L[0]![1]);
  for (let i = 1; i < n; i++) x.lineTo(L[i]![0], L[i]![1]);
  for (let i = n - 1; i >= 0; i--) x.lineTo(R[i]![0], R[i]![1]);
  x.closePath();
  x.fill();
}
const PROF_SPINE = (t: number) => Math.pow(1 - t, 0.75) * (0.55 + 0.45 * Math.min(1, t * 6));
const PROF_LEAF = (t: number) => Math.pow(Math.sin(Math.PI * clamp(t, 0, 1)), 0.7);

// Short strokes baked into the existing coat textures. The strand direction
// follows the grain of the body, with a parting at the centre of the face.
function fur(x: Ctx, w: number, h: number, seed: number, face = false) {
  const r = rng(seed);
  x.save();
  x.lineWidth = 1.3;
  for (const color of ['rgba(91,28,13,.14)', 'rgba(255,229,157,.19)']) {
    x.strokeStyle = color;
    x.beginPath();
    for (let i = 0; i < w * h / 95; i++) {
      const u = r(), v = r();
      const angle = (face ? 1.25 * Math.sin((u - .25) * Math.PI * 2) : .38 * Math.sin(u * 12)) + (r() - .5) * .5;
      const length = 3 + r() * 8;
      x.moveTo(u * w, v * h);
      x.lineTo(u * w + Math.sin(angle) * length, v * h + Math.cos(angle) * length);
    }
    x.stroke();
  }
  x.restore();
}

/** Torso and neck (sweep UV: u around, 0 = belly, .5 = spine; v along, 0 = rump, 1 = head; canvas top = v 0). */
export function torsoPaint(p: Painter): HTMLCanvasElement {
  const W = 1024;
  const H = 1024;
  const { c, x } = p.canvas(W, H);
  const r = rng(11);
  x.fillStyle = COL.cream;
  x.fillRect(0, 0, W, H);
  // The orange back, narrowing to the chest: the cream belly runs up the front to the throat, as in the print.
  const hwAt = (v: number) => {
    let hw;
    if (v < 0.5) hw = lerp(0.37, 0.28, smooth(v / 0.5));
    else if (v < 0.72) hw = lerp(0.28, 0.2, smooth((v - 0.5) / 0.22));
    else hw = lerp(0.2, 0.17, smooth((v - 0.72) / 0.28));
    return hw + 0.012 * Math.sin(v * 37) + 0.007 * Math.sin(v * 93);
  };
  for (let y = 0; y < H; y++) {
    const v = y / H;
    const hw = hwAt(v);
    x.fillStyle = COL.gold;
    x.fillRect((0.5 - hw - 0.022) * W, y, (2 * hw + 0.044) * W, 1);
    x.fillStyle = COL.orange;
    x.fillRect((0.5 - hw) * W, y, 2 * hw * W, 1);
  }
  x.fillStyle = COL.ink;
  // Dorsal stripes: chevrons over the spine, tapering down the sides and into the cream.
  let v = 0.035;
  while (v < 0.97) {
    const len = 0.17 + r() * 0.15;
    const w = (0.014 + r() * 0.011) * H;
    const slant = 0.02 + r() * 0.035;
    const ph = r() * 6;
    const cross = r() < 0.7;
    for (const side of [-1, 1]) {
      const pts: Pt[] = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        const u = 0.5 + side * ((cross ? 0 : 0.012) + t * len);
        const vv = v - slant * t * t + 0.008 * Math.sin(t * 7 + ph);
        pts.push([u * W, vv * H]);
      }
      taper(x, pts, w, cross ? PROF_SPINE : PROF_LEAF);
      if (r() < 0.4) {
        const s = 5 + Math.floor(r() * 5);
        const br: Pt[] = [];
        for (let k = s; k <= 16; k++) {
          const t = k / 16;
          br.push([(0.5 + side * (t * len * 1.05)) * W, (v - slant * t * t + 0.022 + 0.03 * (t - s / 16)) * H]);
        }
        if (br.length > 2) taper(x, br, w * 0.6, PROF_LEAF);
      }
    }
    v += 0.042 + r() * 0.024;
  }
  // Belly and chest stripes on the cream.
  v = 0.12;
  while (v < 0.92) {
    for (const side of [-1, 1]) {
      const u0 = side < 0 ? 0.03 + r() * 0.05 : 0.97 - r() * 0.05;
      const len = 0.06 + r() * 0.07;
      const pts: Pt[] = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        pts.push([(u0 - side * t * len) * W, (v + 0.02 * t + 0.004 * Math.sin(t * 5)) * H]);
      }
      x.fillStyle = COL.ink;
      taper(x, pts, (0.008 + r() * 0.008) * H, PROF_LEAF);
    }
    v += 0.06 + r() * 0.04;
  }
  fur(x, W, H, 5);
  return c;
}

/** A leg (sweep UV: u around, .25 = front of the limb; v along, 0 = hip): orange with a cream front and black bands. */
export function legPaint(p: Painter, seed: number, creamFront: number): HTMLCanvasElement {
  const W = 512;
  const H = 512;
  const { c, x } = p.canvas(W, H);
  const r = rng(seed);
  x.fillStyle = COL.orange;
  x.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y++) {
    const v = y / H;
    const cw = creamFront * (0.09 + 0.09 * smooth(v / 0.6)) + 0.01 * Math.sin(v * 30);
    x.fillStyle = COL.gold;
    x.fillRect((0.25 - cw - 0.02) * W, y, (2 * cw + 0.04) * W, 1);
    x.fillStyle = COL.cream;
    x.fillRect((0.25 - cw) * W, y, 2 * cw * W, 1);
  }
  x.fillStyle = COL.ink;
  let v = 0.06;
  while (v < 0.8) {
    const len = 0.18 + r() * 0.12;
    const w = (0.022 + r() * 0.016) * H;
    const sl = 0.03 + r() * 0.03;
    for (const side of [-1, 1]) {
      for (const off of [-1, 0, 1]) {
        const pts: Pt[] = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          pts.push([(0.75 + side * t * len + off) * W, (v + sl * t + 0.01 * Math.sin(t * 6)) * H]);
        }
        taper(x, pts, w, PROF_SPINE);
      }
    }
    v += 0.085 + r() * 0.05;
  }
  // Toes: a cream pad at the front of the paw with ink splits.
  x.fillStyle = COL.cream;
  x.fillRect(0.12 * W, 0.86 * H, 0.26 * W, 0.14 * H);
  x.fillStyle = COL.ink;
  for (const u of [0.18, 0.25, 0.32]) x.fillRect((u - 0.006) * W, 0.9 * H, 0.012 * W, 0.1 * H);
  x.fillRect(0, 0.855 * H, W, 0.008 * H);
  fur(x, W, H, seed + 1);
  return c;
}

export function pawPaint(p: Painter): HTMLCanvasElement {
  const W = 256;
  const H = 128;
  const { c, x } = p.canvas(W, H);
  x.fillStyle = COL.orange;
  x.fillRect(0, 0, W, H);
  x.fillStyle = COL.gold;
  x.beginPath();
  x.ellipse(0.25 * W, 0.62 * H, 0.2 * W, 0.45 * H, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = COL.cream;
  x.beginPath();
  x.ellipse(0.25 * W, 0.64 * H, 0.19 * W, 0.42 * H, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = COL.ink;
  for (const u of [0.19, 0.25, 0.31]) taper(x, [[u * W, 0.25 * H], [u * W, 0.62 * H]], 0.014 * W, PROF_LEAF);
  // The sole wraps around the south pole of the sphere.
  x.fillStyle = '#73343b';
  x.fillRect(0, .88 * H, W, .12 * H);
  for (const u of [.09, .2, .3, .41]) {
    x.beginPath();
    x.ellipse(u * W, .75 * H, .043 * W, .07 * H, 0, 0, 2 * Math.PI);
    x.fill();
  }
  fur(x, W, H, 17);
  return c;
}

export function tailPaint(p: Painter): HTMLCanvasElement {
  const W = 128;
  const H = 512;
  const { c, x } = p.canvas(W, H);
  x.fillStyle = COL.orange;
  x.fillRect(0, 0, W, H);
  x.fillStyle = COL.ink;
  let v = 0.12;
  let k = 0;
  while (v < 0.88) {
    const w = 0.026 + k * 0.002;
    x.beginPath();
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      x.lineTo(u * W, (v + 0.012 * Math.sin(u * Math.PI * 2 + k)) * H);
    }
    for (let i = 32; i >= 0; i--) {
      const u = i / 32;
      x.lineTo(u * W, (v + w + 0.012 * Math.sin(u * Math.PI * 2 + k)) * H);
    }
    x.fill();
    v += 0.08 - k * 0.002;
    k++;
  }
  x.fillRect(0, 0.87 * H, W, 0.13 * H);
  fur(x, W, H, 21);
  return c;
}

/** The head (sphere UV: u .25 = front (+z), .5 = +x, .75 = back; v (canvas y) 0 = top). */
export function headPaint(p: Painter): HTMLCanvasElement {
  const W = 1024;
  const H = 512;
  const { c, x } = p.canvas(W, H);
  const r = rng(31);
  x.fillStyle = COL.orange;
  x.fillRect(0, 0, W, H);
  // Cream lower face, rising at the front (around the eyes and muzzle).
  for (let px = 0; px < W; px++) {
    const u = px / W;
    const front = Math.max(0, Math.cos((u - 0.25) * Math.PI * 2));
    const vEdge = 0.66 - 0.2 * Math.pow(front, 2) + 0.015 * Math.sin(u * 40);
    x.fillStyle = COL.gold;
    x.fillRect(px, (vEdge - 0.025) * H, 1, H);
    x.fillStyle = COL.cream;
    x.fillRect(px, vEdge * H, 1, H);
  }
  // White brow patches above the eyes.
  x.fillStyle = COL.cream;
  for (const s of [-1, 1]) {
    x.beginPath();
    x.ellipse((0.25 + s * 0.06) * W, 0.36 * H, 0.035 * W, 0.05 * H, 0, 0, Math.PI * 2);
    x.fill();
  }
  x.fillStyle = COL.ink;
  // Forehead marks.
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const u0 = 0.25 + s * (0.012 + i * 0.016);
      const v0 = 0.14 + i * 0.035;
      taper(x, [[u0 * W, v0 * H], [(u0 + s * 0.008) * W, (v0 + 0.07) * H], [(u0 + s * 0.02) * W, (v0 + 0.12) * H]], 0.012 * W, PROF_LEAF);
    }
  }
  taper(x, [[0.25 * W, 0.08 * H], [0.25 * W, 0.2 * H]], 0.012 * W, PROF_LEAF);
  // Side stripes sweeping back from the cheeks.
  for (const centre of [0.05, 0.45]) {
    const dir = centre < 0.25 ? -1 : 1;
    for (let i = 0; i < 5; i++) {
      const v0 = 0.24 + i * 0.085 + r() * 0.02;
      const pts: Pt[] = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        pts.push([(centre - dir * 0.1 + dir * t * 0.16) * W, (v0 + 0.06 * t - 0.03 * t * t) * H]);
      }
      taper(x, pts, (0.025 + r() * 0.012) * H, PROF_LEAF);
    }
  }
  // Stripes over the back of the head.
  for (let i = 0; i < 6; i++) {
    const u0 = 0.62 + i * 0.05;
    taper(x, [[u0 * W, 0.04 * H], [(u0 + 0.01) * W, 0.2 * H], [(u0 - 0.005) * W, 0.36 * H]], 0.016 * W, PROF_LEAF);
  }
  fur(x, W, H, 33, true);
  return c;
}

export function jawPaint(p: Painter): HTMLCanvasElement {
  const W = 512;
  const H = 256;
  const { c, x } = p.canvas(W, H);
  const r = rng(41);
  x.fillStyle = COL.cream;
  x.fillRect(0, 0, W, H);
  x.fillStyle = COL.gold;
  x.fillRect(0, 0, W, 0.22 * H);
  x.fillStyle = COL.orange;
  x.fillRect(0, 0, W, 0.18 * H);
  x.fillStyle = COL.ink;
  // Cheek ruff stripes, both sides (u 0 and .5 are the sides).
  for (const centre of [0.0, 0.5, 1.0]) {
    for (let i = 0; i < 4; i++) {
      const v0 = 0.26 + i * 0.13 + r() * 0.03;
      const pts: Pt[] = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        pts.push([(centre + 0.13 - t * 0.26) * W, (v0 + 0.05 * Math.sin(t * 3)) * H]);
      }
      taper(x, pts, (0.035 + r() * 0.02) * H, PROF_LEAF);
    }
  }
  fur(x, W, H, 43, true);
  return c;
}

export function muzzlePaint(p: Painter): HTMLCanvasElement {
  const W = 512;
  const H = 256;
  const { c, x } = p.canvas(W, H);
  x.fillStyle = COL.cream;
  x.fillRect(0, 0, W, H);
  // Orange bridge over the top of the nose.
  x.fillStyle = COL.gold;
  x.beginPath();
  x.ellipse(0.25 * W, 0.0, 0.13 * W, 0.42 * H, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = COL.orange;
  x.beginPath();
  x.ellipse(0.25 * W, 0.0, 0.11 * W, 0.38 * H, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = COL.ink;
  for (const side of [-1, 1]) {
    for (const [u, v] of [[.068, .46], [.105, .42], [.135, .46], [.092, .51]] as const) {
      x.beginPath();
      x.arc((.25 + side * u) * W, v * H, 3.7, 0, Math.PI * 2);
      x.fill();
    }
  }
  // A broad smile that wraps around both whisker pads.
  x.scale(W, H);
  x.strokeStyle = COL.ink;
  x.lineCap = 'round';
  x.lineWidth = .021;
  x.beginPath();
  x.moveTo(.25, .37);
  x.lineTo(.25, .59);
  x.stroke();
  x.beginPath();
  x.moveTo(.075, .49);
  x.quadraticCurveTo(.165, .665, .25, .59);
  x.quadraticCurveTo(.335, .665, .425, .49);
  x.bezierCurveTo(.332, .88, .168, .88, .075, .49);
  x.fill();
  x.stroke();
  x.fillStyle = '#ff8180';
  x.beginPath();
  x.ellipse(.25, .713, .063, .044, 0, 0, Math.PI * 2);
  x.fill();
  return c;
}

/** The gold feather atlas: three kinds side by side, the base at the bottom of each cell. */
export const ATLAS = 1024;
export type FeatherKind = 'primary' | 'secondary' | 'covert';
/** Each kind's cell: left and right edge in the atlas, and the feather's height as a fraction of it. */
export const FEATHERS: Readonly<Record<FeatherKind, readonly [number, number, number]>> = {
  primary: [0, 340, 1.0],
  secondary: [340, 680, 0.74],
  covert: [680, 1024, 0.44],
};

export function featherPaint(p: Painter): HTMLCanvasElement {
  const { c, x } = p.canvas(ATLAS, ATLAS);
  const r = rng(51);
  x.lineJoin = 'round';
  for (const name of Object.keys(FEATHERS) as FeatherKind[]) {
    const [x0, x1, hFrac] = FEATHERS[name];
    const cw = x1 - x0;
    const h = ATLAS * hFrac;
    const cx = x0 + cw / 2;
    const yb = ATLAS - 14;
    const yt = ATLAS - h + 16;
    const half = cw / 2 - 18;
    const bend = name === 'primary' ? 0.34 : name === 'secondary' ? 0.16 : 0.0;
    const N = 40;
    const Lp: Pt[] = [];
    const Rp: Pt[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const y = lerp(yb, yt, t);
      const xc = cx + bend * half * (t * t * 1.6 - t * 0.4);
      let wdt;
      if (name === 'primary') wdt = half * 0.98 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.5) * (1 - 0.4 * t);
      else if (name === 'secondary') wdt = half * 0.95 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.02)), 0.45);
      else wdt = half * Math.pow(Math.sin(Math.PI * t), 0.5);
      // Primaries are a scimitar: the trailing edge is fuller than the leading edge.
      const lw = name === 'primary' ? wdt * 0.7 : wdt;
      Lp.push([xc - lw, y]);
      Rp.push([xc + wdt, y]);
    }
    x.beginPath();
    x.moveTo(Lp[0]![0], Lp[0]![1]);
    for (const q of Lp) x.lineTo(q[0], q[1]);
    for (let i = Rp.length - 1; i >= 0; i--) x.lineTo(Rp[i]![0], Rp[i]![1]);
    x.closePath();
    x.lineWidth = 22;
    x.strokeStyle = COL.ink;
    x.stroke();
    const g = x.createLinearGradient(0, yb, 0, yt);
    g.addColorStop(0, COL.foilDk);
    g.addColorStop(0.45, COL.foil);
    g.addColorStop(1, COL.foilLt);
    x.fillStyle = g;
    x.fill();
    // Opposite faces of the vane catch different amounts of light.
    x.save();
    x.clip();
    x.strokeStyle = 'rgba(255,252,202,.5)';
    x.lineWidth = 5;
    x.stroke();
    for (let i = 2; i < N - 2; i++) {
      const l = Lp[i]!;
      const edge = Rp[i]!;
      const mid = lerp(l[0], edge[0], .48);
      for (const end of [l, edge]) {
        x.beginPath();
        x.moveTo(mid, l[1]);
        x.lineTo(end[0], end[1] - h * .095);
        x.lineWidth = i % 4 === 0 ? 4 : 2;
        x.strokeStyle = end === l ? 'rgba(255,255,210,.55)' : 'rgba(152,68,8,.38)';
        x.stroke();
      }
    }
    x.restore();
    // Notches cut into the trailing edge, like the print's feather separations.
    x.strokeStyle = COL.ink;
    x.lineWidth = 9;
    x.lineCap = 'round';
    const cuts = name === 'primary' ? 3 : name === 'secondary' ? 2 : 0;
    for (let k = 0; k < cuts; k++) {
      const i = Math.floor(N * (0.35 + k * 0.17 + r() * 0.05));
      const a = Rp[i]!;
      const b = Lp[i]!;
      x.beginPath();
      x.moveTo(a[0], a[1]);
      x.lineTo(lerp(a[0], b[0], 0.35), a[1] + 30);
      x.stroke();
    }
    // The shaft.
    x.strokeStyle = '#fff2a0';
    x.lineWidth = 9;
    x.beginPath();
    for (let i = 0; i <= N * 0.8; i++) {
      const t = i / N;
      x.lineTo(cx + bend * half * (t * t * 1.6 - t * 0.4) + (name === 'primary' ? -half * 0.1 : 0), lerp(yb, yt, t));
    }
    x.stroke();
  }
  grain(x, ATLAS, ATLAS, 0.05, 53);
  return c;
}

/** The horn's ink grooves, following its spiral (`turns` round it). */
export function hornPaint(p: Painter, turns: number): HTMLCanvasElement {
  const W = 128;
  const H = 256;
  const { c, x } = p.canvas(W, H);
  const id = x.createImageData(W, H);
  const fg = [242, 214, 140];
  const bg = [23, 17, 15];
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const u = px / W;
      const v = 1 - py / H;
      const s = (u + v * turns) % 1;
      const ink = s > 0.93 || s < 0.03;
      const col = ink ? bg : fg;
      const k = (py * W + px) * 4;
      const sh = ink ? 1 : 0.86 + 0.14 * s;
      id.data[k] = col[0]! * sh;
      id.data[k + 1] = col[1]! * sh;
      id.data[k + 2] = col[2]! * sh;
      id.data[k + 3] = 255;
    }
  }
  x.putImageData(id, 0, 0);
  return c;
}

/** Bake the Milky Way once. The edges wrap around the dome at the same longitude. */
export function nebulaPaint(p: Painter): HTMLCanvasElement {
  const { c, x } = p.canvas(1024, 512);
  const r = rng(308);
  // Accumulate into pixels directly. Thousands of translucent canvas gradients
  // can build up a visible dither pattern, especially when magnified on the dome.
  const sky = x.createImageData(c.width, c.height);
  const pixels = sky.data;
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 3;
    pixels[i + 1] = 8;
    pixels[i + 2] = 32;
    pixels[i + 3] = 255;
  }
  for (let i = 0; i < 1800; i++) {
    const u = r();
    const cx = u * c.width;
    const cy = 224 + 48 * Math.sin(u * 4 * Math.PI + 1.6) + 9 * Math.sin(u * 38) + (r() + r() - 1) * 55;
    const radius = i < 120 ? 50 + r() * 60 : 2 + r() ** 3 * 28;
    const blue = r() < 0.42;
    for (let y = Math.max(0, Math.floor(cy - radius)); y < Math.min(c.height, cy + radius); y++) {
      const dy = (y - cy) / radius;
      for (let col = Math.floor(cx - radius); col < cx + radius; col++) {
        const dx = (col - cx) / radius;
        const k = 1 - dx * dx - dy * dy;
        if (k <= 0) continue;
        const j = 4 * (y * c.width + (col + c.width) % c.width);
        const light = k * k * k;
        pixels[j] = pixels[j]! + light * (blue ? 1 : 9);
        pixels[j + 1] = pixels[j + 1]! + light * (blue ? 8 : 2);
        pixels[j + 2] = pixels[j + 2]! + light * 16;
      }
    }
  }
  x.putImageData(sky, 0, 0);
  // Faint pinpricks beneath the larger, animated stars.
  x.fillStyle = '#c1d4ff';
  for (let i = 0; i < 3800; i++) {
    x.globalAlpha = 0.18 + r() ** 4 * 0.75;
    x.fillRect(r() * c.width, 60 + r() * 380, 0.85, 0.85);
  }
  x.globalAlpha = 1;
  return c;
}

/** Scalloped cloud banks with a backlit crest, painted once for every sprite. */
export function cloudPaint(p: Painter): HTMLCanvasElement {
  const W = 512;
  const H = 256;
  const { c, x } = p.canvas(W, H);
  const r = rng(91);
  const blobs = [
    [0.24, 0.68, 0.09],
    [0.35, 0.58, 0.13],
    [0.5, 0.5, 0.16],
    [0.65, 0.58, 0.13],
    [0.76, 0.67, 0.09],
    [0.5, 0.66, 0.15],
  ] as const;
  x.filter = 'blur(4px)';
  for (const [bx, by, br] of blobs) {
    const radius = br * W;
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI * (1 + i / 10);
      const cx = bx * W + (i ? 0.62 * radius * Math.cos(angle) : 0);
      const cy = by * H + (i ? 0.56 * radius * Math.sin(angle) : 0);
      const size = radius * (i ? 0.28 + r() * 0.24 : 0.9);
      const g = x.createLinearGradient(cx, cy - size, cx, cy + size);
      g.addColorStop(0, '#fff2fc');
      g.addColorStop(0.13, '#ffd5fa');
      g.addColorStop(0.35, '#af92f8');
      g.addColorStop(0.73, '#6255bd');
      g.addColorStop(1, '#303884');
      x.fillStyle = g;
      x.beginPath();
      x.arc(cx, cy, size, 0, Math.PI * 2);
      x.fill();
    }
  }
  x.filter = 'none';
  x.globalCompositeOperation = 'destination-in';
  const vg = x.createRadialGradient(W / 2, H * 0.6, 0, W / 2, H * 0.6, W * 0.5);
  vg.addColorStop(0, 'rgba(0,0,0,1)');
  vg.addColorStop(0.75, 'rgba(0,0,0,1)');
  vg.addColorStop(1, 'rgba(0,0,0,0)');
  x.save();
  x.scale(1, 2);
  x.fillStyle = vg;
  x.fillRect(0, 0, W, H);
  x.restore();
  x.globalCompositeOperation = 'source-over';
  return c;
}

export const RAINBOW = ['#3d7be0', '#45b04f', '#f2d23b', '#f39a2e', '#e6383e'] as const;

/** The boost hoop's rainbow bands. */
export function hoopPaint(p: Painter): HTMLCanvasElement {
  const { c, x } = p.canvas(16, 256);
  for (let i = 0; i < 256; i++) {
    x.fillStyle = RAINBOW[Math.floor(((i / 256) * 10) % 5)]!;
    x.fillRect(0, i, 16, 1);
  }
  return c;
}

export function moonPaint(p: Painter): HTMLCanvasElement {
  const { c, x } = p.canvas(512, 256);
  const r = rng(131);
  x.fillStyle = '#efe4bf';
  x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 40; i++) {
    const cx = r() * 512;
    const cy = 50 + r() * 156;
    const rr = 6 + r() * 22;
    x.fillStyle = '#d8c99a';
    x.beginPath();
    x.ellipse(cx, cy, rr, rr * 0.8, 0, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#b9a675';
    x.lineWidth = 3;
    x.stroke();
  }
  grain(x, 512, 256, 0.05, 133);
  x.fillStyle = '#efe4bf';
  x.fillRect(0, 0, 512, 34);
  x.fillRect(0, 222, 512, 34);
  return c;
}

export function nestPaint(p: Painter): HTMLCanvasElement {
  const { c, x } = p.canvas(256, 128);
  const r = rng(141);
  x.fillStyle = '#8a5a32';
  x.fillRect(0, 0, 256, 128);
  x.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    x.strokeStyle = r() < 0.5 ? '#5e3a1e' : '#b47d47';
    x.lineWidth = 2 + r() * 3;
    const px = r() * 256;
    const py = r() * 128;
    const a = (r() - 0.5) * 0.9;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * 40, py + Math.sin(a) * 40);
    x.stroke();
  }
  return c;
}

/** The flight's own egg: speckled in the rainbow's colours (the rest card then hatches the session's egg). */
export function eggPaint(p: Painter): HTMLCanvasElement {
  const { c, x } = p.canvas(256, 256);
  const r = rng(151);
  x.fillStyle = '#fbf3dc';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    x.fillStyle = RAINBOW[i % 5]!;
    x.beginPath();
    x.arc(r() * 256, r() * 256, 7 + r() * 9, 0, Math.PI * 2);
    x.fill();
  }
  grain(x, 256, 256, 0.06, 153);
  return c;
}
