/**
 * The newcomers, each a kind of its own, drawn to go with the Sky crew (app.md Interpretation
 * 73): the Sky Tiger's gold sunglasses, ink brush stripes and cream belly inside a gold line,
 * on eight different bodies. All face right, in one happy pose. Original art.
 */
import { unicornHead } from './crew';
import { brush, claws, crewSticker, featherWing, fill, GOLD, GOLD_DEEP, GOLD_LIGHT, hair, hoof, inner, piece, shades, skinWing, stroke, type CrewPalette, type Piece } from './crew-pieces';
import { band, curve, limb, oval, place, poly, smooth, spike, stripe, type P, type Placed } from './crew-shapes';
import { INK } from './sticker';

const CREAM = '#fff2d7';

/** A body: a cream belly inside a gold line below, brush stripes above, between `t0` and `t1` along its spine. */
const torso = (spine: readonly P[], body: string, stripes: readonly number[], belly = 1): Piece =>
  piece(
    limb(spine, 4),
    body,
    fill(band(spine, 0.03, belly, 0.18, 1), GOLD) + fill(band(spine, 0.03, belly, 0.32, 1), CREAM) + stripes.map((t) => fill(stripe(spine, t, -1, 0.06, 0.75, 0.04), INK)).join(''),
  );

/** A near leg, striped down its back edge (`side`). */
const leg = (points: readonly P[], colour: string, side: 1 | -1 = 1, stripes: readonly number[] = [0.34, 0.5, 0.66]): Piece =>
  piece(limb(points, 4), colour, stripes.map((t) => fill(stripe(points, t, side, 0.07, 1.1, 0.02), INK)).join(''));
const farLeg = (points: readonly P[], colour: string): Piece => piece(limb(points), colour);

/** An open, laughing mouth under a snout, then the jaw; placed by the head. */
const laugh = (m: Placed, mouth: readonly P[], tongue: readonly P[], jaw: readonly P[], colour = CREAM): Piece[] => [
  inner(smooth(m(mouth)), '#9c2036', fill(smooth(m(tongue)), '#ff7d8c')),
  piece(limb(m(jaw), 2), colour),
];
const nostril = (m: Placed, x: number, y: number) => fill(smooth(m(oval(x, y, 3.6, 3))), INK);
const shine = (m: Placed, x: number, y: number, colour: string) => fill(smooth(m(oval(x, y, 14, 5))), colour);

/** Round puffs run together under one ink line: a cloud, a fluffy tail. */
const puffs = (rounds: readonly P[], colour: string): Piece[] => [
  ...rounds.map(([x, y, r]) => piece(smooth(oval(x, y, r, r)), colour)),
  ...rounds.map(([x, y, r]) => inner(smooth(oval(x, y, r - 2, r - 2)), colour, '', 0)),
];

/** A daisy: round white petals about a gold middle. */
const daisy = (x: number, y: number, r: number): Piece[] => [
  ...puffs(Array.from({ length: 7 }, (_, i): P => [x + r * 0.62 * Math.cos((i * Math.PI) / 3.5), y + r * 0.62 * Math.sin((i * Math.PI) / 3.5), r * 0.42]), '#ffffff'),
  inner(smooth(oval(x, y, r * 0.4, r * 0.4)), '#ffd23f', '', 3),
];

const palette = (body: string, far: string, light: string, mane: readonly string[]): CrewPalette => ({
  body, far, light, belly: CREAM, trim: GOLD, wing: [GOLD, GOLD_LIGHT, '#fff3c0'], accent: GOLD, mane,
});

// ---------------------------------------------------------------- Rex's four

