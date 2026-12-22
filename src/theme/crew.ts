/**
 * The Sky crew: Rex's dragon and Sparkle's unicorn, drawn as the Sky Tiger's flying partners
 * (owner's choice, 2026-12-22, app.md Interpretation 73): its leap, gold wings, gold
 * sunglasses, ink brush stripes and a cream belly inside a gold line. Bold stickers like the
 * rest of the theme layer (sticker.ts): the ink outline, a white edge and a soft drop. Original art.
 *
 * Both face right and are two poses of one body. The colours that change with a creature's
 * family are the palette's.
 */
import { band, curve, limb, locks, oval, place, poly, smooth, spike, stripe, tip, type P, type Placed } from './crew-shapes';
import { INK, stickerTwinkle } from './sticker';
import type { Pose } from './types';

export interface CrewPalette {
  readonly body: string;
  /** The far legs: a deeper shade of the body. */
  readonly far: string;
  /** The shine on the head: a lighter shade of the body. */
  readonly light: string;
  readonly belly: string;
  /** The line round the belly. */
  readonly trim: string;
  /** Wings: the big feathers or the skin, then the lighter feathers over them. */
  readonly wing: readonly [string, string, string];
  /** The dragon's spikes, ear fin and tail tip; the unicorn's hooves. */
  readonly accent: string;
  /** Mane and tail, front to back (the unicorn's). */
  readonly mane: readonly string[];
}

/** The crew's box: they stand on y = 297, as the theme's other drawings do. */
export const CREW_VIEWBOX = '-24 -64 348 368';

const GOLD = '#f5c542';
const GOLD_LIGHT = '#ffe48a';
const GOLD_DEEP = '#dfa62a';
const CLAW = '#fff6df';
const LINE = 5;

/** One piece of the drawing: a shape in the ink line, and what is drawn on it. `edge` pieces make the sticker's white edge. */
interface Piece {
  readonly d: string;
  readonly fill: string;
  readonly on: string;
  readonly line: number;
  readonly edge: boolean;
}
const piece = (d: string, fill: string, on = '', line = LINE, edge = true): Piece => ({ d, fill, on, line, edge });
/** A small piece that sits on a bigger one, inside the white edge already. */
const inner = (d: string, fill: string, on = '', line = LINE): Piece => piece(d, fill, on, line, false);
const fill = (d: string, colour: string) => `<path d="${d}" fill="${colour}"/>`;
const stroke = (d: string, wide: number, colour = INK) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** How a body is held. Points are [x, y, half-width], each limb from the body out. */
interface Hold {
  readonly spine: readonly P[];
  readonly farHind: readonly P[];
  readonly nearHind: readonly P[];
  readonly farFore: readonly P[];
  readonly nearFore: readonly P[];
  readonly dragonTail: readonly P[];
  readonly horseTail: readonly P[];
  readonly mane: readonly P[];
  readonly head: readonly [x: number, y: number, turn: number];
  readonly wingTurn: number;
}

