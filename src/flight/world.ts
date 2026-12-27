/**
 * What the Sky Tiger flies through: the sky dome and its stars, the cloud sea, the glowing
 * rainbow road, the course's stars, rings, clouds and hoops, the glitter, the rainbow trail and
 * the moon with the nest and the egg. Positions in the rules (rules.ts) have the end of the
 * rainbow at the origin; here they are moved to where the road ends.
 */
import * as THREE from 'three';
import { GLSL_COMMON, hullGeometry, setGlow, type Kit } from './materials';
import { cloudPaint, eggPaint, hoopPaint, moonPaint, nebulaPaint, nestPaint, rng, type Painter } from './paint';
import { NEST_FROM_TOP, ROAD_RUN, type Course, type Vec } from './rules';
import type { SkyLook, Sparkles } from './sky';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface Road {
  readonly curve: THREE.CatmullRomCurve3;
  readonly length: number;
  /** Arc length where the run-up starts. */
  readonly start: number;
  readonly end: THREE.Vector3;
  readonly meshes: readonly THREE.Mesh[];
}

export interface Things {
  /** Draws the course as the rules have it now, or nothing (null). */
  sync(course: Course | null, time: number, dt: number, runZ?: number): void;
  /** Something was caught: it flashes or fades. */
  caught(kind: 'star' | 'ring' | 'hoop' | 'cloud', index: number): void;
  reset(): void;
}

export interface Glitter {
  burst(p: THREE.Vector3, n: number, speed: number, life: number, size: number, rainbow: boolean): void;
  update(dt: number): void;
  reset(): void;
  /** The sky's own points of light, drawn in the same draw call. */
  readonly sparkles: Sparkles;
}

export interface Trail {
  reset(p: THREE.Vector3): void;
  push(c: THREE.Vector3, side: THREE.Vector3): void;
  on(v: number): void;
}

export interface Moon {
  readonly group: THREE.Group;
  readonly egg: THREE.Group;
  /** Puts the moon's top at `top` (world). */
  place(top: THREE.Vector3): void;
}

export interface World {
  readonly scene: THREE.Scene;
  readonly skyGroup: THREE.Group;
  readonly road: Road;
  /** The broad airbrushed rainbow that glows up behind the leap's frame: 0 to 1. */
  readonly skyBow: THREE.Mesh;
  readonly things: Things;
  readonly glitter: Glitter;
  readonly trail: Trail;
  readonly moon: Moon;
  /** Slice 1's painted cloud, for a sky's own clouds. */
  readonly cloud: THREE.Texture;
  /** Rules coordinates to the world. */
  toWorld(v: Vec, out?: THREE.Vector3): THREE.Vector3;
  /** Takes a sky's colours, stars and clouds. */
  setLook(look: SkyLook): void;
  /** Keeps cloud below and around a camera at `z` while flying. */
  recycleClouds(z: number): void;
  resetClouds(): void;
}

/** Cloud sprites, each turned to the camera: one draw call for all of them. */
export interface CloudSprites {
  readonly mesh: THREE.InstancedMesh;
  readonly alpha: Float32Array;
  readonly tint: THREE.IUniform<THREE.Color>;
  place(i: number, p: THREE.Vector3, size: number, flip?: boolean): void;
  /** Positions and alphas were changed. */
  done(): void;
}

export function cloudSprites(tex: THREE.Texture, count: number, tint: number): CloudSprites {
  const { mesh, alpha, flip, tintU } = cloudLayer(tex, count, tint);
  return {
    mesh,
    alpha: alpha.array as Float32Array,
    tint: tintU,
    place(i, p, s, flipped = false) {
      setInst(mesh, i, p, s);
      flip.array[i] = flipped ? 1 : 0;
    },
    done() {
      mesh.instanceMatrix.needsUpdate = true;
      alpha.needsUpdate = true;
      flip.needsUpdate = true;
    },
  };
}

