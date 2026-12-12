/**
 * The Sky Tiger, drawn in code after the owner's print: a tiger with gold wings, a gold spiral
 * horn and flat gold sunglasses, outlined in ink. Its body, legs and tail are tubes swept along
 * curves that its poses bend; its wings are layered rows of gold feathers. One hero for both
 * profiles, outside the theme (ADR 0012).
 */
import * as THREE from 'three';
import { GLSL_COMMON, type Kit } from './materials';
import {
  ATLAS,
  COL,
  FEATHERS,
  featherPaint,
  headPaint,
  hornPaint,
  jawPaint,
  lerp,
  legPaint,
  muzzlePaint,
  pawPaint,
  tailPaint,
  torsoPaint,
  type FeatherKind,
  type Painter,
} from './paint';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the sweep: a tube swept along a smooth spine

const cr = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};

/** Rings are spaced by control point, not by arc length, so painted stripes stay put on the body as it bends. */
class Sweep {
  readonly geo = new THREE.BufferGeometry();
  private readonly rings: number;
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private readonly C: THREE.Vector3[] = [];
  private readonly RW: Float32Array;
  private readonly RH: Float32Array;
  private readonly T = new THREE.Vector3();
  private readonly N = new THREE.Vector3();
  private readonly B = new THREE.Vector3();

  constructor(
    private readonly nCtrl: number,
    sub: number,
    private readonly radial: number,
    private readonly hint: THREE.Vector3,
    private readonly angle0: number,
  ) {
    this.rings = (nCtrl - 1) * sub + 1;
    const nv = this.rings * (radial + 1);
    this.pos = new Float32Array(nv * 3);
    this.nor = new Float32Array(nv * 3);
    const uv = new Float32Array(nv * 2);
    const idx: number[] = [];
    for (let i = 0; i < this.rings; i++) {
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j;
        uv[k * 2] = j / radial;
        uv[k * 2 + 1] = 1 - i / (this.rings - 1);
      }
    }
    for (let i = 0; i < this.rings - 1; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = a + radial + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.geo.setIndex(idx);
    this.RW = new Float32Array(this.rings);
    this.RH = new Float32Array(this.rings);
    for (let i = 0; i < this.rings; i++) this.C.push(new THREE.Vector3());
  }

  update(P: readonly THREE.Vector3[], rw: readonly number[], rh: readonly number[]): void {
    const n = this.nCtrl;
    const R = this.rings;
    for (let i = 0; i < R; i++) {
      const s = (i / (R - 1)) * (n - 1);
      const k = Math.min(n - 2, Math.floor(s));
      const f = s - k;
      const i0 = Math.max(0, k - 1);
      const i1 = k;
      const i2 = k + 1;
      const i3 = Math.min(n - 1, k + 2);
      const [a, b, c, d] = [P[i0]!, P[i1]!, P[i2]!, P[i3]!];
      this.C[i]!.set(cr(a.x, b.x, c.x, d.x, f), cr(a.y, b.y, c.y, d.y, f), cr(a.z, b.z, c.z, d.z, f));
      this.RW[i] = Math.max(0.001, cr(rw[i0]!, rw[i1]!, rw[i2]!, rw[i3]!, f));
      this.RH[i] = Math.max(0.001, cr(rh[i0]!, rh[i1]!, rh[i2]!, rh[i3]!, f));
    }
    const { T, N, B, hint } = this;
    const rad = this.radial;
    for (let i = 0; i < R; i++) {
      const a = this.C[Math.max(0, i - 1)]!;
      const b = this.C[Math.min(R - 1, i + 1)]!;
      T.subVectors(b, a);
      const segLen = T.length() || 1e-4;
      T.divideScalar(segLen);
      N.copy(hint).addScaledVector(T, -hint.dot(T)).normalize();
      B.crossVectors(T, N);
      const ra = (this.RW[Math.max(0, i - 1)]! + this.RH[Math.max(0, i - 1)]!) / 2;
      const rb = (this.RW[Math.min(R - 1, i + 1)]! + this.RH[Math.min(R - 1, i + 1)]!) / 2;
      const drds = (rb - ra) / segLen;
      const c = this.C[i]!;
      const w = this.RW[i]!;
      const h = this.RH[i]!;
      for (let j = 0; j <= rad; j++) {
        const ang = this.angle0 + (j / rad) * Math.PI * 2;
        const co = Math.cos(ang);
        const si = Math.sin(ang);
        const k = (i * (rad + 1) + j) * 3;
        this.pos[k] = c.x + N.x * co * w + B.x * si * h;
        this.pos[k + 1] = c.y + N.y * co * w + B.y * si * h;
        this.pos[k + 2] = c.z + N.z * co * w + B.z * si * h;
        let nx = (N.x * co) / w + (B.x * si) / h;
        let ny = (N.y * co) / w + (B.y * si) / h;
        let nz = (N.z * co) / w + (B.z * si) / h;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx = nx / l - T.x * drds;
        ny = ny / l - T.y * drds;
        nz = nz / l - T.z * drds;
        const l2 = Math.hypot(nx, ny, nz) || 1;
        this.nor[k] = nx / l2;
        this.nor[k + 1] = ny / l2;
        this.nor[k + 2] = nz / l2;
      }
    }
    this.geo.attributes.position!.needsUpdate = true;
    this.geo.attributes.normal!.needsUpdate = true;
  }
}