const HOLDS: Record<Pose, Hold> = {
  // Reared up on its hind legs, as the Sky Tiger stands before it leaps.
  calm: {
    spine: [[142, 282, 40], [172, 238, 44], [212, 188, 43], [238, 142, 29], [250, 104, 25]],
    farHind: [[132, 288, 30], [142, 322, 19], [126, 346, 13], [134, 363, 14]],
    nearHind: [[150, 284, 37], [182, 314, 23], [170, 342, 15], [180, 363, 15]],
    farFore: [[222, 170, 20], [270, 142, 14], [310, 140, 11], [326, 162, 12]],
    nearFore: [[236, 186, 22], [284, 184, 15], [306, 212, 12], [300, 234, 13]],
    dragonTail: [[128, 296, 30], [88, 322, 21], [50, 304, 15], [44, 262, 11], [66, 234, 7]],
    horseTail: [[124, 278, 0], [78, 262, 0], [46, 300, 0], [44, 358, 0]],
    mane: [[250, 72, 0], [214, 92, 0], [196, 136, 0], [170, 176, 0]],
    head: [262, 90, -10],
    wingTurn: 0,
  },
  // The leap: off the ground, front legs flung up, back legs kicked out behind, wings high.
  happy: {
    spine: [[136, 262, 40], [172, 224, 44], [216, 180, 43], [242, 136, 29], [254, 100, 25]],
    farHind: [[126, 268, 30], [120, 306, 19], [86, 322, 12], [72, 340, 13]],
    nearHind: [[144, 268, 37], [164, 306, 23], [130, 330, 14], [118, 352, 14]],
    farFore: [[226, 168, 20], [284, 180, 14], [330, 176, 11], [352, 156, 12]],
    nearFore: [[240, 184, 22], [282, 214, 15], [322, 224, 12], [346, 212, 13]],
    dragonTail: [[122, 274, 30], [82, 290, 21], [46, 262, 15], [44, 218, 11], [68, 194, 7]],
    horseTail: [[120, 254, 0], [78, 226, 0], [44, 246, 0], [24, 296, 0]],
    mane: [[254, 68, 0], [214, 80, 0], [190, 116, 0], [152, 144, 0]],
    head: [266, 86, -18],
    wingTurn: 14,
  },
};

const shift = (p: P, x: number, y: number, r = p[2]): P => [p[0] + x, p[1] + y, r];

/** Three claws on a paw, spread across the way it points. */
function claws(leg: readonly P[], turn: number): Piece[] {
  const m = place(leg.at(-1)![0], leg.at(-1)![1], turn);
  return [-9, 1, 11].map((x) => inner(limb(m([[x, 9, 4.5], [x + 1, 16, 2.4]]), 1), CLAW, '', 4.5));
}

/** A hoof on the end of a leg. */
function hoof(leg: readonly P[], turn: number, colour: string): Piece {
  const m = place(leg.at(-1)![0], leg.at(-1)![1], turn);
  return piece(limb(m([[-1, 2, 12], [10, 5, 13]]), 2), colour);
}

/** The Sky Tiger's gold sunglasses, on a head whose eye is at (x, y). */
function shades(m: Placed, x: number, y: number): Piece[] {
  const lens = smooth(m([[x - 18, y - 11, 0], [x, y - 13, 0], [x + 18, y - 10, 0], [x + 19, y + 3, 0], [x + 9, y + 13, 0], [x - 7, y + 13, 0], [x - 18, y + 4, 0]]));
  const glint = (a: number, w: number) => fill(poly(m([[x + a, y - 9, 0], [x + a + w, y - 9, 0], [x + a + w - 8, y + 9, 0], [x + a - 8, y + 9, 0]])), '#fff3c0');
  return [inner(limb(m([[x - 52, y - 4, 3.5], [x - 14, y - 5, 4]]), 1), GOLD, '', 4.5), inner(lens, GOLD, glint(-6, 8) + glint(8, 3), 5.5)];
}

/** A skin wing: an arm, and a scalloped sheet on three fingers. Its shoulder is at (0, 0). */
function skinWing(m: Placed, skin: string, arm: string): Piece[] {
  const [root, wrist, a, b, c, d] = m([[2, 0, 0], [18, -58, 0], [52, -128, 0], [-28, -118, 0], [-82, -66, 0], [-88, -4, 0]]) as [P, P, P, P, P, P];
  const [q1, q2, q3, q4] = m([[0, -86, 0], [-44, -74, 0], [-58, -24, 0], [-34, 2, 0]]) as [P, P, P, P];
  const s = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const sheet = `M${s(root)}L${s(wrist)}L${s(a)}Q${s(q1)} ${s(b)}Q${s(q2)} ${s(c)}Q${s(q3)} ${s(d)}Q${s(q4)} ${s(root)}Z`;
  const fingers = [b, c, d].map((p) => stroke(`M${s(wrist)}L${s(p)}`, 4)).join('');
  return [piece(sheet, skin, fingers), piece(limb(m([[2, 0, 8], [8, -30, 7], [18, -60, 8], [34, -94, 6], [53, -131, 2]]), 2), arm)];
}

