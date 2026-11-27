// Each sky keeps the way clear (issue #116): nothing of it comes where the tiger can fly, so it never hides the
// tiger, the stars or the rings. Built here without drawing (no WebGL): what each sky places is plain numbers.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CRUISE_Y, FLY_S, FLY_SPEED, LAUNCH_S, STEER_X, STEER_Y, launchPosition } from '../rules';
import { MOMENT_AT, MOMENT_S, SKY, momentZ, type SkyContext, type SkyScene, type Sparkles } from '../sky';
import { SKIES, type SkyName } from '../sky-rule';
import { ARCH_FOOT, ARCH_R, archPoint } from './aurora';
import { FALLS, FALL_HALF } from './cloud-canyon';
import { GREAT_UP, greatComet } from './comet-shower';
import { MOON_RING_R } from './ringed-planet';
import { SPOUT } from './star-whale';

/** Room around where the tiger's body can be, for its wings and the stars and rings it flies through. */
const ROOM = 3;

function context() {
  const max = 2600;
  const shown = { n: 0 };
  const sparkles: Sparkles = {
    max,
    pos: new Float32Array(max * 3),
    col: new Float32Array(max * 3),
    size: new Float32Array(max),
    tw: new Float32Array(max),
    show: (n) => void (shown.n = n),
    moved: () => undefined,
  };
  const end = new THREE.Vector3(0, 27, 104);
  const wonders = { n: 0 };
  const flyY = end.y + CRUISE_Y;
  const fromZ = end.z + launchPosition(LAUNCH_S).z;
  const ctx: SkyContext = {
    kit: { time: { value: 0 }, light: { value: new THREE.Vector3(0, 1, 0) } } as unknown as SkyContext['kit'],
    paint: {} as SkyContext['paint'],
    end,
    flyY,
    fromZ,
    toZ: fromZ + FLY_SPEED * FLY_S,
    cloud: new THREE.Texture(),
    sparkles,
    sparks: () => undefined,
    wonder: () => void wonders.n++,
  };
  return { ctx, shown, flyY, end, wonders };
}

/** Whether a point is where the tiger can fly, with room around it. */
const inTheWay = (flyY: number, x: number, y: number) =>
  Math.abs(x) < STEER_X + ROOM && y > flyY + STEER_Y[0] - ROOM && y < flyY + STEER_Y[1] + ROOM;

/** Plays the sky through the flying (what it places follows only how far along the tiger is); calls `look` each step. */
function fly(name: SkyName, look: (scene: SkyScene, c: ReturnType<typeof context>) => void, aspect = 1.44) {
  const c = context();
  const scene = SKY[name].build(c.ctx);
  scene.enter();
  const tiger = new THREE.Vector3();
  for (let t = 0; t < FLY_S; t += 0.25) {
    tiger.set(c.end.x, c.flyY, c.ctx.fromZ + FLY_SPEED * t);
    scene.update({ time: t, dt: 0.25, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2, -8.5)), flying: true, aspect });
    look(scene, c);
  }
}

