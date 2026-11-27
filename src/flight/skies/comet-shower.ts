/**
 * The comet shower: a deep indigo night with slow comets crossing ahead, pale blue-white, each leaving a long
 * bright tail; flying through a tail scatters sparks. Nothing is caught or counted: a tail flown through only
 * sparkles. One draw call for the tails (each a strip turned to the camera); the heads are points of light drawn
 * with the glitter.
 *
 * Its big moment: a great comet, twice the size of the others, comes up from behind the camera high over the way,
 * overtakes the tiger, flies on ahead of it for a while, then races away and up into the sky. Its tail is one more
 * strip of the same mesh, its head one more point; it keeps above the highest the tiger can be steered (GREAT_UP),
 * so it never comes near the tiger, the stars or the rings, and never between the camera and the tiger.
 */
import * as THREE from 'three';
import { GLSL_COMMON } from '../materials';
import { rng } from '../paint';
import { MOMENT_S, momentClock } from '../moment';
import type { Sky } from '../sky';

const COMETS = 6;
/** The great comet: its tail's length and width at the head, and how high its head is over the flying height. */
export const GREAT_TAIL = 38;
export const GREAT_WIDTH = 3.2;
export const GREAT_UP = 13.5;
/** Across from the middle of the way, to the left as the camera sees it. */
const GREAT_X = 3;

/**
 * Where the great comet's head is, ahead of the tiger (z) and up from its height at the start (y), `s` seconds into
 * the moment: it comes up from behind the camera, overtakes, flies on ahead for a while, then races away and up.
 */
export function greatComet(s: number): { readonly ahead: number; readonly rise: number } {
  const u = Math.min(Math.max(s / MOMENT_S, 0), 1);
  const ease = (x: number) => x * x * (3 - 2 * x);
  if (u < 0.35) return { ahead: -30 + 62 * ease(u / 0.35), rise: 0 };
  if (u < 0.75) return { ahead: 32 + 10 * ((u - 0.35) / 0.4), rise: 0 };
  const k = (u - 0.75) / 0.25;
  return { ahead: 42 + 160 * k * k, rise: 30 * k * k };
}
/** Segments of a tail, its length and its width at the head (world units). */
const SEG = 12;
const TAIL = 24;
const WIDTH = 1.8;
/** How fast a comet crosses (units a second), and how far either side it starts and ends. */
const CROSS_V = 6.5;
const SPAN = 42;
/** How near the tail the tiger must pass to scatter sparks. */
const TOUCH = 2.2;

interface Comet {
  readonly head: THREE.Vector3;
  readonly vel: THREE.Vector3;
  /** Its tail already scattered sparks this crossing. */
  touched: boolean;
}