/** Bramble the Thornfrill: a horned charger, its frill up like a sun. */
export function thornfrill(url: string): string {
  const [body, far, light] = ['#ff9640', '#e87a22', '#ffc78f'];
  const spine: P[] = [[100, 252, 44], [168, 240, 48], [232, 222, 46], [272, 188, 32]];
  const tail: P[] = [[92, 246, 30], [54, 238, 17], [22, 208, 3]];
  const legs = {
    farHind: [[104, 262, 30], [74, 306, 20], [46, 318, 15]],
    farFore: [[246, 236, 24], [300, 262, 17], [330, 250, 15]],
    nearHind: [[108, 262, 37], [120, 314, 23], [84, 346, 17], [78, 350, 16]],
    nearFore: [[226, 242, 28], [262, 292, 19], [300, 302, 16]],
  } satisfies Record<string, P[]>;
  const m = place(300, 164, -10);
  const frill = (r: number) => smooth(Array.from({ length: 18 }, (_, i): P => {
    const out = i % 2 ? r : r + 11;
    return m([[-20 + out * Math.cos((i * Math.PI) / 9), -8 + out * Math.sin((i * Math.PI) / 9), 0]])[0]!;
  }));
  const horn = (x: number, y: number, long: number, colour: string) => piece(limb(m([[x, y, 9], [x + long * 0.2, y - long * 0.55, 7], [x + long * 0.62, y - long, 1.5]]), 2), colour);
  return crewSticker(
    [
      piece(limb(tail), body, fill(stripe(tail, 0.35, 1, 0.12, 1.2), INK)),
      farLeg(legs.farHind, far), ...claws(legs.farHind, 70),
      farLeg(legs.farFore, far), ...claws(legs.farFore, -80),
      torso(spine, body, [0.14, 0.3, 0.46]),
      piece(limb(legs.nearHind, 4), body, brush(place(108, 262), [[-33, -10, 16], [-31, 6, 4], [-26, 22, -8]], 34, 4)), ...claws(legs.nearHind, 50),
      leg(legs.nearFore, body, -1), ...claws(legs.nearFore, -60),
      piece(frill(58), GOLD, fill(frill(44), '#5cc4ff') + fill(smooth(m(oval(-20, -8, 38, 38))), '#9fe0ff')),
      horn(28, -20, 56, GOLD_DEEP),
      ...laugh(m, [[12, 18, 0], [70, 26, 0], [62, 46, 0], [28, 48, 0]], oval(46, 40, 13, 5), [[0, 20, 16], [28, 46, 10], [58, 52, 8]]),
      piece(limb(m([[-4, 0, 34], [26, 6, 27], [54, 16, 19], [66, 20, 16]])), body, shine(m, 2, -22, light) + nostril(m, 70, 14)),
      piece(smooth(m([[68, 6, 0], [86, 18, 0], [84, 42, 0], [72, 34, 0], [66, 32, 0]])), GOLD),
      horn(8, -24, 62, GOLD),
      horn(56, 4, 24, GOLD),
      ...shades(m, 28, -6),
    ],
    [144, 84, 0.1], false, url, [-30, -39, 0.88],
  );
}

/** Maple the Treetopper: a long-neck strolling by, a leaf in its mouth. */
export function treetopper(url: string): string {
  const [body, far, light] = ['#4fb4ff', '#2f92e0', '#a6dcff'];
  const spine: P[] = [[108, 262, 42], [168, 256, 45], [226, 236, 40], [256, 180, 24], [266, 128, 18], [276, 88, 17]];
  const tail: P[] = [[96, 256, 32], [58, 276, 19], [26, 254, 12], [22, 212, 7], [42, 190, 2]];
  const legs = {
    farHind: [[122, 276, 28], [146, 326, 20], [142, 358, 18]],
    farFore: [[236, 250, 24], [284, 276, 17], [290, 312, 16]],
    nearHind: [[104, 274, 35], [96, 324, 23], [102, 358, 19]],
    nearFore: [[214, 262, 30], [214, 318, 21], [220, 358, 19]],
  } satisfies Record<string, P[]>;
  const m = place(284, 66, -8, 0.95);
  const leaf = smooth(m([[70, 26, 0], [80, 14, 0], [84, 24, 0], [100, 16, 0], [96, 30, 0], [110, 38, 0], [94, 42, 0], [92, 54, 0], [82, 44, 0], [70, 46, 0]]));
  const knob = (x: number, colour: string) => piece(limb(m([[x, -18, 5], [x - 5, -36, 5], [x - 6, -42, 8]]), 2), colour);
  return crewSticker(
    [
      piece(limb(tail, 4), body, [0.3, 0.46, 0.62].map((t) => fill(stripe(tail, t, -1, 0.06, 1.1), INK)).join('')),
      farLeg(legs.farHind, far), ...claws(legs.farHind, 0),
      farLeg(legs.farFore, far), ...claws(legs.farFore, 10),
      ...[0.5, 0.62, 0.74, 0.86].map((t) => piece(spike(spine, t, -1, 17), GOLD)),
      torso(spine, body, [0.08, 0.2, 0.32, 0.56, 0.68, 0.8], 0.97),
      leg(legs.nearHind, body), ...claws(legs.nearHind, 0),
      leg(legs.nearFore, body), ...claws(legs.nearFore, 0),
      knob(8, GOLD_DEEP),
      piece(leaf, '#ff7a45', stroke(curve(m([[66, 28, 0], [82, 32, 0], [98, 34, 0]])), 3)),
      piece(limb(m([[-6, 0, 26], [22, 4, 22], [50, 14, 18], [58, 16, 17]])), body, shine(m, 0, -16, light) + nostril(m, 62, 8) + stroke(curve(m([[72, 26, 0], [54, 28, 0], [36, 24, 0], [26, 14, 0]])), 5)),
      knob(-6, GOLD),
      ...shades(m, 20, -7),
    ],
    [144, 88, 0.16], false, url, [-24, -31, 0.86],
  );
}