describe('the skies', () => {
  it('there is one for each name, in the order the rule gives them', () => {
    expect(Object.keys(SKY)).toEqual([...SKIES]);
  });

  it("the ringed planet's ring and the star whale, rolled any way, stay out of the way the tiger can fly", () => {
    // The ring passes below the way; the whale swims above it.
    for (const [name, aspect] of [['ringedPlanet', 1.44], ['ringedPlanet', 0.46], ['starWhale', 1.44], ['starWhale', 0.46]] as const) {
      let worst = Infinity;
      let points = 0;
      fly(name, (_, c) => {
        points = c.shown.n;
        for (let i = 0; i < c.shown.n; i++) {
          const x = c.ctx.sparkles.pos[i * 3]! - c.end.x;
          const y = c.ctx.sparkles.pos[i * 3 + 1]!;
          // The ring below the way (the moons round it are their own test), the whale above it.
          const below = y < c.flyY;
          if (Math.abs(x) < STEER_X + ROOM && (name === 'starWhale' || below)) worst = Math.min(worst, name === 'starWhale' ? y - (c.flyY + STEER_Y[1]) : c.flyY + STEER_Y[0] - y);
          if (inTheWay(c.flyY, x, y)) expect.fail(`${name}: a point at ${x.toFixed(1)}, ${(y - c.flyY).toFixed(1)} from the way`);
        }
      }, aspect);
      expect(points, name).toBeGreaterThan(name === 'starWhale' ? 600 : 1000);
      expect(worst, `${name}: how far from the lowest (the ring) or highest (the whale) the tiger can be steered its nearest point comes`).toBeGreaterThanOrEqual(ROOM);
    }
  });

  /** The camera as the flight frames the flying at a screen of this shape (flight.ts, framingFor), behind the tiger. */
  function cameraAt(tiger: THREE.Vector3, aspect: number, fov: number) {
    const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1500);
    cam.position.copy(tiger).add(new THREE.Vector3(0, 2.2, -8.5));
    cam.lookAt(tiger.clone().add(new THREE.Vector3(0, 0.6, 8)));
    cam.updateMatrixWorld();
    return cam;
  }

  it('the star whale swims ahead of the tiger and above the way, never between the camera and the tiger', () => {
    const c = context();
    const scene = SKY.starWhale.build(c.ctx);
    scene.enter();
    const tiger = new THREE.Vector3();
    for (let t = 0; t < FLY_S; t += 0.5) {
      tiger.set(c.end.x, c.flyY, c.ctx.fromZ + FLY_SPEED * t);
      scene.update({ time: t, dt: 0.5, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2, -8.5)), flying: true });
      for (let i = 0; i < c.shown.n; i++) {
        const z = c.ctx.sparkles.pos[i * 3 + 2]!;
        expect(z - tiger.z, `t ${t}: a star of the whale is not ahead of the tiger`).toBeGreaterThan(30);
      }
    }
    expect(c.shown.n, 'no more points than the first sky draws').toBeLessThanOrEqual(1200);
  });

  it('the star whale is on the screen, a good size, for most of the flying, on the iPad and on a phone held upright', () => {
    // framingFor: the iPad held sideways (aspect 1.44, fov 50) and a phone held upright (0.46, about 62).
    for (const [aspect, fov] of [[1.44, 50], [0.46, 62]] as const) {
      const c = context();
      const scene = SKY.starWhale.build(c.ctx);
      scene.enter();
      const tiger = new THREE.Vector3();
      let inView = 0;
      let steps = 0;
      for (let t = 0; t < FLY_S; t += 0.5) {
        tiger.set(c.end.x, c.flyY, c.ctx.fromZ + FLY_SPEED * t);
        scene.update({ time: t, dt: 0.5, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2.2, -8.5)), flying: true });
        const cam = cameraAt(tiger, aspect, fov);
        let x0 = Infinity;
        let x1 = -Infinity;
        let on = 0;
        const p = new THREE.Vector3();
        // The whale's own stars (its spray, after them, is not the whale).
        const whale = c.shown.n - SPOUT;
        for (let i = 0; i < whale; i++) {
          p.set(c.ctx.sparkles.pos[i * 3]!, c.ctx.sparkles.pos[i * 3 + 1]!, c.ctx.sparkles.pos[i * 3 + 2]!).project(cam);
          if (Math.abs(p.x) <= 1 && p.y >= -1 && p.y <= 0.9) on++;
          x0 = Math.min(x0, p.x);
          x1 = Math.max(x1, p.x);
        }
        steps++;
        // Nearly all of it on the screen (under the top bar), and at least a third of the screen's width.
        const whole = on >= 0.97 * whale && x1 - x0 >= 0.66;
        if (whole) inView++;
        // In its big moment, as near as it comes, all of it is on the screen.
        const s = t - MOMENT_AT;
        if (s > 0.35 * MOMENT_S && s < 0.7 * MOMENT_S) expect(whole, `aspect ${aspect}, ${s.toFixed(1)} s into the moment: the whole whale on the screen`).toBe(true);
      }
      expect(inView / steps, `aspect ${aspect}: the share of the flying the whole whale is on the screen, a good size`).toBeGreaterThanOrEqual(0.7);
    }
  });

  it('the ringed planet comes into the frame on a phone held upright, and stays where it was on the iPad', () => {
    const centreOf = (scene: SkyScene) => ((scene.group as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.centre!.value as THREE.Vector3;
    const built = (() => {
      const c = context();
      return centreOf(SKY.ringedPlanet.build(c.ctx)).clone();
    })();
    for (const [aspect, fov] of [[1.44, 50], [0.46, 62]] as const) {
      let seen = 0;
      let steps = 0;
      // On the iPad it never moves.
      if (aspect === 1.44) fly('ringedPlanet', (scene) => expect(centreOf(scene).distanceTo(built)).toBeLessThan(1e-6), aspect);
      // While it is ahead: the first half of the flying.
      const c = context();
      const scene = SKY.ringedPlanet.build(c.ctx);
      scene.enter();
      const tiger = new THREE.Vector3();
      for (let t = 0; t < FLY_S / 2; t += 0.5) {
        tiger.set(c.end.x, c.flyY, c.ctx.fromZ + FLY_SPEED * t);
        scene.update({ time: t, dt: 0.5, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2.2, -8.5)), flying: true, aspect });
        const centre = centreOf(scene);
        // The planet (radius 50) never reaches where the tiger can fly.
        if (Math.abs(centre.x - c.end.x) < STEER_X + ROOM + 50) expect(centre.y + 50).toBeLessThanOrEqual(c.flyY + STEER_Y[0] - ROOM);
        const p = centre.clone().project(cameraAt(tiger, aspect, fov));
        steps++;
        // Its middle on the screen: at least half of the planet in view.
        if (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1) seen++;
      }
      expect(seen / steps, `aspect ${aspect}: the share of the first half of the flying its middle is on the screen`).toBeGreaterThanOrEqual(0.75);
    }
  });

  it('the star whale rolls as it swims, turning its lilac belly toward the camera, and its flukes beat', () => {
    const c = context();
    const scene = SKY.starWhale.build(c.ctx);
    scene.enter();
    const tiger = new THREE.Vector3();
    let most = -Infinity;
    for (let t = 0; t < FLY_S; t += 0.5) {
      tiger.set(c.end.x, c.flyY, c.ctx.fromZ + FLY_SPEED * t);
      scene.update({ time: t, dt: 0.5, tiger, camera: tiger, flying: true });
      // How much nearer the camera its lilac stars are than the whole whale, on average.
      let all = 0;
      let belly = 0;
      let k = 0;
      for (let i = 0; i < c.shown.n; i++) {
        const z = c.ctx.sparkles.pos[i * 3 + 2]!;
        all += z;
        if (c.ctx.sparkles.col[i * 3 + 1]! < 0.8) {
          belly += z;
          k++;
        }
      }
      most = Math.max(most, all / c.shown.n - belly / k);
    }
    expect(most).toBeGreaterThan(2);
  });

  it('the cloud canyon walls and the aurora curtains stand beside the way or above it', () => {
    for (const name of ['cloudCanyon', 'aurora'] as const) {
      const c = context();
      const scene = SKY[name].build(c.ctx);
      const mesh = scene.group as THREE.Mesh;
      if (mesh instanceof THREE.InstancedMesh) {
        const m = new THREE.Matrix4();
        const p = new THREE.Vector3();
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, m);
          p.setFromMatrixPosition(m);
          // A sprite is twice its size across and its size high, about its centre.
          const s = new THREE.Vector3().setFromMatrixScale(m).x;
          expect(Math.abs(p.x - c.end.x) - s, `${name}: a wall piece reaches the way`).toBeGreaterThanOrEqual(STEER_X + ROOM);
        }
      } else {
        const pos = mesh.geometry.attributes.position!;
        // The curtains sway and ripple at most this far across (aurora.ts, its vertex shader).
        const SWAY = 1.6 + 3.6;
        for (let i = 0; i < pos.count; i++) {
          const x = Math.abs(pos.getX(i) - c.end.x) - SWAY;
          const y = pos.getY(i) - 1.2;
          expect(inTheWay(c.flyY, x, y), `${name}: a curtain reaches the way`).toBe(false);
        }
      }
    }
  });

  it('a comet tail flown through scatters sparks, once a crossing, and nothing is counted', () => {
    const c = context();
    let sparks = 0;
    const scene = SKY.cometShower.build({ ...c.ctx, sparks: () => void sparks++ });
    scene.enter();
    const tiger = new THREE.Vector3(c.end.x, c.flyY, c.ctx.fromZ);
    // The tiger sits where the comets cross, at each comet's head in turn: each one scatters sparks once.
    scene.update({ time: 0, dt: 0.01, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2, -8.5)), flying: true });
    const at = () => ({ time: 0, dt: 0.001, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2, -8.5)), flying: true });
    for (let k = 0; k < 6; k++) {
      // Just short of its head: a comet the tiger has gone past starts again ahead.
      tiger.set(c.ctx.sparkles.pos[k * 3]!, c.ctx.sparkles.pos[k * 3 + 1]!, c.ctx.sparkles.pos[k * 3 + 2]! - 0.5);
      const before = sparks;
      scene.update(at());
      expect(sparks, `comet ${k + 1}`).toBeGreaterThan(before);
      // Still in it: no more sparks from the same crossing.
      const once = sparks;
      scene.update(at());
      scene.update(at());
      expect(sparks, `comet ${k + 1}, again`).toBe(once);
    }
  });

  it("each sky's big moment comes once a flight, in the middle of the flying, with its sound, and again in the next flight", () => {
    for (const name of SKIES) {
      const c = context();
      const scene = SKY[name].build(c.ctx);
      for (let flight = 1; flight <= 2; flight++) {
        scene.enter();
        const tiger = new THREE.Vector3(c.end.x, c.end.y + 1.3, c.end.z - 60);
        // The run-up and the leap: not flying, no moment.
        for (let t = 0; t < 8; t += 0.25) {
          tiger.z += 7;
          scene.update({ time: t, dt: 0.25, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2, -8.5)), flying: false });
        }
        expect(c.wonders.n, `${name}, flight ${flight}: before the flying`).toBe(flight - 1);
        let heard = -1;
        for (let t = 0; t < FLY_S; t += 0.25) {
          tiger.set(c.end.x, c.flyY, c.ctx.fromZ + FLY_SPEED * t);
          const before = c.wonders.n;
          scene.update({ time: 8 + t, dt: 0.25, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2, -8.5)), flying: true });
          if (c.wonders.n > before) heard = t;
        }
        expect(c.wonders.n, `${name}, flight ${flight}`).toBe(flight);
        expect(heard).toBeGreaterThanOrEqual(MOMENT_AT);
        expect(heard).toBeLessThan(MOMENT_AT + 0.5);
      }
    }
    // Between the boost hoops (8 and 18 s into the flying: rules.ts), so a loop-the-loop is never in it.
    expect(MOMENT_AT).toBeGreaterThan(8 + 2);
    expect(MOMENT_AT + MOMENT_S).toBeLessThan(18);
  });

  it("the canyon's falls, the planet's moons and the whale's spray stay out of the way the tiger can fly, all through the flying", () => {
    for (const [name, aspect] of [['cloudCanyon', 1.44], ['ringedPlanet', 1.44], ['ringedPlanet', 0.46], ['starWhale', 1.44], ['starWhale', 0.46]] as const) {
      let points = 0;
      fly(name, (_, c) => {
        points = Math.max(points, c.shown.n);
        for (let i = 0; i < c.shown.n; i++) {
          const x = c.ctx.sparkles.pos[i * 3]! - c.end.x;
          const y = c.ctx.sparkles.pos[i * 3 + 1]!;
          if (inTheWay(c.flyY, x, y)) expect.fail(`${name}: a point at ${x.toFixed(1)}, ${(y - c.flyY).toFixed(1)} from the way`);
        }
      }, aspect);
      expect(points, name).toBeLessThanOrEqual(2600);
    }
    // The falls and the moons' rings, by their own measures.
    for (const f of FALLS) expect(f.x - FALL_HALF).toBeGreaterThanOrEqual(STEER_X + ROOM);
    expect(MOON_RING_R).toBeGreaterThan(Math.hypot(STEER_X + ROOM, Math.max(STEER_Y[1], -STEER_Y[0]) + ROOM + 0.5));
  });

  it('the canyon has its falls of glitter where the tiger passes in the moment, either side of the way', () => {
    const c = context();
    const scene = SKY.cloudCanyon.build(c.ctx);
    scene.enter();
    const zs = new Set<number>();
    const sides = new Set<number>();
    for (let i = 0; i < c.shown.n; i++) {
      zs.add(Math.round(c.ctx.sparkles.pos[i * 3 + 2]! / 10));
      sides.add(Math.sign(c.ctx.sparkles.pos[i * 3]! - c.end.x));
    }
    expect(sides).toEqual(new Set([-1, 1]));
    for (const z of zs) {
      expect(z * 10).toBeGreaterThan(momentZ(c.ctx, 0) - 10);
      expect(z * 10).toBeLessThan(momentZ(c.ctx, MOMENT_S) + 10);
    }
  });

  it("the aurora's arches stand over the way, all of each band out of where the tiger can fly", () => {
    const c = context();
    for (let i = 0; i <= 200; i++) {
      for (const v of [0, 0.5, 1]) {
        const p = archPoint(i / 200, v);
        expect(inTheWay(c.flyY, p.x, c.flyY + p.y), `the arch at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}`).toBe(false);
      }
    }
    // Over the way: its top above it, its feet either side of it, below the flying height.
    expect(archPoint(0.5, 0).y).toBeGreaterThan(ARCH_R * 0.9);
    expect(archPoint(0, 0).x).toBeGreaterThan(STEER_X + ROOM);
    expect(archPoint(1, 0).x).toBeLessThan(-(STEER_X + ROOM));
    expect(archPoint(0, 0).y).toBeLessThan(0);
    expect(ARCH_FOOT).toBeLessThan(0.5);
  });

  it('the great comet comes from behind the camera, overtakes the tiger high over the way, flies on ahead and races away', () => {
    expect(greatComet(0).ahead).toBeLessThan(-8.5 - 10);
    expect(greatComet(MOMENT_S * 0.5).ahead).toBeGreaterThan(20);
    expect(greatComet(MOMENT_S).ahead).toBeGreaterThan(150);
    expect(greatComet(MOMENT_S).rise).toBeGreaterThan(20);
    let last = -Infinity;
    for (let s = 0; s <= MOMENT_S; s += 0.1) {
      const g = greatComet(s);
      expect(g.ahead).toBeGreaterThanOrEqual(last);
      last = g.ahead;
    }
    // Its head and the whole of its tail, as drawn, stay above the highest the tiger can be steered.
    const c = context();
    const scene = SKY.cometShower.build(c.ctx);
    scene.enter();
    const pos = (scene.group as THREE.Mesh).geometry.attributes.position!;
    const tiger = new THREE.Vector3();
    let seen = 0;
    for (let t = 0; t < FLY_S; t += 0.1) {
      tiger.set(c.end.x + 9 * Math.sin(t), c.flyY + STEER_Y[1], c.ctx.fromZ + FLY_SPEED * t);
      scene.update({ time: t, dt: 0.1, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2.2, -8.5)), flying: true });
      const head = c.ctx.sparkles.pos[6 * 3 + 1]!;
      if (head < -1e3) continue;
      seen++;
      expect(head - c.flyY).toBeGreaterThanOrEqual(GREAT_UP);
      for (let i = 6 * 26; i < 7 * 26; i++) expect(pos.getY(i) - c.flyY, `the great comet's tail at ${t.toFixed(1)} s`).toBeGreaterThan(STEER_Y[1] + ROOM);
    }
    expect(seen * 0.1).toBeGreaterThan(MOMENT_S);
  });
});
