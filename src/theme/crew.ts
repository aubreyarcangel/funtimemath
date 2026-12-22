/**
 * The Sky crew: Rex's dragon and Sparkle's unicorn, drawn as the Sky Tiger's flying partners
 * (owner's choice, 2026-12-22, app.md Interpretation 73): its leap, gold wings, gold
 * sunglasses, ink brush stripes and a cream belly inside a gold line. Bold stickers like the
 * rest of the theme layer (sticker.ts): the ink outline, a white edge and a soft drop. Original art.
 *
 * Both face right and are two poses of one body. The colours that change with a creature's
 * family are the palette's.
 */
import { brush, claws, crewSticker, featherWing, fill, GOLD, GOLD_DEEP, GOLD_LIGHT, hair, hoof, inner, piece, shades, shift, skinWing, stroke, type CrewPalette, type Piece, type Shadow } from './crew-pieces';
import { band, curve, limb, oval, place, poly, smooth, spike, stripe, tip, type P, type Placed } from './crew-shapes';
import { INK } from './sticker';
import type { Pose } from './types';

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
      ([[-3, -35, 6, -39], [-13, -49, -3, -54], [-15, -64, -8, -67]] as const).map(([a, b, c, d]) => stroke(curve(m([[a, b, 0], [c, d, 0]])), 3.2)).join(''),
    ),
    ...shades(m, 30, -10),
  ];
}

export function unicornHead(m: Placed, p: CrewPalette, open: boolean): Piece[] {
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
    ...[1, 0].map((i) =>
      inner(limb(m([[14 - i * 6, -28, 6], [-8 - i * 9, -40 + i * 2, 9], [-34 - i * 13, -28 + i * 3, 7], [-50 - i * 15, -4 + i * 8, 1]]), 2), p.mane[i * 2]!, '', 4),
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
  return [
    ...hair(h.horseTail, p.mane.slice(0, 5), -8.5),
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

const SHADOW: Record<Pose, Shadow> = { calm: [122, 82, 0.16], happy: [140, 66, 0.1] };

export const skyDragon = (pose: Pose, p: CrewPalette, url: string): string => crewSticker(dragon(HOLDS[pose], p, pose === 'happy'), SHADOW[pose], pose === 'happy', url);
export const skyUnicorn = (pose: Pose, p: CrewPalette, url: string): string => crewSticker(unicorn(HOLDS[pose], p, pose === 'happy'), SHADOW[pose], pose === 'happy', url);