/** Kite the Cliffswooper: a flyer in a swoop, with a kite's tail. */
export function cliffswooper(url: string): string {
  const [body, light, skin, skinDeep] = ['#ffd23f', '#fff0a8', '#ff6f91', '#e8517a'];
  const spine: P[] = [[104, 274, 12], [152, 234, 33], [202, 194, 34], [238, 156, 21], [260, 124, 18]];
  const m = place(270, 110, 6);
  const foot = (points: readonly P[], colour: string): Piece[] => [farLeg(points, colour), ...claws(points, 50)];
  const kite = place(44, 318, 48);
  return crewSticker(
    [
      ...skinWing(place(206, 180, -4, 1.12), skinDeep, skinDeep),
      piece(limb([[120, 262, 13], [86, 286, 7], [56, 308, 4]]), body),
      piece(poly(kite([[0, -34, 0], [22, 0, 0], [0, 26, 0], [-22, 0, 0]])), skin, stroke(curve(kite([[0, -30, 0], [0, 22, 0]])), 3) + stroke(curve(kite([[-18, 0, 0], [18, 0, 0]])), 3)),
      ...foot([[158, 252, 14], [160, 292, 9], [142, 312, 10]], '#e8b322'),
      torso(spine, body, [0.2, 0.34, 0.62, 0.76]),
      ...foot([[176, 242, 15], [188, 284, 10], [172, 308, 11]], body),
      ...skinWing(place(180, 204, -42, 1.22), skin, skinDeep),
      piece(limb(m([[-4, -8, 13], [-40, -34, 9], [-74, -44, 2]]), 2), skin),
      ...laugh(m, [[8, 12, 0], [56, 18, 0], [44, 30, 0], [14, 32, 0]], oval(30, 25, 11, 4), [[2, 14, 13], [36, 36, 8], [74, 46, 1.5]], GOLD_DEEP),
      piece(limb(m([[14, -2, 17], [56, 6, 10], [104, 14, 1.5]]), 3), '#ffb02e', nostril(m, 44, 1)),
      piece(limb(m([[-8, 0, 25], [6, 0, 23], [18, 2, 18]])), body, shine(m, -6, -15, light)),
      ...shades(m, 12, -5),
    ],
    [139, 58, 0.1], false, url, [-25, -39, 0.88],
  );
}

