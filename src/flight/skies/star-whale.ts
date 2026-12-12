/**
 * The star whale: a deep navy night with a whale made of pale stars swimming in the sky ahead of the tiger, above the
 * way, seen from its side: a big round head with a closed sleepy eye and a long mouth, a long front flipper, a lilac
 * belly with grooves, and tail flukes that beat. It keeps pace ahead of the tiger through the flying, rising and
 * rolling slowly so its belly turns toward the camera now and then; as the tiger glides down to the moon it swims up
 * and away. No draw call of its own: every star of it is a point of light drawn with the glitter. Always above the
 * highest the tiger can be steered and well ahead of it, so it never comes near the tiger, the stars or the rings,
 * and never between the camera and the tiger (skies.test.ts).
 *
 * Its big moment: in the middle of the flying the whale swims back toward the tiger, nearer and bigger, and blows a
 * spray of stars out from the top of its head, then swims on ahead again. It stays as high, so the spray is far over
 * the way; it comes only as near as keeps the whole whale on the screen, less near on a narrow screen.
 */
import * as THREE from 'three';
import { rng } from '../paint';
import { MOMENT_S, momentClock } from '../moment';
import type { Sky } from '../sky';

/** Its length (snout to the tips of the flukes) and the half height of its body at the most, in world units. */
const LENGTH = 46;
const HALF = 6.5;
/** How far ahead of the tiger it swims, and how high above the flying height its middle is. */
const AHEAD = 100;
const ABOVE = 21.5;
/** Its stars: fewer than the first sky's points. */
const STARS = 900;
/** Its big moment: how near it comes (ahead of the tiger) on the iPad held sideways and on a phone held upright. */
export const NEAREST = [80, 95] as const;
/** The fountain's stars, how high it rises over the top of its head and how far it spreads out (it is near the top of the screen). */
export const SPOUT = 160;
const SPOUT_H = 7;
const SPOUT_SPREAD = 12;
/** How many times a second each of the fountain's stars rises. */
const SPOUT_RATE = 0.55;

const PALE = [0.19, 0.82, 1] as const;
const WHITE = [0.97, 0.98, 1] as const;
const BELLY = [0.71, 0.48, 1] as const;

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
      // Let the cyan outline overlap into a ribbon of light, with occasional bright guide stars.
      size[n] = c === WHITE ? s * 1.45 : s * 1.18;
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
    const count = Math.min(n, sparkles.max - SPOUT);
    // The fountain, from the top of its head: each star its own way out, and its own moment in the rise.
    const blow = { x: xAt(0.12), y: body(0.12).top };
    const spoutDir = new Float32Array(SPOUT * 2);
    const spoutPh = new Float32Array(SPOUT);
    for (let i = 0; i < SPOUT; i++) {
      const a = r() * Math.PI * 2;
      const w = 0.3 + r() * 0.7;
      spoutDir[i * 2] = Math.cos(a) * w;
      spoutDir[i * 2 + 1] = Math.sin(a) * w;
      spoutPh[i] = r();
    }
    /** How far through the moment, 0 to 1, and how near it is: 0 at its usual place, 1 as near as it comes. */
    let near = 0;
    /** The fountain blows stars out from this moment to this (the drawing's clock), each rising and fading after. */
    let blowFrom = Infinity;
    let blowTo = -Infinity;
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
      // The fountain: while it blows, stars rise from the top of its head and spread out as they go, then fade away
      // out of sight; the rest of the time they wait far out of sight.
      for (let i = 0; i < SPOUT; i++) {
        const j = (count + i) * 3;
        const u = (spoutPh[i]! + time * SPOUT_RATE) % 1;
        const born = time - u / SPOUT_RATE;
        if (born < blowFrom || born > blowTo) {
          sparkles.pos[j] = centre.x;
          sparkles.pos[j + 1] = 1e4;
          sparkles.pos[j + 2] = centre.z;
          continue;
        }
        const lean = u * SPOUT_SPREAD;
        sparkles.pos[j] = centre.x + blow.x + spoutDir[i * 2]! * lean;
        sparkles.pos[j + 1] = centre.y + blow.y * cr + SPOUT_H * (2 * u - u * u);
        sparkles.pos[j + 2] = centre.z + spoutDir[i * 2 + 1]! * lean;
      }
      sparkles.moved();
    };
    /** It keeps across from the camera (which follows the tiger across), so it stays framed on a narrow screen. */
    const follow = (tigerZ: number, cameraX: number, aspect: number) => {
      const narrow = THREE.MathUtils.clamp((1.3 - aspect) / 0.7, 0, 1);
      const ahead = AHEAD + (NEAREST[0] + (NEAREST[1] - NEAREST[0]) * narrow - AHEAD) * near;
      // Swim up alongside the rising road. Leave the middle clear for the hop stars,
      // then meet the original flight path as the tiger reaches the launch.
      const remaining = Math.max(0, ctx.end.z - tigerZ);
      const side = -28 * (1 - narrow) * THREE.MathUtils.smoothstep(remaining, 0, 40);
      centre.set(
        cameraX + side + 1.5 * Math.sin(time * 0.21),
        ctx.flyY + ABOVE - remaining * 0.24 + 1.5 * Math.sin(time * 0.37) + away * 0.4,
        tigerZ + ahead + away,
      );
    };
    const moment = momentClock(ctx);
    return {
      group: new THREE.Group(),
      enter() {
        time = 0;
        flew = false;
        away = 0;
        near = 0;
        blowFrom = Infinity;
        blowTo = -Infinity;
        moment.reset();
        for (let i = 0; i < SPOUT; i++) {
          sparkles.col.set(i % 3 === 0 ? WHITE : PALE, (count + i) * 3);
          sparkles.size[count + i] = 1.3 + (i % 4) * 0.25;
          sparkles.tw[count + i] = 0.5 + (i % 9) * 0.6;
        }
        sparkles.col.set(col.subarray(0, count * 3));
        sparkles.size.set(size.subarray(0, count));
        sparkles.tw.set(tw.subarray(0, count));
        sparkles.show(count + SPOUT);
        follow(ctx.fromZ - 40, ctx.end.x, 1.44);
        place();
      },
      update(m) {
        time += m.dt;
        if (m.flying) flew = true;
        // After the flying, it swims up and away ahead, out of the landing's way.
        else if (flew) away += 60 * m.dt;
        // The moment: it comes near over the first part, blows, and goes back to its place over the last.
        const s = moment.at(m);
        const u = s === null ? (flew && !m.flying ? 1 : 0) : Math.min(1, s / MOMENT_S);
        const ease = (x: number) => x * x * (3 - 2 * x);
        near = u <= 0 || u >= 1 ? 0 : u < 0.3 ? ease(u / 0.3) : u < 0.75 ? 1 : 1 - ease((u - 0.75) / 0.25);
        // The fountain blows while it is near; the last of it has risen and gone by the time it is back.
        if (s !== null && blowTo === -Infinity) [blowFrom, blowTo] = [time - s + 0.28 * MOMENT_S, time - s + 0.6 * MOMENT_S];
        follow(m.tiger.z, m.camera.x, m.aspect ?? 1.44);
        place();
      },
    };
  },
};
