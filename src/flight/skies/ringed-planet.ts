/**
 * The ringed planet: a deep blue night with a big banded planet in teal and violet off to the left, its ring a
 * band of glittering pale pieces that runs along under the way for a while. One draw call, two triangles: the
 * planet is a disc turned to the camera and shaded as a ball in its shader (round at any size, at the cost of
 * nothing); the ring's pieces are points of light drawn with the glitter, hidden where the planet is in front.
 *
 * Its big moment: three rings of the planet's little moons stand round the way one after another in the middle of the
 * flying, each turning slowly, the next the other way, and the tiger flies through the middle of all three. Each moon
 * is a point of light drawn with the glitter, the rings wide enough that none comes within 3 of where the tiger can be
 * steered (skies.test.ts).
 */
import * as THREE from 'three';
import { GLSL_COMMON } from '../materials';
import { rng } from '../paint';
import { MOMENT_S, momentClock, momentZ } from '../moment';
import type { Sky } from '../sky';

/** The rings of moons round the way: how many, how many moons in each, their radius, and their middle over the flying height. */
const MOON_RINGS = 3;
const MOONS = 60;
export const MOON_RING_R = 17.5;
const MOON_RING_UP = 0.5;

/** The planet's radius; the ring's inner and outer radii (world units). */
const PLANET_R = 50;
const RING_IN = 90;
const RING_OUT = 120;
/** The ring's tilt about the way (radians): its near side passes under the way, the planet below and to the left. */
const TILT = 0.22;
/**
 * How far below the flying height the ring's middle passes under the way: its highest piece there (the band's edge,
 * raised by the tilt) stays 3 below the lowest the tiger can be steered (4.5).
 */
const UNDER = 12;
/** The ring's pieces: with the moons, all a sky's points the glitter has room for. */
const PIECES = 2400;
/**
 * On a tall screen (a phone held upright) the planet and its ring stand this much nearer the way and this much lower,
 * so the planet is in the frame and not a sliver at its edge; on the iPad they do not move. Lower, the planet's top
 * stays below the lowest the tiger can be steered and the ring passes further under the way (skies.test.ts).
 */
const NARROW_SHIFT = 54;
const NARROW_DROP = 25;

