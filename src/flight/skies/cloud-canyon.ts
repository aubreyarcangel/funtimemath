/**
 * The first sky, slice 1's: near black with a soft grain and grey clouds, with tall cloud walls either side of
 * the way, wider apart than the tiger can be steered, from just after the leap to before the landing.
 * One draw call: the walls are slice 1's painted cloud, as sprites.
 *
 * Its big moment: falls of glitter pour down the canyon's walls either side of the way, pale blue, white and lilac,
 * in view from far off, and the tiger flies between them in the middle of the flying. No draw call of their own: each
 * grain is a point of light drawn with the glitter, never nearer the way than 13.
 */
import * as THREE from 'three';
import { rng } from '../paint';
import { MOMENT_S, momentClock, momentZ } from '../moment';
import type { Sky } from '../sky';
import { cloudSprites } from '../world';

/** The falls: which side, how far out (x), and how far into the moment the tiger passes each. */
export const FALLS = [
  { side: 1, x: 15, at: 0.6 },
  { side: -1, x: 15.5, at: 1.8 },
  { side: 1, x: 16, at: 3.1 },
  { side: -1, x: 15, at: 4.3 },
  { side: 1, x: 15.5, at: MOMENT_S - 0.4 },
] as const;
/** How wide a fall is either side of its middle (x and z), how high it starts over the flying height and how low it ends. */
export const FALL_HALF = 1.3;
const FALL_TOP = 17;
const FALL_FOOT = -11;
const GRAINS = 140;
const FALL_COLS = [
  [0.72, 0.86, 1],
  [0.95, 0.97, 1],
  [0.84, 0.78, 1],
] as const;

/** Either side of the middle, so no piece of wall (as wide as twice its size) reaches within 3 of the steering's reach (9). */
const WALL_X = 25;
/** Pieces of wall along each side, and how many high. */
const ALONG = 38;
const HIGH = 3;

export const cloudCanyon: Sky = {
  look: { top: [0.075, 0.065, 0.09], low: [0.13, 0.11, 0.14], stars: 1, cloudTint: 0xffffff, seaDrop: 0 },
  build(ctx) {
    const n = 2 * ALONG * HIGH;
    const walls = cloudSprites(ctx.cloud, n, 0xc9c4cf);
    const r = rng(316);
    // From after the leap's side frame (it looks across the end of the rainbow) to before the landing.
    const z0 = ctx.fromZ + 12;
    const step = (ctx.toZ - 30 - z0) / ALONG;
    let i = 0;
    for (const side of [-1, 1]) {
      for (let k = 0; k < ALONG; k++) {
        for (let h = 0; h < HIGH; h++) {
          const p = new THREE.Vector3(
            side * (WALL_X + r() * 7 + h * 1.5),
            ctx.flyY - 12 + h * 8 + r() * 3,
            z0 + (k + r() * 0.8) * step,
          );
          walls.place(i, p, 9 + r() * 3 - h * 0.5, r() < 0.5);
          walls.alpha[i] = 0.85 + r() * 0.15;
          i++;
        }
      }
    }
    walls.done();

    // The falls: each grain falls at its own speed from the top of its fall to the foot, and starts again at the top.
    const { sparkles } = ctx;
    const grains = FALLS.length * GRAINS;
    const base = new Float32Array(grains * 3);
    const speed = new Float32Array(grains);
    const fr = rng(717);
    FALLS.forEach((f, k) => {
      const z = momentZ(ctx, f.at);
      for (let g = 0; g < GRAINS; g++) {
        const i = k * GRAINS + g;
        base[i * 3] = ctx.end.x + f.side * (f.x + (fr() * 2 - 1) * FALL_HALF);
        base[i * 3 + 1] = fr();
        base[i * 3 + 2] = z + (fr() * 2 - 1) * FALL_HALF;
        speed[i] = 0.07 + fr() * 0.05;
      }
    });
    const place = (time: number) => {
      for (let i = 0; i < grains; i++) {
        const u = (base[i * 3 + 1]! + time * speed[i]!) % 1;
        sparkles.pos[i * 3] = base[i * 3]!;
        sparkles.pos[i * 3 + 1] = ctx.flyY + FALL_TOP + (FALL_FOOT - FALL_TOP) * u * u;
        sparkles.pos[i * 3 + 2] = base[i * 3 + 2]!;
      }
      sparkles.moved();
    };
    const moment = momentClock(ctx);
    return {
      group: walls.mesh,
      enter() {
        moment.reset();
        for (let i = 0; i < grains; i++) {
          sparkles.col.set(FALL_COLS[i % FALL_COLS.length]!, i * 3);
          sparkles.size[i] = 0.9 + (i % 7) * 0.1;
          sparkles.tw[i] = 0.5 + (i % 13) * 0.45;
        }
        sparkles.show(grains);
        place(0);
      },
      update(m) {
        moment.at(m);
        place(m.time);
      },
    };
  },
};