/** A feathered wing in three rows, the longest feathers at the top. Its shoulder is at (0, 0). */
function featherWing(m: Placed, [deep, mid, light]: CrewPalette['wing']): Piece[] {
  const feather = (x: number, y: number, turn: number, long: number, wide: number) => {
    const f = place(x, y, turn);
    return { d: limb(m(f([[0, 0, wide * 0.35], [long * 0.45, 0, wide * 0.5], [long * 0.8, 0, wide * 0.4], [long, 0, 1]])), 1), shaft: curve(m(f([[long * 0.4, 0, 0], [long * 0.8, 0, 0]]))) };
  };
  const row = (count: number, make: (i: number) => Piece) => Array.from({ length: count }, (_, i) => make(count - 1 - i));
  return [
    ...row(7, (i) => {
      const f = feather(12 - 7 * i, -46 + 8 * i, -84 - 15 * i, [128, 132, 128, 116, 100, 84, 66][i]!, 27);
      return piece(f.d, deep, stroke(f.shaft, 2.5, GOLD_DEEP), 5);
    }),
    ...row(5, (i) => inner(feather(13 - 6 * i, -32 + 8 * i, -88 - 20 * i, [72, 70, 64, 56, 46][i]!, 27).d, mid, '', 5)),
    ...row(3, (i) => inner(feather(12 - 5 * i, -14 + 6 * i, -92 - 26 * i, [42, 38, 32][i]!, 26).d, light, '', 5)),
  ];
}

/** Brush stripes, each at a spot and a turn: `long` and as wide as twice `wide` where the brush lands. */
const brush = (m: Placed, spots: readonly (readonly [number, number, number])[], long = 25, wide = 4) =>
  spots.map(([x, y, turn]) => fill(limb(m(place(x, y, turn)([[0, 0, wide], [long * 0.5, long * 0.1, wide * 0.9], [long, 0, 0.8]])), 1), INK)).join('');

function dragonHead(m: Placed, p: CrewPalette, open: boolean): Piece[] {
  const top: P[] = [[-6, 0, 32], [24, 0, 26], [54, 8, 19], [80, 7, 19]];
  const mouth = open
    ? [
        inner(smooth(m([[12, 18, 0], [84, 18, 0], [80, 32, 0], [60, 46, 0], [30, 44, 0]])), '#9c2036', fill(smooth(m(oval(54, 38, 17, 6))), '#ff7d8c')),
        piece(limb(m([[-2, 18, 15], [28, 44, 10], [62, 52, 9], [76, 48, 7]]), 2), p.belly),
      ]
    : [piece(limb(m([[0, 16, 18], [42, 30, 12], [70, 29, 10]]), 2), p.belly)];
  const fang = (x: number) => inner(poly(m([[x - 7, 26, 0], [x + 6, 25, 0], [x, 38, 0]])), '#fff', '', 4.5);
  const smile = stroke(curve(m([[93, 20, 0], [76, 28, 0], [50, 28, 0], [26, 24, 0], [14, 14, 0]])), 5);
  return [
    piece(limb(m([[-2, -22, 9], [-22, -46, 8], [-30, -74, 1.5]]), 2), GOLD_DEEP),
    ...mouth,
    ...(open ? [fang(44), fang(75)] : []),
    piece(limb(m(top)), p.body, fill(smooth(m(oval(4, -20, 15, 5))), p.light) + fill(smooth(m(oval(84, -1, 4, 3))), INK) + (open ? '' : smile)),
    ...(open ? [] : [fang(73)]),
    piece(
      poly(m([[-14, -4, 0], [-60, -16, 0], [-46, 2, 0], [-58, 18, 0], [-38, 18, 0], [-14, 14, 0]])),
      p.accent,
      stroke(curve(m([[-18, 4, 0], [-48, -9, 0]])), 3) + stroke(curve(m([[-18, 8, 0], [-44, 13, 0]])), 3),
    ),
    piece(
      limb(m([[8, -24, 10], [-10, -52, 9], [-12, -86, 1.5]]), 2),
      GOLD,
      ([[-3, -34, 11, -41], [-14, -48, 1, -55], [-16, -64, -5, -67]] as const).map(([a, b, c, d]) => stroke(curve(m([[a, b, 0], [c, d, 0]])), 3.2)).join(''),
    ),
    ...shades(m, 30, -10),
  ];
}