export const ringedPlanet: Sky = {
  look: { top: [0.04, 0.055, 0.14], low: [0.08, 0.1, 0.2], stars: 0.8, cloudTint: 0xa9b6d8, seaDrop: 4 },
  build(ctx) {
    // The ring runs under the middle of the way in the later part of the flying, the planet's centre to the left
    // (+x, as the camera behind sees it): ahead and to the left for most of the flying, near as the ring comes under.
    const mid = (RING_IN + RING_OUT) / 2;
    const tangentZ = ctx.fromZ + (ctx.toZ - ctx.fromZ) * 0.86;
    const centre = new THREE.Vector3(ctx.end.x + mid, ctx.flyY - UNDER - mid * Math.tan(TILT), tangentZ);
    // The ring's plane: tilted about the z axis so its side under the way is higher than the planet's middle.
    const axis = new THREE.Vector3(Math.sin(TILT), Math.cos(TILT), 0);
    const across = new THREE.Vector3(-Math.cos(TILT), Math.sin(TILT), 0);
    const along = new THREE.Vector3(0, 0, 1);

    const g = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: { centre: { value: centre }, radius: { value: PLANET_R }, axis: { value: axis }, lightDir: ctx.kit.light },
      vertexShader:
        'uniform vec3 centre; uniform float radius; varying vec2 vP;' +
        // A disc facing the camera, a little bigger than the ball, at its centre.
        'void main(){ vP=position.xy*1.06; vec4 c=viewMatrix*vec4(centre,1.0); c.xy+=position.xy*radius*1.06; gl_Position=projectionMatrix*c;}',
      fragmentShader:
        GLSL_COMMON +
        '\nuniform vec3 axis; uniform vec3 lightDir; varying vec2 vP;' +
        'void main(){ float rr=dot(vP,vP); if(rr>1.0) discard;' +
        ' vec3 nv=vec3(vP,sqrt(1.0-rr)); vec3 n=transpose(mat3(viewMatrix))*nv;' +
        ' float lat=dot(n,axis); float curl=lat+.036*sin(n.x*12.+lat*9.)+.014*sin(n.z*25.+lat*28.);' +
        ' float band=sin(curl*14.+sin(curl*5.)*1.5)+.17*sin(curl*96.);' +
        ' vec3 teal=s2l(vec3(0.02,0.81,0.95)), violet=s2l(vec3(0.45,0.19,0.89)), pale=s2l(vec3(0.45,0.95,1.0));' +
        ' vec3 c=mix(teal,violet,smoothstep(-0.2,0.2,band)); c=mix(c,pale,smoothstep(0.75,0.95,band)*0.6);' +
        // The thin blue atmosphere catches the light even on the night side.
        ' float d=dot(n,lightDir); c*=mix(0.09,1.2,smoothstep(-0.55,0.85,d));' +
        ' c+=vec3(.28,.84,1.)*pow(1.-nv.z,3.)+vec3(.01,.015,.1);' +
        ' c*=0.93+0.14*hash(floor(gl_FragCoord.xy*0.5));' +
        ' gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}',
    });
    const planet = new THREE.Mesh(g, mat);
    planet.frustumCulled = false;
    planet.renderOrder = -6;

    // The ring's pieces: thickest where it runs under the way, the rest of it thinner, all in pale blues and lilac.
    const r = rng(5150);
    const cols = [
      [0.72, 0.86, 1],
      [0.84, 0.78, 1],
      [0.95, 0.97, 1],
      [0.6, 0.8, 0.95],
    ] as const;
    const pieces = new Float32Array(PIECES * 3);
    const sizes = new Float32Array(PIECES);
    const tws = new Float32Array(PIECES);
    const colours = new Float32Array(PIECES * 3);
    const w = new THREE.Vector3();
    for (let i = 0; i < PIECES; i++) {
      // Near the way: within about 40 degrees either side of the point under it (angle 0).
      const nearWay = i < PIECES * 0.62;
      const a = nearWay ? (r() - 0.5) * 1.4 : 0.7 + r() * (Math.PI * 2 - 1.4);
      const rad = RING_IN + (RING_OUT - RING_IN) * Math.pow(r(), 0.8);
      const h = (r() - 0.5) * 1.6;
      w.copy(centre)
        .addScaledVector(across, Math.cos(a) * rad)
        .addScaledVector(along, Math.sin(a) * rad)
        .addScaledVector(axis, h);
      pieces.set([w.x, w.y, w.z], i * 3);
      const far = 1 - Math.cos(a);
      sizes[i] = (0.45 + r() * 0.55) * (1 + far * 1.2);
      tws[i] = 0.5 + r() * 6;
      colours.set(cols[Math.floor(r() * cols.length)]!, i * 3);
    }
    const { sparkles } = ctx;
    const moons = MOON_RINGS * MOONS;
    const n = Math.min(PIECES, sparkles.max - moons);
    const home = centre.clone();
    let shifted = 0;
    const moonZ = Array.from({ length: MOON_RINGS }, (_, k) => momentZ(ctx, ((k + 0.6) / MOON_RINGS) * MOMENT_S));
    /** Each moon's place round its ring (radians) and how far it sits in or out of it. */
    const moonA = new Float32Array(moons);
    const moonR = new Float32Array(moons);
    for (let i = 0; i < moons; i++) {
      moonA[i] = ((i % MOONS) / MOONS) * Math.PI * 2 + (r() - 0.5) * 0.06;
      moonR[i] = MOON_RING_R + r() * 1.2;
    }
    const placeMoons = (time: number) => {
      for (let i = 0; i < moons; i++) {
        const k = Math.floor(i / MOONS);
        const a = moonA[i]! + time * 0.22 * (k % 2 === 0 ? 1 : -1);
        const j = (n + i) * 3;
        sparkles.pos[j] = ctx.end.x + Math.cos(a) * moonR[i]!;
        sparkles.pos[j + 1] = ctx.flyY + MOON_RING_UP + Math.sin(a) * moonR[i]!;
        sparkles.pos[j + 2] = moonZ[k]!;
      }
    };
    const moment = momentClock(ctx);
    return {
      group: planet,
      enter() {
        shifted = 0;
        moment.reset();
        centre.copy(home);
        sparkles.pos.set(pieces.subarray(0, n * 3));
        sparkles.col.set(colours.subarray(0, n * 3));
        sparkles.size.set(sizes.subarray(0, n));
        sparkles.tw.set(tws.subarray(0, n));
        for (let i = 0; i < moons; i++) {
          sparkles.col.set(cols[i % cols.length]!, (n + i) * 3);
          sparkles.size[n + i] = 2.0 + (i % 5) * 0.15;
          sparkles.tw[n + i] = 0.5 + (i % 11) * 0.5;
        }
        placeMoons(0);
        sparkles.show(n + moons);
        sparkles.moved();
      },
      update(m) {
        moment.at(m);
        placeMoons(m.time);
        // 0 on the iPad held sideways, 1 on a phone held upright (as flight.ts frames the camera).
        const narrow = THREE.MathUtils.clamp((1.3 - (m.aspect ?? 1.44)) / 0.7, 0, 1);
        const shift = NARROW_SHIFT * narrow;
        if (shift !== shifted) {
          const drop = NARROW_DROP * narrow;
          centre.set(home.x - shift, home.y - drop, home.z);
          for (let i = 0; i < n; i++) {
            sparkles.pos[i * 3] = pieces[i * 3]! - shift;
            sparkles.pos[i * 3 + 1] = pieces[i * 3 + 1]! - drop;
          }
          shifted = shift;
        }
        sparkles.moved();
      },
    };
  },
};
