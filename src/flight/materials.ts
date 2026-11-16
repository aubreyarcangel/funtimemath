/**
 * The flight's look, shared by everything drawn: a two-tone "screen print" shading, an ink
 * outline drawn as a back-face hull, and the uniforms every material reads (the clock, the
 * light, the pixel scale). One kit per flight.
 */
import * as THREE from 'three';

export const INK = 0x17110f;

/** GLSL shared by the sky, the rainbow and the trail: a grain hash, sRGB to linear, and the rainbow's colours. */
export const GLSL_COMMON = [
  'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
  'vec3 s2l(vec3 c){return pow(c,vec3(2.2));}',
  'vec3 rainbow(float x){',
  '  vec3 c0=vec3(.20,.45,.88),c1=vec3(.27,.71,.32),c2=vec3(.97,.85,.24),c3=vec3(.97,.58,.18),c4=vec3(.91,.22,.25);',
  '  x=clamp(x,0.,1.)*4.;',
  '  vec3 c=mix(c0,c1,smoothstep(0.,1.,x));c=mix(c,c2,smoothstep(1.,2.,x));c=mix(c,c3,smoothstep(2.,3.,x));c=mix(c,c4,smoothstep(3.,4.,x));',
  '  return s2l(c);}',
].join('\n');

const TOON_VS = [
  'varying vec2 vUv; varying vec3 vN; varying vec3 vW;',
  'void main(){',
  '  vUv=uv; vec4 p=vec4(position,1.0); vec3 n=normal;',
  '  #ifdef USE_INSTANCING',
  '  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;',
  '  #endif',
  '  vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(normalMatrix*n);',
  '  gl_Position=projectionMatrix*viewMatrix*w;',
  '}',
].join('\n');
const TOON_FS = [
  'uniform sampler2D map; uniform float useMap; uniform vec3 color; uniform vec3 lightDir;',
  'uniform float sheen; uniform float time; uniform float glow;',
  'varying vec2 vUv; varying vec3 vN; varying vec3 vW;',
  'void main(){',
  '  vec3 base=color; if(useMap>0.5) base*=texture2D(map,vUv).rgb;',
  '  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;',
  '  float d=dot(n,lightDir);',
  '  float t=mix(0.66,0.84,smoothstep(-0.46,-0.38,d)); t=mix(t,1.0,smoothstep(0.06,0.14,d));',
  '  vec3 c=base*t;',
  '  if(sheen>0.0){',
  '    float band=sin(dot(vW,vec3(0.9,1.4,0.6))*1.7-time*2.4);',
  '    float s=smoothstep(0.80,0.97,band);',
  '    float f=pow(1.0-abs(n.z),2.0);',
  '    c+=sheen*(s*0.6+f*0.22)*vec3(1.0,0.9,0.62);',
  '  }',
  '  c+=glow*vec3(1.0,0.9,0.6);',
  '  gl_FragColor=vec4(c,1.0);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const OUT_VS = [
  'uniform float thick; uniform float maxW;',
  'void main(){',
  '  vec4 p=vec4(position,1.0); vec3 n=normal;',
  '  #ifdef USE_INSTANCING',
  '  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;',
  '  #endif',
  '  vec4 mv=modelViewMatrix*p; vec3 vn=normalize(normalMatrix*n);',
  '  float w=min(thick*max(-mv.z,0.5),maxW);',
  '  mv.xyz+=vn*w;',
  '  gl_Position=projectionMatrix*mv;',
  '}',
].join('\n');
const OUT_FS = ['uniform vec3 color;', 'void main(){ gl_FragColor=vec4(color,1.0);', '  #include <colorspace_fragment>', '}'].join('\n');

export interface ToonOptions {
  readonly map?: THREE.Texture | null;
  readonly color?: THREE.ColorRepresentation;
  readonly sheen?: number;
  readonly side?: THREE.Side;
}