function unicornHead(m: Placed, p: CrewPalette, open: boolean): Piece[] {
  const face: P[] = [[-4, 0, 31], [20, 9, 26], [46, 26, 20], [62, 33, 20]];
  const horn = { x: 16, y: -24, dx: 28, dy: -74, w: 11 };
  const rings = [1, 2, 3, 4, 5].map((i) => {
    const t = i / 6.2;
    const k = horn.w * (1 - t) - 0.5;
    const [cx, cy] = [horn.x + horn.dx * t, horn.y + horn.dy * t];
    return stroke(curve(m([[cx + 0.93 * k, cy + 0.35 * k, 0], [cx - 0.93 * k + 2, cy - 0.35 * k - 5, 0]])), 3.2);
  });
  return [
    inner(smooth(m([[-22, -20, 0], [-26, -50, 0], [-6, -26, 0]])), p.far),
    piece(poly(m([[26, -20, 0], [44, -98, 0], [6, -28, 0]])), GOLD, fill(poly(m([[12, -29, 0], [38, -78, 0], [18, -28, 0]])), GOLD_LIGHT) + rings.join('')),
    ...(open
      ? [
          inner(smooth(m([[22, 30, 0], [62, 46, 0], [58, 60, 0], [40, 64, 0], [20, 48, 0]])), '#9c2036', fill(smooth(m(oval(45, 57, 10, 5))), '#ff7d8c')),
          piece(limb(m([[6, 26, 14], [22, 56, 8], [44, 69, 7]]), 2), p.belly),
        ]
      : []),
    piece(
      limb(m(face)),
      p.body,
      fill(tip(m(face), 0.62), p.belly) +
        brush(m, [[-31, 7, -8], [-25, 19, -22]]) +
        fill(smooth(m(oval(72, 29, 3.4, 4.4))), INK) +
        (open ? '' : stroke(curve(m([[74, 44, 0], [60, 46, 0], [46, 41, 0], [40, 33, 0]])), 5)),
    ),
    inner(smooth(m([[-16, -20, 0], [-12, -58, 0], [8, -26, 0]])), p.body, fill(smooth(m([[-9, -26, 0], [-8, -46, 0], [1, -28, 0]])), p.light)),
    ...shades(m, 24, -4),
    // The forelock, swept back over the glasses' arm.
    ...[2, 1, 0].map((i) =>
      inner(limb(m([[14 - i * 7, -28, 6], [-8 - i * 7, -40 + i * 4, 9], [-34 - i * 4, -28 + i * 9, 7], [-50 - i * 2, -4 + i * 10, 1]]), 2), p.mane[(i * 2) % p.mane.length]!, '', 5),
    ),
  ];
}

/** The body between the far and the near legs: a cream belly inside a gold line, and stripes down the back. */
const torso = (h: Hold, p: CrewPalette): Piece =>
  piece(
    limb(h.spine, 4),
    p.body,
    fill(band(h.spine, 0.05, 1, 0.12, 1), p.trim) +
      fill(band(h.spine, 0.05, 1, 0.26, 1), p.belly) +
      [0.22, 0.38, 0.54, 0.7].map((t) => fill(stripe(h.spine, t, -1, 0.07, 0.75, 0.05), INK)).join(''),
  );

const nearHind = (h: Hold, p: CrewPalette): Piece =>
  piece(limb(h.nearHind, 4), p.body, brush(place(h.nearHind[0]![0], h.nearHind[0]![1]), [[-27, -9, 16], [-26, 8, 6], [-13, 26, -10]], 38, 4));
const nearFore = (h: Hold, p: CrewPalette): Piece =>
  piece(limb(h.nearFore, 4), p.body, [0.24, 0.38, 0.62].map((t) => fill(stripe(h.nearFore, t, -1, 0.08, 1.2, 0.03), INK)).join(''));