function cloudLayer(tex: THREE.Texture, count: number, tint: number | THREE.IUniform<THREE.Color>) {
  const g = new THREE.PlaneGeometry(2, 1);
  const alpha = new THREE.InstancedBufferAttribute(new Float32Array(count).fill(1), 1);
  const flip = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  g.setAttribute('aAlpha', alpha);
  g.setAttribute('aFlip', flip);
  const tintU = typeof tint === 'number' ? { value: new THREE.Color(tint) } : tint;
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, tint: tintU },
    vertexShader:
      'attribute float aAlpha; attribute float aFlip; varying vec2 vUv; varying float vA;' +
      'void main(){ vUv=vec2(aFlip>0.5?1.0-uv.x:uv.x,uv.y); vA=aAlpha; vec4 c=modelViewMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0);' +
      'float s=length(instanceMatrix[0].xyz); c.xy+=position.xy*s; gl_Position=projectionMatrix*c; }',
    fragmentShader:
      'uniform sampler2D map; uniform vec3 tint; varying vec2 vUv; varying float vA;' +
      'void main(){ vec4 t=texture2D(map,vUv); float a=t.a*vA; if(a<0.01) discard; gl_FragColor=vec4(t.rgb*tint,a);\n#include <colorspace_fragment>\n}',
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(g, m, count);
  mesh.frustumCulled = false;
  return { mesh, alpha, flip, tintU };
}

const dummy = new THREE.Object3D();
function setInst(mesh: THREE.InstancedMesh, i: number, p: THREE.Vector3, s: number, rotY = 0) {
  dummy.position.copy(p);
  dummy.scale.set(s, s, s);
  dummy.rotation.set(0, rotY, 0);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}