export interface PartOptions {
  readonly pos?: THREE.Vector3;
  readonly scale?: THREE.Vector3;
  readonly rot?: readonly [number, number, number];
  readonly outline?: boolean;
  readonly hull?: boolean;
  readonly maxW?: number;
  readonly thick?: number;
}

export interface Kit {
  readonly time: THREE.IUniform<number>;
  readonly light: THREE.IUniform<THREE.Vector3>;
  /** Pixels per world unit at distance 1, for points sized in the world. */
  readonly pix: THREE.IUniform<number>;
  readonly dpr: THREE.IUniform<number>;
  toon(o: ToonOptions): THREE.ShaderMaterial;
  outline(maxW: number, thick?: number): THREE.ShaderMaterial;
  texture(c: HTMLCanvasElement, repeat?: boolean): THREE.CanvasTexture;
  /** A mesh with its ink outline, added to `parent`. */
  part(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, o?: PartOptions): THREE.Mesh;
}

export function setGlow(m: THREE.Material, v: number): void {
  const u = (m as THREE.ShaderMaterial).uniforms?.glow;
  if (u) u.value = v;
}

/** A geometry sharing positions but with normals averaged across seams and hard edges, for an outline without gaps. */
export function hullGeometry(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = geo.attributes.position!;
  const nrm = geo.attributes.normal!;
  const n = pos.count;
  const acc = new Map<string, [number, number, number]>();
  const keys: string[] = [];
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    keys[i] = k;
    let a = acc.get(k);
    if (!a) acc.set(k, (a = [0, 0, 0]));
    a[0] += nrm.getX(i);
    a[1] += nrm.getY(i);
    a[2] += nrm.getZ(i);
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = acc.get(keys[i]!)!;
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    out[i * 3] = a[0] / l;
    out[i * 3 + 1] = a[1] / l;
    out[i * 3 + 2] = a[2] / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', pos);
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  if (geo.index) g.setIndex(geo.index);
  return g;
}

export function createKit(renderer: THREE.WebGLRenderer): Kit {
  const time = { value: 0 };
  const light = { value: new THREE.Vector3(-0.45, 0.72, 0.53).normalize() };
  const pix = { value: 600 };
  const dpr = { value: renderer.getPixelRatio() };
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const outlines = new Map<string, THREE.ShaderMaterial>();
  const kit: Kit = {
    time,
    light,
    pix,
    dpr,
    toon(o) {
      return new THREE.ShaderMaterial({
        uniforms: {
          map: { value: o.map ?? null },
          useMap: { value: o.map ? 1 : 0 },
          color: { value: new THREE.Color(o.color ?? 0xffffff) },
          lightDir: light,
          sheen: { value: o.sheen ?? 0 },
          time,
          glow: { value: 0 },
        },
        vertexShader: TOON_VS,
        fragmentShader: TOON_FS,
        side: o.side ?? THREE.FrontSide,
      });
    },
    outline(maxW, thick = 0.0045) {
      const key = `${maxW}:${thick}`;
      let m = outlines.get(key);
      if (!m) {
        m = new THREE.ShaderMaterial({
          uniforms: { thick: { value: thick }, maxW: { value: maxW }, color: { value: new THREE.Color(INK) } },
          vertexShader: OUT_VS,
          fragmentShader: OUT_FS,
          side: THREE.BackSide,
        });
        outlines.set(key, m);
      }
      return m;
    },
    texture(c, repeat = false) {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = aniso;
      if (repeat) t.wrapS = THREE.RepeatWrapping;
      t.needsUpdate = true;
      return t;
    },
    part(parent, geo, mat, o = {}) {
      const m = new THREE.Mesh(geo, mat);
      if (o.pos) m.position.copy(o.pos);
      if (o.scale) m.scale.copy(o.scale);
      if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
      if (o.outline !== false) m.add(new THREE.Mesh(o.hull ? hullGeometry(geo) : geo, kit.outline(o.maxW ?? 0.045, o.thick)));
      parent.add(m);
      return m;
    },
  };
  return kit;
}
