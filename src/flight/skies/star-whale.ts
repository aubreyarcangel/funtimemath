/**
 * The star whale: a deep navy night with a huge whale made of pale stars, asleep, drifting below the way and lying
 * across it; as the tiger passes over it, it rolls over, showing its lilac belly. No draw call of its own:
 * every star of it is a point of light drawn with the glitter. Always well below the lowest the tiger can be
 * steered, rolled or not, so it never comes near the tiger, the stars or the rings.
 */
import * as THREE from 'three';
import { rng } from '../paint';
import type { Sky } from '../sky';

/** Its length (head to the notch of the flukes) and its body's greatest radius, in world units. */
const LENGTH = 150;
const GIRTH = 12;
/**
 * How far below the flying height its middle drifts, and how fast (head first, across the way). Nothing of it is
 * further than REACH from its length, so as it rolls nothing comes within 2.5 of the lowest the tiger can be steered
 * (4.5 below the flying height).
 */
const BELOW = 32;
const REACH = 25;
const DRIFT = 1.5;
const STARS = 1900;

const PALE = [0.78, 0.88, 1] as const;
const WHITE = [0.97, 0.98, 1] as const;
const BELLY = [0.85, 0.74, 1] as const;

/** The body's radius at `u`, 0 at the head to 1 at the root of the tail: a blunt head, a long taper to the tail. */
const radiusAt = (u: number) => GIRTH * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.95) ** 0.8), 0.7) * (1 - 0.55 * u * u);

export const starWhale: Sky = {
  look: { top: [0.03, 0.045, 0.11], low: [0.06, 0.08, 0.17], stars: 0.85, cloudTint: 0x9fa9c8, seaDrop: 14 },
  build(ctx) {
    const r = rng(1851);
    // The whale's own frame: x across (its left), y up (its back), z from the head (0) back to the tail (LENGTH).
    const local = new Float32Array(STARS * 3);
    const col = new Float32Array(STARS * 3);
    const size = new Float32Array(STARS);
    const tw = new Float32Array(STARS);
    let n = 0;
    const put = (x: number, y: number, z: number, c: readonly number[], s: number) => {
      if (n >= STARS) return;
      local.set([x, y, z], n * 3);
      col.set(c, n * 3);
      size[n] = s;
      tw[n] = 0.5 + r() * 6;
      n++;
    };
    // The body: stars over its skin, thicker along its outline and its back; the belly lilac, with grooves.
    for (let i = 0; i < 1300; i++) {
      const u = r();
      const a = r() * Math.PI * 2;
      const rad = radiusAt(u);
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad * 0.82;
      const belly = Math.sin(a) < -0.35 && u < 0.62;
      put(x, y, u * LENGTH * 0.86, belly ? BELLY : r() < 0.2 ? WHITE : PALE, 0.8 + r() * 0.6);
    }
    for (let g = -3; g <= 3; g++) {
      // The grooves under its throat and belly.
      for (let i = 0; i < 26; i++) {
        const u = 0.04 + (i / 26) * 0.5;
        const a = -Math.PI / 2 + g * 0.17;
        const rad = radiusAt(u) * 1.01;
        put(Math.cos(a) * rad, Math.sin(a) * rad * 0.82, u * LENGTH * 0.86, BELLY, 0.7);
      }
    }
    // The flukes: two broad lobes either side of the tail's end, flat.
    const tailZ = LENGTH * 0.86;
    for (let i = 0; i < 240; i++) {
      const side = i % 2 ? 1 : -1;
      const t = r();
      const span = 4 + t * 16;
      const back = tailZ + 3 + t * 9 + Math.pow(t, 3) * 6 - r() * (1 - t) * 6;
      put(side * span, (r() - 0.5) * 0.8, back, r() < 0.3 ? WHITE : PALE, 0.6 + r() * 0.4);
    }
    // The long front fins, low on its sides, swept back.
    for (let i = 0; i < 160; i++) {
      const side = i % 2 ? 1 : -1;
      const t = r();
      const w = (1 - t) * 3.5 * r();
      put(side * (GIRTH * 0.8 + t * 12), -GIRTH * 0.45 - t * 4, LENGTH * 0.22 + t * 12 + w, PALE, 0.6 + r() * 0.4);
    }
    // A closed eye on each side (asleep), and the long line of its mouth.
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        put(side * radiusAt(0.14) * 0.97, -1 - Math.sin(t * Math.PI) * 0.9, LENGTH * 0.12 + t * 3.2, WHITE, 0.75);
      }
      for (let i = 0; i <= 22; i++) {
        const t = i / 22;
        const z = t * LENGTH * 0.16;
        put(side * radiusAt(z / (LENGTH * 0.86)) * 0.98, -3.5 - t * 1.5, z + 1, WHITE, 0.55);
      }
    }
    // The rest: a few loose stars drifting about it.
    while (n < STARS) put((r() - 0.5) * 30, (r() - 0.5) * 22, r() * LENGTH, PALE, 0.4 + r() * 0.4);
    // Held to REACH from its length, whatever the shape above (skies.test.ts).
    for (let i = 0; i < n; i++) {
      const x = local[i * 3]!;
      const y = local[i * 3 + 1]!;
      const d = Math.hypot(x, y);
      if (d > REACH) local.set([(x / d) * REACH, (y / d) * REACH], i * 3);
    }

    // It lies across the way, its head to the left (+x, as the camera behind sees it), so the camera sees its side;
    // far enough ahead to be in view, below, for the first half of the flying.
    const centre = new THREE.Vector3();
    const startX = ctx.end.x - 12;
    const { sparkles } = ctx;
    const count = Math.min(n, sparkles.max);
    let rolled = 0;
    const place = () => {
      // Rolled about its own length (the world's x): its back turns toward the tiger's side, then over.
      const c = Math.cos(rolled);
      const s = Math.sin(rolled);
      for (let i = 0; i < count; i++) {
        const x = local[i * 3]!;
        const y = local[i * 3 + 1]!;
        const z = local[i * 3 + 2]!;
        sparkles.pos[i * 3] = centre.x + LENGTH * 0.5 - z;
        sparkles.pos[i * 3 + 1] = centre.y + y * c - x * s;
        sparkles.pos[i * 3 + 2] = centre.z + y * s + x * c;
      }
      sparkles.moved();
    };
    return {
      group: new THREE.Group(),
      enter() {
        rolled = 0;
        centre.set(startX, ctx.flyY - BELOW, ctx.fromZ + 175);
        sparkles.col.set(col.subarray(0, count * 3));
        sparkles.size.set(size.subarray(0, count));
        sparkles.tw.set(tw.subarray(0, count));
        sparkles.show(count);
        place();
      },
      update(m) {
        // It drifts slowly, head first.
        centre.x += DRIFT * m.dt;
        // It rolls over while the tiger passes above it: a half turn and a little more, slowly.
        rolled = THREE.MathUtils.smoothstep(m.tiger.z, centre.z - 45, centre.z + 15) * Math.PI * 1.1;
        place();
      },
    };
  },
};