/** Clonk the Acorntail: a plated tank with an acorn for a club. */
export function acorntail(url: string): string {
  const [body, far, light] = ['#b48cff', '#9a72ee', '#dcc8ff'];
  const spine: P[] = [[92, 268, 46], [158, 244, 56], [226, 252, 48], [270, 246, 32], [306, 236, 20]];
  const tail: P[] = [[84, 260, 30], [44, 236, 18], [34, 192, 13], [54, 156, 11]];
  const legs = {
    farHind: [[108, 292, 28], [128, 336, 20], [132, 360, 18]],
    farFore: [[242, 276, 26], [282, 300, 18], [296, 330, 17]],
    nearHind: [[92, 288, 36], [84, 332, 23], [90, 360, 19]],
    nearFore: [[210, 284, 32], [206, 332, 22], [212, 360, 19]],
  } satisfies Record<string, P[]>;
  const m = place(296, 226, -6);
  const nut = place(62, 136, 14);
  const plate = (t: number, high: number) => piece(spike(spine, t, -1, high), GOLD);
  const scute = (x: number, y: number, r: number) => inner(smooth(oval(x, y, r, r * 0.8)), GOLD, fill(smooth(oval(x - r * 0.25, y - r * 0.25, r * 0.35, r * 0.25)), '#fff3c0'), 4.5);
  return crewSticker(
    [
      piece(limb(tail, 4), body, [0.35, 0.52, 0.7].map((t) => fill(stripe(tail, t, 1, 0.07, 1.1), INK)).join('')),
      piece(smooth(nut([[-26, 6, 0], [0, 10, 0], [26, 6, 0], [24, -22, 0], [0, -46, 0], [-24, -22, 0]])), '#d98a45', fill(smooth(nut(oval(-9, -18, 5, 10))), '#f3b57c')),
      piece(smooth(nut([[-32, 8, 0], [-26, -8, 0], [0, -12, 0], [26, -8, 0], [32, 8, 0], [16, 22, 0], [-16, 22, 0]])), GOLD_DEEP, stroke(curve(nut([[-24, 6, 0], [0, 10, 0], [24, 6, 0]])), 3)),
      farLeg(legs.farHind, far), ...claws(legs.farHind, 0),
      farLeg(legs.farFore, far), ...claws(legs.farFore, -10),
      ...[0.08, 0.21, 0.35, 0.49, 0.62].map((t, i) => plate(t, [17, 20, 22, 20, 16][i]!)),
      torso(spine, body, []),
      ...([[112, 232, 15], [150, 218, 17], [190, 222, 16], [134, 258, 12], [172, 256, 13], [228, 236, 13]] as const).map(([x, y, r]) => scute(x, y, r)),
      leg(legs.nearHind, body), ...claws(legs.nearHind, 0),
      leg(legs.nearFore, body), ...claws(legs.nearFore, 0),
      ...laugh(m, [[8, 18, 0], [60, 24, 0], [52, 42, 0], [22, 42, 0]], oval(40, 36, 12, 5), [[-2, 20, 15], [24, 42, 10], [52, 46, 8]]),
      piece(poly(m([[-26, -18, 0], [-50, -40, 0], [-8, -30, 0]])), GOLD),
      piece(limb(m([[-4, 0, 32], [24, 4, 26], [50, 12, 20], [56, 14, 19]])), body, shine(m, 0, -21, light) + nostril(m, 66, 8) + brush(m, [[-30, 8, -8], [-24, 20, -22]])),
      ...shades(m, 24, -6),
    ],
    [152, 96, 0.16], false, url, [-22, -39, 0.88],
  );
}

// ---------------------------------------------------------------- Sparkle's four

/** Button the Daisyfoal: a leggy foal at a trot, daisies in its mane. */
export function daisyfoal(url: string): string {
  const p = palette('#ff9fd2', '#ee7cba', '#ffd3ea', ['#ffd23f', '#8fe08a', '#5cc4ff', '#ffffff']);
  const spine: P[] = [[116, 246, 34], [168, 242, 36], [220, 224, 35], [250, 178, 24], [262, 140, 21]];
  const legs = {
    farHind: [[128, 256, 25], [156, 302, 15], [150, 338, 11], [160, 352, 11]],
    farFore: [[232, 236, 21], [284, 250, 13], [296, 290, 11], [288, 304, 11]],
    nearHind: [[114, 254, 30], [122, 304, 18], [100, 340, 12], [106, 356, 12]],
    nearFore: [[218, 244, 25], [226, 300, 15], [220, 342, 12], [222, 356, 12]],
  } satisfies Record<string, P[]>;
  return crewSticker(
    [
      ...hair([[98, 238, 0], [58, 214, 0], [32, 246, 0], [34, 298, 0]], p.mane, -9, 12),
      hoof(legs.farHind, 0, GOLD), hoof(legs.farFore, 70, GOLD),
      farLeg(legs.farHind, p.far), farLeg(legs.farFore, p.far),
      ...hair([[262, 104, 0], [228, 122, 0], [214, 162, 0], [190, 196, 0]], p.mane, 11, 12),
      torso(spine, p.body, [0.14, 0.28, 0.42]),
      hoof(legs.nearHind, 0, GOLD), leg(legs.nearHind, p.body),
      hoof(legs.nearFore, 0, GOLD), leg(legs.nearFore, p.body),
      ...unicornHead(place(272, 122, -10, 0.94), p, true),
      ...daisy(236, 92, 19), ...daisy(206, 134, 17), ...daisy(118, 226, 16),
    ],
    [160, 84, 0.16], false, url, [-14, -39, 0.88],
  );
}