function sweepMesh(kit: Kit, parent: THREE.Object3D, sweep: Sweep, mat: THREE.Material, maxW: number) {
  const m = new THREE.Mesh(sweep.geo, mat);
  m.frustumCulled = false;
  const h = new THREE.Mesh(sweep.geo, kit.outline(maxW));
  h.frustumCulled = false;
  m.add(h);
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------- the wings

interface FeatherCard {
  readonly type: FeatherKind;
  readonly x: number;
  readonly ang: number;
  readonly len: number;
  readonly wid: number;
  readonly layer: number;
  readonly row: number;
  readonly tilt: number;
  readonly z0?: number;
  readonly lift?: number;
  /** How much the card is bent across its width, so a wing seen edge-on still has depth. */
  readonly cup?: number;
}

function featherMaterial(kit: Kit, atlas: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: atlas }, time: kit.time, lightDir: kit.light },
    vertexShader: [
      'varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vRow;',
      'attribute float row;',
      'void main(){ vUv=uv; vRow=row; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vN=normalize(normalMatrix*normal);',
      ' gl_Position=projectionMatrix*viewMatrix*w; }',
    ].join('\n'),
    fragmentShader: [
      'uniform sampler2D map; uniform float time; uniform vec3 lightDir;',
      'varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vRow;',
      'void main(){',
      '  vec4 t=texture2D(map,vUv); if(t.a<0.5) discard;',
      '  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;',
      '  float ink=1.0-smoothstep(0.08,0.2,t.r);',
      '  float d=dot(n,lightDir);',
      // A broad amber reflection under a narrow moving glint on the curved feather cards.
      '  float tone=.62+.63*smoothstep(-.6,.8,d)-vRow*.04;',
      '  float band=sin(2.8*n.y+1.7*n.x+.93*vW.y+.58*vW.x-time*1.6+vRow*.42);',
      '  float glint=smoothstep(.77,.99,band);',
      '  vec3 gold=t.rgb*mix(vec3(1.,.44,.09),vec3(1.55,1.08,.48),.5+.5*band)*tone;',
      '  gold+=vec3(1.,.84,.43)*(.78*glint+.44*pow(1.-abs(n.z),2.));',
      '  vec3 c=mix(gold,t.rgb,ink);',
      '  gl_FragColor=vec4(c,1.0);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    side: THREE.DoubleSide,
  });
}