export const cometShower: Sky = {
  look: { top: [0.05, 0.045, 0.13], low: [0.1, 0.08, 0.19], stars: 0.85, cloudTint: 0xb4b2d4, seaDrop: 0 },
  build(ctx) {
    const r = rng(4242);
    const verts = (SEG + 1) * 2;
    // The shower's comets, then the great comet's tail.
    const STRIPS = COMETS + 1;
    const pos = new Float32Array(STRIPS * verts * 3);
    const uv = new Float32Array(STRIPS * verts * 2);
    const idx: number[] = [];
    for (let c = 0; c < STRIPS; c++) {
      for (let i = 0; i <= SEG; i++) {
        const k = (c * verts + i * 2) * 2;
        uv.set([0, i / SEG, 1, i / SEG], k);
        if (i < SEG) {
          const v = c * verts + i * 2;
          idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    // Where the tiger is: a tail it crosses fades and loses its white-hot core near it, so the tiger's wings, the stars
    // and the rings stay readable against it (review of issue #116).
    const tigerAt = { value: new THREE.Vector3(0, -1e4, 0) };
    const mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { tiger: tigerAt },
        vertexShader:
          'varying vec2 vUv; varying vec3 vWorld; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader:
          GLSL_COMMON +
          '\nuniform vec3 tiger; varying vec2 vUv; varying vec3 vWorld; void main(){ float across=1.0-abs(vUv.x*2.0-1.0); float along=1.0-vUv.y;' +
          ' float clear=smoothstep(2.0, 7.0, distance(vWorld, tiger));' +
          ' float a=pow(across,1.6)*pow(along,1.8)*0.95*mix(0.12,1.0,clear); vec3 c=mix(s2l(vec3(0.55,0.72,1.0)),vec3(1.0),pow(along,4.0)*across*clear);' +
          ' gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}',
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    mesh.frustumCulled = false;

    const comets: Comet[] = Array.from({ length: COMETS }, () => ({ head: new THREE.Vector3(), vel: new THREE.Vector3(), touched: false }));
    /** A comet starts across, at one side, somewhere ahead of the camera at about the flying height. */
    const launch = (c: Comet, camZ: number, y: number, along: number) => {
      const side = r() < 0.5 ? -1 : 1;
      c.vel.set(-side * CROSS_V * (0.85 + r() * 0.3), -0.6 - r() * 0.8, (r() - 0.5) * 1.5);
      // About the tiger's height (on the rainbow, or flying), so they cross the view ahead of it.
      c.head.set(side * SPAN - c.vel.x * along, y - 1 + r() * 10, camZ + 40 + r() * 70);
      c.touched = false;
    };
    const { sparkles } = ctx;
    const side = new THREE.Vector3();
    const back = new THREE.Vector3();
    const toCam = new THREE.Vector3();
    const p = new THREE.Vector3();
    const near = new THREE.Vector3();
    let started = false;
    const moment = momentClock(ctx);
    /** Where the great comet's head is, and the way its tail streams back. */
    const great = new THREE.Vector3();
    const greatBack = new THREE.Vector3(0, 0, -1);
    /** Writes a tail strip: from `head` back along `dir`, `length` long and `width` wide at the head, turned to the camera. */
    const strip = (ci: number, head: THREE.Vector3, dir: THREE.Vector3, length: number, width: number, camera: THREE.Vector3) => {
      toCam.copy(camera).sub(head).normalize();
      side.crossVectors(dir, toCam).normalize();
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG;
        p.copy(head).addScaledVector(dir, t * length);
        // The tail bends a little, and narrows to nothing.
        p.y += t * t * 1.5;
        const w = width * (1 - t * 0.75);
        const k = (ci * (SEG + 1) * 2 + i * 2) * 3;
        pos[k] = p.x - side.x * w;
        pos[k + 1] = p.y - side.y * w;
        pos[k + 2] = p.z - side.z * w;
        pos[k + 3] = p.x + side.x * w;
        pos[k + 4] = p.y + side.y * w;
        pos[k + 5] = p.z + side.z * w;
      }
    };
    /** Out of sight: far behind the camera, its tail nothing. */
    const hideGreat = (camera: THREE.Vector3) => {
      great.set(camera.x, -1e4, camera.z - 1e4);
      strip(COMETS, great, greatBack, 0, 0, camera);
      sparkles.pos.set([great.x, great.y, great.z], COMETS * 3);
    };
    return {
      group: mesh,
      enter() {
        started = false;
        moment.reset();
        for (let c = 0; c < COMETS; c++) {
          sparkles.col.set([0.85, 0.92, 1], c * 3);
          sparkles.size[c] = 2.4;
          sparkles.tw[c] = 0;
        }
        sparkles.col.set([0.92, 0.96, 1], COMETS * 3);
        sparkles.size[COMETS] = 7;
        sparkles.tw[COMETS] = 0;
        sparkles.show(COMETS + 1);
        hideGreat(ctx.end);
      },
      update(m) {
        if (!started) {
          // Spread out over their crossing, so the sky is never empty.
          comets.forEach((c, i) => launch(c, m.camera.z, m.tiger.y, ((i + 0.5) / COMETS) * ((2 * SPAN) / CROSS_V)));
          started = true;
        }
        comets.forEach((c, ci) => {
          c.head.addScaledVector(c.vel, m.dt);
          // Gone past the tiger (so never between the camera and it), or across: it starts again ahead.
          if (Math.abs(c.head.x) > SPAN + TAIL || c.head.z < m.tiger.z) launch(c, m.camera.z, m.tiger.y, 0);
          back.copy(c.vel).normalize().negate();
          strip(ci, c.head, back, TAIL, WIDTH, m.camera);
          sparkles.pos.set([c.head.x, c.head.y, c.head.z], ci * 3);
          // Flying through the tail (or the head) scatters sparks, once a crossing.
          if (m.flying && !c.touched) {
            const d = m.tiger.clone().sub(c.head);
            const along = THREE.MathUtils.clamp(d.dot(back), 0, TAIL);
            near.copy(c.head).addScaledVector(back, along);
            if (near.distanceTo(m.tiger) < TOUCH) {
              c.touched = true;
              ctx.sparks(m.tiger);
            }
          }
        });
        // The great comet, over the moment and a little after it, while it races away.
        const s = moment.at(m);
        if (s === null || s > MOMENT_S + 2) hideGreat(m.camera);
        else {
          const { ahead, rise } = greatComet(s);
          great.set(ctx.end.x + GREAT_X, ctx.flyY + GREAT_UP + rise, m.tiger.z + ahead);
          // Its tail streams back the way it came, a little down as it climbs away.
          greatBack.set(0, -Math.min(0.5, rise / 40), -1).normalize();
          strip(COMETS, great, greatBack, GREAT_TAIL, GREAT_WIDTH, m.camera);
          sparkles.pos.set([great.x, great.y, great.z], COMETS * 3);
        }
        tigerAt.value.copy(m.tiger);
        g.attributes.position!.needsUpdate = true;
        sparkles.moved();
      },
    };
  },
};
