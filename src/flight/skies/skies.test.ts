// Each sky keeps the way clear (issue #116): nothing of it comes where the tiger can fly, so it never hides the
// tiger, the stars or the rings. Built here without drawing (no WebGL): what each sky places is plain numbers.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CRUISE_Y, FLY_S, FLY_SPEED, LAUNCH_S, STEER_X, STEER_Y, launchPosition } from '../rules';
import { SKY, type SkyContext, type SkyScene, type Sparkles } from '../sky';
import { SKIES, type SkyName } from '../sky-rule';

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
  };
  return { ctx, shown, flyY, end };
}

/** Whether a point is where the tiger can fly, with room around it. */
const inTheWay = (flyY: number, x: number, y: number) =>
  Math.abs(x) < STEER_X + ROOM && y > flyY + STEER_Y[0] - ROOM && y < flyY + STEER_Y[1] + ROOM;

/** Plays the sky through the flying (what it places follows only how far along the tiger is); calls `look` each step. */
function fly(name: SkyName, look: (scene: SkyScene, c: ReturnType<typeof context>) => void) {
  const c = context();
  const scene = SKY[name].build(c.ctx);
  scene.enter();
  const tiger = new THREE.Vector3();
  for (let t = 0; t < FLY_S; t += 0.25) {
    tiger.set(c.end.x, c.flyY, c.ctx.fromZ + FLY_SPEED * t);
    scene.update({ time: t, dt: 0.25, tiger, camera: tiger.clone().add(new THREE.Vector3(0, 2, -8.5)), flying: true });
    look(scene, c);
  }
}

describe('the skies', () => {
  it('there is one for each name, in the order the rule gives them', () => {
    expect(Object.keys(SKY)).toEqual([...SKIES]);
  });

  it("the ringed planet's ring and the star whale, rolled any way, stay out of the way the tiger can fly", () => {
    for (const name of ['ringedPlanet', 'starWhale'] as const) {
      let worst = Infinity;
      let points = 0;
      fly(name, (_, c) => {
        points = c.shown.n;
        for (let i = 0; i < c.shown.n; i++) {
          const x = c.ctx.sparkles.pos[i * 3]! - c.end.x;
          const y = c.ctx.sparkles.pos[i * 3 + 1]!;
          if (Math.abs(x) < STEER_X + ROOM) worst = Math.min(worst, c.flyY + STEER_Y[0] - y);
          if (inTheWay(c.flyY, x, y)) expect.fail(`${name}: a point at ${x.toFixed(1)}, ${(y - c.flyY).toFixed(1)} from the way`);
        }
      });
      expect(points, name).toBeGreaterThan(1000);
      expect(worst, `${name}: how far below the lowest the tiger can be steered its nearest point comes`).toBeGreaterThanOrEqual(ROOM);
    }
  });

  it('the star whale rolls over as the tiger passes', () => {
    const c = context();
    const scene = SKY.starWhale.build(c.ctx);
    scene.enter();
    const belly = () => {
      // Its lilac stars: how high they are on average, against the whale's middle.
      let sum = 0;
      let k = 0;
      for (let i = 0; i < c.shown.n; i++) {
        if (c.ctx.sparkles.col[i * 3 + 1]! < 0.8) {
          sum += c.ctx.sparkles.pos[i * 3 + 1]!;
          k++;
        }
      }
      return sum / k;
    };
    const below = belly();
    const tiger = new THREE.Vector3(0, c.flyY, c.ctx.toZ);
    scene.update({ time: 30, dt: 0.1, tiger, camera: tiger, flying: true });
    expect(belly()).toBeGreaterThan(below + 10);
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
});