/** Feather cards cut from the gold atlas, merged into one geometry. Each card is a strip bent across its width. */
function featherGeometry(list: readonly FeatherCard[]) {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const row: number[] = [];
  const idx: number[] = [];
  const ACROSS = 3; // columns of quads across a card
  const ALONG = 2;
  for (const f of list) {
    const [x0, x1, hFrac] = FEATHERS[f.type];
    const u0 = x0 / ATLAS;
    const u1 = x1 / ATLAS;
    const D = V(Math.sin(f.ang), f.lift ?? 0, -Math.cos(f.ang)).normalize();
    const Sd = V(Math.cos(f.ang), f.tilt, Math.sin(f.ang)).normalize();
    const n = new THREE.Vector3().crossVectors(Sd, D).normalize();
    if (n.y < 0) n.negate();
    const base = V(f.x, f.layer, f.z0 ?? 0).addScaledVector(D, -0.06 * f.len);
    const hw = f.wid / 2;
    const cup = f.cup ?? 0;
    const k0 = pos.length / 3;
    for (let j = 0; j <= ALONG; j++) {
      const t = j / ALONG;
      for (let i = 0; i <= ACROSS; i++) {
        const s = i / ACROSS;
        const a = (s - 0.5) * 2;
        // Bent like a real feather: the edges drop below the shaft.
        const p = base.clone().addScaledVector(D, f.len * t).addScaledVector(Sd, a * hw).addScaledVector(n, -cup * hw * a * a);
        pos.push(p.x, p.y, p.z);
        const bn = n.clone().addScaledVector(Sd, cup * a * 1.7).normalize();
        nor.push(bn.x, bn.y, bn.z);
        uv.push(lerp(u0, u1, s), hFrac * t);
        row.push(f.row);
      }
    }
    for (let j = 0; j < ALONG; j++) {
      for (let i = 0; i < ACROSS; i++) {
        const a = k0 + j * (ACROSS + 1) + i;
        const b = a + ACROSS + 1;
        idx.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('row', new THREE.Float32BufferAttribute(row, 1));
  g.setIndex(idx);
  return g;
}

interface Wing {
  readonly side: number;
  readonly root: THREE.Group;
  readonly tilt: THREE.Group;
  readonly shoulder: THREE.Group;
  readonly elbow: THREE.Group;
}

/** A wing: shoulder pivot, inner segment (secondaries and coverts), elbow, outer segment (primaries and coverts). */
function buildWing(kit: Kit, mat: THREE.Material, side: number): Wing {
  const root = new THREE.Group();
  root.scale.x = side; // mirrored for the left wing
  const tilt = new THREE.Group();
  root.add(tilt);
  const shoulder = new THREE.Group();
  shoulder.rotation.order = 'YZX';
  tilt.add(shoulder);
  const elbow = new THREE.Group();
  elbow.position.x = 0.85;
  shoulder.add(elbow);
  const inner: FeatherCard[] = [];
  const outer: FeatherCard[] = [];
  // Secondaries (the bottom row), then two rows of coverts on top, each row a little higher and fanned.
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    inner.push({ type: 'secondary', x: 0.08 + t * 0.78, ang: 0.08 + t * 0.22, len: 1.22 + 0.15 * t, wid: 0.51, layer: 0, row: 0, tilt: 0.3, cup: 0.22 });
  }
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    inner.push({ type: 'covert', x: 0.04 + t * 0.8, ang: 0.1 + t * 0.2, len: 0.66, wid: 0.36, layer: 0.05, z0: 0.04, row: 1, tilt: 0.35, cup: 0.25 });
  }
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    inner.push({ type: 'covert', x: 0.06 + t * 0.78, ang: 0.15 + t * 0.2, len: 0.4, wid: 0.3, layer: 0.1, z0: 0.08, row: 2, tilt: 0.35, cup: 0.25 });
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    outer.push({ type: 'primary', x: t * 0.72, ang: 0.35 + t * 1.0, len: 1.57 + 0.55 * Math.sin(Math.PI * (0.25 + t * 0.6)), wid: 0.56, layer: -0.012 * i, row: 0, tilt: 0.28, lift: 0.05, cup: 0.34 });
  }
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    outer.push({ type: 'covert', x: t * 0.7, ang: 0.4 + t * 0.9, len: 0.7, wid: 0.36, layer: 0.05, z0: 0.04, row: 1, tilt: 0.35, cup: 0.25 });
  }
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    outer.push({ type: 'covert', x: 0.02 + t * 0.66, ang: 0.45 + t * 0.85, len: 0.4, wid: 0.3, layer: 0.1, z0: 0.08, row: 2, tilt: 0.35, cup: 0.25 });
  }
  shoulder.add(new THREE.Mesh(featherGeometry(inner), mat));
  elbow.add(new THREE.Mesh(featherGeometry(outer), mat));
  // A gold arm along the leading edge: seen edge-on the wing reads as a wing, not as loose feathers.
  const armMat = kit.toon({ color: 0xe0c27a, sheen: 0.6 });
  const arm = new THREE.CylinderGeometry(0.055, 0.075, 0.92, 8);
  arm.rotateZ(Math.PI / 2);
  kit.part(shoulder, arm, armMat, { pos: V(0.44, 0.06, -0.02), maxW: 0.02, hull: true });
  const fore = new THREE.CylinderGeometry(0.035, 0.055, 0.78, 8);
  fore.rotateZ(Math.PI / 2);
  kit.part(elbow, fore, armMat, { pos: V(0.36, 0.06, -0.04), rot: [0, -0.35, 0], maxW: 0.02, hull: true });
  return { side, root, tilt, shoulder, elbow };
}

// ---------------------------------------------------------------- the head

function buildHorn(kit: Kit, p: Painter) {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  const L = 0.68;
  const N = 60;
  for (let i = 0; i <= N; i++) {
    const h = i / N;
    pts.push(new THREE.Vector2(0.105 * Math.pow(1 - h, 0.9) + 0.002, h * L));
  }
  const geo = new THREE.LatheGeometry(pts, 28);
  const pa = geo.attributes.position!;
  const turns = 5;
  for (let i = 0; i < pa.count; i++) {
    const xx = pa.getX(i);
    const yy = pa.getY(i);
    const zz = pa.getZ(i);
    const r = Math.hypot(xx, zz);
    if (r < 1e-5) continue;
    const u = (Math.atan2(xx, zz) / (Math.PI * 2) + 1) % 1;
    const s = (u + (yy / L) * turns) % 1;
    const k = 1 - 0.2 * Math.pow(s, 1.5);
    pa.setX(i, xx * k);
    pa.setZ(i, zz * k);
  }
  geo.computeVertexNormals();
  kit.part(g, geo, kit.toon({ map: kit.texture(hornPaint(p, turns)), sheen: 1.0 }), { hull: true, maxW: 0.025 });
  return g;
}

