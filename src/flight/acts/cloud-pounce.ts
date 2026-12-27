/**
 * Cloud pounce (docs/app/79-the-tigers-acts.md): little stars hide in the clouds and peek out. A tap on a cloud, and the
 * tiger crouches, wiggles and pounces: the cloud bursts and its stars fly up to the constellation.
 */
import * as THREE from 'three';
import { clamp, ease, lerp, smooth } from '../paint';
import { POSE_GLIDE, POSE_REAR, POSE_STAND, applyPose, blendPose, poseFly } from '../tiger';
import { cloudSprites, starGeometry } from '../world';
import { CROUCH_S, POUNCE_FINDS, POUNCE_HINT_S, POUNCE_IDLE_S, Pounces, pounceParts, shareOf, type Pounce } from './rules';
import { V, nearTurn, standTiger, tallness, type MakeAct, type Px } from './stage';

/** Where the clouds are, as fractions of the view: round the tiger, clear of the picture at the top. */
const SPOTS: readonly (readonly [number, number])[] = [
  [0.17, 0.5],
  [0.5, 0.45],
  [0.83, 0.5],
  [0.14, 0.7],
  [0.86, 0.7],
  [0.3, 0.87],
  [0.7, 0.87],
];
/** Above this a tap is in the sky, not on the clouds. */
const FLOOR_FROM = 0.38;
const SEA = 130;
/** After the picture is whole, before the rest card. */
const BOW_S = 3.4;

