/**
 * The aurora: a deep blue-green night with curtains of green and violet light hanging high either side of the
 * way and far ahead; where the tiger passes, they ripple and brighten. One draw call: every curtain is one strip
 * of one mesh, shaded and rippled in its shaders. Green and violet only, high above the way: nothing near the
 * tiger's or the stars' colours behind them.
 */
import * as THREE from 'three';
import { GLSL_COMMON } from '../materials';
import { rng } from '../paint';
import type { Sky } from '../sky';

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
        if (i < SEG) {
          const k = base + i * 2;
          idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('hue', new THREE.Float32BufferAttribute(hue, 1));
    g.setIndex(idx);
    const tigerZ = { value: -1e4 };
    const mat = new THREE.ShaderMaterial({
      uniforms: { time: ctx.kit.time, tigerZ },
      vertexShader:
        'uniform float time; uniform float tigerZ; attribute float hue; varying vec2 vUv; varying float vH; varying float vNear;' +
        'void main(){ vUv=uv; vH=hue; vec3 p=position; float near=exp(-pow((p.z-tigerZ)/34.0,2.0)); vNear=near;' +
        // The curtain sways a little always, and ripples where the tiger passes, more at its hem.
        ' float sway=sin(p.z*0.05+time*0.35+hue*4.0)*1.6; float ripple=sin(p.z*0.42-time*3.2)*(0.4+3.2*near)*(1.0-0.5*uv.y);' +
        ' p.x+=sway+ripple; p.y+=near*1.2*sin(time*2.0+p.z*0.2);' +
        ' gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
      fragmentShader:
        GLSL_COMMON +
        '\nuniform float time; varying vec2 vUv; varying float vH; varying float vNear;' +
        'void main(){ float u=vUv.x, v=vUv.y;' +
        // Rays: thin bright folds that drift along the curtain.
        ' float rays=0.55+0.45*sin(u*420.0+sin(u*37.0+time*0.6)*6.0+time*0.8); rays*=0.7+0.3*sin(u*97.0-time*0.4);' +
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
    return {
      group: mesh,
      enter() {
        tigerZ.value = -1e4;
      },
      update(m) {
        tigerZ.value = m.tiger.z;
      },
    };
  },
};
