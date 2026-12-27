/**
 * Star tracks (docs/app/82-the-tigers-acts.md): a dot to dot in the night sky. The child slides a finger to the star that
 * glows, and the tiger gallops there and leaves a rainbow behind it. What it makes is a surprise until the lines show it.
 */
import * as THREE from 'three';
import { GLSL_COMMON } from '../materials';
import { clamp, ease, lerp, smooth } from '../paint';
import { POSE_REAR, POSE_READY, POSE_STAND, applyPose, blendPose, poseFly, poseGallop, type Pose } from '../tiger';
import { starGeometry } from '../world';
import { TRACK_HINT_S, Tracks, trackTime, type Dot, type TrackStep } from './rules';
import { V, glow, type MakeAct, type Px } from './stage';

/** How far the camera stands from the picture. */
const FAR = 26;
/** The top bar's height on the lowest screens, with a little room. */
const BAR_PX = 68;
/** After the last star, before the rest card. */
const BOW_S = 4;
const SNAP_S = 0.35;

const key = (p: Dot) => p.join();

function ribbonMaterial(time: THREE.IUniform<number>) {
  return new THREE.ShaderMaterial({
    uniforms: { drawn: { value: 0 }, time },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:
      GLSL_COMMON +
      '\nuniform float drawn; uniform float time; varying vec2 vUv; void main(){ if(vUv.x>drawn) discard;' +
      'float e=smoothstep(0.,.14,vUv.y)*smoothstep(1.,.86,vUv.y); vec3 c=rainbow(1.0-vUv.y); c+=.22*smoothstep(.96,1.,sin(vUv.x*20.-time*4.));' +
      'gl_FragColor=vec4(c,e*.95);\n#include <colorspace_fragment>\n}',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export const starTracks: MakeAct = (run) => {
  const { tiger, world, sound, kit, camera, doc, flyY, fromZ } = run.stage;
  const middle = flyY + 6;
  // Past the aurora's arches, so nothing busy is behind the stars.
  const Z = fromZ + 232;
  const tracks = new Tracks(run.stars.strokes);
  const all = run.stars.strokes.flat();
  let scale = 1;
  let size = 1;
  const pos = (p: Dot) => V(((50 - p[0]) / 100) * scale, middle + ((50 - p[1]) / 100) * scale, Z);

  const lit = kit.toon({ color: 0xffd447, sheen: 0.6 });
  const unlit = kit.toon({ color: 0x9db4e6 });
  const stars = new Map<string, { p: Dot; mesh: THREE.Mesh; light: THREE.Sprite; on: boolean; pop: number }>();
  for (const p of all) {
    if (stars.has(key(p))) continue;
    const mesh = kit.part(run.group, starGeometry(), unlit, { maxW: 0.06, hull: true });
    const light = glow(doc, 0xffd98a);
    run.group.add(light);
    stars.set(key(p), { p, mesh, light, on: false, pop: 0 });
  }
  const ripple = glow(doc, 0xfff0b8);
  run.group.add(ripple);
  const ribbons: { from: Dot; to: Dot; mesh: THREE.Mesh; mat: THREE.ShaderMaterial }[] = [];

  type Going = { step: TrackStep; a: THREE.Vector3; b: THREE.Vector3; u: number; time: number; mat: THREE.ShaderMaterial | null };
  let going: Going | null = null;
  let finger: Px | null = null;
  let wasAt: Px | null = null;
  let gallop = 0;
  let chime = 0;
  let endAt: number | null = null;
  let snapped = false;
  const here = V();
  const leftFrom = V();
  const dir = V(1, 0, 0);
  const up = V(0, 1, 0);

  function lay() {
    const seenH = 2 * FAR * Math.tan((camera.fov * Math.PI) / 360);
    const px = run.h / seenH;
    scale = Math.min(run.h * 0.7, run.w * 0.82, run.h - BAR_PX - 14) / px;
    size = clamp(scale / 16, 0.5, 1.05);
    // On a low screen the picture moves down, clear of the top bar.
    const y = middle + Math.max(0.4, (BAR_PX - run.h / 2) / px + scale / 2);
    run.eye.set(0, y, Z - FAR);
    run.lookAt.set(0, y, Z);
    run.aim();
    for (const s of stars.values()) {
      s.mesh.position.copy(pos(s.p));
      s.light.position.copy(s.mesh.position);
    }
    for (const r of ribbons) place(r);
    // A step under way goes on along the new layout.
    if (going) {
      going.b.copy(pos(going.step.to));
      if (going.step.from) going.a.copy(pos(going.step.from));
    } else if (tracks.begun >= 0 && endAt === null) here.copy(pos(tracks.steps[tracks.begun]!.to));
  }
  function place(r: { from: Dot; to: Dot; mesh: THREE.Mesh }) {
    const a = pos(r.from);
    const d = pos(r.to).sub(a);
    r.mesh.position.copy(a).addScaledVector(d, 0.5).add(V(0, 0, 0.25));
    r.mesh.scale.set(Math.max(0.001, d.length()), scale * 0.034, 1);
    r.mesh.rotation.set(0, 0, Math.atan2(d.y, d.x));
  }
  function go() {
    if (going) return;
    const step = tracks.next();
    if (!step) return;
    const b = pos(step.to);
    const a = step.from ? pos(step.from) : here.clone();
    let mat: THREE.ShaderMaterial | null = null;
    if (step.from) {
      mat = ribbonMaterial(kit.time);
      const r = { from: step.from, to: step.to, mat, mesh: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat) };
      place(r);
      run.group.add(r.mesh);
      ribbons.push(r);
    } else sound.hop();
    going = { step, a, b, u: 0, time: trackTime(step, a.distanceTo(b), tracks.finishing), mat };
  }
  function arrive(step: TrackStep) {
    const s = stars.get(key(step.to))!;
    s.pop = 1;
    if (!s.on) {
      s.on = true;
      s.mesh.material = lit;
    }
    sound.chime(chime++);
    world.glitter.burst(pos(step.to).add(V(0, 0, -0.6)), 34, 5, 1, 0.4, true);
  }
  /** The finger is here: has it come to the star that glows? One move can pass several. */
  function touch(p: Px) {
    const most = Math.max(44, Math.min(run.w, run.h) * 0.075);
    for (let guard = 0; guard < 3; guard++) {
      const goal = tracks.goal;
      if (!goal) return;
      const q = run.px(pos(goal.to));
      // Never more than half way from the star before, so on a small screen one touch does not draw it all.
      const before = run.px(pos(tracks.steps[tracks.asked]!.to));
      const near = Math.min(most, Math.max(24, Math.hypot(q.x - before.x, q.y - before.y) / 2));
      if (Math.hypot(q.x - p.x, q.y - p.y) > near) return;
      tracks.reach();
      run.hand.hide();
      sound.tap(0.5);
    }
  }
  function drag(p: Px) {
    // A quick finger skips over places: look all along the way it came.
    const a = wasAt ?? p;
    const n = Math.max(1, Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) / 20));
    for (let i = 1; i <= n; i++) touch({ x: lerp(a.x, p.x, i / n), y: lerp(a.y, p.y, i / n) });
    wasAt = finger = p;
    const w = run.onPlane(p, new THREE.Plane(V(0, 0, 1), -(Z - 1)));
    if (w) world.glitter.burst(w, 2, 1, 0.5, 0.3, false);
  }

  lay();
  // The tiger leaps in from the side to the first star.
  here.copy(pos(tracks.steps[0]!.to)).add(V(scale * 0.7, scale * 0.35, 0));
  run.hooks.flying?.();

  const basis = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const lean = new THREE.Quaternion();
  return {
    resized: lay,
    // By the end no star may wear one or the other, so taking down the stars would miss it.
    dispose() {
      lit.dispose();
      unlit.dispose();
    },
    down(p) {
      wasAt = null;
      drag(p);
    },
    move: drag,
    up: () => void (wasAt = finger = null),
    step(dt, t) {
      const goal = endAt === null ? tracks.goal : null;
      if (endAt === null) {
        tracks.step(dt, finger !== null);
        if (goal && tracks.idle > TRACK_HINT_S && !going) {
          const a = run.px(pos(tracks.steps[tracks.asked]!.to));
          const b = run.px(pos(goal.to));
          const u = ease(((tracks.idle - TRACK_HINT_S) % 1.6) / 1.2);
          run.hand.show({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) }, 'slide');
        } else if (!goal || tracks.idle < dt * 2) run.hand.hide();
        go();
        if (tracks.finished && !going) {
          endAt = t;
          leftFrom.copy(here);
          run.hand.hide();
        }
      }

      // ---- the tiger
      let p: Pose;
      let lift = 0;
      tiger.group.scale.setScalar(size);
      gallop = (gallop + dt * 2.1) % 1;
      if (going) {
        const g: Going = going;
        g.u = Math.min(1, g.u + dt / g.time);
        const d = g.b.clone().sub(g.a);
        if (d.length() > 0.01) dir.lerp(d.normalize(), 1 - Math.exp(-14 * dt)).normalize();
        here.lerpVectors(g.a, g.b, g.mat ? g.u : ease(g.u));
        if (g.mat) {
          g.mat.uniforms.drawn!.value = g.u;
          p = poseGallop(gallop);
        } else {
          p = poseFly(gallop);
          lift = 12 * size * g.u * (1 - g.u);
        }
        if (g.u >= 1) {
          arrive(g.step);
          going = null;
        }
      } else if (endAt === null) {
        dir.lerp(V(Math.sign(dir.x) || 1, 0, 0), 1 - Math.exp(-4 * dt)).normalize();
        p = blendPose(POSE_STAND(), POSE_READY(), 0.5);
        p.lift = 0.04 * Math.sin(t * 3);
        p.tSway = 0.6;
      } else {
        const e = t - endAt;
        if (!snapped && e > SNAP_S) {
          // The app's own picture, over the rainbow one.
          snapped = true;
          const picture = run.picture(() => {
            const a = run.px(pos([0, 0]));
            return { x: a.x, y: a.y, size: run.px(pos([100, 100])).x - a.x };
          });
          picture.send({ x: 0.5, y: 0.5 }, picture.stars);
          picture.snap();
          sound.land();
          for (const s of stars.values()) world.glitter.burst(pos(s.p).add(V(0, 0, -1)), 24, 6, 1.4, 0.45, true);
        }
        // Up to the top of the picture, to rear and beat its wings.
        const u = ease(clamp(e / 1.1, 0, 1));
        const seat = pos([50, Math.min(...all.map((q) => q[1])) - 1]).add(V(0, 0, 1));
        here.lerpVectors(leftFrom, seat, u);
        lift = 2 * size * Math.sin(Math.PI * u);
        dir.set(Math.sign(dir.x) || 1, 0, 0);
        p = blendPose(poseFly(gallop), POSE_REAR(), smooth((e - 0.8) * 2));
        p.wRaise += 0.2 * Math.sin(t * 6);
      }
      // Its feet on the line, never upside down, turned a little to the child.
      up.set(-dir.y, dir.x, 0);
      if (up.y < 0) up.negate();
      if (up.y < 0.05) up.set(dir.y > 0 ? 1 : -1, 0.05, 0).normalize();
      const across = V().crossVectors(up, dir).normalize();
      basis.makeBasis(across, up, dir);
      turn.setFromRotationMatrix(basis);
      turn.multiply(lean.setFromAxisAngle(V(0, 1, 0), across.z > 0 ? -0.42 : 0.42));
      tiger.group.quaternion.slerp(turn, 1 - Math.exp(-16 * dt));
      tiger.group.position.copy(here).addScaledVector(up, 1.3 * size + 0.18).add(V(0, lift, -0.9 * size));
      applyPose(tiger, p, run.time);

      // ---- the stars
      const gone = endAt === null ? 1 : clamp(1 - (t - endAt - SNAP_S) * 2, 0, 1);
      for (const s of stars.values()) {
        s.pop = Math.max(0, s.pop - dt * 2.4);
        const next = goal !== null && key(goal.to) === key(s.p);
        const beat = Math.sin(t * 6);
        s.mesh.scale.setScalar(Math.max(0.0001, scale * (s.on ? 0.043 : 0.03) * (next ? 1.45 + 0.25 * beat : 1) * (1 + s.pop) * gone));
        s.mesh.rotation.set(0, s.on ? t * 1.6 : 0, 0.15 * Math.sin(t * 2));
        s.light.scale.setScalar(Math.max(0.0001, scale * (next ? 0.32 + 0.06 * beat : s.on ? 0.16 : 0.09) * gone));
        s.light.material.color.set(next || s.on ? 0xffd070 : 0x6f8fe0);
        if (next) ripple.position.copy(s.light.position);
      }
      ripple.visible = goal !== null;
      const r = (t * 0.9) % 1;
      ripple.scale.setScalar(scale * (0.1 + 0.35 * r));
      ripple.material.opacity = 1 - r;
      for (const q of ribbons) q.mesh.visible = gone > 0.5;
      return endAt !== null && t - endAt >= BOW_S;
    },
  };
};