/** Feather the Skyhoof: at full stretch above a cloud, both wings up. */
export function skyhoof(url: string): string {
  const p: CrewPalette = { ...palette('#8fdcff', '#66bfee', '#d4f3ff', ['#ffffff', '#ffd23f', '#ff8fc2']), wing: ['#ffffff', '#eaf7ff', '#ffffff'] };
  const spine: P[] = [[92, 246, 35], [152, 238, 40], [212, 212, 40], [248, 164, 26], [262, 128, 22]];
  const legs = {
    farHind: [[96, 252, 25], [62, 280, 15], [34, 276, 11]],
    farFore: [[232, 224, 21], [290, 218, 13], [330, 198, 11]],
    nearHind: [[96, 256, 31], [90, 300, 17], [52, 316, 12]],
    nearFore: [[222, 232, 25], [276, 256, 15], [320, 246, 12]],
  } satisfies Record<string, P[]>;
  return crewSticker(
    [
      ...featherWing(place(196, 190, 6, 0.98), [GOLD, GOLD_LIGHT, GOLD_LIGHT]),
      ...hair([[84, 232, 0], [58, 204, 0], [34, 212, 0], [28, 240, 0]], p.mane, -9, 11),
      hoof(legs.farHind, 90, GOLD), hoof(legs.farFore, -50, GOLD),
      farLeg(legs.farHind, p.far), farLeg(legs.farFore, p.far),
      ...puffs([[96, 362, 20], [132, 346, 28], [176, 338, 34], [222, 348, 27], [256, 364, 18], [176, 364, 24], [216, 366, 18], [134, 366, 18]], '#ffffff'),
      inner(smooth(oval(176, 358, 76, 13)), '#ffffff', '', 0),
      ...hair([[262, 92, 0], [226, 108, 0], [208, 146, 0], [178, 172, 0]], p.mane, 11, 12),
      torso(spine, p.body, [0.12, 0.26, 0.4]),
      hoof(legs.nearHind, 80, GOLD), leg(legs.nearHind, p.body, 1, [0.26, 0.38]),
      hoof(legs.nearFore, -30, GOLD), leg(legs.nearFore, p.body, -1),
      ...featherWing(place(176, 218, -16, 1.06), p.wing),
      ...unicornHead(place(274, 112, -14, 0.92), p, true),
    ],
    [163, 74, 0.1], false, url, [-13, -46, 0.88],
  );
}

/** Splish the Shellfin: half unicorn, half fish, up out of a wave. */
export function shellfin(url: string): string {
  const p = palette('#7ff0dc', '#58d6c4', '#d2fff6', ['#ff7a8a', '#ffb14d', '#ffe27a']);
  const spine: P[] = [[126, 342, 32], [150, 268, 42], [192, 216, 42], [230, 168, 30], [248, 126, 23]];
  const tail: P[] = [[140, 322, 38], [92, 330, 28], [54, 296, 17], [52, 248, 9]];
  const fore = { far: [[222, 200, 20], [286, 212, 13], [334, 194, 11]], near: [[210, 218, 24], [262, 254, 15], [308, 250, 12]] } satisfies Record<string, P[]>;
  const body = torso(spine, p.body, [0.5, 0.64, 0.78]);
  const fin = place(52, 244, -8);
  const shell = place(158, 218, -48, 1.12);
  const fan = Array.from({ length: 11 }, (_, i): P => {
    const a = Math.PI * (1.02 + (0.96 * i) / 10);
    const out = i % 2 ? 66 : 74;
    return [out * Math.cos(a), out * Math.sin(a) * 0.95, 0];
  });
  const scale = (x: number, y: number) => stroke(curve([[x - 8, y - 5, 0], [x, y + 4, 0], [x + 8, y - 5, 0]]), 3.4, '#ffffff');
  return crewSticker(
    [
      piece(smooth(fin([[0, 8, 0], [-14, -12, 0], [-34, -44, 0], [-12, -40, 0], [2, -22, 0], [18, -44, 0], [40, -42, 0], [16, -8, 0]])), '#ff7a8a'),
      hoof(fore.far, -50, GOLD), farLeg(fore.far, p.far),
      piece(smooth(shell([[0, 10, 0], ...fan])), '#ff9db0', [-0.8, -0.4, 0, 0.4, 0.8].map((a) => stroke(curve(shell([[8 * a, -6, 0], [58 * Math.sin(a), -58 * Math.cos(a), 0]])), 3.6)).join('')),
      piece(limb(tail, 4), p.body, fill(band(tail, 0.05, 0.92, -0.25, -1), GOLD) + fill(band(tail, 0.05, 0.92, -0.42, -1), CREAM)),
      ...hair([[248, 90, 0], [210, 104, 0], [194, 144, 0], [170, 178, 0]], p.mane, 11, 12),
      { ...body, on: body.on + scale(122, 288) + scale(142, 286) + scale(118, 304) + scale(138, 304) },
      hoof(fore.near, -40, GOLD), leg(fore.near, p.body, -1),
      ...unicornHead(place(260, 110, -14, 0.94), p, true),
      piece(
        smooth([[36, 376, 0], [44, 350, 0], [70, 342, 0], [92, 356, 0], [118, 338, 0], [146, 340, 0], [166, 356, 0], [196, 338, 0], [226, 342, 0], [246, 356, 0], [276, 344, 0], [300, 358, 0], [306, 376, 0], [170, 380, 0]]),
        '#4fb8ff',
        stroke(curve([[60, 362, 0], [80, 356, 0], [100, 366, 0]]), 4, '#ffffff') + stroke(curve([[136, 358, 0], [156, 366, 0], [178, 360, 0]]), 4, '#ffffff') + stroke(curve([[216, 360, 0], [236, 368, 0], [258, 362, 0]]), 4, '#ffffff'),
      ),
    ],
    [162, 100, 0.12], false, url, [-12, -39, 0.88],
  );
}