export const cloudPounce: MakeAct = (run) => {
  const { tiger, world, sound, kit, camera, flyY, fromZ } = run.stage;
  const ground = flyY - 6;
  const Z = fromZ + 60;
  const floor = new THREE.Plane(V(0, 1, 0), -ground);

  // The floor: a dark sea of cloud the tiger wades in, so the white clouds stand out from it.
  const sea = cloudSprites(world.cloud, SEA, 0x6f67a8);
  for (let i = 0; i < SEA; i++) {
    sea.place(i, V((((i * 0.618) % 1) - 0.5) * 60, ground - 2 - ((i * 7) % 5) * 0.12, Z + 34 - (i / SEA) * 46), 4.4 + (i % 4), i % 2 === 1);
    sea.alpha[i] = 0.92;
  }
  sea.done();
  run.group.add(sea.mesh);
  const puffs = cloudSprites(world.cloud, SPOTS.length * 3, 0xffffff);
  // Brighter than the painted cloud: these are the ones to tap.
  puffs.tint.value.setRGB(1.55, 1.5, 1.6);
  puffs.mesh.renderOrder = 2;
  run.group.add(puffs.mesh);
  const gold = kit.toon({ color: 0xffd447, sheen: 0.6 });
  const clouds = SPOTS.map((at, i) => ({
    at,
    i,
    p: V(),
    size: 1,
    /** 0 burst to 1 whole; it grows back once `wake` seconds have passed. */
    grow: 0,
    wake: 0.3 + i * 0.12,
    /** Knocked by a pounce nearby. */
    wob: 0,
    peekAt: -9,
    nextPeek: 1 + i * 0.9,
    star: kit.part(run.group, starGeometry(), gold, { maxW: 0.06, hull: true }),
  }));

  const picture = run.picture('left');
  const pounces = new Pounces();
  const home = V();
  const feet = V();
  const from = V();
  const to = V();
  let yaw = Math.PI;
  let yaw0 = yaw;
  let yaw1 = yaw;
  let sent = 0;
  let back = 0;
  let snapped: number | null = null;
  /** Chimes still to come: seconds left and step. */
  const chimes: { in: number; step: number }[] = [];
  run.hooks.flying?.();

  function lay() {
    const tall = tallness(run);
    run.eye.set(0, ground + lerp(8.5, 13, tall), Z - lerp(15, 19, tall));
    run.lookAt.set(0, ground + lerp(2.4, 3.2, tall), Z + 3);
    run.aim();
    for (const c of clouds) {
      const p = run.onPlane({ x: c.at[0] * run.w, y: c.at[1] * run.h }, floor);
      if (p) c.p.copy(p);
      // As big on the screen wherever it is, so a small finger can hit it.
      c.size = c.p.distanceTo(run.eye) * Math.tan((camera.fov * Math.PI) / 360) * Math.min(0.31, (0.33 * run.w) / run.h);
    }
    const middle = run.onPlane({ x: run.w / 2, y: run.h * 0.7 }, floor);
    if (middle) home.copy(middle);
  }
  lay();
  feet.copy(home);

  function crouch(target: THREE.Vector3) {
    from.copy(feet);
    to.copy(target);
    const away = target.clone().sub(feet);
    if (away.length() < 0.5) away.set(0, 0, -1);
    yaw0 = yaw;
    yaw1 = nearTurn(Math.atan2(away.x, away.z), yaw);
    run.hand.hide();
  }
  function land(p: Pounce) {
    feet.copy(to);
    const at = to.clone().add(V(0, 1, 0));
    sound.puff();
    world.glitter.burst(at, 70, 7, 1.3, 0.4, true);
    const cloud = 'cloud' in p.prey ? clouds[p.prey.cloud]! : null;
    for (const c of clouds) if (c !== cloud && c.p.distanceTo(to) < 9) c.wob = 1;
    if (!cloud || cloud.grow < 0.4) return;
    cloud.grow = 0;
    cloud.wake = 1.5;
    cloud.peekAt = -9;
    pounces.finds++;
    const share = shareOf(picture.stars, pounces.finds, POUNCE_FINDS);
    const n = share - sent;
    sent = share;
    picture.send(run.at(at), n);
    for (let i = 0; i < Math.max(1, n); i++) chimes.push({ in: i * 0.12, step: pounces.finds + i });
  }

  return {
    resized: lay,
    down(p: Px) {
      let best = clouds[0]!;
      let near = Infinity;
      for (const c of clouds) {
        const q = run.px(c.p.clone().add(V(0, c.size * 0.35, 0)));
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < near) [near, best] = [d, c];
      }
      if (near < Math.min(run.w, run.h) * 0.19) return pounces.ask({ cloud: best.i });
      const f = p.y > run.h * FLOOR_FROM ? run.onPlane(p, floor) : null;
      if (f) pounces.ask({ x: f.x, z: f.z });
    },
    step(dt, t) {
      for (const e of pounces.step(dt)) {
        if (e.kind === 'over') {
          run.hand.hide();
          picture.send(run.at(feet.clone().add(V(0, 2, 0))), picture.stars);
          from.copy(feet);
        } else if (e.kind === 'crouch') {
          const prey = e.pounce.prey;
          crouch('cloud' in prey ? clouds[prey.cloud]!.p : V(prey.x, ground, prey.z));
        } else if (e.kind === 'leap') {
          sound.flap();
          if (e.pounce.high) sound.boing();
          else sound.hop();
        } else land(e.pounce);
      }
      for (const c of chimes) if ((c.in -= dt) <= 0) sound.chime(c.step);
      chimes.splice(0, chimes.length, ...chimes.filter((c) => c.in > 0));
      if (!pounces.over && !pounces.now && pounces.idle > POUNCE_HINT_S) {
        const whole = clouds.filter((c) => c.grow > 0.9);
        const c = whole[pounces.finds % Math.max(1, whole.length)];
        if (c) {
          run.hand.show(run.px(c.p), 'tap');
          if (pounces.idle > POUNCE_IDLE_S) pounces.ask({ cloud: c.i });
        }
      }

      // ---- the tiger
      let p = POSE_STAND();
      p.lift = 0.03 * Math.sin(t * 2.4);
      p.tSway = 0.5;
      p.tCurl = 0.16;
      p.wYaw = 0.25;
      let up = 0;
      let pitch = 0;
      let roll = 0;
      const now = pounces.now;
      if (now) {
        const { crouch: c, leap, rest } = pounceParts(now);
        yaw = lerp(yaw0, yaw1, ease(c * 1.6));
        if (now.t < CROUCH_S) {
          // Low, bottom up and wiggling, as a cat does before it springs.
          const k = smooth(c * 2.5);
          p.pitch = 0.16 * k;
          p.lift = -0.22 * k;
          p.flex = -0.5 * k;
          p.head = -0.1;
          p.tLift = 0.35 + 0.8 * k;
          p.wFold = 0.9;
          p.wRaise = 0.35;
          p.fl = [lerp(-0.12, 0.9, k), lerp(0.05, 1.2, k), 1.45];
          p.fr = [lerp(-0.12, 0.75, k), lerp(0.05, 1.1, k), 1.45];
          yaw += 0.13 * Math.sin(now.t * 34) * k;
          roll = 0.06 * Math.sin(now.t * 34) * k;
        } else if (leap < 1) {
          feet.lerpVectors(from, to, leap);
          up = (now.high ? 24 : 10.4) * leap * (1 - leap);
          pitch = now.high ? -Math.PI * 2 * ease(leap) : lerp(-0.45, 0.5, leap);
          p = blendPose(POSE_GLIDE(), poseFly((now.t * 2.2) % 1), 0.5);
          p.fl = [1.7, 1.6, 1.5];
          p.fr = [1.55, 1.5, 1.4];
        } else {
          const bounce = Math.sin(Math.PI * rest);
          p.flex = -0.3 * bounce;
          p.lift = -0.25 * bounce;
          p.wRaise = lerp(1.1, 0.65, rest);
        }
      } else {
        // Round again to face the child.
        yaw += (nearTurn(Math.PI + 0.35 * Math.sin(t * 0.5), yaw) - yaw) * (1 - Math.exp(-3 * dt));
        if (pounces.over && back < 1) {
          // One last leap home to the middle, clear of the picture.
          back = Math.min(1, back + dt / 0.8);
          feet.lerpVectors(from, home, back);
          up = 8 * back * (1 - back);
          p = blendPose(p, poseFly((back * 2) % 1), Math.sin(Math.PI * back));
        } else if (pounces.over && snapped === null && picture.whole) {
          snapped = t;
          picture.snap();
          sound.land();
          world.glitter.burst(feet.clone().add(V(0, 3, 0)), 90, 9, 1.5, 0.45, true);
        }
        if (snapped !== null) {
          p = blendPose(p, POSE_REAR(), smooth((t - snapped) * 2));
          p.wRaise += 0.25 * Math.sin(t * 7);
        }
      }
      standTiger(run, V(feet.x, ground + up, feet.z), yaw, pitch, roll);
      applyPose(tiger, p, run.time);

      // ---- the clouds, and the stars peeking out of them
      for (const c of clouds) {
        if (c.wake > 0) c.wake -= dt;
        else c.grow = pounces.over ? Math.max(0, c.grow - dt * 2) : Math.min(1, c.grow + dt * 2.2);
        c.wob = Math.max(0, c.wob - dt * 1.6);
        if (t > c.nextPeek && c.grow >= 1 && !pounces.over) {
          c.nextPeek = t + 2 + ((c.i * 5) % 7) * 0.35;
          c.peekAt = t;
          sound.peep();
        }
        const peek = Math.sin(Math.PI * clamp((t - c.peekAt) / 1.5, 0, 1));
        const whole = c.grow < 1 ? smooth(c.grow) * (1 + 0.25 * Math.sin(c.grow * Math.PI)) : 1 + 0.05 * Math.sin(t * 3 + c.i) + 0.09 * peek;
        const k = c.size * whole;
        const base = V(c.p.x + (0.25 * c.wob + 0.1 * peek) * Math.sin(t * 22) * c.size, c.p.y + c.size * 0.3, c.p.z);
        puffs.place(c.i * 3, base, k);
        puffs.place(c.i * 3 + 1, base.clone().add(V(k * 0.5, -k * 0.16, -0.25)), k * 0.62, true);
        puffs.place(c.i * 3 + 2, base.clone().add(V(-k * 0.5, -k * 0.2, -0.3)), k * 0.66);
        for (let q = 0; q < 3; q++) puffs.alpha[c.i * 3 + q] = clamp(c.grow * 2, 0, 1);
        c.star.visible = c.grow > 0.5;
        c.star.position.set(base.x + 0.15 * k, base.y + k * (0.12 + 0.5 * peek), c.p.z + 0.4);
        c.star.scale.setScalar(c.size * 0.42);
        c.star.rotation.set(0, 0.5 * Math.sin(t * 4 + c.i), 0.25 * Math.sin(t * 6 + c.i));
      }
      puffs.done();
      return snapped !== null && t - snapped >= BOW_S;
    },
  };
};