// A curved reflection painted in lens space. The view normal moves the horizon as
// the tiger turns. Both lenses share a shader and need no reflection render target.
function mirroredLenses(kit: Kit) {
  return new THREE.ShaderMaterial({
    uniforms: { time: kit.time },
    vertexShader: `
      varying vec2 lens;
      varying vec3 viewNormal;
      void main() {
        lens = position.xy * vec2(6., 11.);
        viewNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: GLSL_COMMON + `
      uniform float time;
      varying vec2 lens;
      varying vec3 viewNormal;
      void main() {
        vec3 n = normalize(viewNormal);
        float x = lens.x + .35*n.x;
        float y = lens.y + .27*x*x - .25*n.y + .08*sin(time*2.);
        vec3 gold = mix(vec3(.66,.12,.012), vec3(1.,.78,.12), smoothstep(-.8,.8,y));
        float arc = 1.-smoothstep(.31,.43,abs(y+.12));
        vec3 c = mix(gold, rainbow(.5 + (y+.12)*1.45), arc*.86);
        float glint = x - .45*lens.y - .4*sin(time*1.6);
        c += vec3(1.,.96,.8)*(.68*(1.-smoothstep(.02,.16,abs(glint)))
          + .55*(1.-smoothstep(.01,.05,abs(glint-.23))));
        c = mix(vec3(1.,.59,.055),c,smoothstep(.53,.75,n.z));
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
}

function buildGlasses(kit: Kit, parent: THREE.Object3D) {
  const gold = kit.toon({ color: 0xe8c878, sheen: 1.2 });
  const lenses = mirroredLenses(kit);
  const shape = new THREE.Shape();
  // A flat, wide lens: a straight brow, a rounded lower edge, fuller at the outside.
  shape.moveTo(-0.14, 0.07);
  shape.lineTo(0.15, 0.075);
  shape.quadraticCurveTo(0.17, 0.075, 0.165, 0.02);
  shape.quadraticCurveTo(0.15, -0.085, 0.05, -0.085);
  shape.quadraticCurveTo(-0.11, -0.08, -0.14, -0.02);
  shape.quadraticCurveTo(-0.155, 0.06, -0.14, 0.07);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 });
  geo.translate(0, 0, -0.012);
  for (const s of [-1, 1]) {
    // Wrapped round the face, as in the print, so from the side a lens still shows its face.
    const lens = kit.part(parent, geo, lenses, { pos: V(s * 0.18, 0.095, 0.385), scale: V(-s * 1.05, 1.1, 1), rot: [0.08, s * 0.62, 0], hull: true, maxW: 0.02, thick: 0.004 });
    lens.renderOrder = 1;
    const arm = new THREE.CylinderGeometry(0.02, 0.02, 0.32, 6);
    arm.rotateX(Math.PI / 2);
    kit.part(parent, arm, gold, { pos: V(s * 0.335, 0.125, 0.1), rot: [0, -s * 0.12, 0], hull: true, maxW: 0.012 });
  }
  const bridge = new THREE.CylinderGeometry(0.018, 0.018, 0.08, 6);
  bridge.rotateZ(Math.PI / 2);
  kit.part(parent, bridge, gold, { pos: V(0, 0.13, 0.44), hull: true, maxW: 0.012 });
}

// ---------------------------------------------------------------- the tiger

interface Leg {
  readonly sweep: Sweep;
  readonly hind: boolean;
  readonly side: number;
  readonly P: THREE.Vector3[];
  readonly paw: THREE.Mesh;
}

export interface Tiger {
  /** Placed in the world; its origin is the body's centre. */
  readonly group: THREE.Group;
  readonly pivot: THREE.Group;
  readonly body: THREE.Group;
  readonly torso: Sweep;
  readonly torsoP: THREE.Vector3[];
  readonly legs: Readonly<Record<'fl' | 'fr' | 'hl' | 'hr', Leg>>;
  readonly tail: Sweep;
  readonly tailP: THREE.Vector3[];
  readonly head: THREE.Group;
  readonly wings: readonly Wing[];
}

// Sculpt the shared meshes once. Keep each paw and each cheek in one piece
// so toes and fur tips follow the skeleton without extra moving parts.
function sculpt(width: number, height: number, shape: (v: THREE.Vector3) => void) {
  const geo = new THREE.SphereGeometry(1, width, height);
  const pos = geo.attributes.position!;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    shape(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function pawGeometry() {
  return sculpt(48, 18, (v) => {
    const toes = THREE.MathUtils.smoothstep(v.z, .35, .9) * (1 - Math.cos(v.x * 11));
    v.z += .08 * Math.max(0, v.z) - .075 * toes;
    v.y = Math.max(-.76, v.y * (1 - .1 * toes));
    v.x *= 1 + .2 * v.z;
  });
}

function cheekGeometry() {
  return sculpt(32, 32, (v) => {
    const tufts = Math.pow(.5 + .5 * Math.cos(10 * v.y), 2);
    const tip = tufts * Math.max(0, v.x) ** 2;
    v.x += .5 * tip;
    v.z -= .66 * tip;
    v.y -= .32 * tip;
  });
}


export function buildTiger(kit: Kit, p: Painter): Tiger {
  const group = new THREE.Group();
  const offset = new THREE.Group();
  offset.position.y = -1.3;
  group.add(offset);
  const pivot = new THREE.Group(); // rears about the hind feet
  pivot.position.z = -0.95;
  offset.add(pivot);
  const body = new THREE.Group();
  body.position.z = 0.95;
  pivot.add(body);

  const torso = new Sweep(9, 5, 30, V(0, 1, 0), Math.PI);
  sweepMesh(kit, body, torso, kit.toon({ map: kit.texture(torsoPaint(p), true) }), 0.055);

  const legMatH = kit.toon({ map: kit.texture(legPaint(p, 61, 1.0), true) });
  const legMatF = kit.toon({ map: kit.texture(legPaint(p, 71, 0.7), true) });
  const pawMat = kit.toon({ map: kit.texture(pawPaint(p)) });
  const pawGeo = pawGeometry();
  const legs = {} as Record<'fl' | 'fr' | 'hl' | 'hr', Leg>;
  for (const name of ['fl', 'fr', 'hl', 'hr'] as const) {
    const hind = name[0] === 'h';
    const nCtrl = hind ? 6 : 5;
    const sweep = new Sweep(nCtrl, 4, 16, V(1, 0, 0), 0);
    sweepMesh(kit, body, sweep, hind ? legMatH : legMatF, 0.045);
    const paw = kit.part(body, pawGeo, pawMat, { maxW: 0.04 });
    legs[name] = { sweep, hind, side: name[1] === 'l' ? 1 : -1, P: Array.from({ length: nCtrl }, () => new THREE.Vector3()), paw };
  }

  const tail = new Sweep(14, 3, 12, V(1, 0, 0), 0);
  sweepMesh(kit, body, tail, kit.toon({ map: kit.texture(tailPaint(p), true) }), 0.035);

  const head = new THREE.Group();
  head.scale.setScalar(1.32);
  body.add(head);
  const sph = new THREE.SphereGeometry(1, 32, 22);
  const small = new THREE.SphereGeometry(1, 20, 14);
  kit.part(head, sph, kit.toon({ map: kit.texture(headPaint(p)) }), { scale: V(0.43, 0.39, 0.42), maxW: 0.04 });
  const jaw = kit.toon({ map: kit.texture(jawPaint(p)) });
  kit.part(head, sph, jaw, { pos: V(0, -0.15, 0.06), scale: V(0.47, 0.3, 0.36), maxW: 0.04 });
  const cheek = cheekGeometry();
  for (const s of [-1, 1]) {
    kit.part(head, cheek, jaw, { pos: V(s * .35, -.115, -.025), scale: V(s * .19, .25, .225), rot: [0, 0, -s * .1], maxW: .019 });
  }
  kit.part(head, small, kit.toon({ color: COL.orange }), { pos: V(0, .03, .3), scale: V(.15, .13, .25), rot: [-.25, 0, 0], maxW: .02 });
  const muzzle = sculpt(40, 24, (v) => {
    // Two rounded whisker pads with a shallow cleft below the nose.
    v.z *= 1 - .11 * Math.exp(-65 * v.x * v.x);
    v.y += .034 * Math.exp(-40 * v.x * v.x);
  });
  kit.part(head, muzzle, kit.toon({ map: kit.texture(muzzlePaint(p)) }), { pos: V(0, -.125, .365), scale: V(.295, .19, .22), maxW: .02 });
  const nose = sculpt(20, 14, (v) => { v.x *= 1 + .55 * v.y; });
  kit.part(head, nose, kit.toon({ color: 0x592031 }), { pos: V(0, -.012, .557), scale: V(.098, .065, .062), maxW: .012 });
  kit.part(head, small, kit.toon({ color: COL.cream }), { pos: V(0, -.285, .32), scale: V(.19, .1, .15), maxW: .018 });
  const earMat = kit.toon({ color: 0x341b2b });
  const earSpot = kit.toon({ color: COL.cream });
  const earIn = kit.toon({ color: 0xffab81 });
  for (const s of [-1, 1]) {
    const ear = kit.part(head, small, earMat, { pos: V(s * .295, .31, -.1), scale: V(.161, .17, .087), rot: [-.2, s * .45, s * -.35], maxW: .018 });
    kit.part(ear, small, earIn, { pos: V(0, -.1, .55), scale: V(.74, .78, .54), outline: false });
    kit.part(ear, small, earSpot, { pos: V(0, .2, -.82), scale: V(.54, .38, .23), outline: false });
  }
  const horn = buildHorn(kit, p);
  horn.position.set(0, 0.33, 0.2);
  horn.rotation.x = 0.5;
  head.add(horn);
  const glasses = new THREE.Group();
  glasses.scale.setScalar(1.22);
  glasses.position.set(0, -0.02, -0.08);
  head.add(glasses);
  buildGlasses(kit, glasses);

  const featherMat = featherMaterial(kit, kit.texture(featherPaint(p)));
  const wings = [buildWing(kit, featherMat, 1), buildWing(kit, featherMat, -1)];
  for (const w of wings) body.add(w.root);
  return { group, pivot, body, torso, torsoP: TORSO_BASE.map((b) => V(b[0], b[1], b[2])), legs, tail, tailP: Array.from({ length: 14 }, () => new THREE.Vector3()), head, wings };
}

// ---------------------------------------------------------------- poses

/** Leg angles are from straight down, positive swinging forward, in the world (the body's pitch is added). */
export interface Pose {
  pitch: number;
  lift: number;
  flex: number;
  head: number;
  neck: number;
  fl: number[];
  fr: number[];
  hl: number[];
  hr: number[];
  wRaise: number;
  wYaw: number;
  wFold: number;
  wTwist: number;
  wComp: number;
  wAsym: number;
  tLift: number;
  tCurl: number;
  tWave: number;
  tSway: number;
}

function pose(o: Partial<Pose>): Pose {
  return {
    pitch: 0,
    lift: 0,
    flex: 0,
    head: 0.05,
    neck: 0,
    fl: [-0.12, 0.05, 1.35],
    fr: [-0.12, 0.05, 1.35],
    hl: [0.5, -0.55, 0.12, 1.35],
    hr: [0.5, -0.55, 0.12, 1.35],
    // The wings held up and back, as in the print: from behind and from the side they show their feathers.
    wRaise: 0.65,
    wYaw: 0.55,
    wFold: 0.5,
    wTwist: 0.25,
    wComp: 0,
    wAsym: 0,
    tLift: 0.35,
    tCurl: 0.11,
    tWave: 0.08,
    tSway: 0.1,
    ...o,
  };
}

export const POSE_STAND = (): Pose => pose({});

/**
 * Standing at the end of the run-up, waiting to take off: the wings lifted and opened like the print's, turned so
 * the orbiting camera sees the feather layers as it comes around to the face.
 */
export const POSE_READY = (): Pose => pose({ wRaise: 0.87, wYaw: -0.38, wFold: 0.12, wTwist: -0.34, wAsym: 0.12, tCurl: 0.16 });

// Ease into the recovery stroke without the abrupt hinge at cos(phase) = 0.
const recovery = (phase: number) => {
  const c = Math.cos(phase);
  return .5 * (c + Math.sqrt(c * c + .04));
};

export function poseGallop(ph: number): Pose {
  const legF = (o: number) => {
    const q = (ph + o) * Math.PI * 2;
    const fold = recovery(q);
    const a1 = 0.05 + 0.5 * Math.sin(q);
    return [a1, a1 - 0.1 - 1.2 * fold, 1.2 - 1.5 * fold];
  };
  const legH = (o: number) => {
    const q = (ph + o) * Math.PI * 2;
    const fold = recovery(q);
    const a1 = 0.32 + 0.45 * Math.sin(q);
    const a2 = a1 - 1.05 - 0.5 * fold;
    return [a1, a2, a2 + 0.85 + 0.5 * fold, 1.2 - 1.4 * fold];
  };
  const P = Math.PI * 2 * ph;
  return pose({
    lift: 0.13 * Math.sin(P + 0.6),
    pitch: 0.07 * Math.sin(P + 2.2),
    flex: 0.2 * Math.sin(P + 1.0),
    head: 0.12 - 0.08 * Math.sin(P + 2.2),
    fl: legF(0),
    fr: legF(0.1),
    hl: legH(0.52),
    hr: legH(0.62),
    tLift: 0.2 + 0.1 * Math.sin(P),
    tCurl: 0.07,
    tWave: 0.16,
    wRaise: .69 + .095 * Math.sin(P - .45),
    wFold: .42 + .09 * Math.sin(P - 1.1),
    wYaw: .38,
    wTwist: -.41 + .08 * Math.sin(P - .85),
    tSway: .23,
  });
}

/** Rearing like the print: up on the hind legs, the forepaws curled, the wings raised. */
export const POSE_REAR = (): Pose =>
  pose({
    pitch: -0.95,
    flex: -0.06,
    head: -0.12,
    neck: 0.15,
    fl: [1.15, -0.05, -0.55],
    fr: [1.0, -0.2, -0.65],
    hl: [0.3, -0.5, 0.25, 1.1],
    hr: [0.05, -0.75, 0.0, 0.9],
    wRaise: 1.0,
    wYaw: -0.45,
    wFold: 0.2,
    wTwist: 0.0,
    wComp: 0.8,
    wAsym: 0.18,
    tLift: 0.95,
    tCurl: 0.12,
    tWave: 0.1,
  });

export function poseFly(ph: number): Pose {
  const P = Math.PI * 2 * ph;
  const flap = Math.sin(P + .15 * Math.cos(P));
  return pose({
    pitch: -0.08 + 0.04 * Math.sin(P + 1),
    lift: 0.08 * Math.sin(P + 2.2),
    flex: 0.06 * Math.sin(P),
    head: 0.05,
    fl: [1.45, 1.25 + .07 * Math.cos(P), .9 + .1 * flap],
    fr: [1.3, 1 + .07 * Math.cos(P - .4), .7 + .1 * flap],
    hl: [-1.25, -1.8, -1.45, -1.3],
    hr: [-1.15, -1.7, -1.4, -1.25],
    wRaise: 0.35 + 0.8 * flap,
    wYaw: .28 + .09 * Math.cos(P),
    wFold: .1 + .46 * recovery(P - .38),
    // Turned so the camera behind sees the wings' feathers at every point of the beat, never their edge.
    wTwist: -.42 - .17 * Math.sin(P - .52),
    tLift: 0.22,
    tCurl: 0.05,
    tWave: 0.12,
    tSway: 0.15,
  });
}

export const POSE_GLIDE = (): Pose =>
  pose({
    pitch: -0.12,
    head: 0.08,
    fl: [0.95, -1.35, -1.6],
    fr: [0.85, -1.45, -1.7],
    hl: [-1.25, -1.8, -1.45, -1.3],
    hr: [-1.15, -1.7, -1.4, -1.25],
    wRaise: 0.15,
    wYaw: 0.22,
    wFold: 0.08,
    wTwist: -0.3,
    tLift: 0.2,
    tCurl: 0.05,
    tWave: 0.1,
  });

export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const o = {} as Record<string, number | number[]>;
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    const va = a[k];
    const vb = b[k];
    o[k] = Array.isArray(va) ? va.map((x, i) => lerp(x, (vb as number[])[i]!, t)) : lerp(va, vb as number, t);
  }
  return o as unknown as Pose;
}

/** The body's control points (rump to neck) and their radii across and up. */
/**
 * How much higher the body stands than the prototype's, on legs as much longer: the print's tiger is lean and
 * long-legged. Its feet stay on the ground (the body's group still stands 1.3 above them).
 */
const RAISE = 0.16;
const TORSO_BASE = [
  [0, 1.4, -1.48],
  [0, 1.44, -1.35],
  [0, 1.45, -1.05],
  [0, 1.4, -0.5],
  [0, 1.37, 0.05],
  [0, 1.3, 0.58],
  [0, 1.52, 1.0],
  [0, 1.72, 1.3],
  [0, 1.86, 1.48],
].map(([x, y, z]) => [x!, y! + RAISE, z!] as const);
/** Across and up: a deep chest, a waist tucked up under the belly, strong haunches. */
const TORSO_RW = [0.03, 0.38, 0.51, 0.38, 0.42, 0.54, 0.49, 0.38, 0.32];
const TORSO_RH = [0.03, 0.42, 0.58, 0.44, 0.45, 0.64, 0.5, 0.4, 0.33];
const LEN_F = [0.63, 0.58, 0.15];
const LEN_H = [0.6, 0.58, 0.38, 0.15];
const FORE_RW = [0.27, 0.29, 0.175, 0.14, 0.08];
const FORE_RH = [0.34, 0.36, 0.21, 0.15, 0.08];
/** The print's strong hind legs: a big thigh tapering hard to a slim hock. */
const HIND_RW = [0.34, 0.38, 0.2, 0.12, 0.11, 0.06];
const HIND_RH = [0.5, 0.55, 0.24, 0.13, 0.12, 0.06];
const TAIL_R = [0.12, 0.12, 0.11, 0.105, 0.1, 0.095, 0.09, 0.088, 0.092, 0.092, 0.093, 0.10, 0.096, 0.025];
const X_AXIS = V(1, 0, 0);
const tmp = new THREE.Vector3();

/** A round paw at the end of a limb; `ang` is the paw's direction, `prev` the last segment's. */
function placePaw(L: Leg, k: number, ang: number, prev: number, size: number) {
  const end = L.P[k]!;
  L.P[k + 1]!.set(end.x, end.y - Math.cos(prev) * 0.06, end.z + Math.sin(prev) * 0.06);
  L.paw.position.set(end.x, end.y - Math.cos(ang) * 0.12, end.z + Math.sin(ang) * 0.12);
  L.paw.rotation.set(Math.PI / 2 - ang, 0, 0);
  L.paw.scale.set(0.235 * size, 0.184 * size, 0.29 * size);
}

export function applyPose(T: Tiger, p: Pose, time: number): void {
  T.pivot.rotation.x = p.pitch;
  T.body.position.y = p.lift;
  const P = T.torsoP;
  for (let i = 0; i < 9; i++) P[i]!.set(TORSO_BASE[i]![0], TORSO_BASE[i]![1], TORSO_BASE[i]![2]);
  // Spine flex: gather (the rump drops and tucks) or stretch.
  for (let i = 0; i < 3; i++) {
    const k = (3 - i) / 3;
    P[i]!.y -= p.flex * 0.28 * k;
    P[i]!.z += p.flex * 0.18 * k;
  }
  // The neck bends about its base, so the head can stay steady while the body rears.
  const headLocal = p.head - p.pitch;
  const nb = (headLocal - 0.05) * 0.45 + p.neck;
  for (let i = 7; i < 9; i++) {
    tmp.subVectors(P[i]!, P[6]!).applyAxisAngle(X_AXIS, nb);
    P[i]!.copy(P[6]!).add(tmp);
  }
  T.torso.update(P, TORSO_RW, TORSO_RH);
  T.head.position.copy(P[8]!).add(V(0, 0.1, 0.1));
  T.head.rotation.set(headLocal - nb * 0.2, 0, 0);
  const pitch = p.pitch;
  for (const name of ['fl', 'fr', 'hl', 'hr'] as const) {
    const L = T.legs[name];
    const a = p[name];
    const s = L.side;
    const Pt = L.P;
    if (!L.hind) {
      Pt[0]!.set(s * 0.2, 1.5 + RAISE, 0.64);
      Pt[1]!.set(s * 0.28, 1.15 + RAISE, 0.62);
      let y = Pt[1]!.y;
      let z = Pt[1]!.z;
      for (let k = 0; k < 2; k++) {
        const an = a[k]! + pitch;
        y -= Math.cos(an) * LEN_F[k]!;
        z += Math.sin(an) * LEN_F[k]!;
        Pt[2 + k]!.set(s * (0.31 - k * 0.01), y, z);
      }
      placePaw(L, 3, a[2]! + pitch, a[1]! + pitch, 0.85);
      L.sweep.update(Pt, FORE_RW, FORE_RH);
    } else {
      const fy = -p.flex * 0.2;
      const fz = p.flex * 0.12;
      Pt[0]!.set(s * 0.14, 1.62 + RAISE + fy, -0.98 + fz);
      Pt[1]!.set(s * 0.33, 1.25 + RAISE + fy, -0.9 + fz);
      let y = Pt[1]!.y;
      let z = Pt[1]!.z;
      for (let k = 0; k < 3; k++) {
        const an = a[k]! + pitch;
        y -= Math.cos(an) * LEN_H[k]!;
        z += Math.sin(an) * LEN_H[k]!;
        Pt[2 + k]!.set(s * (0.33 - k * 0.01), y, z);
      }
      placePaw(L, 4, a[3]! + pitch, a[2]! + pitch, 0.82);
      L.sweep.update(Pt, HIND_RW, HIND_RH);
    }
  }
  // The tail.
  const tp = T.tailP;
  const bx = 0;
  const by = 1.44 + RAISE - p.flex * 0.28;
  const bz = -1.22 + p.flex * 0.18;
  tp[0]!.set(bx, by + 0.02, bz + 0.12);
  tp[1]!.set(bx, by, bz);
  let dirA = p.tLift - pitch * 0.5;
  let y = by;
  let z = bz;
  let x = 0;
  for (let i = 2; i < 14; i++) {
    const k = i - 2;
    dirA += p.tCurl + p.tWave * Math.sin(time * 4.2 - k * 0.55) * (0.3 + k / 12);
    const sw = p.tSway * Math.sin(time * 2.1 - k * 0.4) * (k / 12);
    const sl = 0.19;
    y += Math.sin(dirA) * sl;
    z -= Math.cos(dirA) * sl;
    x += sw * sl * 2.3;
    tp[i]!.set(x, y, z);
  }
  T.tail.update(tp, TAIL_R, TAIL_R);
  for (const w of T.wings) {
    w.root.position.set(w.side * 0.2, 1.72 + RAISE, 0.42);
    w.tilt.rotation.x = -p.pitch * p.wComp;
    w.shoulder.rotation.set(p.wTwist, p.wYaw + w.side * p.wAsym, p.wRaise - w.side * p.wAsym * 0.6);
    w.elbow.rotation.set(0, p.wFold, -.24 * p.wFold);
  }
}