/** Skip the Meadowhorn: a bounding rabbit with a unicorn's horn. */
export function meadowhorn(url: string): string {
  const [body, far, light] = ['#c9a6ff', '#ae86ee', '#eadcff'];
  const spine: P[] = [[116, 258, 45], [168, 228, 46], [218, 190, 36], [242, 156, 26]];
  const legs = {
    farHind: [[118, 276, 32], [100, 318, 18], [58, 326, 13], [36, 316, 13]],
    farFore: [[226, 210, 17], [280, 224, 12], [320, 206, 12]],
    nearHind: [[122, 268, 42], [152, 312, 24], [104, 346, 15], [66, 348, 15]],
    nearFore: [[212, 218, 20], [254, 254, 14], [294, 252, 13]],
  } satisfies Record<string, P[]>;
  const m = place(260, 126, -10);
  const ear = (dx: number, dy: number, colour: string) => {
    const points = m([[-10 + dx, -22 + dy, 10], [-34 + dx, -62 + dy, 15], [-72 + dx, -92 + dy, 5]]);
    return piece(limb(points), colour, fill(limb(m([[-20 + dx, -40 + dy, 4], [-37 + dx, -64 + dy, 8], [-62 + dx, -84 + dy, 2]]), 2), '#ffb3d6'));
  };
  const rings = [0.2, 0.4, 0.6].map((t) => {
    const [x, y, k] = [14 + 26 * t, -28 - 62 * t, 9 * (1 - t)];
    return stroke(curve(m([[x + k, y + k * 0.3, 0], [x - k + 2, y - k * 0.3 - 4, 0]])), 3.2);
  });
  return crewSticker(
    [
      ...puffs([[66, 236, 17], [82, 218, 16], [58, 216, 14], [78, 246, 14]], '#ffffff'),
      farLeg(legs.farHind, far),
      farLeg(legs.farFore, far),
      ear(16, 0, far),
      torso(spine, body, [0.12, 0.28, 0.44, 0.6]),
      piece(limb(legs.nearHind, 4), body, brush(place(122, 268), [[-32, -12, 16], [-30, 6, 6], [-18, 26, -8]], 40, 4)),
      leg(legs.nearFore, body, -1),
      piece(poly(m([[24, -26, 0], [40, -92, 0], [4, -30, 0]])), GOLD, fill(poly(m([[10, -32, 0], [36, -76, 0], [15, -31, 0]])), GOLD_LIGHT) + rings.join('')),
      ...laugh(m, [[14, 24, 0], [48, 28, 0], [42, 46, 0], [22, 46, 0]], oval(33, 41, 9, 4), [[6, 24, 14], [22, 46, 9], [40, 48, 7]]),
      inner(poly(m([[34, 28, 0], [50, 28, 0], [48, 42, 0], [36, 42, 0]])), '#ffffff', stroke(curve(m([[42, 30, 0], [42, 40, 0]])), 2.6), 4),
      piece(limb(m([[-6, 0, 33], [18, 6, 28], [36, 14, 20]])), body, shine(m, 0, -21, light) + brush(m, [[-32, 8, -8], [-26, 20, -22]])),
      inner(smooth(m([[46, 0, 0], [60, 4, 0], [54, 15, 0], [47, 10, 0]])), '#ff74ad', '', 4),
      ear(-4, 2, body),
      ...shades(m, 22, -7),
    ],
    [164, 70, 0.1], false, url, [-6, -39, 0.88],
  );
}
