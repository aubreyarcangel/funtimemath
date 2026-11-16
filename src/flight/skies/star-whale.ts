/**
 * The star whale: a deep navy night with a whale made of pale stars swimming in the sky ahead of the tiger, above the
 * way, seen from its side: a big round head with a closed sleepy eye and a long mouth, a long front flipper, a lilac
 * belly with grooves, and tail flukes that beat. It keeps pace ahead of the tiger through the flying, rising and
 * rolling slowly so its belly turns toward the camera now and then; as the tiger glides down to the moon it swims up
 * and away. No draw call of its own: every star of it is a point of light drawn with the glitter. Always above the
 * highest the tiger can be steered and well ahead of it, so it never comes near the tiger, the stars or the rings,
 * and never between the camera and the tiger (skies.test.ts).
 */
import * as THREE from 'three';
import { rng } from '../paint';
import type { Sky } from '../sky';

/** Its length (snout to the tips of the flukes) and the half height of its body at the most, in world units. */
const LENGTH = 46;
const HALF = 6.5;
/** How far ahead of the tiger it swims, and how high above the flying height its middle is. */
const AHEAD = 100;
const ABOVE = 21.5;
/** Its stars: fewer than the first sky's points. */
const STARS = 900;

const PALE = [0.78, 0.88, 1] as const;
const WHITE = [0.97, 0.98, 1] as const;
const BELLY = [0.85, 0.74, 1] as const;

/** Its outline at `u`, 0 at the snout to 1 at the root of the flukes: the top and the bottom of the body (y). */
const body = (u: number) => {
  const k = Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + u * 0.92)), 0.55) * (1 - 0.72 * u * u);
  return { top: HALF * k * 1.02 + 0.6, bottom: -HALF * k * 0.92 };
};
/** Where `u` is along it (x: the snout at +LENGTH / 2, its left on the screen, the tail at the right). */
const BODY_LEN = LENGTH * 0.8;
const xAt = (u: number) => LENGTH / 2 - u * BODY_LEN;

