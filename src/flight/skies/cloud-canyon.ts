/**
 * The first sky, slice 1's: near black with a soft grain and grey clouds, with tall cloud walls either side of
 * the way, wider apart than the tiger can be steered, from just after the leap to before the landing.
 * One draw call: the walls are slice 1's painted cloud, as sprites.
 */
import * as THREE from 'three';
import { rng } from '../paint';
import type { Sky } from '../sky';
import { cloudSprites } from '../world';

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
    return {
      group: walls.mesh,
      enter() {},
      update() {},
    };
  },
};