export function buildWorld(kit: Kit, paint: Painter): World {
  const scene = new THREE.Scene();

  // The sky dome: painted nebula behind the stars; it follows the camera.
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);
  const domeTop = { value: new THREE.Vector3() };
  const domeLow = { value: new THREE.Vector3() };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(900, 24, 16),
    new THREE.ShaderMaterial({
      uniforms: { top: domeTop, low: domeLow, nebula: { value: kit.texture(nebulaPaint(paint), true) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:
        GLSL_COMMON +
        '\nuniform vec3 top; uniform vec3 low; uniform sampler2D nebula; varying vec2 vUv; void main(){ float h=(vUv.y-.5)*3.14;' +
        'vec3 c=mix(s2l(low),s2l(top),smoothstep(-.2,.6,h)); c+=texture2D(nebula,vUv).rgb+vec3(.026,.012,.13)*(1.-smoothstep(-.24,.16,h));gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}',
      side: THREE.BackSide,
      depthWrite: false,
    }),
  );
  dome.renderOrder = -10;
  skyGroup.add(dome);

  // Background stars: one draw call. A sky shows as many of them as it asks for, from the first.
  const STARS = 1400;
  const starGeo = new THREE.BufferGeometry();
  {
    const r = rng(77);
    const n = STARS;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const ph = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(a) * s * 800;
      pos[i * 3 + 1] = u * 800;
      pos[i * 3 + 2] = Math.sin(a) * s * 800;
      const big = r();
      size[i] = big > 0.985 ? 14 : big > 0.9 ? 4.6 : 2.2 + r() * 0.8;
      ph[i] = r() * 6.28;
    }
    const g = starGeo;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    g.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const pts = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { time: kit.time, dpr: kit.dpr },
        vertexShader:
          'attribute float size; attribute float ph; uniform float time; uniform float dpr; varying float vA;' +
          'void main(){ vA=0.65+0.35*sin(time*1.7+ph); gl_PointSize=size*dpr; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'varying float vA; void main(){ vec2 p=gl_PointCoord-0.5; float d=length(p); float a=(1.-smoothstep(.1,.5,d))*vA; a*=.42+.58*(1.-smoothstep(.0,.09,min(abs(p.x),abs(p.y)))); gl_FragColor=vec4(.78,.9,1.,a);}',
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    pts.renderOrder = -9;
    pts.frustumCulled = false;
    skyGroup.add(pts);
  }

  // The rainbow road.
  const curve = new THREE.CatmullRomCurve3([V(0, -9, -30), V(0, -4, 0), V(0, 2.5, 30), V(0, 10, 58), V(0, 19, 84), V(0, 27, 104)], false, 'centripetal');
  const length = curve.getLength();
  const end = curve.getPointAt(1);
  const roadMat = new THREE.ShaderMaterial({
    uniforms: { time: kit.time, fade: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:
      GLSL_COMMON +
      '\nuniform float time; uniform float fade; varying vec2 vUv;' +
      'void main(){ float u=vUv.x, v=vUv.y; float edge=abs(u-.5);' +
      'float core=1.-smoothstep(.336,.345,edge); float halo=1.-smoothstep(.34,.5,edge);' +
      'float x=(u-.16)/.68; vec3 c=rainbow(x);' +
      'float stripe=abs(fract(x*6.+.5)-.5); float seam=1.-smoothstep(.0,.032,stripe);' +
      'float glint=1.-smoothstep(.0,.009,abs(edge-.336));' +
      'float wave=.5+.5*sin(v*64.-time*3.+u*4.);' +
      'c+=vec3(.95,.87,1.)*(glint+.17*seam*core+.07*wave*wave);' +
      'float a=fade*(.6*core+.4*halo)*smoothstep(0.,.06,v)*(1.-smoothstep(.985,1.,v));' +
      'gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  // A soft curtain of rainbow under the road, fading downward into the clouds.
  const curtainMat = new THREE.ShaderMaterial({
    uniforms: { fade: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:
      GLSL_COMMON +
      '\nuniform float fade; varying vec2 vUv;' +
      'void main(){ float v=vUv.x, w=vUv.y; vec3 c=rainbow(1.0-w*1.1); float a=fade*(1.0-w*w)*smoothstep(0.0,0.12,w+0.06)*0.9*smoothstep(0.0,0.08,v)*smoothstep(1.0,0.97,v);' +
      'c*=0.9+0.2*hash(floor(gl_FragCoord.xy*0.5)); gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const roadMeshes: THREE.Mesh[] = [];
  {
    const N = 260;
    const Wd = 8.5;
    const Hc = 15;
    const rp: number[] = [];
    const ru: number[] = [];
    const ri: number[] = [];
    const cp: number[] = [];
    const cu: number[] = [];
    const up = V(0, 1, 0);
    for (let i = 0; i <= N; i++) {
      const v = i / N;
      const P = curve.getPointAt(v);
      const Tn = curve.getTangentAt(v);
      const side = new THREE.Vector3().crossVectors(Tn, up).normalize();
      const a = P.clone().addScaledVector(side, -Wd / 2);
      const b = P.clone().addScaledVector(side, Wd / 2);
      rp.push(a.x, a.y - 0.02, a.z, b.x, b.y - 0.02, b.z);
      ru.push(0, v, 1, v);
      cp.push(P.x, P.y - 0.05, P.z, P.x, P.y - Hc, P.z);
      cu.push(v, 0, v, 1);
      if (i < N) {
        const k = i * 2;
        ri.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const mk = (p: number[], u: number[], mat: THREE.Material, order: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      g.setIndex(ri);
      const m = new THREE.Mesh(g, mat);
      m.renderOrder = order;
      scene.add(m);
      return m;
    };
    roadMeshes.push(mk(cp, cu, curtainMat, 1), mk(rp, ru, roadMat, 2));
  }
  const road: Road = { curve, length, start: length - ROAD_RUN, end, meshes: roadMeshes };

  // The broad airbrushed rainbow behind the leap's frame, like the print: it stands far off to the side the
  // camera swings to, its arc rising from below the frame to behind the tiger.
  const skyBow = new THREE.Mesh(
    new THREE.RingGeometry(128, 172, 120, 1, Math.PI * 0.08, Math.PI * 0.55),
    new THREE.ShaderMaterial({
      uniforms: { on: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:
        GLSL_COMMON +
        '\nuniform float on; varying vec2 vP; void main(){ float r=(length(vP)-128.0)/44.0; float ang=atan(vP.y,vP.x);' +
        'vec3 c=rainbow(r*1.08-0.04); float a=smoothstep(0.0,0.12,r)*smoothstep(1.0,0.86,r)*smoothstep(0.25,0.6,ang)*smoothstep(1.98,1.6,ang)*on*0.92;' +
        'c*=0.9+0.2*hash(floor(gl_FragCoord.xy*0.5)); gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}',
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  skyBow.renderOrder = -5;
  skyBow.position.set(150, end.y - 140, end.z - 62);
  skyBow.rotation.set(0, -Math.PI / 2, 0);
  scene.add(skyBow);

  // The cloud sea below, and banks around the end of the road.
  const cloudTex = kit.texture(cloudPaint(paint));
  const cloudTint = { value: new THREE.Color(0xffffff) };
  const far = cloudLayer(cloudTex, 150, cloudTint);
  // Drawn before the other see-through things: a sky's points of light below the way shine through the cloud sea.
  far.mesh.renderOrder = -1;
  scene.add(far.mesh);
  const farItems: { p: THREE.Vector3; s: number; p0: THREE.Vector3 }[] = [];
  {
    const r = rng(101);
    for (let i = 0; i < 150; i++) {
      let p: THREE.Vector3;
      let s: number;
      if (i < 100) {
        p = V((r() - 0.5) * 180, -12 + r() * 4, -40 + r() * 260);
        s = 9 + r() * 12;
      } else if (i < 125) {
        // Banks behind the launch as the leap's camera sees it (the far side is +x), and low in front.
        const isFar = i < 118;
        p = isFar ? V(45 + r() * 40, end.y - 22 + r() * 20, end.z - 50 + r() * 100) : V(-(20 + r() * 20), end.y - 22 + r() * 6, end.z - 30 + r() * 60);
        s = isFar ? 9 + r() * 8 : 6 + r() * 5;
      } else {
        p = V((r() - 0.5) * 50, -8 + r() * 5, -10 + r() * 60);
        s = 6 + r() * 7;
      }
      farItems.push({ p, s, p0: p.clone() });
      setInst(far.mesh, i, p, s);
      far.flip.array[i] = r() < 0.5 ? 1 : 0;
      far.alpha.array[i] = 0.75 + r() * 0.25;
    }
    far.mesh.instanceMatrix.needsUpdate = true;
  }
  const flyY = end.y + 3.2;
  let seaDrop = 0;
  const recycleClouds = (cz: number) => {
    let moved = false;
    farItems.forEach((c, i) => {
      if (i < 100 && c.p.z < cz - 40) {
        c.p.z += 260;
        c.p.y = flyY - 22 - seaDrop - (i % 7);
        setInst(far.mesh, i, c.p, c.s);
        moved = true;
      }
    });
    if (moved) far.mesh.instanceMatrix.needsUpdate = true;
  };
  const resetClouds = () => {
    farItems.forEach((c, i) => {
      c.p.copy(c.p0);
      setInst(far.mesh, i, c.p, c.s);
    });
    far.mesh.instanceMatrix.needsUpdate = true;
  };

  const toWorld = (v: Vec, out = new THREE.Vector3()) => out.set(end.x + v.x, end.y + v.y, end.z + v.z);

  const things = buildThings(kit, scene, paint, cloudTex, cloudTint, toWorld);
  const glitter = buildGlitter(kit, scene);
  const trail = buildTrail(scene);
  const moon = buildMoon(kit, scene, paint);
  const setLook = (look: SkyLook) => {
    domeTop.value.set(...look.top);
    domeLow.value.set(...look.low);
    starGeo.setDrawRange(0, Math.round(STARS * look.stars));
    cloudTint.value.set(look.cloudTint);
    seaDrop = look.seaDrop;
  };
  return { scene, skyGroup, road, skyBow, things, glitter, trail, moon, cloud: cloudTex, toWorld, setLook, recycleClouds, resetClouds };
}

export function starGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? 0.45 : 1.0;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 });
  g.translate(0, 0, -0.15);
  g.scale(0.62, 0.62, 0.62);
  return g;
}

const MAX_STARS = 90;
const MAX_RINGS = 6;
const MAX_CLOUDS = 14;

function buildThings(kit: Kit, scene: THREE.Scene, paint: Painter, cloudTex: THREE.Texture, cloudTint: THREE.IUniform<THREE.Color>, toWorld: (v: Vec, out?: THREE.Vector3) => THREE.Vector3): Things {
  const starGeo = starGeometry();
  const starMat = kit.toon({ color: 0xffd447, sheen: 0.6 });
  const stars = new THREE.InstancedMesh(starGeo, starMat, MAX_STARS);
  const starsHull = new THREE.InstancedMesh(hullGeometry(starGeo), kit.outline(0.06, 0.004), MAX_STARS);
  stars.frustumCulled = starsHull.frustumCulled = false;
  scene.add(stars, starsHull);
  // A warm halo behind each star, so it reads against the dark.
  const haloGeo = new THREE.BufferGeometry();
  const haloPos = new Float32Array(MAX_STARS * 3);
  const haloA = new Float32Array(MAX_STARS);
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
  haloGeo.setAttribute('a', new THREE.BufferAttribute(haloA, 1));
  const halos = new THREE.Points(
    haloGeo,
    new THREE.ShaderMaterial({
      uniforms: { pix: kit.pix },
      vertexShader: 'attribute float a; uniform float pix; varying float vA; void main(){ vA=a; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=min(220.0,5.5*pix/-mv.z); gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-0.5); float a=pow(smoothstep(0.5,0.0,d),2.0)*0.75*vA; gl_FragColor=vec4(vec3(1.0,0.8,0.35)*a,a);}',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halos.frustumCulled = false;
  scene.add(halos);

  const ringGeo = new THREE.TorusGeometry(2.3, 0.22, 12, 40);
  const ringMats: THREE.ShaderMaterial[] = [];
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_RINGS; i++) {
    const mat = kit.toon({ color: 0xffcf4a, sheen: 1.0 });
    ringMats.push(mat);
    const m = kit.part(scene, ringGeo, mat, { maxW: 0.08, thick: 0.004 });
    // Little stars round each ring.
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const s = kit.part(m, starGeo, starMat, { pos: V(Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0), scale: V(0.5, 0.5, 0.5), maxW: 0.05, hull: true });
      s.rotation.z = a;
    }
    m.visible = false;
    rings.push(m);
  }
  const hoopTex = kit.texture(hoopPaint(paint));
  hoopTex.wrapT = THREE.RepeatWrapping;
  const hoopGeo = new THREE.TorusGeometry(3.0, 0.42, 16, 48);
  // The rainbow runs round the tube.
  const uv = hoopGeo.attributes.uv!;
  for (let i = 0; i < uv.count; i++) {
    const a = uv.getX(i);
    const b = uv.getY(i);
    uv.setXY(i, b, a * 4);
  }
  const hoopMat = kit.toon({ map: hoopTex });
  const hoops: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const m = kit.part(scene, hoopGeo, hoopMat, { maxW: 0.1, thick: 0.0045 });
    m.visible = false;
    hoops.push(m);
  }
  const pops = cloudLayer(cloudTex, MAX_CLOUDS, cloudTint);
  scene.add(pops.mesh);

  const starFade = new Float32Array(MAX_STARS);
  const ringFlash = new Float32Array(MAX_RINGS);
  const hoopFlash = new Float32Array(2);
  const cloudT = new Float32Array(MAX_CLOUDS);
  const w = new THREE.Vector3();
  const hidden = V(0, -999, 0);
  return {
    caught(kind, index) {
      if (kind === 'star') starFade[index] = 1;
      else if (kind === 'ring') ringFlash[index] = 1;
      else if (kind === 'hoop') hoopFlash[index] = 1;
      else cloudT[index] = 0.0001;
    },
    reset() {
      starFade.fill(0);
      ringFlash.fill(0);
      hoopFlash.fill(0);
      cloudT.fill(0);
    },
    sync(course, time, dt, runZ) {
      for (let i = 0; i < MAX_STARS; i++) {
        const s = course?.stars[i];
        if (s && starFade[i]! > 0) starFade[i] = Math.max(0, starFade[i]! - dt * 4);
        if (s && (!s.got || starFade[i]! > 0)) {
          toWorld(s.p, dummy.position);
          // Shrink stars behind the runner before they can fill the camera.
          const visibility = runZ === undefined ? 1 : THREE.MathUtils.smoothstep(dummy.position.z - runZ, -2, 0);
          const sc = visibility * (s.got ? starFade[i]! * 2.0 : 1.35 + 0.1 * Math.sin(time * 4 + i));
          dummy.rotation.set(0, time * 2 + i, 0);
          dummy.scale.set(sc, sc, sc);
          haloPos[i * 3] = dummy.position.x;
          haloPos[i * 3 + 1] = dummy.position.y;
          haloPos[i * 3 + 2] = dummy.position.z;
          haloA[i] = s.got ? 0 : visibility;
        } else {
          dummy.position.copy(hidden);
          dummy.scale.set(0, 0, 0);
          haloA[i] = 0;
        }
        dummy.updateMatrix();
        stars.setMatrixAt(i, dummy.matrix);
        starsHull.setMatrixAt(i, dummy.matrix);
      }
      stars.instanceMatrix.needsUpdate = true;
      starsHull.instanceMatrix.needsUpdate = true;
      haloGeo.attributes.position!.needsUpdate = true;
      haloGeo.attributes.a!.needsUpdate = true;
      rings.forEach((m, i) => {
        const d = course?.rings[i];
        m.visible = !!d;
        ringFlash[i] = Math.max(0, ringFlash[i]! - dt * 1.5);
        if (!d) return;
        toWorld(d.p, m.position);
        m.rotation.z = time * 0.8;
        m.scale.setScalar(1 + ringFlash[i]! * 0.35);
        setGlow(ringMats[i]!, ringFlash[i]! * 0.5);
      });
      hoops.forEach((m, i) => {
        const d = course?.hoops[i];
        m.visible = !!d;
        hoopFlash[i] = Math.max(0, hoopFlash[i]! - dt * 1.5);
        if (!d) return;
        toWorld(d.p, m.position);
        m.rotation.z = -time * 0.6;
        m.scale.setScalar(1 + hoopFlash[i]! * 0.3);
      });
      for (let i = 0; i < MAX_CLOUDS; i++) {
        const d = course?.clouds[i];
        if (d) {
          if (d.done) cloudT[i] = cloudT[i]! + dt;
          const s = 3.2 * (d.done ? 1 + cloudT[i]! * 2 : 1);
          setInst(pops.mesh, i, toWorld(d.p, w), s);
          pops.alpha.array[i] = d.done ? Math.max(0, 1 - cloudT[i]! * 3) : 1;
        } else {
          setInst(pops.mesh, i, hidden, 0);
          pops.alpha.array[i] = 0;
        }
      }
      pops.mesh.instanceMatrix.needsUpdate = true;
      pops.alpha.needsUpdate = true;
    },
  };
}

const GLITTER_N = 700;
/** Room for a sky's own points of light, after the glitter's. */
const SPARKLES_N = 2600;
const GLITTER_COLS = [
  [1, 0.85, 0.35],
  [1, 1, 1],
  [0.45, 0.7, 1],
  [0.5, 1, 0.55],
  [1, 0.55, 0.3],
  [1, 0.4, 0.45],
] as const;

function buildGlitter(kit: Kit, scene: THREE.Scene): Glitter {
  const N = GLITTER_N + SPARKLES_N;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const size = new Float32Array(N);
  const life = new Float32Array(N);
  const tw = new Float32Array(N);
  const vel = new Float32Array(GLITTER_N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('life', new THREE.BufferAttribute(life, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('tw', new THREE.BufferAttribute(tw, 1));
  geo.setDrawRange(0, GLITTER_N);
  // The sky's own points never fade: their life stays 1.
  life.fill(1, GLITTER_N);
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { pix: kit.pix, time: kit.time },
      vertexShader:
        'attribute vec3 color; attribute float size; attribute float life; attribute float tw; uniform float pix; uniform float time; varying vec3 vC; varying float vL;' +
        // A sky's points twinkle, each at its own phase (tw); the glitter's (tw 0) do not.
        'void main(){ vC=color*(tw>0.0?0.6+0.4*sin(time*2.3+tw):1.0); vL=life; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=life>0.0?min(90.0,size*pix/-mv.z):0.0; gl_Position=projectionMatrix*mv;}',
      fragmentShader:
        'varying vec3 vC; varying float vL; void main(){ if(vL<=0.0) discard; vec2 p=gl_PointCoord-0.5; float d=length(p);' +
        'float core=smoothstep(0.22,0.0,d); float cross=max(0.0,1.0-abs(p.x)*9.0)*max(0.0,1.0-abs(p.y)*2.0)+max(0.0,1.0-abs(p.y)*9.0)*max(0.0,1.0-abs(p.x)*2.0);' +
        'float a=clamp(core+cross*0.7,0.0,1.0)*clamp(vL*2.0,0.0,1.0); gl_FragColor=vec4(vC*a,a);}',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  pts.frustumCulled = false;
  scene.add(pts);
  let next = 0;
  const r = rng(123);
  const sparkles: Sparkles = {
    max: SPARKLES_N,
    pos: pos.subarray(GLITTER_N * 3),
    col: col.subarray(GLITTER_N * 3),
    size: size.subarray(GLITTER_N),
    tw: tw.subarray(GLITTER_N),
    show(n) {
      geo.setDrawRange(0, GLITTER_N + Math.min(n, SPARKLES_N));
      for (const a of ['position', 'color', 'size', 'tw'] as const) geo.attributes[a]!.needsUpdate = true;
    },
    moved() {
      geo.attributes.position!.needsUpdate = true;
    },
  };
  return {
    sparkles,
    burst(p, n, speed, lifeS, sz, rainbow) {
      for (let i = 0; i < n; i++) {
        const k = next;
        next = (next + 1) % GLITTER_N;
        pos[k * 3] = p.x;
        pos[k * 3 + 1] = p.y;
        pos[k * 3 + 2] = p.z;
        const u = r() * 2 - 1;
        const a = r() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const sp = speed * (0.4 + 0.6 * r());
        vel[k * 3] = Math.cos(a) * s * sp;
        vel[k * 3 + 1] = u * sp;
        vel[k * 3 + 2] = Math.sin(a) * s * sp;
        const c = rainbow ? GLITTER_COLS[Math.floor(r() * GLITTER_COLS.length)]! : r() < 0.5 ? GLITTER_COLS[0] : GLITTER_COLS[1];
        col[k * 3] = c[0];
        col[k * 3 + 1] = c[1];
        col[k * 3 + 2] = c[2];
        size[k] = sz * (0.6 + 0.8 * r());
        life[k] = lifeS * (0.6 + 0.4 * r());
      }
      geo.attributes.color!.needsUpdate = true;
      geo.attributes.size!.needsUpdate = true;
    },
    update(dt) {
      const drag = Math.exp(-1.6 * dt);
      for (let k = 0; k < GLITTER_N; k++) {
        if (life[k]! <= 0) continue;
        life[k] = life[k]! - dt;
        vel[k * 3 + 1] = vel[k * 3 + 1]! - 2.0 * dt;
        for (let j = 0; j < 3; j++) {
          vel[k * 3 + j] = vel[k * 3 + j]! * drag;
          pos[k * 3 + j] = pos[k * 3 + j]! + vel[k * 3 + j]! * dt;
        }
      }
      geo.attributes.position!.needsUpdate = true;
      geo.attributes.life!.needsUpdate = true;
    },
    reset() {
      life.fill(0, 0, GLITTER_N);
      geo.attributes.life!.needsUpdate = true;
    },
  };
}

const TRAIL_N = 64;
/** World units between trail points: about 10 units of ribbon behind the tiger. */
const TRAIL_STEP = 0.16;

function buildTrail(scene: THREE.Scene): Trail {
  const pos = new Float32Array(TRAIL_N * 2 * 3);
  const uv = new Float32Array(TRAIL_N * 2 * 2);
  const idx: number[] = [];
  for (let i = 0; i < TRAIL_N; i++) {
    uv.set([0, i / (TRAIL_N - 1), 1, i / (TRAIL_N - 1)], i * 4);
    if (i < TRAIL_N - 1) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { on: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:
      GLSL_COMMON +
      '\nuniform float on; varying vec2 vUv; void main(){ float e=smoothstep(0.0,0.15,vUv.x)*smoothstep(1.0,0.85,vUv.x);' +
      'float a=e*pow(1.0-vUv.y,1.3)*on*0.9; vec3 c=rainbow(vUv.x); gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const pts = Array.from({ length: TRAIL_N }, () => ({ c: new THREE.Vector3(), s: V(1, 0, 0) }));
  const reset = (p: THREE.Vector3) => {
    for (const t of pts) {
      t.c.copy(p);
      t.s.set(1, 0, 0);
    }
  };
  return {
    reset,
    on(v) {
      mat.uniforms.on!.value = v;
    },
    push(c, side) {
      let d = pts[0]!.c.distanceTo(c);
      if (d > 6) {
        reset(c);
        d = 0;
      }
      let guard = 0;
      while (d >= TRAIL_STEP && guard++ < 40) {
        const head = pts[0]!;
        const last = pts.pop()!;
        last.c.copy(head.c).lerp(c, TRAIL_STEP / d);
        last.s.copy(side);
        pts.unshift(last);
        d = pts[0]!.c.distanceTo(c);
      }
      pts[0]!.c.copy(c);
      pts[0]!.s.copy(side);
      for (let i = 0; i < TRAIL_N; i++) {
        const t = pts[i]!;
        const w = 0.7 * (1 - (i / TRAIL_N) * 0.4);
        pos.set([t.c.x - t.s.x * w, t.c.y - t.s.y * w, t.c.z - t.s.z * w, t.c.x + t.s.x * w, t.c.y + t.s.y * w, t.c.z + t.s.z * w], i * 6);
      }
      geo.attributes.position!.needsUpdate = true;
    },
  };
}

function buildMoon(kit: Kit, scene: THREE.Scene, paint: Painter): Moon {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  kit.part(group, new THREE.SphereGeometry(20, 64, 40), kit.toon({ map: kit.texture(moonPaint(paint)) }), { pos: V(0, -20, 0), maxW: 0.2, thick: 0.004 });
  const nestTex = kit.texture(nestPaint(paint), true);
  const nest = V(NEST_FROM_TOP.x, NEST_FROM_TOP.y, NEST_FROM_TOP.z);
  kit.part(group, new THREE.TorusGeometry(1.15, 0.38, 14, 36), kit.toon({ map: nestTex }), { pos: nest.clone().add(V(0, 0.25, 0)), rot: [Math.PI / 2, 0, 0], maxW: 0.06 });
  kit.part(group, new THREE.CylinderGeometry(1.1, 0.8, 0.3, 28), kit.toon({ map: nestTex }), { pos: nest.clone().add(V(0, 0.08, 0)), maxW: 0.05 });
  const egg = new THREE.Group();
  egg.position.copy(nest).add(V(0, 0.2, 0));
  group.add(egg);
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = t * 1.15;
    const r = 0.48 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))) * (1 - 0.18 * t);
    pts.push(new THREE.Vector2(Math.max(r, 0.001), y));
  }
  kit.part(egg, new THREE.LatheGeometry(pts, 28), kit.toon({ map: kit.texture(eggPaint(paint), true) }), { maxW: 0.04, hull: true });
  return {
    group,
    egg,
    place(top) {
      group.position.copy(top);
      group.visible = true;
    },
  };
}