function dragon(h: Hold, p: CrewPalette, open: boolean): Piece[] {
  const [shoulderX, shoulderY] = [h.spine[2]![0] - 20, h.spine[2]![1] + 8];
  const tail = h.dragonTail;
  const end = tail.at(-1)!;
  return [
    piece(smooth([shift(end, -8, 6), shift(end, -14, -22), shift(end, 18, -42), shift(end, 26, -12), shift(end, 10, 10)]), p.accent),
    piece(limb(tail, 4), p.body, fill(band(tail, 0.1, 0.92, -0.2, -1), p.trim) + fill(band(tail, 0.1, 0.92, -0.38, -1), p.belly)),
    piece(limb(h.farFore), p.far),
    ...claws(h.farFore, open ? 215 : -20),
    piece(limb(h.farHind), p.far),
    ...claws(h.farHind, open ? 40 : 0),
    ...[0.06, 0.24, 0.42].map((t) => piece(spike(h.spine, t, -1, 20), p.accent)),
    torso(h, p),
    nearHind(h, p),
    ...claws(h.nearHind, open ? 30 : 0),
    nearFore(h, p),
    ...claws(h.nearFore, open ? 250 : 5),
    ...skinWing(place(shoulderX, shoulderY, -22 + h.wingTurn, 1.15), p.wing[1], p.wing[0]),
    ...dragonHead(place(h.head[0], h.head[1], h.head[2] + 2, 0.96), p, open),
  ];
}

function unicorn(h: Hold, p: CrewPalette, open: boolean): Piece[] {
  const hair = (ctrl: readonly P[], colours: readonly string[], step: number) =>
    locks(ctrl, colours.length, 11, step)
      .map((d, i) => piece(d, colours[i]!, '', 3.6))
      .reverse();
  return [
    ...hair(h.horseTail, p.mane.slice(0, 5), -11),
    hoof(h.farFore, open ? -60 : 40, p.accent),
    hoof(h.farHind, open ? 60 : 0, p.accent),
    piece(limb(h.farFore), p.far),
    piece(limb(h.farHind), p.far),
    ...hair(h.mane, p.mane, 10),
    torso(h, p),
    hoof(h.nearHind, open ? 50 : 0, p.accent),
    nearHind(h, p),
    hoof(h.nearFore, open ? -20 : 80, p.accent),
    nearFore(h, p),
    ...featherWing(place(h.spine[2]![0] - 24, h.spine[2]![1] + 26, -24 + h.wingTurn, 1.02), p.wing),
    ...unicornHead(place(h.head[0], h.head[1] + 2, h.head[2] - 4, 0.96), p, open),
  ];
}

/** The whole sticker: a shadow on the ground, the white edge under its soft drop (`sticker` is the drop's url()), then the pieces. */
function sticker(pieces: readonly Piece[], pose: Pose, url: string): string {
  const up = pose === 'happy';
  const edge = pieces.filter((q) => q.edge).map((q) => `<path d="${q.d}" fill="#fff" stroke="#fff" stroke-width="17" stroke-linejoin="round"/>`);
  const drawn = pieces.map((q) => `<path d="${q.d}" fill="${q.fill}" stroke="${INK}" stroke-width="${q.line}" stroke-linejoin="round"/>${q.on}`);
  const twinkles = stickerTwinkle(24, 30, 15, '#ffd84a') + stickerTwinkle(308, 196, 11, '#ff8fc8') + stickerTwinkle(262, 236, 12, '#ffd84a');
  return `<ellipse cx="${up ? 140 : 122}" cy="297" rx="${up ? 66 : 82}" ry="7" fill="${INK}" opacity="${up ? 0.1 : 0.16}"/><g transform="translate(-34 -39) scale(.88)"><g filter="${url}">${edge.join('')}</g>${drawn.join('')}</g>${up ? twinkles : ''}`;
}

export const skyDragon = (pose: Pose, p: CrewPalette, url: string): string => sticker(dragon(HOLDS[pose], p, pose === 'happy'), pose, url);
export const skyUnicorn = (pose: Pose, p: CrewPalette, url: string): string => sticker(unicorn(HOLDS[pose], p, pose === 'happy'), pose, url);
