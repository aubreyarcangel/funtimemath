/**
 * The aurora: a deep blue-green night with curtains of green and violet light hanging high either side of the
 * way and far ahead; where the tiger passes, they ripple and brighten. One draw call: every curtain is one strip
 * of one mesh, shaded and rippled in its shaders. Green and violet only, high above the way: nothing near the
 * tiger's or the stars' colours behind them.
 *
 * Its big moment: arches of the same light stand over the way one after another in the middle of the flying, and the
 * tiger flies through them as through a tunnel; each brightens as the tiger passes under it. They are in the same
 * mesh, each one square of two triangles across the way, the arch drawn in its shader: no draw call of their own, and
 * twelve triangles. Each arch's band keeps out of where the tiger can be steered (archPoint, skies.test.ts).
 */
import * as THREE from 'three';
import { GLSL_COMMON } from '../materials';
import { rng } from '../paint';
import { MOMENT_S, momentClock, momentZ } from '../moment';
import type { Sky } from '../sky';

/** The arches: how many, the inner radius of each band and its width, how far below the middle its feet reach (radians). */
export const ARCHES = 6;
export const ARCH_R = 17;
export const ARCH_W = 5;
export const ARCH_FOOT = 0.35;
/** The arches' middle over the flying height. */
export const ARCH_UP = 1;

/** A point of an arch's band, from its middle (x across, y up): `u` 0 to 1 from one foot over to the other, `v` 0 to 1 inner edge to outer. */
export function archPoint(u: number, v: number): { readonly x: number; readonly y: number } {
  const a = -ARCH_FOOT + u * (Math.PI + 2 * ARCH_FOOT);
  const r = ARCH_R + v * ARCH_W;
  return { x: Math.cos(a) * r, y: ARCH_UP + Math.sin(a) * r };
}

/** Each curtain: across (x, from the middle), how high its foot is over the flying height, how tall, how far it waves. */
const CURTAINS = [
  { x: -34, foot: 7, tall: 30, wave: 8, hue: 0 },
  { x: 38, foot: 8, tall: 28, wave: 8, hue: 0.35 },
  { x: -78, foot: 14, tall: 40, wave: 14, hue: 0.7 },
  { x: 84, foot: 15, tall: 40, wave: 14, hue: 1 },
] as const;
/** Segments along each curtain. */
const SEG = 55;

export const aurora: Sky = {
  look: { top: [0.035, 0.07, 0.1], low: [0.07, 0.13, 0.15], stars: 0.75, cloudTint: 0xaebfcf, seaDrop: 0 },
  build(ctx) {
    const r = rng(907);
    const pos: number[] = [];
    const uv: number[] = [];
    const hue: number[] = [];
    const arch: number[] = [];
    const idx: number[] = [];
    const z0 = ctx.end.z - 80;
    const z1 = ctx.toZ + 120;
    CURTAINS.forEach((c, ci) => {
      const ph = r() * 6.28;
      const base = ci * (SEG + 1) * 2;
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG;
        const z = z0 + (z1 - z0) * u;
        const x = c.x + Math.sin(u * 9 + ph) * c.wave + Math.sin(u * 23 + ph * 2) * c.wave * 0.3;
        const y = ctx.flyY + c.foot + Math.sin(u * 5 + ph) * 3;
        pos.push(x, y, z, x, y + c.tall, z);
        uv.push(u, 0, u, 1);
        hue.push(c.hue, c.hue);
        arch.push(0, 0);
        if (i < SEG) {
          const k = base + i * 2;
          idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
    });
    // The arches: a square across the way at each, its corners in the arch's own measure (the outer radius 1), so the
    // shader draws the band in it as a ring.
    const out = ARCH_R + ARCH_W;
    const low = -Math.sin(ARCH_FOOT) * out - 0.5;
    for (let k = 0; k < ARCHES; k++) {
      const z = momentZ(ctx, ((k + 0.5) / ARCHES) * MOMENT_S);
      const v = pos.length / 3;
      for (const [x, y] of [[-out, low], [out, low], [-out, out], [out, out]] as const) {
        pos.push(ctx.end.x + x, ctx.flyY + ARCH_UP + y, z);
        uv.push(x / out, y / out);
        hue.push(k % 2 === 0 ? 0 : 0.8);
        arch.push(1);
      }
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('hue', new THREE.Float32BufferAttribute(hue, 1));
    g.setAttribute('arch', new THREE.Float32BufferAttribute(arch, 1));
    g.setIndex(idx);
    const tigerZ = { value: -1e4 };
    const mat = new THREE.ShaderMaterial({
      uniforms: { time: ctx.kit.time, tigerZ, inner: { value: ARCH_R / out }, foot: { value: ARCH_FOOT } },
      vertexShader:
        'uniform float time; uniform float tigerZ; attribute float hue; attribute float arch; varying vec2 vUv; varying float vH; varying float vNear; varying float vArch;' +
        'void main(){ vUv=uv; vH=hue; vArch=arch; vec3 p=position; float near=exp(-pow((p.z-tigerZ)/(arch>0.5?14.0:34.0),2.0)); vNear=near;' +
        // The curtain sways a little always, and ripples where the tiger passes, more at its hem; an arch stands still.
        ' float sway=sin(p.z*0.05+time*0.35+hue*4.0)*1.6; float ripple=sin(p.z*0.42-time*3.2)*(0.4+3.2*near)*(1.0-0.5*uv.y);' +
        ' if(arch<0.5){ p.x+=sway+ripple; p.y+=near*1.2*sin(time*2.0+p.z*0.2); }' +
        ' gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
      fragmentShader:
        GLSL_COMMON +
        '\nuniform float time; uniform float inner; uniform float foot; varying vec2 vUv; varying float vH; varying float vNear; varying float vArch;' +
        'void main(){ float u=vUv.x, v=vUv.y;' +
        // An arch: its band between the inner radius and 1, from one foot over to the other; u along it, v outward.
        ' if(vArch>0.5){ float r=length(vUv); float a=atan(vUv.y,vUv.x); if(a<-1.5708) a+=6.2832;' +
        '  u=(a+foot)/(3.14159+2.0*foot); v=(r-inner)/(1.0-inner); if(u<0.0||u>1.0||v<0.0||v>1.0) discard; }' +
        // Rays: thin bright folds that drift along it (about as far apart on an arch as on a curtain).
        ' float fold=vArch>0.5?50.0:420.0;' +
        ' float rays=0.55+0.45*sin(u*fold+sin(u*37.0+time*0.6)*6.0+time*0.8); rays*=0.7+0.3*sin(u*fold*0.23-time*0.4);' +
        ' float hem=smoothstep(0.0,0.06,v); float fade=pow(1.0-v,1.1);' +
        ' vec3 green=s2l(vec3(0.30,0.95,0.62)), violet=s2l(vec3(0.62,0.42,1.0));' +
        ' vec3 c=mix(green,violet,smoothstep(0.1,0.65,v+vH*0.2));' +
        ' float a=hem*fade*rays*(0.55+0.45*vNear)*smoothstep(0.0,0.04,u)*smoothstep(1.0,0.96,u);' +
        // Added to what is behind (additive): the colour times a.
        ' gl_FragColor=vec4(c*(1.0+0.6*vNear),a);\n#include <colorspace_fragment>\n}',
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = -4;
    const moment = momentClock(ctx);
    return {
      group: mesh,
      enter() {
        tigerZ.value = -1e4;
        moment.reset();
      },
      update(m) {
        tigerZ.value = m.tiger.z;
        moment.at(m);
      },
    };
  },
};