export const starWhale: Sky = {
  look: { top: [0.03, 0.045, 0.11], low: [0.06, 0.08, 0.17], stars: 0.85, cloudTint: 0x9fa9c8, seaDrop: 0 },
  build(ctx) {
    const r = rng(1851);
    // The whale's own frame: x along it (snout +x), y up (its back), z its thickness (toward the camera is -z).
    const local = new Float32Array(STARS * 3);
    const col = new Float32Array(STARS * 3);
    const size = new Float32Array(STARS);
    const tw = new Float32Array(STARS);
    /** Which stars are the flukes, which beat. */
    const fluke = new Uint8Array(STARS);
    let n = 0;
    const put = (x: number, y: number, z: number, c: readonly number[], s: number, isFluke = false) => {
      if (n >= STARS) return;
      local.set([x, y, z], n * 3);
      col.set(c, n * 3);
      size[n] = s;
      tw[n] = 0.5 + r() * 6;
      fluke[n] = isFluke ? 1 : 0;
      n++;
    };
    /** Stars along a line from (x0, y0) to (x1, y1), about one every `step` units. */
    const line = (x0: number, y0: number, x1: number, y1: number, c: readonly number[], s: number, step = 0.55, isFluke = false) => {
      const k = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
      for (let i = 0; i <= k; i++) put(x0 + ((x1 - x0) * i) / k, y0 + ((y1 - y0) * i) / k, (r() - 0.5) * 0.6, c, s, isFluke);
    };
    // The outline of its back and its belly, bright and close together.
    const U = 70;
    for (let i = 0; i < U; i++) {
      const [u0, u1] = [i / U, (i + 1) / U];
      line(xAt(u0), body(u0).top, xAt(u1), body(u1).top, r() < 0.25 ? WHITE : PALE, 2.0);
      line(xAt(u0), body(u0).bottom, xAt(u1), body(u1).bottom, u0 < 0.62 ? BELLY : PALE, 1.9);
    }
    // The round snout, closing the outline.
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI;
      const b0 = body(0);
      const mid = (b0.top + b0.bottom) / 2;
      const rad = (b0.top - b0.bottom) / 2;
      put(LENGTH / 2 + Math.cos(a) * rad * 0.45, mid + Math.sin(a) * rad, 0, PALE, 2.0);
    }
    // The flukes: two broad lobes from the root of the tail, up and back and down and back, outlined.
    const root = { x: xAt(1), y: (body(1).top + body(1).bottom) / 2 };
    const lobe = (dir: number) => {
      const tip = { x: root.x - 10, y: root.y + dir * 6.5 };
      const notch = { x: root.x - 7, y: root.y + dir * 0.8 };
      const outer = { x: root.x - 3.5, y: root.y + dir * 5.8 };
      line(root.x, root.y + dir * 1.2, outer.x, outer.y, PALE, 1.9, 0.5, true);
      line(outer.x, outer.y, tip.x, tip.y, WHITE, 1.9, 0.5, true);
      line(tip.x, tip.y, notch.x, notch.y, PALE, 1.9, 0.5, true);
      for (let i = 0; i < 18; i++) {
        const a = r();
        const b = r() * (1 - a);
        put(root.x + (outer.x - root.x) * a + (tip.x - root.x) * b, root.y + (outer.y - root.y) * a + (tip.y - root.y) * b, 0, PALE, 1.1, true);
      }
    };
    lobe(1);
    lobe(-1);
    // The long front flipper, low on its side toward the camera, swept back.
    {
      const at = { x: xAt(0.3), y: body(0.3).bottom + 1.8 };
      const tip = { x: xAt(0.5), y: body(0.3).bottom - 3.6 };
      line(at.x, at.y, tip.x, tip.y, WHITE, 1.9, 0.5);
      line(at.x - 3.2, at.y + 0.4, tip.x, tip.y, PALE, 1.9, 0.5);
    }
    // A closed, sleepy eye (an arc) and the long line of its mouth.
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      put(xAt(0.13) - t * 2.4, body(0.13).top * 0.25 - Math.sin(t * Math.PI) * 0.8, -1, WHITE, 1.7);
    }
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      put(xAt(0.02 + t * 0.2), body(0.02).bottom * 0.45 - Math.sin(t * Math.PI) * 0.6 + t * 0.4, -1, WHITE, 1.3);
    }
    // The grooves along its lilac throat and belly.
    for (let g = 1; g <= 3; g++) {
      for (let i = 0; i < 22; i++) {
        const u = 0.05 + (i / 22) * 0.5;
        put(xAt(u), body(u).bottom + g * 1.1, -0.5, BELLY, 1.1);
      }
    }
    // Its side: a soft scatter of fainter stars within the outline, a little round, so it rolls as a body.
    while (n < STARS) {
      const u = r();
      const b = body(u);
      const t = r();
      const y = b.bottom + (b.top - b.bottom) * t;
      const depth = Math.sin(Math.PI * t) * (b.top - b.bottom) * 0.35;
      put(xAt(u), y, -depth * (0.4 + 0.6 * r()), y < b.bottom + (b.top - b.bottom) * 0.3 && u < 0.62 ? BELLY : PALE, 0.8 + r() * 0.5);
    }

    const { sparkles } = ctx;
    const count = Math.min(n, sparkles.max);
    const centre = new THREE.Vector3();
    let time = 0;
    /** Once the flying has begun; after it, the whale swims up and away. */
    let flew = false;
    let away = 0;
    const place = () => {
      // Rolling about its length, so its belly turns toward the camera now and then; a slow rise and dip of its head;
      // the flukes beating about their root.
      const roll = 0.65 * Math.max(0, Math.sin(time * 0.32 - 0.6)) + 0.1 * Math.sin(time * 0.9);
      const pitch = 0.05 * Math.sin(time * 0.45);
      const beat = 0.32 * Math.sin(time * 1.6);
      const [cr, sr, cp, sp, cb, sb] = [Math.cos(roll), Math.sin(roll), Math.cos(pitch), Math.sin(pitch), Math.cos(beat), Math.sin(beat)];
      for (let i = 0; i < count; i++) {
        let x = local[i * 3]!;
        let y = local[i * 3 + 1]!;
        const z = local[i * 3 + 2]!;
        if (fluke[i]) {
          const dx = x - root.x;
          const dy = y - root.y;
          [x, y] = [root.x + dx * cb - dy * sb, root.y + dx * sb + dy * cb];
        }
        // Roll about x: its belly (-y) turns toward the camera (-z).
        const y1 = y * cr - z * sr;
        const z1 = y * sr + z * cr;
        // Pitch about z.
        const x2 = x * cp - y1 * sp;
        const y2 = x * sp + y1 * cp;
        // Its left (+x) is the screen's left as the camera behind sees it.
        sparkles.pos[i * 3] = centre.x + x2;
        sparkles.pos[i * 3 + 1] = centre.y + y2;
        sparkles.pos[i * 3 + 2] = centre.z + z1;
      }
      sparkles.moved();
    };
    /** It keeps across from the camera (which follows the tiger across), so it stays framed on a narrow screen. */
    const follow = (tigerZ: number, cameraX: number) => {
      centre.set(cameraX + 1.5 * Math.sin(time * 0.21), ctx.flyY + ABOVE + 1.5 * Math.sin(time * 0.37) + away * 0.4, tigerZ + AHEAD + away);
    };
    return {
      group: new THREE.Group(),
      enter() {
        time = 0;
        flew = false;
        away = 0;
        sparkles.col.set(col.subarray(0, count * 3));
        sparkles.size.set(size.subarray(0, count));
        sparkles.tw.set(tw.subarray(0, count));
        sparkles.show(count);
        follow(ctx.fromZ - 40, ctx.end.x);
        place();
      },
      update(m) {
        time += m.dt;
        if (m.flying) flew = true;
        // After the flying, it swims up and away ahead, out of the landing's way.
        else if (flew) away += 60 * m.dt;
        follow(m.tiger.z, m.camera.x);
        place();
      },
    };
  },
};
