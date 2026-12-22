/**
 * What every one of the Sky crew is put together from (crew.ts, the dragon and the unicorn;
 * crew-kinds.ts, the newcomers): the Sky Tiger's gold sunglasses, wings, claws, hooves and
 * brush stripes, and the bold sticker round them (sticker.ts).
 */
import { curve, limb, locks, place, poly, smooth, type P, type Placed } from './crew-shapes';
import { INK, stickerTwinkle } from './sticker';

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

export const GOLD = '#f5c542';
export const GOLD_LIGHT = '#ffe48a';
export const GOLD_DEEP = '#dfa62a';
const CLAW = '#fff6df';
const LINE = 5;

/** One piece of the drawing: a shape in the ink line, and what is drawn on it. `edge` pieces make the sticker's white edge. */
export interface Piece {
  readonly d: string;
  readonly fill: string;
  readonly on: string;
  readonly line: number;
  readonly edge: boolean;
}
export const piece = (d: string, fill: string, on = '', line = LINE, edge = true): Piece => ({ d, fill, on, line, edge });
/** A small piece that sits on a bigger one, inside the white edge already. */
export const inner = (d: string, fill: string, on = '', line = LINE): Piece => piece(d, fill, on, line, false);
export const fill = (d: string, colour: string) => `<path d="${d}" fill="${colour}"/>`;
export const stroke = (d: string, wide: number, colour = INK) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const shift = (p: P, x: number, y: number, r = p[2]): P => [p[0] + x, p[1] + y, r];

/** Three claws on a paw, spread across the way it points. */
export function claws(leg: readonly P[], turn: number): Piece[] {
  const m = place(leg.at(-1)![0], leg.at(-1)![1], turn);
  return [-9, 1, 11].map((x) => inner(limb(m([[x, 9, 4.5], [x + 1, 16, 2.4]]), 1), CLAW, '', 4.5));
}

/** A hoof on the end of a leg. */
export function hoof(leg: readonly P[], turn: number, colour: string): Piece {
  const m = place(leg.at(-1)![0], leg.at(-1)![1], turn);
  return piece(limb(m([[-1, 2, 12], [10, 5, 13]]), 2), colour);
}

/** The Sky Tiger's gold sunglasses, on a head whose eye is at (x, y). */
export function shades(m: Placed, x: number, y: number): Piece[] {
  const lens = smooth(m([[x - 18, y - 11, 0], [x, y - 13, 0], [x + 18, y - 10, 0], [x + 19, y + 3, 0], [x + 9, y + 13, 0], [x - 7, y + 13, 0], [x - 18, y + 4, 0]]));
  const glint = (a: number, w: number) => fill(poly(m([[x + a, y - 9, 0], [x + a + w, y - 9, 0], [x + a + w - 8, y + 9, 0], [x + a - 8, y + 9, 0]])), '#fff3c0');
  return [inner(limb(m([[x - 52, y - 4, 3.5], [x - 14, y - 5, 4]]), 1), GOLD, '', 4.5), inner(lens, GOLD, glint(-6, 8) + glint(8, 3), 5.5)];
}

/** A skin wing: an arm, and a scalloped sheet on three fingers. Its shoulder is at (0, 0). */
export function skinWing(m: Placed, skin: string, arm: string): Piece[] {
  const [root, wrist, a, b, c, d] = m([[2, 0, 0], [18, -58, 0], [52, -128, 0], [-28, -118, 0], [-82, -66, 0], [-88, -4, 0]]) as [P, P, P, P, P, P];
  const [q1, q2, q3, q4] = m([[0, -86, 0], [-44, -74, 0], [-58, -24, 0], [-34, 2, 0]]) as [P, P, P, P];
  const s = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const sheet = `M${s(root)}L${s(wrist)}L${s(a)}Q${s(q1)} ${s(b)}Q${s(q2)} ${s(c)}Q${s(q3)} ${s(d)}Q${s(q4)} ${s(root)}Z`;
  const fingers = [b, c, d].map((p) => stroke(`M${s(wrist)}L${s(p)}`, 4)).join('');
  return [piece(sheet, skin, fingers), piece(limb(m([[2, 0, 8], [8, -30, 7], [18, -60, 8], [34, -94, 6], [53, -131, 2]]), 2), arm)];
}

/** A feathered wing in three rows, the longest feathers at the top. Its shoulder is at (0, 0). */
export function featherWing(m: Placed, [deep, mid, light]: CrewPalette['wing']): Piece[] {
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
export const brush = (m: Placed, spots: readonly (readonly [number, number, number])[], long = 25, wide = 4) =>
  spots.map(([x, y, turn]) => fill(limb(m(place(x, y, turn)([[0, 0, wide], [long * 0.5, long * 0.1, wide * 0.9], [long, 0, 0.8]])), 1), INK)).join('');

/** A mane or a tail: locks side by side along a curve, the first colour in front. */
export const hair = (ctrl: readonly P[], colours: readonly string[], step: number, wide = 11): Piece[] =>
  locks(ctrl, colours.length, wide, step)
    .map((d, i) => piece(d, colours[i]!, '', 3.6))
    .reverse();

/** The shadow on the ground: where its middle is, how wide, how strong. */
export type Shadow = readonly [x: number, wide: number, strong: number];

/** The whole sticker: a shadow on the ground, the white edge under its soft drop (`url` is the drop's), the pieces, then any twinkles. The last argument sets the pieces in the box. */
export function crewSticker(pieces: readonly Piece[], [x, wide, strong]: Shadow, twinkles: boolean, url: string, [dx, dy, scale]: readonly [number, number, number] = [-34, -39, 0.88]): string {
  const edge = pieces.filter((q) => q.edge).map((q) => `<path d="${q.d}" fill="#fff" stroke="#fff" stroke-width="17" stroke-linejoin="round"/>`);
  const drawn = pieces.map((q) => `<path d="${q.d}" fill="${q.fill}"${q.line > 0 ? ` stroke="${INK}" stroke-width="${q.line}" stroke-linejoin="round"` : ''}/>${q.on}`);
  const stars = stickerTwinkle(24, 30, 15, '#ffd84a') + stickerTwinkle(308, 196, 11, '#ff8fc8') + stickerTwinkle(262, 236, 12, '#ffd84a');
  return `<ellipse cx="${x}" cy="297" rx="${wide}" ry="7" fill="${INK}" opacity="${strong}"/><g transform="translate(${dx} ${dy}) scale(${scale})"><g filter="${url}">${edge.join('')}</g>${drawn.join('')}</g>${twinkles ? stars : ''}`;
}
