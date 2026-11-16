/* Sky Tiger: Rainbow Launch. Throwaway prototype (see README.md).
 * A classic script: it uses the global THREE (r158) and mounts into #sky-tiger.
 * Everything is drawn in code. No storage, no network, no personal data. */
(function () {
  'use strict';

  const root = document.getElementById('sky-tiger');
  if (!root || typeof THREE === 'undefined') return;

  const HASH = (location.hash || '').replace('#', '').toLowerCase();
  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------------------------------------------------------------- tiny helpers
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const ease = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------------------------------------------------------- DOM and CSS
  const style = document.createElement('style');
  style.textContent = [
    '#sky-tiger{position:relative;overflow:hidden;background:#0e0c11;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;font-family:ui-rounded,"SF Pro Rounded",system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff6e2}',
    '#sky-tiger canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none}',
    '#sky-tiger .st-card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;padding:16px;box-sizing:border-box;transition:opacity .7s;z-index:3}',
    '#sky-tiger .st-card.hidden{opacity:0;pointer-events:none}',
    '#sky-tiger .st-start{justify-content:space-between;padding:7% 16px 9%;background:radial-gradient(ellipse at 50% 50%,rgba(14,12,17,0),rgba(14,12,17,.6))}',
    '#sky-tiger .st-end{justify-content:flex-start;padding-top:8%;background:linear-gradient(rgba(14,12,17,.8),rgba(14,12,17,.25) 45%,rgba(14,12,17,0))}',
    '#sky-tiger h1{margin:0;font-size:clamp(30px,6.5vmin,64px);font-weight:800;letter-spacing:.5px;text-shadow:0 3px 0 #000,0 0 22px rgba(255,170,60,.45)}',
    '#sky-tiger h1 span{background:linear-gradient(90deg,#3d7be0,#45b04f,#f2d23b,#f39a2e,#e6383e);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none}',
    '#sky-tiger p{margin:0;font-size:clamp(18px,3.4vmin,30px);font-weight:700;max-width:22em;line-height:1.3;text-shadow:0 2px 0 #000}',
    '#sky-tiger .st-go{width:clamp(130px,24vmin,200px);height:clamp(130px,24vmin,200px);border-radius:50%;border:6px solid #17110f;background:radial-gradient(circle at 35% 30%,#fff1b8,#e8bf5a 45%,#b8862e);box-shadow:0 0 0 4px #e8bf5a,0 0 40px rgba(255,200,90,.6);color:#17110f;font:800 clamp(30px,6vmin,48px) ui-rounded,system-ui,sans-serif;cursor:pointer;animation:st-pulse 1.6s ease-in-out infinite;touch-action:manipulation}',
    '@keyframes st-pulse{50%{transform:scale(1.06)}}',
    '#sky-tiger .st-hud{position:absolute;left:0;right:0;top:12px;display:flex;justify-content:center;align-items:center;gap:12px;pointer-events:none;z-index:2;transition:opacity .5s;padding:0 16px}',
    '#sky-tiger .st-hud.hidden{opacity:0}',
    '#sky-tiger .st-bar{flex:0 1 420px;height:20px;border-radius:12px;border:3px solid #17110f;background:rgba(255,255,255,.14);overflow:hidden;box-shadow:0 0 14px rgba(255,220,140,.35)}',
    '#sky-tiger .st-fill{height:100%;width:100%;background:linear-gradient(90deg,#3d7be0,#45b04f,#f2d23b,#f39a2e,#e6383e);transform-origin:left center}',
    '#sky-tiger .st-count{min-width:64px;padding:4px 12px;border-radius:16px;border:3px solid #17110f;background:#f6d65a;color:#17110f;font-weight:800;font-size:20px;text-align:center}',
    '#sky-tiger .st-hint{position:absolute;left:50%;bottom:16%;width:74px;height:74px;margin-left:-37px;border-radius:50%;border:5px solid rgba(255,246,226,.9);box-shadow:0 0 18px rgba(255,246,226,.6);pointer-events:none;z-index:2;opacity:0;transition:opacity .4s}',
    '#sky-tiger .st-hint.on{opacity:1;animation:st-drag 2.2s ease-in-out infinite}',
    '@keyframes st-drag{0%,100%{transform:translateX(-120px)}50%{transform:translateX(120px)}}',
    '#sky-tiger .st-dot{position:absolute;left:10px;bottom:10px;width:34px;height:34px;border:0;padding:0;background:transparent;z-index:5;touch-action:none;cursor:pointer}',
    '#sky-tiger .st-dot span{display:block;width:12px;height:12px;margin:11px;border-radius:50%;background:rgba(255,255,255,.28)}',
    '#sky-tiger .st-dot.holding span{background:#fff;transform:scale(2.2);transition:transform 2s linear,background 2s linear}',
  ].join('\n');
  document.head.appendChild(style);

  const canvas = document.createElement('canvas');
  root.appendChild(canvas);

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    root.appendChild(e);
    return e;
  }
  const startCard = el('div', 'st-card st-start', '<h1>Rainbow <span>Launch</span></h1><button class="st-go" type="button">Go!</button>');
  const goBtn = startCard.querySelector('.st-go');
  const endCard = el('div', 'st-card st-end hidden', '<h1>The rainbow is out of power!</h1><p>More maths fills it up again.</p>');
  const hud = el('div', 'st-hud hidden', '<div class="st-bar"><div class="st-fill"></div></div><div class="st-count">★ 0</div>');
  const fill = hud.querySelector('.st-fill');
  const countEl = hud.querySelector('.st-count');
  const hint = el('div', 'st-hint');
  const dot = el('button', 'st-dot', '<span></span>');
  dot.setAttribute('aria-label', 'Grown-ups: hold for 2 seconds to restart');

  // ---------------------------------------------------------------- renderer
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x0e0c11, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1500);
  const MAX_ANISO = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  const U_TIME = { value: 0 };
  const U_LIGHT = { value: V(-0.45, 0.72, 0.53).normalize() };
  const U_PIX = { value: 600 };
  const U_DPR = { value: renderer.getPixelRatio() };

  function resize() {
    const w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep at least ~56 degrees of horizontal view so portrait phones still see the lane
    const hMin = 56 * Math.PI / 180;
    const vFromH = 2 * Math.atan(Math.tan(hMin / 2) / camera.aspect);
    camera.fov = clamp(Math.max(50 * Math.PI / 180, vFromH), 0, 80 * Math.PI / 180) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    U_PIX.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(root);

  // ---------------------------------------------------------------- shaders
  const GLSL_COMMON = [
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
  const OUT_FS = [
    'uniform vec3 color;',
    'void main(){ gl_FragColor=vec4(color,1.0);',
    '  #include <colorspace_fragment>',
    '}',
  ].join('\n');

  const INK = 0x17110f;
  const outlineCache = {};
  function outlineMat(maxW, thick) {
    const key = maxW + ':' + (thick || 0);
    if (outlineCache[key]) return outlineCache[key];
    const m = new THREE.ShaderMaterial({
      uniforms: { thick: { value: thick || 0.0045 }, maxW: { value: maxW }, color: { value: new THREE.Color(INK) } },
      vertexShader: OUT_VS, fragmentShader: OUT_FS, side: THREE.BackSide,
    });
    outlineCache[key] = m;
    return m;
  }

  function toonMat(o) {
    return new THREE.ShaderMaterial({
      uniforms: {
        map: { value: o.map || null }, useMap: { value: o.map ? 1 : 0 },
        color: { value: new THREE.Color(o.color === undefined ? 0xffffff : o.color) },
        lightDir: U_LIGHT, sheen: { value: o.sheen || 0 }, time: U_TIME, glow: { value: 0 },
      },
      vertexShader: TOON_VS, fragmentShader: TOON_FS, side: o.side || THREE.FrontSide,
    });
  }

  // geometry that shares positions but carries normals averaged across seams and hard edges (for outlines)
  function hullGeometry(geo) {
    const pos = geo.attributes.position, n = pos.count;
    const map = new Map(), acc = [];
    const nrm = geo.attributes.normal;
    const out = new Float32Array(n * 3);
    const keys = [];
    for (let i = 0; i < n; i++) {
      const k = Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4);
      keys[i] = k;
      let a = map.get(k);
      if (!a) { a = [0, 0, 0]; map.set(k, a); acc.push(a); }
      a[0] += nrm.getX(i); a[1] += nrm.getY(i); a[2] += nrm.getZ(i);
    }
    for (let i = 0; i < n; i++) {
      const a = map.get(keys[i]);
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', pos);
    g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
    if (geo.index) g.setIndex(geo.index);
    return g;
  }

  function part(parent, geo, mat, o) {
    o = o || {};
    const m = new THREE.Mesh(geo, mat);
    if (o.pos) m.position.copy(o.pos);
    if (o.scale) m.scale.copy(o.scale);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2], o.rot[3] || 'XYZ');
    if (o.outline !== false) {
      const h = new THREE.Mesh(o.hull ? hullGeometry(geo) : geo, outlineMat(o.maxW || 0.045, o.thick));
      m.add(h);
      m.userData.hull = h;
    }
    parent.add(m);
    return m;
  }

  // ---------------------------------------------------------------- canvas painting
  const COL = {
    orange: '#e2512e', orangeDk: '#c8401f', cream: '#f2e9d2', gold: '#f0c443', ink: '#17110f',
    foil: '#dcc185', foilLt: '#f3e3b0', foilDk: '#b8964f',
  };
  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function canvasTex(c, repeatU) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = MAX_ANISO;
    if (repeatU) t.wrapS = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }
  // screen-print grain: paper specks in the ink, ink specks in the paper
  function grain(ctx, w, h, amt, seed) {
    const r = rng(seed || 3);
    const id = ctx.getImageData(0, 0, w, h), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const x = r();
      if (x < amt) {
        const k = 0.18 + 0.3 * r();
        d[i] += (255 - d[i]) * k; d[i + 1] += (246 - d[i + 1]) * k; d[i + 2] += (226 - d[i + 2]) * k;
      } else if (x > 1 - amt * 0.7) {
        const k = 0.72 + 0.2 * r();
        d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
      }
    }
    ctx.putImageData(id, 0, 0);
  }
  // a tapered brush stroke along a polyline; prof(t) scales the width
  function taper(ctx, pts, w, prof) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const hw = w * (prof ? prof(t) : 1) / 2;
      L.push([pts[i][0] - dy * hw, pts[i][1] + dx * hw]);
      R.push([pts[i][0] + dy * hw, pts[i][1] - dx * hw]);
    }
    ctx.beginPath();
    ctx.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
    ctx.closePath();
    ctx.fill();
  }
  const PROF_SPINE = (t) => Math.pow(1 - t, 0.75) * (0.55 + 0.45 * Math.min(1, t * 6));
  const PROF_LEAF = (t) => Math.pow(Math.sin(Math.PI * clamp(t, 0, 1)), 0.7);

  // Torso + neck (sweep UV: u around, 0 = belly, .5 = spine; v along, 0 = rump, 1 = head; canvas top = v 0)
  function torsoTexture() {
    const W = 1024, H = 1024, c = makeCanvas(W, H), x = c.getContext('2d'), r = rng(11);
    x.fillStyle = COL.cream; x.fillRect(0, 0, W, H);
    const hwAt = (v) => {
      let hw;
      if (v < 0.5) hw = lerp(0.38, 0.27, smooth(v / 0.5));
      else if (v < 0.72) hw = lerp(0.27, 0.19, smooth((v - 0.5) / 0.22));
      else hw = lerp(0.19, 0.16, smooth((v - 0.72) / 0.28));
      return hw + 0.012 * Math.sin(v * 37) + 0.007 * Math.sin(v * 93);
    };
    for (let y = 0; y < H; y++) {
      const v = y / H, hw = hwAt(v);
      x.fillStyle = COL.gold; x.fillRect((0.5 - hw - 0.022) * W, y, (2 * hw + 0.044) * W, 1);
      x.fillStyle = COL.orange; x.fillRect((0.5 - hw) * W, y, 2 * hw * W, 1);
    }
    x.fillStyle = COL.ink;
    // dorsal stripes: chevrons over the spine, tapering down the sides and into the cream
    let v = 0.035;
    while (v < 0.97) {
      const len = 0.17 + r() * 0.15, w = (0.014 + r() * 0.011) * H, slant = 0.02 + r() * 0.035, ph = r() * 6;
      const cross = r() < 0.7;
      for (const side of [-1, 1]) {
        const pts = [];
        for (let k = 0; k <= 16; k++) {
          const t = k / 16;
          const u = 0.5 + side * ((cross ? 0 : 0.012) + t * len);
          const vv = v - slant * t * t + 0.008 * Math.sin(t * 7 + ph);
          pts.push([u * W, vv * H]);
        }
        taper(x, pts, w, cross ? PROF_SPINE : PROF_LEAF);
        if (r() < 0.4) {
          const s = 5 + Math.floor(r() * 5), br = [];
          for (let k = s; k <= 16; k++) {
            const t = k / 16;
            br.push([(0.5 + side * (t * len * 1.05)) * W, (v - slant * t * t + 0.022 + 0.03 * (t - s / 16)) * H]);
          }
          if (br.length > 2) taper(x, br, w * 0.6, PROF_LEAF);
        }
      }
      v += 0.042 + r() * 0.024;
    }
    // belly and chest stripes on the cream
    v = 0.12;
    while (v < 0.92) {
      for (const side of [-1, 1]) {
        const u0 = side < 0 ? 0.03 + r() * 0.05 : 0.97 - r() * 0.05;
        const len = 0.06 + r() * 0.07;
        const pts = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          pts.push([(u0 - side * t * len) * W, (v + 0.02 * t + 0.004 * Math.sin(t * 5)) * H]);
        }
        x.fillStyle = COL.ink;
        taper(x, pts, (0.008 + r() * 0.008) * H, PROF_LEAF);
      }
      v += 0.06 + r() * 0.04;
    }
    grain(x, W, H, 0.08, 5);
    return canvasTex(c, true);
  }

  // Legs (sweep UV: u around, .25 = front of the limb; v along, 0 = hip)
  function legTexture(seed, creamFront) {
    const W = 512, H = 512, c = makeCanvas(W, H), x = c.getContext('2d'), r = rng(seed);
    x.fillStyle = COL.orange; x.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y++) {
      const v = y / H;
      const cw = creamFront * (0.09 + 0.09 * smooth(v / 0.6)) + 0.01 * Math.sin(v * 30);
      x.fillStyle = COL.gold; x.fillRect((0.25 - cw - 0.02) * W, y, (2 * cw + 0.04) * W, 1);
      x.fillStyle = COL.cream; x.fillRect((0.25 - cw) * W, y, 2 * cw * W, 1);
    }
    x.fillStyle = COL.ink;
    let v = 0.06;
    while (v < 0.8) {
      const len = 0.18 + r() * 0.12, w = (0.022 + r() * 0.016) * H, sl = 0.03 + r() * 0.03;
      for (const side of [-1, 1]) {
        for (const off of [-1, 0, 1]) {
          const pts = [];
          for (let k = 0; k <= 10; k++) {
            const t = k / 10;
            pts.push([(0.75 + side * t * len + off) * W, (v + sl * t + 0.01 * Math.sin(t * 6)) * H]);
          }
          taper(x, pts, w, PROF_SPINE);
        }
      }
      v += 0.085 + r() * 0.05;
    }
    // toes: a cream pad at the front of the paw with ink splits
    for (let y = Math.floor(H * 0.86); y < H; y++) {
      x.fillStyle = COL.cream; x.fillRect(0.12 * W, y, 0.26 * W, 1);
    }
    x.fillStyle = COL.ink;
    for (const u of [0.18, 0.25, 0.32]) x.fillRect((u - 0.006) * W, 0.9 * H, 0.012 * W, 0.1 * H);
    x.fillRect(0, 0.855 * H, W, 0.008 * H);
    grain(x, W, H, 0.08, seed + 1);
    return canvasTex(c, true);
  }

  function pawTexture() {
    const W = 256, H = 128, c = makeCanvas(W, H), x = c.getContext('2d');
    x.fillStyle = COL.orange; x.fillRect(0, 0, W, H);
    x.fillStyle = COL.gold;
    x.beginPath(); x.ellipse(0.25 * W, 0.62 * H, 0.15 * W, 0.42 * H, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = COL.cream;
    x.beginPath(); x.ellipse(0.25 * W, 0.64 * H, 0.13 * W, 0.38 * H, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = COL.ink;
    for (const u of [0.19, 0.25, 0.31]) taper(x, [[u * W, 0.25 * H], [u * W, 0.62 * H]], 0.014 * W, PROF_LEAF);
    x.fillRect(0.6 * W, 0.2 * H, 0.03 * W, 0.2 * H); x.fillRect(0.8 * W, 0.15 * H, 0.03 * W, 0.22 * H);
    grain(x, W, H, 0.08, 17);
    return canvasTex(c);
  }
  function tailTexture() {
    const W = 128, H = 512, c = makeCanvas(W, H), x = c.getContext('2d');
    x.fillStyle = COL.orange; x.fillRect(0, 0, W, H);
    x.fillStyle = COL.ink;
    let v = 0.12, k = 0;
    while (v < 0.88) {
      const w = 0.026 + k * 0.002;
      x.beginPath();
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        x.lineTo(u * W, (v + 0.012 * Math.sin(u * Math.PI * 2 + k)) * H);
      }
      for (let i = 32; i >= 0; i--) {
        const u = i / 32;
        x.lineTo(u * W, (v + w + 0.012 * Math.sin(u * Math.PI * 2 + k)) * H);
      }
      x.fill();
      v += 0.08 - k * 0.002; k++;
    }
    x.fillRect(0, 0.95 * H, W, 0.05 * H);
    grain(x, W, H, 0.09, 21);
    return canvasTex(c, true);
  }

  // Sphere UV: u .25 = front (+z), .5 = +x, .75 = back; v (canvas y) 0 = top
  function headTexture() {
    const W = 1024, H = 512, c = makeCanvas(W, H), x = c.getContext('2d'), r = rng(31);
    x.fillStyle = COL.orange; x.fillRect(0, 0, W, H);
    // cream lower face, rising at the front (around the eyes and muzzle)
    for (let px = 0; px < W; px++) {
      const u = px / W;
      const front = Math.max(0, Math.cos((u - 0.25) * Math.PI * 2));
      const vEdge = 0.66 - 0.2 * Math.pow(front, 2) + 0.015 * Math.sin(u * 40);
      x.fillStyle = COL.gold; x.fillRect(px, (vEdge - 0.025) * H, 1, H);
      x.fillStyle = COL.cream; x.fillRect(px, vEdge * H, 1, H);
    }
    // white brow patches above the eyes
    x.fillStyle = COL.cream;
    for (const s of [-1, 1]) {
      x.beginPath(); x.ellipse((0.25 + s * 0.06) * W, 0.36 * H, 0.035 * W, 0.05 * H, 0, 0, Math.PI * 2); x.fill();
    }
    x.fillStyle = COL.ink;
    // forehead marks
    for (let i = 0; i < 4; i++) {
      for (const s of [-1, 1]) {
        const u0 = 0.25 + s * (0.012 + i * 0.016), v0 = 0.14 + i * 0.035;
        taper(x, [[u0 * W, v0 * H], [(u0 + s * 0.008) * W, (v0 + 0.07) * H], [(u0 + s * 0.02) * W, (v0 + 0.12) * H]], 0.012 * W, PROF_LEAF);
      }
    }
    taper(x, [[0.25 * W, 0.08 * H], [0.25 * W, 0.2 * H]], 0.012 * W, PROF_LEAF);
    // side stripes sweeping back from the cheeks
    for (const centre of [0.05, 0.45]) {
      const dir = centre < 0.25 ? -1 : 1;
      for (let i = 0; i < 5; i++) {
        const v0 = 0.24 + i * 0.085 + r() * 0.02;
        const pts = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          pts.push([(centre - dir * 0.1 + dir * t * 0.16) * W, (v0 + 0.06 * t - 0.03 * t * t) * H]);
        }
        taper(x, pts, (0.025 + r() * 0.012) * H, PROF_LEAF);
      }
    }
    // stripes over the back of the head
    for (let i = 0; i < 6; i++) {
      const u0 = 0.62 + i * 0.05;
      taper(x, [[u0 * W, 0.04 * H], [(u0 + 0.01) * W, 0.2 * H], [(u0 - 0.005) * W, 0.36 * H]], 0.016 * W, PROF_LEAF);
    }
    grain(x, W, H, 0.08, 33);
    return canvasTex(c);
  }

  function jawTexture() {
    const W = 512, H = 256, c = makeCanvas(W, H), x = c.getContext('2d'), r = rng(41);
    x.fillStyle = COL.cream; x.fillRect(0, 0, W, H);
    x.fillStyle = COL.gold; x.fillRect(0, 0, W, 0.22 * H);
    x.fillStyle = COL.orange; x.fillRect(0, 0, W, 0.18 * H);
    x.fillStyle = COL.ink;
    // cheek ruff stripes, both sides (u .0 and .5 are the sides)
    for (const centre of [0.0, 0.5, 1.0]) {
      for (let i = 0; i < 4; i++) {
        const v0 = 0.26 + i * 0.13 + r() * 0.03;
        const pts = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          pts.push([(centre + 0.13 - t * 0.26) * W, (v0 + 0.05 * Math.sin(t * 3)) * H]);
        }
        taper(x, pts, (0.035 + r() * 0.02) * H, PROF_LEAF);
      }
    }
    grain(x, W, H, 0.07, 43);
    return canvasTex(c);
  }

  function muzzleTexture() {
    const W = 512, H = 256, c = makeCanvas(W, H), x = c.getContext('2d');
    x.fillStyle = COL.cream; x.fillRect(0, 0, W, H);
    // orange bridge over the top of the nose
    x.fillStyle = COL.gold;
    x.beginPath(); x.ellipse(0.25 * W, 0.0, 0.13 * W, 0.42 * H, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = COL.orange;
    x.beginPath(); x.ellipse(0.25 * W, 0.0, 0.11 * W, 0.38 * H, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = COL.ink;
    // whisker dots
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        x.beginPath(); x.arc((0.25 + s * (0.07 + j * 0.035)) * W, (0.5 + i * 0.07) * H, 4, 0, Math.PI * 2); x.fill();
      }
    }
    // mouth: philtrum and smile
    x.lineWidth = 7; x.strokeStyle = COL.ink; x.lineCap = 'round';
    x.beginPath(); x.moveTo(0.25 * W, 0.45 * H); x.lineTo(0.25 * W, 0.66 * H); x.stroke();
    x.beginPath(); x.moveTo(0.16 * W, 0.62 * H); x.quadraticCurveTo(0.2 * W, 0.74 * H, 0.25 * W, 0.66 * H); x.quadraticCurveTo(0.3 * W, 0.74 * H, 0.34 * W, 0.62 * H); x.stroke();
    grain(x, W, H, 0.06, 47);
    return canvasTex(c);
  }

  // Gold feather atlas: three feather kinds side by side, base at the bottom of each cell
  const ATLAS_W = 1024, ATLAS_H = 1024;
  const FEATHERS = { primary: [0, 340, 1.0], secondary: [340, 680, 0.74], covert: [680, 1024, 0.44] };
  function featherAtlas() {
    const c = makeCanvas(ATLAS_W, ATLAS_H), x = c.getContext('2d'), r = rng(51);
    x.lineJoin = 'round';
    for (const name of Object.keys(FEATHERS)) {
      const [x0, x1, hFrac] = FEATHERS[name];
      const cw = x1 - x0, h = ATLAS_H * hFrac;
      const cx = x0 + cw / 2, yb = ATLAS_H - 14, yt = ATLAS_H - h + 16;
      const half = cw / 2 - 18;
      const bend = name === 'primary' ? 0.34 : name === 'secondary' ? 0.16 : 0.0;
      const N = 40, Lp = [], Rp = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const y = lerp(yb, yt, t);
        const xc = cx + bend * half * (t * t * 1.6 - t * 0.4);
        let wdt;
        if (name === 'primary') wdt = half * 0.98 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.5) * (1 - 0.4 * t);
        else if (name === 'secondary') wdt = half * 0.95 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.02)), 0.45);
        else wdt = half * Math.pow(Math.sin(Math.PI * t), 0.5);
        // primaries are a scimitar: the trailing edge is fuller than the leading edge
        const lw = name === 'primary' ? wdt * 0.7 : wdt;
        Lp.push([xc - lw, y]); Rp.push([xc + wdt, y]);
      }
      const path = () => {
        x.beginPath(); x.moveTo(Lp[0][0], Lp[0][1]);
        for (const p of Lp) x.lineTo(p[0], p[1]);
        for (let i = Rp.length - 1; i >= 0; i--) x.lineTo(Rp[i][0], Rp[i][1]);
        x.closePath();
      };
      path();
      x.lineWidth = 22; x.strokeStyle = COL.ink; x.stroke();
      const g = x.createLinearGradient(0, yb, 0, yt);
      g.addColorStop(0, COL.foilDk); g.addColorStop(0.45, COL.foil); g.addColorStop(1, COL.foilLt);
      x.fillStyle = g; x.fill();
      // notches cut into the trailing edge, like the print's feather separations
      x.strokeStyle = COL.ink; x.lineWidth = 9; x.lineCap = 'round';
      const cuts = name === 'primary' ? 3 : name === 'secondary' ? 2 : 0;
      for (let k = 0; k < cuts; k++) {
        const i = Math.floor(N * (0.35 + k * 0.17 + r() * 0.05));
        const p = Rp[i], q = Lp[i];
        x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(lerp(p[0], q[0], 0.35), p[1] + 30); x.stroke();
      }
      // shaft
      x.strokeStyle = 'rgba(150,115,50,0.55)'; x.lineWidth = 6;
      x.beginPath();
      for (let i = 0; i <= N * 0.8; i++) {
        const t = i / N;
        x.lineTo(cx + bend * half * (t * t * 1.6 - t * 0.4) + (name === 'primary' ? -half * 0.1 : 0), lerp(yb, yt, t));
      }
      x.stroke();
    }
    grain(x, ATLAS_W, ATLAS_H, 0.05, 53);
    const t = canvasTex(c);
    return t;
  }

  // ---------------------------------------------------------------- the sweep: a tube swept along a smooth spine
  // Rings are spaced by control-point index (not arc length) so painted stripes stay put on the body.
  function Sweep(nCtrl, sub, radial, hint, angle0) {
    this.nCtrl = nCtrl; this.rings = (nCtrl - 1) * sub + 1; this.radial = radial;
    this.hint = hint; this.angle0 = angle0;
    const nv = this.rings * (radial + 1);
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3);
    const uv = new Float32Array(nv * 2), idx = [];
    for (let i = 0; i < this.rings; i++) {
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j;
        uv[k * 2] = j / radial; uv[k * 2 + 1] = 1 - i / (this.rings - 1);
      }
    }
    for (let i = 0; i < this.rings - 1; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j, b = a + radial + 1, cc = b + 1, d = a + 1;
        idx.push(a, d, b, b, d, cc);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    this.geo = geo;
    this.C = []; this.RW = new Float32Array(this.rings); this.RH = new Float32Array(this.rings);
    for (let i = 0; i < this.rings; i++) this.C.push(new THREE.Vector3());
    this._t = new THREE.Vector3(); this._n = new THREE.Vector3(); this._b = new THREE.Vector3();
  }
  function cr(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  Sweep.prototype.update = function (P, rw, rh) {
    const n = this.nCtrl, R = this.rings;
    for (let i = 0; i < R; i++) {
      const s = i / (R - 1) * (n - 1);
      const k = Math.min(n - 2, Math.floor(s)), f = s - k;
      const i0 = Math.max(0, k - 1), i1 = k, i2 = k + 1, i3 = Math.min(n - 1, k + 2);
      this.C[i].set(
        cr(P[i0].x, P[i1].x, P[i2].x, P[i3].x, f),
        cr(P[i0].y, P[i1].y, P[i2].y, P[i3].y, f),
        cr(P[i0].z, P[i1].z, P[i2].z, P[i3].z, f));
      this.RW[i] = Math.max(0.001, cr(rw[i0], rw[i1], rw[i2], rw[i3], f));
      this.RH[i] = Math.max(0.001, cr(rh[i0], rh[i1], rh[i2], rh[i3], f));
    }
    const T = this._t, N = this._n, B = this._b, hint = this.hint, rad = this.radial;
    const pos = this.pos, nor = this.nor;
    for (let i = 0; i < R; i++) {
      const a = this.C[Math.max(0, i - 1)], b = this.C[Math.min(R - 1, i + 1)];
      T.subVectors(b, a); const segLen = T.length() || 1e-4; T.divideScalar(segLen);
      N.copy(hint).addScaledVector(T, -hint.dot(T)).normalize();
      B.crossVectors(T, N);
      const ra = (this.RW[Math.max(0, i - 1)] + this.RH[Math.max(0, i - 1)]) / 2;
      const rb = (this.RW[Math.min(R - 1, i + 1)] + this.RH[Math.min(R - 1, i + 1)]) / 2;
      const drds = (rb - ra) / segLen;
      const c = this.C[i], w = this.RW[i], h = this.RH[i];
      for (let j = 0; j <= rad; j++) {
        const ang = this.angle0 + (j / rad) * Math.PI * 2;
        const co = Math.cos(ang), si = Math.sin(ang);
        const k = (i * (rad + 1) + j) * 3;
        pos[k] = c.x + N.x * co * w + B.x * si * h;
        pos[k + 1] = c.y + N.y * co * w + B.y * si * h;
        pos[k + 2] = c.z + N.z * co * w + B.z * si * h;
        let nx = N.x * co / w + B.x * si / h, ny = N.y * co / w + B.y * si / h, nz = N.z * co / w + B.z * si / h;
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        nx -= T.x * drds; ny -= T.y * drds; nz -= T.z * drds;
        const l2 = Math.hypot(nx, ny, nz) || 1;
        nor[k] = nx / l2; nor[k + 1] = ny / l2; nor[k + 2] = nz / l2;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  };
  function sweepMesh(parent, sweep, mat, maxW) {
    const m = new THREE.Mesh(sweep.geo, mat);
    m.frustumCulled = false;
    const h = new THREE.Mesh(sweep.geo, outlineMat(maxW || 0.05));
    h.frustumCulled = false;
    m.add(h);
    parent.add(m);
    return m;
  }

  // ---------------------------------------------------------------- THE SKY TIGER
  function buildTiger() {
    const T = {};
    T.group = new THREE.Group();          // world placement; origin = body centre
    T.offset = new THREE.Group(); T.offset.position.y = -1.3; T.group.add(T.offset);
    T.pivot = new THREE.Group(); T.pivot.position.z = -0.95; T.offset.add(T.pivot);   // rears about the hind feet
    T.body = new THREE.Group(); T.body.position.z = 0.95; T.pivot.add(T.body);

    const torsoMat = toonMat({ map: torsoTexture() });
    T.torso = new Sweep(9, 5, 30, V(0, 1, 0), Math.PI);
    sweepMesh(T.body, T.torso, torsoMat, 0.055);

    const legTexH = legTexture(61, 1.0), legTexF = legTexture(71, 0.7);
    const legMatH = toonMat({ map: legTexH }), legMatF = toonMat({ map: legTexF });
    const pawMat = toonMat({ map: pawTexture() });
    T.legs = {};
    for (const name of ['fl', 'fr', 'hl', 'hr']) {
      const hind = name[0] === 'h';
      const nCtrl = hind ? 6 : 5;
      const sw = new Sweep(nCtrl, 4, 16, V(1, 0, 0), 0);
      sweepMesh(T.body, sw, hind ? legMatH : legMatF, 0.045);
      const paw = part(T.body, PAW_GEO, pawMat, { maxW: 0.04 });
      T.legs[name] = { sweep: sw, hind: hind, side: name[1] === 'l' ? 1 : -1, P: [], rw: [], rh: [], paw: paw };
      for (let i = 0; i < nCtrl; i++) T.legs[name].P.push(new THREE.Vector3());
    }

    T.tail = new Sweep(14, 3, 12, V(1, 0, 0), 0);
    sweepMesh(T.body, T.tail, toonMat({ map: tailTexture() }), 0.035);
    T.tailP = []; for (let i = 0; i < 14; i++) T.tailP.push(new THREE.Vector3());

    // head
    const head = new THREE.Group(); T.head = head; head.scale.setScalar(1.18); T.body.add(head);
    const S = (r, w, h) => new THREE.SphereGeometry(1, w || 40, h || 28);
    const sph = S();
    const headTex = headTexture();
    part(head, sph, toonMat({ map: headTex }), { scale: V(0.43, 0.39, 0.42), maxW: 0.04 });
    part(head, sph, toonMat({ map: jawTexture() }), { pos: V(0, -0.15, 0.06), scale: V(0.47, 0.3, 0.36), maxW: 0.04 });
    // cheek ruffs: the tufts that make a tiger's face wide
    const ruffMat = toonMat({ map: jawTexture() });
    for (const s of [-1, 1]) {
      part(head, sph, ruffMat, { pos: V(s * 0.36, -0.13, -0.04), scale: V(0.17, 0.22, 0.2), rot: [0, 0, s * 0.5], maxW: 0.03 });
    }
    part(head, sph, toonMat({ color: COL.orange }), { pos: V(0, 0.03, 0.3), scale: V(0.15, 0.13, 0.25), rot: [-0.25, 0, 0], maxW: 0.03 });
    part(head, sph, toonMat({ map: muzzleTexture() }), { pos: V(0, -0.11, 0.37), scale: V(0.24, 0.17, 0.2), maxW: 0.035 });
    part(head, sph, toonMat({ color: 0x3a1a1c }), { pos: V(0, -0.01, 0.55), scale: V(0.085, 0.05, 0.05), maxW: 0.015 });
    part(head, sph, toonMat({ color: COL.cream }), { pos: V(0, -0.27, 0.3), scale: V(0.15, 0.08, 0.13), maxW: 0.025 });
    // round ears with cream insides
    const earMat = toonMat({ color: COL.orange }), earIn = toonMat({ color: COL.cream });
    for (const s of [-1, 1]) {
      const ear = part(head, sph, earMat, { pos: V(s * 0.27, 0.33, -0.1), scale: V(0.14, 0.14, 0.06), rot: [-0.2, s * 0.3, s * -0.35], maxW: 0.03 });
      part(ear, sph, earIn, { pos: V(0, -0.12, 0.55), scale: V(0.62, 0.62, 0.5), maxW: 0.012, outline: false });
    }
    // gold spiral unicorn horn
    T.horn = buildHorn();
    T.horn.position.set(0, 0.33, 0.2); T.horn.rotation.x = 0.5;
    head.add(T.horn);
    // flat gold sunglasses
    const gl = new THREE.Group(); gl.scale.setScalar(1.22); gl.position.set(0, -0.02, -0.08); head.add(gl);
    buildGlasses(gl);
    T.headParts = head;

    // golden wings
    T.wings = [buildWing(1), buildWing(-1)];
    for (const w of T.wings) T.body.add(w.root);
    return T;
  }

  function buildHorn() {
    const g = new THREE.Group();
    const pts = [];
    const L = 0.78, N = 60;
    for (let i = 0; i <= N; i++) {
      const h = i / N;
      pts.push(new THREE.Vector2(0.105 * Math.pow(1 - h, 0.9) + 0.002, h * L));
    }
    const geo = new THREE.LatheGeometry(pts, 28);
    const p = geo.attributes.position;
    const turns = 5;
    for (let i = 0; i < p.count; i++) {
      const xx = p.getX(i), yy = p.getY(i), zz = p.getZ(i);
      const r = Math.hypot(xx, zz);
      if (r < 1e-5) continue;
      const u = ((Math.atan2(xx, zz) / (Math.PI * 2)) + 1) % 1;
      const s = (u + (yy / L) * turns) % 1;
      const k = 1 - 0.2 * Math.pow(s, 1.5);
      p.setX(i, xx * k); p.setZ(i, zz * k);
    }
    geo.computeVertexNormals();
    // ink grooves following the spiral
    const W = 128, H = 256, c = makeCanvas(W, H), x = c.getContext('2d');
    const id = x.createImageData(W, H);
    const fg = [242, 214, 140], bg = [23, 17, 15];
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const u = px / W, v = 1 - py / H;
      const s = (u + v * turns) % 1;
      const ink = s > 0.93 || s < 0.03;
      const col = ink ? bg : fg;
      const k = (py * W + px) * 4;
      const sh = ink ? 1 : 0.86 + 0.14 * s;
      id.data[k] = col[0] * sh; id.data[k + 1] = col[1] * sh; id.data[k + 2] = col[2] * sh; id.data[k + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    const m = toonMat({ map: canvasTex(c), sheen: 1.0 });
    part(g, geo, m, { hull: true, maxW: 0.025 });
    return g;
  }

  function buildGlasses(head) {
    const gold = toonMat({ color: 0xe8c878, sheen: 1.2 });
    const shape = new THREE.Shape();
    // a flat, wide lens: straight brow, rounded lower edge, fuller at the outside
    shape.moveTo(-0.14, 0.07);
    shape.lineTo(0.15, 0.075);
    shape.quadraticCurveTo(0.17, 0.075, 0.165, 0.02);
    shape.quadraticCurveTo(0.15, -0.085, 0.05, -0.085);
    shape.quadraticCurveTo(-0.11, -0.08, -0.14, -0.02);
    shape.quadraticCurveTo(-0.155, 0.06, -0.14, 0.07);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 10 });
    geo.translate(0, 0, -0.012);
    for (const s of [-1, 1]) {
      const lens = part(head, geo, gold, { pos: V(s * 0.165, 0.095, 0.4), scale: V(-s, 1, 1), rot: [0.08, s * 0.42, 0], hull: true, maxW: 0.02, thick: 0.004 });
      lens.renderOrder = 1;
      // temple arm back to the ear
      const arm = new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6);
      arm.rotateX(Math.PI / 2);
      part(head, arm, gold, { pos: V(s * 0.33, 0.12, 0.12), rot: [0, -s * 0.12, 0], hull: true, maxW: 0.012 });
    }
    const bridge = new THREE.CylinderGeometry(0.018, 0.018, 0.08, 6);
    bridge.rotateZ(Math.PI / 2);
    part(head, bridge, gold, { pos: V(0, 0.13, 0.44), hull: true, maxW: 0.012 });
  }

  // A wing: shoulder pivot -> inner segment (secondaries + coverts) -> elbow -> outer segment (primaries + coverts).
  // Feathers are flat cards cut from the gold atlas, layered in rows like the print, merged into one mesh per segment.
  let FEATHER_MAT = null;
  function featherMaterial() {
    if (FEATHER_MAT) return FEATHER_MAT;
    FEATHER_MAT = new THREE.ShaderMaterial({
      uniforms: { map: { value: featherAtlas() }, time: U_TIME, lightDir: U_LIGHT },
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
        '  float tone=mix(0.8,1.04,smoothstep(-0.1,0.1,d)) - vRow*0.05;',
        '  vec3 c=t.rgb*tone;',
        '  float band=sin(dot(vW,vec3(0.8,1.3,0.5))*1.3-time*2.2+vRow*0.7);',
        '  float s=smoothstep(0.75,0.97,band);',
        '  float f=pow(abs(n.z),3.0);',
        '  c+=(1.0-ink)*(s*0.5+f*0.12)*vec3(1.0,0.92,0.66);',
        '  gl_FragColor=vec4(c,1.0);',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
      side: THREE.DoubleSide,
    });
    return FEATHER_MAT;
  }
  function featherGeometry(list) {
    const pos = [], nor = [], uv = [], row = [], idx = [];
    for (const f of list) {
      const [x0, x1, hFrac] = FEATHERS[f.type];
      const u0 = x0 / ATLAS_W, u1 = x1 / ATLAS_W, v0 = 0, v1 = hFrac;
      const D = V(Math.sin(f.ang), f.lift || 0, -Math.cos(f.ang)).normalize();
      const Sd = V(Math.cos(f.ang), f.tilt || 0.18, Math.sin(f.ang)).normalize();
      const base = V(f.x, f.layer, f.z0 || 0).addScaledVector(D, -0.06 * f.len);
      const tip = base.clone().addScaledVector(D, f.len);
      const hw = f.wid / 2;
      const a = base.clone().addScaledVector(Sd, -hw), b = base.clone().addScaledVector(Sd, hw);
      const c = tip.clone().addScaledVector(Sd, hw), d = tip.clone().addScaledVector(Sd, -hw);
      const n = new THREE.Vector3().crossVectors(Sd, D).normalize();
      if (n.y < 0) n.negate();
      const k = pos.length / 3;
      for (const p of [a, b, c, d]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); row.push(f.row || 0); }
      uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('row', new THREE.Float32BufferAttribute(row, 1));
    g.setIndex(idx);
    return g;
  }
  function buildWing(side) {
    const W = { side: side };
    W.root = new THREE.Group(); W.root.scale.x = side;     // mirror for the left wing
    W.tilt = new THREE.Group(); W.root.add(W.tilt);
    W.shoulder = new THREE.Group(); W.shoulder.rotation.order = 'YZX'; W.tilt.add(W.shoulder);
    W.elbow = new THREE.Group(); W.elbow.position.x = 0.85; W.shoulder.add(W.elbow);
    const inner = [], outer = [];
    // secondaries (bottom row), then two rows of coverts on top
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      inner.push({ type: 'secondary', x: 0.08 + t * 0.78, ang: 0.08 + t * 0.22, len: 1.05 + 0.15 * t, wid: 0.44, layer: 0, row: 0, tilt: 0.3 });
    }
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      inner.push({ type: 'covert', x: 0.04 + t * 0.8, ang: 0.1 + t * 0.2, len: 0.66, wid: 0.36, layer: 0.04, z0: 0.04, row: 1, tilt: 0.35 });
    }
    for (let i = 0; i < 4; i++) {
      const t = i / 3;
      inner.push({ type: 'covert', x: 0.06 + t * 0.78, ang: 0.15 + t * 0.2, len: 0.4, wid: 0.3, layer: 0.08, z0: 0.08, row: 2, tilt: 0.35 });
    }
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      outer.push({ type: 'primary', x: 0.0 + t * 0.72, ang: 0.35 + t * 1.0, len: 1.45 + 0.45 * Math.sin(Math.PI * (0.25 + t * 0.6)), wid: 0.5, layer: -0.012 * i, row: 0, tilt: 0.28, lift: 0.05 });
    }
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      outer.push({ type: 'covert', x: 0.0 + t * 0.7, ang: 0.4 + t * 0.9, len: 0.7, wid: 0.36, layer: 0.04, z0: 0.04, row: 1, tilt: 0.35 });
    }
    for (let i = 0; i < 4; i++) {
      const t = i / 3;
      outer.push({ type: 'covert', x: 0.02 + t * 0.66, ang: 0.45 + t * 0.85, len: 0.4, wid: 0.3, layer: 0.08, z0: 0.08, row: 2, tilt: 0.35 });
    }
    const mat = featherMaterial();
    const mi = new THREE.Mesh(featherGeometry(inner), mat);
    const mo = new THREE.Mesh(featherGeometry(outer), mat);
    W.shoulder.add(mi); W.elbow.add(mo);
    return W;
  }

  // ---------------------------------------------------------------- poses
  // Leg angles are measured from straight down, positive swings forward, in the world (the body pitch is added).
  function pose(o) {
    return Object.assign({
      pitch: 0, lift: 0, flex: 0, head: 0.05, neck: 0, roll: 0,
      fl: [-0.12, 0.05, 1.35], fr: [-0.12, 0.05, 1.35], hl: [0.5, -0.55, 0.12, 1.35], hr: [0.5, -0.55, 0.12, 1.35],
      wRaise: 0.25, wYaw: 0.75, wFold: 2.6, wTwist: 0.6, wComp: 0, wAsym: 0,
      tLift: 0.35, tCurl: 0.11, tWave: 0.08, tSway: 0.1,
    }, o);
  }
  const POSE_STAND = () => pose({});
  function POSE_GALLOP(ph) {
    const legF = (o) => {
      const p = (ph + o) * Math.PI * 2, fold = Math.max(0, Math.cos(p));
      const a1 = 0.05 + 0.5 * Math.sin(p);
      return [a1, a1 - 0.1 - 1.2 * fold, 1.2 - 1.5 * fold];
    };
    const legH = (o) => {
      const p = (ph + o) * Math.PI * 2, fold = Math.max(0, Math.cos(p));
      const a1 = 0.32 + 0.45 * Math.sin(p);
      const a2 = a1 - 1.05 - 0.5 * fold;
      return [a1, a2, a2 + 0.85 + 0.5 * fold, 1.2 - 1.4 * fold];
    };
    const P = Math.PI * 2 * ph;
    return pose({
      lift: 0.13 * Math.sin(P + 0.6), pitch: 0.07 * Math.sin(P + 2.2), flex: 0.2 * Math.sin(P + 1.0), head: 0.12 - 0.08 * Math.sin(P + 2.2),
      fl: legF(0), fr: legF(0.1), hl: legH(0.52), hr: legH(0.62),
      tLift: 0.2 + 0.1 * Math.sin(P), tCurl: 0.07, tWave: 0.16, wRaise: 0.25 + 0.05 * Math.sin(P),
    });
  }
  const POSE_REAR = () => pose({
    pitch: -0.95, lift: 0.0, flex: -0.06, head: -0.12, neck: 0.15,
    fl: [1.15, -0.05, -0.55], fr: [1.0, -0.2, -0.65],
    hl: [0.3, -0.5, 0.25, 1.1], hr: [0.05, -0.75, 0.0, 0.9],
    wRaise: 1.0, wYaw: -0.45, wFold: 0.2, wTwist: 0.0, wComp: 0.8, wAsym: 0.18,
    tLift: 0.95, tCurl: 0.12, tWave: 0.1,
  });
  function POSE_FLY(ph) {
    const P = Math.PI * 2 * ph;
    const flap = Math.sin(P);
    return pose({
      pitch: -0.08 + 0.04 * Math.sin(P + 1), lift: 0.08 * Math.sin(P + 2.2), flex: 0.06 * Math.sin(P), head: 0.05,
      fl: [1.45, 1.25, 0.9], fr: [1.3, 1.0, 0.7],
      hl: [-1.25, -1.8, -1.45, -1.3], hr: [-1.15, -1.7, -1.4, -1.25],
      wRaise: 0.35 + 0.8 * flap, wYaw: 0.28, wFold: 0.12 + 0.35 * Math.max(0, Math.cos(P)), wTwist: 0.12 * Math.cos(P),
      tLift: 0.22, tCurl: 0.05, tWave: 0.12, tSway: 0.15,
    });
  }
  function GLIDE() {
    return pose({ pitch: -0.12, head: 0.08, fl: [0.95, -1.35, -1.6], fr: [0.85, -1.45, -1.7],
      hl: [-1.25, -1.8, -1.45, -1.3], hr: [-1.15, -1.7, -1.4, -1.25],
      wRaise: 0.15, wYaw: 0.22, wFold: 0.08, wTwist: 0.05, tLift: 0.2, tCurl: 0.05, tWave: 0.1 });
  }
  function blendPose(a, b, t) {
    const o = {};
    for (const k of Object.keys(a)) {
      const va = a[k], vb = b[k];
      if (Array.isArray(va)) o[k] = va.map((x, i) => lerp(x, vb[i], t));
      else o[k] = lerp(va, vb, t);
    }
    return o;
  }

  // body control points (rump -> neck) and their radii
  const TORSO_BASE = [
    [0, 1.38, -1.46], [0, 1.42, -1.33], [0, 1.43, -1.04], [0, 1.35, -0.5], [0, 1.33, 0.05],
    [0, 1.3, 0.58], [0, 1.52, 1.0], [0, 1.7, 1.3], [0, 1.82, 1.48],
  ];
  const TORSO_RW = [0.03, 0.4, 0.55, 0.48, 0.51, 0.54, 0.44, 0.37, 0.32];
  const TORSO_RH = [0.03, 0.42, 0.58, 0.5, 0.58, 0.66, 0.52, 0.42, 0.35];
  const tmpV = new THREE.Vector3();
  const LEN_F = [0.55, 0.5, 0.15], LEN_H = [0.55, 0.5, 0.33, 0.15];
  const PAW_GEO = new THREE.SphereGeometry(1, 28, 18);

  // a round paw at the end of the limb; ang is the paw's direction, prev the last segment's
  function placePaw(L, Pt, k, ang, prev, size) {
    const end = Pt[k];
    Pt[k + 1].set(end.x, end.y - Math.cos(prev) * 0.06, end.z + Math.sin(prev) * 0.06);
    const c = end.clone().add(V(0, -Math.cos(ang) * 0.12, Math.sin(ang) * 0.12));
    L.paw.position.copy(c);
    L.paw.rotation.set(Math.PI / 2 - ang, 0, 0);
    L.paw.scale.set(0.19 * size, 0.15 * size, 0.24 * size);
  }
  function applyPose(T, p, time) {
    T.pivot.rotation.x = p.pitch;
    T.body.position.y = p.lift;
    const P = T.torsoP || (T.torsoP = TORSO_BASE.map((b) => V(b[0], b[1], b[2])));
    for (let i = 0; i < 9; i++) P[i].set(TORSO_BASE[i][0], TORSO_BASE[i][1], TORSO_BASE[i][2]);
    // spine flex: gather (rump drops and tucks) or stretch
    for (let i = 0; i < 3; i++) { const k = (3 - i) / 3; P[i].y -= p.flex * 0.28 * k; P[i].z += p.flex * 0.18 * k; }
    // neck: bend about the base so the head can stay level while the body rears
    const headLocal = p.head - p.pitch;
    const nb = (headLocal - 0.05) * 0.45 + p.neck;
    for (let i = 7; i < 9; i++) {
      tmpV.subVectors(P[i], P[6]);
      tmpV.applyAxisAngle(V(1, 0, 0), nb);
      P[i].copy(P[6]).add(tmpV);
    }
    T.torso.update(P, TORSO_RW, TORSO_RH);
    // head
    T.head.position.copy(P[8]).add(V(0, 0.1, 0.1));
    T.head.rotation.set(headLocal - nb * 0.2, 0, 0);
    // legs
    const pitch = p.pitch;
    for (const name of ['fl', 'fr', 'hl', 'hr']) {
      const L = T.legs[name], a = p[name], s = L.side;
      const Pt = L.P;
      if (!L.hind) {
        Pt[0].set(s * 0.2, 1.5, 0.64);
        Pt[1].set(s * 0.3, 1.15, 0.62);
        let y = Pt[1].y, z = Pt[1].z;
        for (let k = 0; k < 2; k++) {
          const an = a[k] + pitch;
          y -= Math.cos(an) * LEN_F[k]; z += Math.sin(an) * LEN_F[k];
          Pt[2 + k].set(s * (0.31 - k * 0.01), y, z);
        }
        placePaw(L, Pt, 3, a[2] + pitch, a[1] + pitch, 1.0);
        L.rw = [0.27, 0.29, 0.2, 0.16, 0.08];
        L.rh = [0.34, 0.36, 0.22, 0.17, 0.08];
      } else {
        const fy = -p.flex * 0.2, fz = p.flex * 0.12;
        Pt[0].set(s * 0.14, 1.6 + fy, -0.98 + fz);
        Pt[1].set(s * 0.34, 1.25 + fy, -0.9 + fz);
        let y = Pt[1].y, z = Pt[1].z;
        for (let k = 0; k < 3; k++) {
          const an = a[k] + pitch;
          y -= Math.cos(an) * LEN_H[k]; z += Math.sin(an) * LEN_H[k];
          Pt[2 + k].set(s * (0.33 - k * 0.01), y, z);
        }
        placePaw(L, Pt, 4, a[3] + pitch, a[2] + pitch, 0.95);
        L.rw = [0.32, 0.37, 0.22, 0.14, 0.13, 0.07];
        L.rh = [0.44, 0.5, 0.24, 0.15, 0.14, 0.07];
      }
      L.sweep.update(Pt, L.rw, L.rh);
    }
    // tail
    const tp = T.tailP;
    const base = V(0, 1.42 - p.flex * 0.28, -1.22 + p.flex * 0.18);
    tp[0].copy(base).add(V(0, 0.02, 0.12));
    tp[1].copy(base);
    let dirA = p.tLift - pitch * 0.5, y = base.y, z = base.z, x = 0;
    for (let i = 2; i < 14; i++) {
      const k = i - 2;
      dirA += p.tCurl + p.tWave * Math.sin(time * 4.2 - k * 0.55) * (0.3 + k / 12);
      const sw = p.tSway * Math.sin(time * 2.1 - k * 0.4) * (k / 12);
      const sl = 0.17;
      y += Math.sin(dirA) * sl; z -= Math.cos(dirA) * sl; x += sw * sl;
      tp[i].set(x, y, z);
    }
    const trw = [0.12, 0.12, 0.11, 0.105, 0.1, 0.095, 0.09, 0.088, 0.085, 0.082, 0.08, 0.078, 0.07, 0.015];
    T.tail.update(tp, trw, trw);
    // wings
    for (const w of T.wings) {
      w.root.position.set(w.side * 0.2, 1.72, 0.42);
      w.tilt.rotation.x = -p.pitch * p.wComp;
      w.shoulder.rotation.set(p.wTwist, p.wYaw + w.side * p.wAsym, p.wRaise - w.side * p.wAsym * 0.6);
      w.elbow.rotation.set(0, p.wFold, 0);
    }
  }

  // ---------------------------------------------------------------- world
  const tiger = buildTiger();
  scene.add(tiger.group);

  // sky dome: near-black with a soft grain, follows the camera
  const skyGroup = new THREE.Group(); scene.add(skyGroup);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({
    uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: GLSL_COMMON + '\nvarying vec3 vP; void main(){ vec3 d=normalize(vP); float h=d.y;' +
      'vec3 top=s2l(vec3(.075,.065,.09)), low=s2l(vec3(.13,.11,.14));' +
      'vec3 c=mix(low,top,smoothstep(-.2,.6,h)); c*=0.9+0.2*hash(floor(gl_FragCoord.xy*0.5));' +
      'gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}',
    side: THREE.BackSide, depthWrite: false,
  }));
  sky.renderOrder = -10;
  skyGroup.add(sky);

  // background stars: one draw call
  (function () {
    const r = rng(77), n = 1400;
    const pos = new Float32Array(n * 3), size = new Float32Array(n), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(a) * s * 800; pos[i * 3 + 1] = u * 800; pos[i * 3 + 2] = Math.sin(a) * s * 800;
      const big = r();
      size[i] = big > 0.985 ? 4.5 : big > 0.9 ? 2.6 : 1.4 + r() * 0.8;
      ph[i] = r() * 6.28;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    g.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { time: U_TIME, dpr: U_DPR },
      vertexShader: 'attribute float size; attribute float ph; uniform float time; uniform float dpr; varying float vA;' +
        'void main(){ vA=0.65+0.35*sin(time*1.7+ph); gl_PointSize=size*dpr; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'varying float vA; void main(){ vec2 p=gl_PointCoord-0.5; float d=length(p); float a=smoothstep(0.5,0.15,d)*vA; gl_FragColor=vec4(vec3(1.0,0.98,0.94)*a,a);}',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(g, m);
    pts.renderOrder = -9; pts.frustumCulled = false;
    skyGroup.add(pts);
  })();

  // clouds: soft airbrushed grey puffs, instanced billboards
  function cloudTexture() {
    const W = 512, H = 256, c = makeCanvas(W, H), x = c.getContext('2d'), r = rng(91);
    const blobs = [[0.24, 0.68, 0.09], [0.35, 0.58, 0.13], [0.5, 0.5, 0.16], [0.65, 0.58, 0.13], [0.76, 0.67, 0.09], [0.5, 0.66, 0.15]];
    // soft dark underside first, then lit puffs on top
    x.fillStyle = 'rgba(95,92,104,0.9)';
    x.filter = 'blur(10px)';
    x.beginPath(); x.ellipse(0.5 * W, 0.74 * H, 0.3 * W, 0.1 * H, 0, 0, Math.PI * 2); x.fill();
    x.filter = 'blur(13px)';
    for (const b of blobs) {
      const g = x.createRadialGradient(b[0] * W - b[2] * W * 0.3, b[1] * H - b[2] * W * 0.45, 0, b[0] * W, b[1] * H, b[2] * W);
      g.addColorStop(0, 'rgba(236,234,240,1)'); g.addColorStop(0.6, 'rgba(184,182,192,1)'); g.addColorStop(0.92, 'rgba(130,128,140,0.95)'); g.addColorStop(1, 'rgba(120,118,130,0)');
      x.fillStyle = g; x.beginPath(); x.arc(b[0] * W, b[1] * H, b[2] * W, 0, Math.PI * 2); x.fill();
    }
    x.filter = 'none';
    // fade to nothing well inside the edges so no billboard ever shows a hard border
    x.globalCompositeOperation = 'destination-in';
    const vg = x.createRadialGradient(W / 2, H * 0.6, 0, W / 2, H * 0.6, W * 0.5);
    vg.addColorStop(0, 'rgba(0,0,0,1)'); vg.addColorStop(0.75, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
    x.save(); x.scale(1, 2); x.fillStyle = vg; x.fillRect(0, 0, W, H); x.restore();
    x.globalCompositeOperation = 'source-over';
    // speckle
    const id = x.getImageData(0, 0, W, H), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 8) continue;
      const k = r();
      if (k < 0.025) { d[i] = d[i + 1] = d[i + 2] = 250; }
      else if (k > 0.975) { d[i] *= 0.8; d[i + 1] *= 0.8; d[i + 2] *= 0.8; }
    }
    x.putImageData(id, 0, 0);
    return canvasTex(c);
  }
  const CLOUD_TEX = cloudTexture();
  function cloudLayer(count, opts) {
    const g = new THREE.PlaneGeometry(2, 1);
    const alpha = new THREE.InstancedBufferAttribute(new Float32Array(count).fill(1), 1);
    const flip = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    g.setAttribute('aAlpha', alpha); g.setAttribute('aFlip', flip);
    const m = new THREE.ShaderMaterial({
      uniforms: { map: { value: CLOUD_TEX }, tint: { value: new THREE.Color(opts.tint || 0xffffff) } },
      vertexShader: 'attribute float aAlpha; attribute float aFlip; varying vec2 vUv; varying float vA;' +
        'void main(){ vUv=vec2(aFlip>0.5?1.0-uv.x:uv.x,uv.y); vA=aAlpha; vec4 c=modelViewMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0);' +
        'float s=length(instanceMatrix[0].xyz); c.xy+=position.xy*s; gl_Position=projectionMatrix*c; }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 tint; varying vec2 vUv; varying float vA;' +
        'void main(){ vec4 t=texture2D(map,vUv); float a=t.a*vA; if(a<0.01) discard; gl_FragColor=vec4(t.rgb*tint,a);\n#include <colorspace_fragment>\n}',
      transparent: true, depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(g, m, count);
    mesh.frustumCulled = false;
    mesh.userData.alpha = alpha; mesh.userData.flip = flip;
    scene.add(mesh);
    return mesh;
  }
  const dummy = new THREE.Object3D();
  function setInst(mesh, i, p, s, rotY) {
    dummy.position.copy(p); dummy.scale.set(s, s, s); dummy.rotation.set(0, rotY || 0, 0);
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  }

  // the rainbow road
  const ROAD_PTS = [V(0, -9, -30), V(0, -4, 0), V(0, 2.5, 30), V(0, 10, 58), V(0, 19, 84), V(0, 27, 104)];
  const roadCurve = new THREE.CatmullRomCurve3(ROAD_PTS, false, 'centripetal');
  const ROAD_LEN = roadCurve.getLength();
  const ROAD_START = 34; // arc length where the tiger waits (just above the clouds)
  const roadMat = new THREE.ShaderMaterial({
    uniforms: { time: U_TIME },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: GLSL_COMMON + '\nuniform float time; varying vec2 vUv;' +
      'void main(){ float u=vUv.x, v=vUv.y; float core=smoothstep(0.0,0.2,u)*smoothstep(1.0,0.8,u);' +
      'vec3 c=rainbow((u-0.16)/0.68); float lines=smoothstep(0.92,1.0,fract(v*60.0-time*1.5))*0.25;' +
      'c+=lines*core; float a=core*0.95*smoothstep(0.0,0.06,v)*smoothstep(1.0,0.985,v);' +
      'c*=0.92+0.16*hash(floor(gl_FragCoord.xy*0.5)); gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}',
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const curtainMat = new THREE.ShaderMaterial({
    uniforms: { time: U_TIME },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: GLSL_COMMON + '\nvarying vec2 vUv;' +
      'void main(){ float v=vUv.x, w=vUv.y; vec3 c=rainbow(1.0-w*1.1); float a=(1.0-w*w)*smoothstep(0.0,0.12,w+0.06)*0.9*smoothstep(0.0,0.08,v)*smoothstep(1.0,0.97,v);' +
      'c*=0.9+0.2*hash(floor(gl_FragCoord.xy*0.5)); gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}',
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const roadMeshes = [];
  (function buildRoad() {
    const N = 260, Wd = 8.5, Hc = 15;
    const rp = [], ru = [], ri = [], cp = [], cu = [], ci = [];
    const up = V(0, 1, 0);
    for (let i = 0; i <= N; i++) {
      const v = i / N;
      const P = roadCurve.getPointAt(v), Tn = roadCurve.getTangentAt(v);
      const side = new THREE.Vector3().crossVectors(Tn, up).normalize();
      const a = P.clone().addScaledVector(side, -Wd / 2), b = P.clone().addScaledVector(side, Wd / 2);
      rp.push(a.x, a.y - 0.02, a.z, b.x, b.y - 0.02, b.z); ru.push(0, v, 1, v);
      cp.push(P.x, P.y - 0.05, P.z, P.x, P.y - Hc, P.z); cu.push(v, 0, v, 1);
      if (i < N) {
        const k = i * 2;
        ri.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        ci.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const mk = (p, u, ix, mat) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      g.setIndex(ix);
      const m = new THREE.Mesh(g, mat); m.renderOrder = 2; scene.add(m); return m;
    };
    const cm = mk(cp, cu, ci, curtainMat); cm.renderOrder = 1;
    roadMeshes.push(cm, mk(rp, ru, ri, roadMat));
  })();
  const ROAD_END = roadCurve.getPointAt(1);
  // a broad airbrushed rainbow that glows up behind the poster moment, like the print
  const skyBow = (function () {
    const g = new THREE.RingGeometry(128, 172, 120, 1, Math.PI * 0.08, Math.PI * 0.55);
    const m = new THREE.ShaderMaterial({
      uniforms: { on: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: GLSL_COMMON + '\nuniform float on; varying vec2 vP; void main(){ float r=(length(vP)-128.0)/44.0; float ang=atan(vP.y,vP.x);' +
        'vec3 c=rainbow(r*1.08-0.04); float a=smoothstep(0.0,0.12,r)*smoothstep(1.0,0.86,r)*smoothstep(0.25,0.6,ang)*smoothstep(1.98,1.6,ang)*on*0.92;' +
        'c*=0.9+0.2*hash(floor(gl_FragCoord.xy*0.5)); gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}',
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = -5;
    scene.add(mesh);
    return mesh;
  })();
  const ROAD_END_T = roadCurve.getTangentAt(1);
  const FLY_Y = ROAD_END.y + 3.2;
  // stands far off on the +x side, facing the poster camera; its arc rises from lower left to behind the tiger
  skyBow.position.set(150, ROAD_END.y - 140, ROAD_END.z - 62);
  skyBow.rotation.set(0, -Math.PI / 2, 0);

  // a cloud sea below and banks around the road end
  const cloudsFar = cloudLayer(150, {});
  const cloudFar = [];
  (function () {
    const r = rng(101);
    for (let i = 0; i < 150; i++) {
      let p, s;
      if (i < 100) { p = V((r() - 0.5) * 180, -12 + r() * 4, -40 + r() * 260); s = 9 + r() * 12; }
      else if (i < 125) {
        // banks behind the launch point as seen from the poster camera (the far side is +x), and low in front
        const far = i < 118;
        p = far ? V(45 + r() * 40, ROAD_END.y - 22 + r() * 20, ROAD_END.z - 50 + r() * 100) : V(-(20 + r() * 20), ROAD_END.y - 22 + r() * 6, ROAD_END.z - 30 + r() * 60);
        s = far ? 9 + r() * 8 : 6 + r() * 5;
      }
      else { p = V((r() - 0.5) * 50, -8 + r() * 5, -10 + r() * 60); s = 6 + r() * 7; }
      cloudFar.push({ p: p, s: s, base: p.z });
      setInst(cloudsFar, i, p, s);
      cloudsFar.userData.flip.array[i] = r() < 0.5 ? 1 : 0;
      cloudsFar.userData.alpha.array[i] = 0.75 + r() * 0.25;
    }
    cloudsFar.instanceMatrix.needsUpdate = true;
  })();

  // ---------------------------------------------------------------- flight things
  function starGeometry() {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.45 : 1.0;
      if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 });
    g.translate(0, 0, -0.15);
    g.scale(0.62, 0.62, 0.62);
    return g;
  }
  const MAX_STARS = 90;
  const starGeo = starGeometry();
  const starMat = toonMat({ color: 0xffd447, sheen: 0.6 });
  const starsMesh = new THREE.InstancedMesh(starGeo, starMat, MAX_STARS);
  const starsHull = new THREE.InstancedMesh(hullGeometry(starGeo), outlineMat(0.06, 0.004), MAX_STARS);
  starsMesh.frustumCulled = starsHull.frustumCulled = false;
  scene.add(starsMesh); scene.add(starsHull);
  // a warm halo behind each star so it reads against the dark
  const haloGeo = new THREE.BufferGeometry();
  const haloPos = new Float32Array(MAX_STARS * 3), haloA = new Float32Array(MAX_STARS);
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
  haloGeo.setAttribute('a', new THREE.BufferAttribute(haloA, 1));
  const halos = new THREE.Points(haloGeo, new THREE.ShaderMaterial({
    uniforms: { pix: U_PIX },
    vertexShader: 'attribute float a; uniform float pix; varying float vA; void main(){ vA=a; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=min(220.0,5.5*pix/-mv.z); gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-0.5); float a=pow(smoothstep(0.5,0.0,d),2.0)*0.75*vA; gl_FragColor=vec4(vec3(1.0,0.8,0.35)*a,a);}',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  halos.frustumCulled = false; scene.add(halos);

  // star rings and boost hoops
  const ringGeo = new THREE.TorusGeometry(2.3, 0.22, 12, 40);
  const ringMat = toonMat({ color: 0xffcf4a, sheen: 1.0 });
  const hoopTex = (function () {
    const c = makeCanvas(16, 256), x = c.getContext('2d');
    const cols = ['#3d7be0', '#45b04f', '#f2d23b', '#f39a2e', '#e6383e'];
    for (let i = 0; i < 256; i++) { x.fillStyle = cols[Math.floor(((i / 256) * 10) % 5)]; x.fillRect(0, i, 16, 1); }
    return canvasTex(c);
  })();
  const hoopGeo = new THREE.TorusGeometry(3.0, 0.42, 16, 48);
  // swap torus uv so the rainbow runs around the tube
  (function () {
    const uv = hoopGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const a = uv.getX(i), b = uv.getY(i); uv.setXY(i, b, a * 4); }
    hoopTex.wrapT = THREE.RepeatWrapping;
  })();
  const hoopMat = toonMat({ map: hoopTex });
  const rings = [], hoops = [];
  for (let i = 0; i < 6; i++) {
    const m = part(scene, ringGeo, ringMat, { maxW: 0.08, thick: 0.004 });
    // little stars around each ring
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2;
      const s = part(m, starGeo, starMat, { pos: V(Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0), scale: V(0.5, 0.5, 0.5), maxW: 0.05, hull: true });
      s.rotation.z = a;
    }
    m.visible = false; rings.push({ mesh: m });
  }
  for (let i = 0; i < 2; i++) {
    const m = part(scene, hoopGeo, hoopMat, { maxW: 0.1, thick: 0.0045 });
    m.visible = false; hoops.push({ mesh: m });
  }
  const pops = cloudLayer(14, { tint: 0xffffff });

  // glitter: one pooled particle system
  const GL_N = 700;
  const glPos = new Float32Array(GL_N * 3), glCol = new Float32Array(GL_N * 3), glSize = new Float32Array(GL_N), glLife = new Float32Array(GL_N);
  const glVel = new Float32Array(GL_N * 3), glMax = new Float32Array(GL_N);
  const glGeo = new THREE.BufferGeometry();
  glGeo.setAttribute('position', new THREE.BufferAttribute(glPos, 3).setUsage(THREE.DynamicDrawUsage));
  glGeo.setAttribute('color', new THREE.BufferAttribute(glCol, 3));
  glGeo.setAttribute('size', new THREE.BufferAttribute(glSize, 1));
  glGeo.setAttribute('life', new THREE.BufferAttribute(glLife, 1).setUsage(THREE.DynamicDrawUsage));
  const glitter = new THREE.Points(glGeo, new THREE.ShaderMaterial({
    uniforms: { pix: U_PIX },
    vertexShader: 'attribute vec3 color; attribute float size; attribute float life; uniform float pix; varying vec3 vC; varying float vL;' +
      'void main(){ vC=color; vL=life; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=life>0.0?min(90.0,size*pix/-mv.z):0.0; gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec3 vC; varying float vL; void main(){ if(vL<=0.0) discard; vec2 p=gl_PointCoord-0.5; float d=length(p);' +
      'float core=smoothstep(0.22,0.0,d); float cross=max(0.0,1.0-abs(p.x)*9.0)*max(0.0,1.0-abs(p.y)*2.0)+max(0.0,1.0-abs(p.y)*9.0)*max(0.0,1.0-abs(p.x)*2.0);' +
      'float a=clamp(core+cross*0.7,0.0,1.0)*clamp(vL*2.0,0.0,1.0); gl_FragColor=vec4(vC*a,a);}',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  glitter.frustumCulled = false; scene.add(glitter);
  let glNext = 0;
  const GLITTER_COLS = [[1, 0.85, 0.35], [1, 1, 1], [0.45, 0.7, 1], [0.5, 1, 0.55], [1, 0.55, 0.3], [1, 0.4, 0.45]];
  const gr = rng(123);
  function burst(p, n, speed, life, size, rainbow) {
    for (let i = 0; i < n; i++) {
      const k = glNext; glNext = (glNext + 1) % GL_N;
      glPos[k * 3] = p.x; glPos[k * 3 + 1] = p.y; glPos[k * 3 + 2] = p.z;
      const u = gr() * 2 - 1, a = gr() * Math.PI * 2, s = Math.sqrt(1 - u * u), sp = speed * (0.4 + 0.6 * gr());
      glVel[k * 3] = Math.cos(a) * s * sp; glVel[k * 3 + 1] = u * sp; glVel[k * 3 + 2] = Math.sin(a) * s * sp;
      const c = rainbow ? GLITTER_COLS[Math.floor(gr() * GLITTER_COLS.length)] : (gr() < 0.5 ? GLITTER_COLS[0] : GLITTER_COLS[1]);
      glCol[k * 3] = c[0]; glCol[k * 3 + 1] = c[1]; glCol[k * 3 + 2] = c[2];
      glSize[k] = size * (0.6 + 0.8 * gr()); glLife[k] = life * (0.6 + 0.4 * gr()); glMax[k] = glLife[k];
    }
    glGeo.attributes.color.needsUpdate = true; glGeo.attributes.size.needsUpdate = true;
  }
  function updateGlitter(dt) {
    for (let k = 0; k < GL_N; k++) {
      if (glLife[k] <= 0) continue;
      glLife[k] -= dt;
      glVel[k * 3 + 1] -= 2.0 * dt;
      const drag = Math.exp(-1.6 * dt);
      glVel[k * 3] *= drag; glVel[k * 3 + 1] *= drag; glVel[k * 3 + 2] *= drag;
      glPos[k * 3] += glVel[k * 3] * dt; glPos[k * 3 + 1] += glVel[k * 3 + 1] * dt; glPos[k * 3 + 2] += glVel[k * 3 + 2] * dt;
    }
    glGeo.attributes.position.needsUpdate = true; glGeo.attributes.life.needsUpdate = true;
  }

  // rainbow ribbon trail
  const TR_N = 64;
  const trPos = new Float32Array(TR_N * 2 * 3), trUv = new Float32Array(TR_N * 2 * 2), trIdx = [];
  for (let i = 0; i < TR_N; i++) {
    trUv[i * 4] = 0; trUv[i * 4 + 1] = i / (TR_N - 1); trUv[i * 4 + 2] = 1; trUv[i * 4 + 3] = i / (TR_N - 1);
    if (i < TR_N - 1) { const k = i * 2; trIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const trGeo = new THREE.BufferGeometry();
  trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3).setUsage(THREE.DynamicDrawUsage));
  trGeo.setAttribute('uv', new THREE.BufferAttribute(trUv, 2));
  trGeo.setIndex(trIdx);
  const trail = new THREE.Mesh(trGeo, new THREE.ShaderMaterial({
    uniforms: { on: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: GLSL_COMMON + '\nuniform float on; varying vec2 vUv; void main(){ float e=smoothstep(0.0,0.15,vUv.x)*smoothstep(1.0,0.85,vUv.x);' +
      'float a=e*pow(1.0-vUv.y,1.3)*on*0.9; vec3 c=rainbow(vUv.x); gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}',
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  trail.frustumCulled = false; scene.add(trail);
  const trailPts = [];
  for (let i = 0; i < TR_N; i++) trailPts.push({ c: V(0, 0, 0), s: V(1, 0, 0) });
  const TR_STEP = 0.16;   // world units between trail points: about 10 units of ribbon behind the tiger
  function resetTrail(p) { for (const t of trailPts) { t.c.copy(p); t.s.set(1, 0, 0); } }
  function pushTrail(c, s) {
    const head = trailPts[0];
    let d = head.c.distanceTo(c);
    if (d > 6) { resetTrail(c); d = 0; }
    let guard = 0;
    while (d >= TR_STEP && guard++ < 40) {
      const last = trailPts.pop();
      last.c.copy(head.c).lerp(c, TR_STEP / d); last.s.copy(s);
      trailPts.unshift(last);
      d = trailPts[0].c.distanceTo(c);
    }
    trailPts[0].c.copy(c); trailPts[0].s.copy(s);
    for (let i = 0; i < TR_N; i++) {
      const t = trailPts[i], w = 0.7 * (1 - i / TR_N * 0.4);
      trPos[i * 6] = t.c.x - t.s.x * w; trPos[i * 6 + 1] = t.c.y - t.s.y * w; trPos[i * 6 + 2] = t.c.z - t.s.z * w;
      trPos[i * 6 + 3] = t.c.x + t.s.x * w; trPos[i * 6 + 4] = t.c.y + t.s.y * w; trPos[i * 6 + 5] = t.c.z + t.s.z * w;
    }
    trGeo.attributes.position.needsUpdate = true;
  }

  // moon, nest and egg for the landing
  const landGroup = new THREE.Group(); landGroup.visible = false; scene.add(landGroup);
  (function () {
    const c = makeCanvas(512, 256), x = c.getContext('2d'), r = rng(131);
    x.fillStyle = '#efe4bf'; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 40; i++) {
      const cx = r() * 512, cy = 50 + r() * 156, rr = 6 + r() * 22;
      x.fillStyle = '#d8c99a'; x.beginPath(); x.ellipse(cx, cy, rr, rr * 0.8, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#b9a675'; x.lineWidth = 3; x.stroke();
    }
    grain(x, 512, 256, 0.05, 133);
    x.fillStyle = '#efe4bf'; x.fillRect(0, 0, 512, 34); x.fillRect(0, 222, 512, 34);
    part(landGroup, new THREE.SphereGeometry(20, 64, 40), toonMat({ map: canvasTex(c) }), { pos: V(0, -20, 0), maxW: 0.2, thick: 0.004 });
  })();
  const nestTex = (function () {
    const c = makeCanvas(256, 128), x = c.getContext('2d'), r = rng(141);
    x.fillStyle = '#8a5a32'; x.fillRect(0, 0, 256, 128);
    x.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      x.strokeStyle = r() < 0.5 ? '#5e3a1e' : '#b47d47'; x.lineWidth = 2 + r() * 3;
      const px = r() * 256, py = r() * 128, a = (r() - 0.5) * 0.9;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 40, py + Math.sin(a) * 40); x.stroke();
    }
    return canvasTex(c, true);
  })();
  const NEST_POS = V(1.6, 0, 0.9);
  part(landGroup, new THREE.TorusGeometry(1.15, 0.38, 14, 36), toonMat({ map: nestTex }), { pos: NEST_POS.clone().add(V(0, 0.25, 0)), rot: [Math.PI / 2, 0, 0], maxW: 0.06 });
  part(landGroup, new THREE.CylinderGeometry(1.1, 0.8, 0.3, 28), toonMat({ map: nestTex }), { pos: NEST_POS.clone().add(V(0, 0.08, 0)), maxW: 0.05 });
  const egg = new THREE.Group(); egg.position.copy(NEST_POS).add(V(0, 0.2, 0)); landGroup.add(egg);
  const eggTex = (function () {
    const c = makeCanvas(256, 256), x = c.getContext('2d'), r = rng(151);
    x.fillStyle = '#fbf3dc'; x.fillRect(0, 0, 256, 256);
    const cols = ['#3d7be0', '#45b04f', '#f2d23b', '#f39a2e', '#e6383e'];
    for (let i = 0; i < 26; i++) {
      x.fillStyle = cols[i % 5]; x.beginPath(); x.arc(r() * 256, r() * 256, 7 + r() * 9, 0, Math.PI * 2); x.fill();
    }
    grain(x, 256, 256, 0.06, 153);
    return canvasTex(c, true);
  })();
  const eggMat = toonMat({ map: eggTex });
  function eggPart(h0, h1) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = lerp(h0, h1, i / 24), y = t * 1.15;
      const r = 0.48 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))) * (1 - 0.18 * t);
      pts.push(new THREE.Vector2(Math.max(r, 0.001), y));
    }
    return new THREE.LatheGeometry(pts, 28);
  }
  const eggBottom = part(egg, eggPart(0, 0.62), eggMat, { maxW: 0.04, hull: true });
  const eggTopPivot = new THREE.Group(); eggTopPivot.position.y = 0.62 * 1.15; egg.add(eggTopPivot);
  const eggTopGeo = eggPart(0.62, 1.0); eggTopGeo.translate(0, -0.62 * 1.15, 0);
  const eggTop = part(eggTopPivot, eggTopGeo, eggMat, { maxW: 0.04, hull: true });
  void eggBottom; void eggTop;
  const hatchling = part(landGroup, starGeo, toonMat({ color: 0xfff1a8, sheen: 1.0 }), { maxW: 0.04, hull: true, scale: V(0.75, 0.75, 0.75) });
  hatchling.material.uniforms.glow.value = 0.25;
  hatchling.visible = false;

  // ---------------------------------------------------------------- sound (Web Audio only)
  let ac = null, master = null, noiseBuf = null;
  function audioInit() {
    if (ac) { if (ac.state === 'suspended') void ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
    const len = ac.sampleRate, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noiseBuf = b;
    if (ac.state === 'suspended') void ac.resume();
  }
  function tone(f, t, dur, type, vol, f2) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, type, f0, f1, q, vol, attack) {
    if (!ac) return;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q || 1;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const SFX = {
    tap(v) { if (!ac) return; const t = ac.currentTime; noise(t, 0.07, 'lowpass', 900, 300, 1, 0.22 * v); tone(95, t, 0.09, 'sine', 0.25 * v, 60); },
    whoosh() { if (!ac) return; const t = ac.currentTime; noise(t, 1.4, 'bandpass', 300, 3200, 1.2, 0.45, 0.4); tone(220, t, 1.2, 'triangle', 0.08, 880); },
    flap() { if (!ac) return; const t = ac.currentTime; noise(t, 0.28, 'lowpass', 700, 200, 0.7, 0.18, 0.06); },
    chime(i) {
      if (!ac) return;
      const t = ac.currentTime, n = SCALE[i % SCALE.length], f = 523.25 * Math.pow(2, n / 12);
      tone(f, t, 0.6, 'sine', 0.22); tone(f * 2, t, 0.35, 'sine', 0.06); tone(f * 2.76, t, 0.2, 'sine', 0.03);
    },
    ring() { if (!ac) return; const t = ac.currentTime; [0, 4, 7, 12].forEach((n, i) => tone(659.25 * Math.pow(2, n / 12), t + i * 0.06, 0.5, 'triangle', 0.12)); },
    puff() { if (!ac) return; const t = ac.currentTime; noise(t, 0.4, 'lowpass', 1200, 300, 0.5, 0.25, 0.02); for (let i = 0; i < 4; i++) tone(1800 + Math.random() * 1600, t + 0.05 + i * 0.05, 0.15, 'sine', 0.04); },
    boost() { if (!ac) return; const t = ac.currentTime; noise(t, 1.2, 'bandpass', 400, 2400, 1.5, 0.35, 0.2); [0, 4, 7, 11, 14].forEach((n, i) => tone(392 * Math.pow(2, n / 12), t + i * 0.08, 0.45, 'triangle', 0.1)); },
    land() { if (!ac) return; const t = ac.currentTime; noise(t, 0.3, 'lowpass', 500, 150, 0.7, 0.25); [0, 4, 7, 12, 16].forEach((n, i) => tone(392 * Math.pow(2, n / 12), t + 0.1 + i * 0.1, 0.9, 'sine', 0.13)); },
    crack() { if (!ac) return; const t = ac.currentTime; noise(t, 0.05, 'highpass', 2500, 3000, 1, 0.3); },
    hatch() { if (!ac) return; const t = ac.currentTime; noise(t, 0.08, 'highpass', 2000, 2500, 1, 0.3); [0, 7, 12, 16, 19, 24].forEach((n, i) => tone(523.25 * Math.pow(2, n / 12), t + 0.08 + i * 0.07, 0.8, 'sine', 0.12)); },
  };

  // ---------------------------------------------------------------- state
  const S = {
    phase: 'start', t: 0, run: { s: ROAD_START, v: 0, gph: 0, lastFeet: 0 }, stars: 0, chime: 0,
    fly: null, land: null, pointer: null, lastPointer: -10, hold: null, turn: null, wall: 0,
  };
  const tPos = new THREE.Vector3(), tFwd = new THREE.Vector3(0, 0, 1);
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  const eTmp = new THREE.Euler(0, 0, 0, 'YXZ');

  // place the tiger with its body centre at c, facing dir, with extra roll
  function placeTiger(c, dir, roll, pitchExtra) {
    const yaw = Math.atan2(dir.x, dir.z);
    const pitch = -Math.asin(clamp(dir.y, -1, 1)) + (pitchExtra || 0);
    eTmp.set(pitch, yaw, roll || 0, 'YXZ');
    tiger.group.position.copy(c);
    tiger.group.quaternion.setFromEuler(eTmp);
  }
  function roadFrame(s, out, dir) {
    const u = clamp(s / ROAD_LEN, 0, 1);
    out.copy(roadCurve.getPointAt(u)); dir.copy(roadCurve.getTangentAt(u));
  }

  // ------------------------------------------------ flight layout (generated afresh each flight)
  const FLY_SPEED = 13, FLY_TIME = 30;
  const things = { stars: [], rings: [], hoops: [], pops: [] };
  function layoutFlight(z0) {
    const r = rng(2024);
    things.stars = []; things.rings = []; things.hoops = []; things.pops = [];
    const zEnd = z0 + FLY_SPEED * FLY_TIME - 20;
    let z = z0 + 26;
    let pat = 0;
    const hoopZ = [z0 + FLY_SPEED * 9, z0 + FLY_SPEED * 20];
    while (z < zEnd && things.stars.length < MAX_STARS - 6) {
      const near = hoopZ.some((hz) => Math.abs(hz - z) < 14);
      if (!near) {
        const kind = pat % 4;
        const cx = (r() - 0.5) * 11, cy = FLY_Y + (r() - 0.4) * 6;
        if (kind === 0 || kind === 2) {        // a curving trail of stars
          const dx = (r() - 0.5) * 8, dy = (r() - 0.5) * 4;
          for (let i = 0; i < 5; i++) {
            const t = i / 4;
            things.stars.push({ p: V(cx + dx * t, cy + dy * Math.sin(t * Math.PI), z + i * 3.2), got: false, spin: r() * 6 });
          }
          z += 22;
        } else if (kind === 1) {                // a star ring with a star in the middle
          if (things.rings.length < rings.length) things.rings.push({ p: V(cx * 0.7, cy, z + 6), done: false, flash: 0 });
          things.stars.push({ p: V(cx * 0.7, cy, z + 6), got: false, spin: 0 });
          z += 20;
        } else {                                // a cloud to burst, with stars behind it
          if (things.pops.length < 14) things.pops.push({ p: V(cx, cy, z + 4), done: false, t: 0, s: 3.2 });
          for (let i = 0; i < 3; i++) things.stars.push({ p: V(cx + (i - 1) * 1.6, cy + 0.5, z + 9), got: false, spin: i });
          z += 20;
        }
        pat++;
      } else {
        z += 6;
      }
    }
    for (const hz of hoopZ) things.hoops.push({ p: V(0, FLY_Y + 0.5, hz), done: false, flash: 0 });
  }
  function syncThings(time) {
    for (let i = 0; i < MAX_STARS; i++) {
      const s = things.stars[i];
      if (s && (!s.got || s.fade > 0) && S.phase === 'fly') {
        const sc = s.got ? Math.max(0, s.fade) * 2.0 : 1.35 + 0.1 * Math.sin(time * 4 + i);
        dummy.position.copy(s.p); dummy.rotation.set(0, time * 2 + s.spin, 0); dummy.scale.set(sc, sc, sc);
        haloPos[i * 3] = s.p.x; haloPos[i * 3 + 1] = s.p.y; haloPos[i * 3 + 2] = s.p.z; haloA[i] = s.got ? 0 : 1;
      } else {
        dummy.position.set(0, -999, 0); dummy.scale.set(0, 0, 0); haloA[i] = 0;
      }
      dummy.updateMatrix(); starsMesh.setMatrixAt(i, dummy.matrix); starsHull.setMatrixAt(i, dummy.matrix);
    }
    starsMesh.instanceMatrix.needsUpdate = true; starsHull.instanceMatrix.needsUpdate = true;
    haloGeo.attributes.position.needsUpdate = true; haloGeo.attributes.a.needsUpdate = true;
    rings.forEach((rm, i) => {
      const d = things.rings[i];
      rm.mesh.visible = !!d && S.phase === 'fly';
      if (d) {
        rm.mesh.position.copy(d.p); rm.mesh.rotation.z = time * 0.8;
        const sc = 1 + d.flash * 0.35; rm.mesh.scale.set(sc, sc, sc);
        rm.mesh.material.uniforms.glow.value = Math.max(0, d.flash) * 0.5;
      }
    });
    hoops.forEach((hm, i) => {
      const d = things.hoops[i];
      hm.mesh.visible = !!d && S.phase === 'fly';
      if (d) { hm.mesh.position.copy(d.p); hm.mesh.rotation.z = -time * 0.6; const sc = 1 + d.flash * 0.3; hm.mesh.scale.set(sc, sc, sc); }
    });
    for (let i = 0; i < 14; i++) {
      const d = things.pops[i];
      if (d && S.phase === 'fly') {
        const s = d.done ? d.s * (1 + d.t * 2) : d.s;
        setInst(pops, i, d.p, s);
        pops.userData.alpha.array[i] = d.done ? Math.max(0, 1 - d.t * 3) : 1;
      } else { setInst(pops, i, V(0, -999, 0), 0); pops.userData.alpha.array[i] = 0; }
    }
    pops.instanceMatrix.needsUpdate = true; pops.userData.alpha.needsUpdate = true;
  }

  // ------------------------------------------------ phases
  function show(elm, on) { elm.classList.toggle('hidden', !on); }
  function setPhase(p) {
    S.phase = p; S.t = 0;
    for (const m of roadMeshes) m.visible = p !== 'land' && p !== 'end';
    show(hud, p === 'fly');
    hint.classList.toggle('on', p === 'fly' && S.lastPointer < 0);
  }
  function resetAll() {
    S.run = { s: ROAD_START, v: 8, gph: 0, lastFeet: 0 };
    S.stars = 0; S.chime = 0; S.fly = null; S.land = null; S.lastPointer = -10; S.pointer = null;
    countEl.textContent = '★ 0';
    fill.style.transform = 'scaleX(1)';
    things.stars = []; things.rings = []; things.hoops = []; things.pops = [];
    landGroup.visible = false; hatchling.visible = false;
    eggTopPivot.position.set(0, 0.62 * 1.15, 0); eggTopPivot.rotation.set(0, 0, 0); egg.rotation.set(0, 0, 0); eggTop.visible = true;
    trail.material.uniforms.on.value = 0;
    show(endCard, false);
  }
  function startFlight(fromLaunch) {
    const z0 = tPos.z;
    if (!fromLaunch) { tPos.set(0, FLY_Y, ROAD_END.z + 40); }
    S.fly = { pos: tPos.clone(), vel: V(0, 0, 0), ph: 0, t: 0, loop: null, target: null, auto: V(0, FLY_Y, 0), roll: 0 };
    layoutFlight(fromLaunch ? z0 : tPos.z);
    resetTrail(tPos);
    setPhase('fly');
  }
  function startLanding() {
    const f = S.fly;
    const p0 = f ? f.pos.clone() : V(0, FLY_Y, ROAD_END.z + 300);
    const top = V(0, p0.y - 8, p0.z + 62);
    landGroup.position.copy(top);
    landGroup.visible = true;
    const end = top.clone().add(V(-0.4, 1.3 + 0.02, -0.4));
    S.land = { p0: p0, p1: p0.clone().add(V(0, 1.5, 26)), p2: end.clone().add(V(0, 6, -12)), p3: end, top: top, ph: f ? f.ph : 0, hatched: false, cracked: 0, landed: false, t: 0, camFrom: camPos.clone(), lookFrom: camLook.clone() };
    trail.material.uniforms.on.value = 0;
    setPhase('land');
  }

  // ------------------------------------------------ input
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
  function pointerXY(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, h: r.height };
  }
  canvas.addEventListener('pointerdown', (e) => {
    audioInit();
    if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { void err; } }
    S.pointer = pointerXY(e); S.pointerId = e.pointerId;
    S.lastPointer = S.wall;
    hint.classList.remove('on');
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (S.pointer && e.pointerId === S.pointerId) { S.pointer = pointerXY(e); S.lastPointer = S.wall; }
  });
  const endPointer = (e) => { if (e.pointerId === S.pointerId) { S.pointer = null; S.lastPointer = S.wall; } };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  goBtn.addEventListener('click', () => {
    audioInit();
    show(startCard, false);
    resetAll();
    setPhase('run');
  });
  // grown-ups: hold the dot for 2 seconds to restart
  let holdTimer = null;
  dot.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dot.classList.add('holding');
    holdTimer = setTimeout(() => { dot.classList.remove('holding'); restart(); }, 2000);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) {
    dot.addEventListener(ev, () => { clearTimeout(holdTimer); dot.classList.remove('holding'); });
  }
  function restart() {
    resetAll();
    show(startCard, true);
    setPhase('start');
  }

  // ------------------------------------------------ per-phase updates
  const up = V(0, 1, 0), side = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function chaseCam(c, dir, back, height, ahead, k, dt) {
    const flat = tmp.set(dir.x, 0, dir.z).normalize();
    const want = tmp2.copy(c).addScaledVector(flat, -back).add(V(0, height, 0));
    const look = V(c.x, c.y + 0.7, c.z).addScaledVector(dir, ahead);
    const a = k ? 1 - Math.exp(-k * dt) : 1;
    camPos.lerp(want, a); camLook.lerp(look, a);
  }

  function updateStart(dt, time) {
    roadFrame(ROAD_START, tPos, tFwd);
    const c = tPos.clone().add(V(0, 1.3, 0));
    placeTiger(c, tFwd, 0, 0);
    const p = POSE_STAND(); p.lift = 0.02 * Math.sin(time * 2); p.head = 0.05 + 0.04 * Math.sin(time * 0.7);
    applyPose(tiger, p, time);
    const a = 0.75 + 0.25 * Math.sin(time * 0.25);
    camPos.set(c.x + Math.sin(a) * 7.5, c.y + 1.2, c.z + Math.cos(a) * 7.5);
    camLook.copy(c).add(V(0, 0.4, 0));
  }

  function updateRun(dt, time) {
    const R = S.run;
    R.v = Math.min(21, 8 + S.t * 1.5);
    R.s += R.v * dt;
    roadFrame(R.s, tPos, tFwd);
    const freq = 1.1 + R.v * 0.075;
    const before = R.gph;
    R.gph = (R.gph + freq * dt) % 1;
    // gallop taps at the four footfalls
    for (const o of [0.02, 0.12, 0.52, 0.62]) {
      const a = (before - o + 1) % 1, b = (R.gph - o + 1) % 1;
      if (b < a) SFX.tap(o > 0.5 ? 1 : 0.7);
    }
    const g = POSE_GALLOP(R.gph);
    const startBlend = smooth(S.t / 0.4);
    const p = blendPose(POSE_STAND(), g, startBlend);
    const c = tPos.clone().add(V(0, 1.3, 0));
    placeTiger(c, tFwd, 0, 0);
    applyPose(tiger, p, time);
    if (S.t < 0.05) { camPos.copy(c).add(V(0, 3, -9)); camLook.copy(c); }
    chaseCam(c, tFwd, 8 + R.v * 0.05, 2.6, 5, 4, dt);
    if (R.s >= ROAD_LEN) {
      S.launch = { speed: R.v, ph: R.gph, whoosh: false, flaps: 0 };
      setPhase('launch');
    }
  }

  // launch is a pure function of the launch clock L, so #poster can freeze it
  const L_SLOW0 = 0.24, L_SLOW1 = 1.6, L_END = 2.9;
  function simTime(L) {
    if (L < L_SLOW0) return L;
    if (L < L_SLOW1) return L_SLOW0 + (L - L_SLOW0) * 0.1;
    const a = L_SLOW0 + (L_SLOW1 - L_SLOW0) * 0.1;
    const d = Math.min(L - L_SLOW1, 0.5);
    const b = a + 0.1 * d + 0.9 * d * d / (2 * 0.5);
    return b + Math.max(0, L - L_SLOW1 - 0.5);
  }
  function updateLaunch(L, time, dt) {
    const tau = simTime(L);
    const sp = S.launch ? S.launch.speed : 20;
    const flat = V(ROAD_END_T.x, 0, ROAD_END_T.z).normalize();
    void sp;
    const fwd = FLY_SPEED * tau;
    const h = 3.2 * (1 - Math.exp(-3.5 * tau));
    tPos.copy(ROAD_END).addScaledVector(flat, fwd).add(V(0, h, 0));
    const c = tPos.clone().add(V(0, 1.3 * (1 - smooth(L / 0.4)), 0));
    // pose: gallop -> rearing leap (held through the slow motion) -> flight
    const flyPh = Math.max(0, L - 1.45) * 2.4;
    let p;
    if (L < 0.24) p = blendPose(POSE_GALLOP(S.launch ? S.launch.ph : 0), POSE_REAR(), ease(L / 0.24));
    else if (L < 1.5) p = POSE_REAR();
    else p = blendPose(POSE_REAR(), POSE_FLY(flyPh), ease((L - 1.5) / 0.7));
    p.head += 0.03 * Math.sin(time * 2);
    const rearAmt = L < 1.5 ? smooth(L / 0.32) : 1 - ease((L - 1.5) / 0.7);
    // the rear pose pitches about the hind feet; in the air keep the body centre on the path
    placeTiger(c, flat, 0, 0);
    applyPose(tiger, p, time);
    void rearAmt;
    // camera: swing round to the side for the poster moment, then back behind
    const swing = REDUCED ? 0 : (L < 0.15 ? 0 : L < 0.9 ? ease((L - 0.15) / 0.75) : L < 1.75 ? 1 : 1 - ease((L - 1.75) / 0.95));
    const ang = Math.PI * 0.43 * swing;
    const dist = lerp(8.6, 9.2, swing), hgt = lerp(2.7, 0.4, swing);
    const back = flat.clone().multiplyScalar(-1);
    const offs = back.applyAxisAngle(up, ang).multiplyScalar(dist);
    const focus = c.clone().add(V(0, lerp(0.8, 0.3, swing), 0)).addScaledVector(flat, lerp(5, -2.0, swing));
    camPos.copy(c).add(offs).add(V(0, hgt, 0)).addScaledVector(flat, -swing * 1.6);
    skyBow.material.uniforms.on.value = REDUCED ? smooth((L - 0.2) / 0.6) * (1 - smooth((L - 1.9) / 0.8)) : swing;
    camLook.copy(focus);
    if (S.launch && !S.launch.whoosh && L > 0.05) { S.launch.whoosh = true; SFX.whoosh(); }
    if (S.launch && L > 1.6 && S.launch.flaps < 3) {
      const k = Math.floor((L - 1.6) / 0.42);
      if (k >= S.launch.flaps) { S.launch.flaps = k + 1; SFX.flap(); }
    }
    if (L > 0.2 && L < 0.26 && dt > 0) burst(tPos.clone(), 40, 6, 1.2, 0.5, true);
  }

  function updateFly(dt, time) {
    const F = S.fly;
    F.t += dt;
    if (F.t > 5) hint.classList.remove('on');
    const power = clamp(1 - F.t / FLY_TIME, 0, 1);
    fill.style.transform = 'scaleX(' + power.toFixed(3) + ')';
    // where to go: the finger, or (left alone) the next thing to catch
    let target;
    if (S.pointer) {
      ndc.set(S.pointer.x * 2 - 1, -((S.pointer.y - 70 / S.pointer.h) * 2 - 1));
      ray.setFromCamera(ndc, camera);
      const d = ray.ray.direction, o = ray.ray.origin;
      const tt = (F.pos.z - o.z) / (d.z || 1e-4);
      target = o.clone().addScaledVector(d, Math.max(1, tt));
    } else if (S.wall - S.lastPointer > 1.5) {
      let best = null, bd = 1e9;
      for (const s of things.stars) if (!s.got && s.p.z > F.pos.z + 4 && s.p.z - F.pos.z < bd) { bd = s.p.z - F.pos.z; best = s.p; }
      for (const h of things.hoops) if (!h.done && h.p.z > F.pos.z + 4 && h.p.z - F.pos.z < bd) { bd = h.p.z - F.pos.z; best = h.p; }
      target = best ? best.clone() : V(Math.sin(time * 0.5) * 3, FLY_Y + Math.sin(time * 0.7), 0);
    } else target = F.pos.clone();
    target.x = clamp(target.x, -9, 9); target.y = clamp(target.y, FLY_Y - 4.5, FLY_Y + 5.5);
    const want = V((target.x - F.pos.x) * 2.6, (target.y - F.pos.y) * 2.6, 0);
    if (want.length() > 11) want.setLength(11);
    F.vel.x = lerp(F.vel.x, want.x, 1 - Math.exp(-6 * dt));
    F.vel.y = lerp(F.vel.y, want.y, 1 - Math.exp(-6 * dt));
    F.pos.x += F.vel.x * dt; F.pos.y += F.vel.y * dt; F.pos.z += FLY_SPEED * dt;
    F.ph = (F.ph + dt * 1.6) % 1;
    const prevFlap = Math.sin(Math.PI * 2 * (F.ph - dt * 1.6));
    if (prevFlap > 0 && Math.sin(Math.PI * 2 * F.ph) <= 0) SFX.flap();
    // loop-the-loop after a boost hoop
    let pitchExtra = 0, lo = V(0, 0, 0);
    if (F.loop) {
      const u = (time - F.loop) / 1.8;
      if (u >= 1) F.loop = null;
      else {
        const th = ease(u) * Math.PI * 2, R = 3.4;
        lo.set(0, R * (1 - Math.cos(th)), R * Math.sin(th) - R * th * 0.15);
        pitchExtra = -th;
      }
    }
    tPos.copy(F.pos).add(lo);
    F.roll = lerp(F.roll, clamp(-F.vel.x * 0.07, -0.7, 0.7), 1 - Math.exp(-5 * dt));
    const dir = V(F.vel.x * 0.04, clamp(F.vel.y * 0.035, -0.4, 0.4), 1).normalize();
    placeTiger(tPos, dir, F.roll, pitchExtra);
    applyPose(tiger, POSE_FLY(F.ph), time);
    // trail from the rump
    tiger.group.updateMatrixWorld();
    const rump = V(0, 0.15, -1.25).applyMatrix4(tiger.group.matrixWorld);
    side.set(1, 0, 0).applyQuaternion(tiger.group.quaternion);
    pushTrail(rump, side);
    trail.material.uniforms.on.value = Math.min(1, F.t * 2);
    // catches
    const ctr = tPos;
    things.stars.forEach((s) => {
      if (s.got) { if (s.fade > 0) s.fade -= dt * 4; return; }
      const d = s.p.distanceTo(ctr);
      if (d < 3.4 && d > 1.6) s.p.lerp(ctr, 1 - Math.exp(-4 * dt));   // a little magnet
      if (d < 1.9) {
        s.got = true; s.fade = 1;
        S.stars++; countEl.textContent = '★ ' + S.stars;
        SFX.chime(S.chime++);
        burst(s.p, 22, 4, 0.9, 0.35, false);
      }
    });
    for (const rr of things.rings) {
      rr.flash = Math.max(0, rr.flash - dt * 1.5);
      if (!rr.done && F.pos.z >= rr.p.z && F.pos.z - FLY_SPEED * dt < rr.p.z) {
        if (Math.hypot(F.pos.x - rr.p.x, F.pos.y - rr.p.y) < 2.9) { rr.done = true; rr.flash = 1; SFX.ring(); burst(rr.p, 60, 7, 1.1, 0.4, true); }
      }
    }
    for (const h of things.hoops) {
      h.flash = Math.max(0, h.flash - dt * 1.5);
      if (!h.done && F.pos.z >= h.p.z && F.pos.z - FLY_SPEED * dt < h.p.z) {
        if (Math.hypot(F.pos.x - h.p.x, F.pos.y - h.p.y) < 3.6) {
          h.done = true; h.flash = 1; SFX.boost(); burst(h.p, 90, 9, 1.3, 0.45, true);
          if (!REDUCED) F.loop = time;
        }
      }
    }
    for (const c of things.pops) {
      if (c.done) { c.t += dt; continue; }
      if (c.p.distanceTo(ctr) < 3.0) { c.done = true; c.t = 0; SFX.puff(); burst(c.p, 80, 6, 1.4, 0.4, true); }
    }
    // camera behind, following partly so the tiger moves across the screen toward the finger
    const lift = F.loop ? lo.y * 0.6 : 0;
    const want2 = V(F.pos.x * 0.55, F.pos.y * 0.55 + FLY_Y * 0.45 + 2.2 + lift, F.pos.z - 8.5);
    const look = V(F.pos.x * 0.75, F.pos.y * 0.75 + FLY_Y * 0.25 + 0.6 + lift * 0.8, F.pos.z + 8);
    if (F.t < dt * 1.5 && S.phase === 'fly' && !F.fromLaunch) { camPos.copy(want2); camLook.copy(look); }
    camPos.lerp(want2, 1 - Math.exp(-4 * dt)); camLook.lerp(look, 1 - Math.exp(-5 * dt));
    if (F.t >= FLY_TIME) startLanding();
  }

  function bez(a, b, c, d, t) {
    const u = 1 - t;
    return a.clone().multiplyScalar(u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t);
  }
  const LAND_GLIDE = 4.4;
  function updateLand(dt, time) {
    const Ld = S.land;
    Ld.t += dt;
    const t = Ld.t;
    const u = clamp(t / LAND_GLIDE, 0, 1), e = 1 - Math.pow(1 - u, 2.2);
    const p = bez(Ld.p0, Ld.p1, Ld.p2, Ld.p3, e);
    const pn = bez(Ld.p0, Ld.p1, Ld.p2, Ld.p3, Math.min(1, e + 0.02));
    const dir = pn.sub(p);
    if (dir.lengthSq() < 1e-6 || u >= 1) dir.set(0, 0, 1);
    dir.y *= 0.6; dir.normalize();
    Ld.ph = (Ld.ph + dt * (u < 0.8 ? 0.9 : 1.8)) % 1;
    let ps;
    if (u < 0.75) ps = blendPose(POSE_FLY(Ld.ph), GLIDE(), smooth(u / 0.3) * 0.7);
    else if (u < 1) ps = blendPose(POSE_FLY(Ld.ph), POSE_REAR(), smooth((u - 0.75) / 0.25) * 0.8);
    else ps = blendPose(POSE_REAR(), POSE_STAND(), smooth((t - LAND_GLIDE) / 0.6));
    if (u >= 1) { const k = smooth((t - LAND_GLIDE) / 0.6); ps.wRaise = lerp(1.0, 0.1, k); }
    ps.head += 0.03 * Math.sin(time * 1.5);
    placeTiger(p, dir, 0, 0);
    applyPose(tiger, ps, time);
    if (!Ld.landed && u >= 1) { Ld.landed = true; SFX.land(); burst(Ld.p3.clone().add(V(0, -1.2, 0)), 50, 4, 1.0, 0.4, true); }
    // camera: from the chase to a front three-quarter view of the nest
    const k = ease(clamp(t / (LAND_GLIDE + 0.4), 0, 1));
    const camEnd = Ld.top.clone().add(V(5.2, 3.0, 8.2)), lookEnd = Ld.top.clone().add(V(0.6, 1.0, 0));
    if (k < 1) {
      const chase = p.clone().add(V(0, 2.2, -8.5));
      camPos.copy(chase).lerp(camEnd, k);
      camLook.copy(p.clone().add(V(0, 0.6, 8))).lerp(lookEnd, k);
    } else { camPos.copy(camEnd); camLook.copy(lookEnd); }
    // the egg wobbles, cracks and hatches
    const te = t - (LAND_GLIDE + 0.6);
    if (te > 0 && !Ld.hatched) {
      const wob = Math.sin(te * 14) * 0.18 * Math.min(1, te) * (te < 2.2 ? 1 : 0);
      egg.rotation.z = wob;
      if (te > 0.6 && Ld.cracked === 0) { Ld.cracked = 1; SFX.crack(); }
      if (te > 1.3 && Ld.cracked === 1) { Ld.cracked = 2; SFX.crack(); }
      if (te > 2.2) {
        Ld.hatched = true; Ld.hatchT = time; SFX.hatch();
        egg.rotation.z = 0;
        const w = V(0, 0.9, 0).add(egg.position).add(landGroup.position);
        burst(w, 120, 6, 1.6, 0.4, true);
        hatchling.visible = true;
      }
    }
    if (Ld.hatched) {
      const h = time - Ld.hatchT;
      eggTopPivot.position.set(0.6 * h, 0.71 + 2.5 * h - 4 * h * h, 0);
      eggTopPivot.rotation.z = -h * 4;
      eggTop.visible = h < 0.9;
      hatchling.position.copy(egg.position).add(V(0.3 * Math.min(1, h), 0.7 + Math.min(1, h) * 1.1 + 0.08 * Math.sin(time * 3), 0.4 * Math.min(1, h)));
      hatchling.rotation.y = time * 2;
      if (Math.random() < 0.15) burst(hatchling.position.clone().add(landGroup.position), 2, 1.5, 0.8, 0.25, true);
    }
    if (t > LAND_GLIDE + 0.6 + 2.2 + 1.6 && S.phase === 'land') {
      setPhase('end');
      show(endCard, true);
    }
  }

  // ------------------------------------------------ debug views
  const TT_POSES = ['stand', 'gallop', 'rear', 'fly'];
  function poseByName(n, time) {
    if (n === 'gallop') return POSE_GALLOP((time * 1.6) % 1);
    if (n === 'rear') return POSE_REAR();
    if (n === 'fly') return POSE_FLY((time * 1.4) % 1);
    return POSE_STAND();
  }
  function updateTurntable(dt, time) {
    const turn = S.turn !== null ? S.turn : time * 0.35;
    const dir = V(Math.sin(turn), 0, Math.cos(turn));
    let p;
    if (S.hold) p = poseByName(S.hold, time);
    else {
      const cyc = time / 4, i = Math.floor(cyc) % 4, f = cyc - Math.floor(cyc);
      const a = poseByName(TT_POSES[i], time), b = poseByName(TT_POSES[(i + 1) % 4], time);
      p = blendPose(a, b, smooth((f - 0.85) / 0.15));
    }
    if (S.tweak) Object.assign(p, S.tweak);
    // rearing pivots about the hind feet; slide forward so the turntable keeps the tiger centred
    placeTiger(V(0, 1.3, 0).addScaledVector(dir, -p.pitch * 0.85), dir, 0, 0);
    applyPose(tiger, p, time);
    const pitch = p.pitch;
    camPos.set(0, 1.9 - pitch * 0.4, 6.6 - pitch * 1.2); camLook.set(0, 1.5 - pitch * 0.9, 0);
  }

  // ------------------------------------------------ main loop
  let last = performance.now() / 1000, simClock = 0;
  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now() / 1000;
    // slow devices take several small steps so the whole flight keeps to real time
    const real = Math.min(0.25, Math.max(0, now - last)); last = now;
    const n = Math.max(1, Math.ceil(real / 0.05));
    for (let i = 0; i < n; i++) step(real / n);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    skyGroup.position.copy(camera.position);
    renderer.render(scene, camera);
  }
  function step(dt) {
    S.wall += dt; simClock += dt;
    const time = simClock;
    U_TIME.value = time;
    S.t += dt;
    switch (S.phase) {
      case 'start': updateStart(dt, time); break;
      case 'run': updateRun(dt, time); break;
      case 'launch':
        updateLaunch(S.t, time, dt);
        if (S.t >= L_END) { startFlight(true); S.fly.fromLaunch = true; }
        break;
      case 'poster': updateLaunch(1.2, time, 0); break;
      case 'fly': updateFly(dt, time); break;
      case 'land': case 'end': updateLand(dt, time); break;
      case 'tiger': updateTurntable(dt, time); break;
    }
    // cloud sea drifts with the flight so there is always cloud below
    if (S.phase === 'fly' || S.phase === 'land' || S.phase === 'end') {
      const cz = camPos.z;
      let moved = false;
      cloudFar.forEach((c, i) => {
        if (i < 100 && c.p.z < cz - 40) { c.p.z += 260; c.p.y = FLY_Y - 22 - (i % 7); setInst(cloudsFar, i, c.p, c.s); moved = true; }
      });
      if (moved) cloudsFar.instanceMatrix.needsUpdate = true;
    }
    syncThings(time);
    updateGlitter(dt);
  }

  // ------------------------------------------------ boot
  resize();
  resetAll();
  if (HASH === 'tiger') {
    show(startCard, false);
    setPhase('tiger');
    skyGroup.visible = true;
    scene.children.forEach((o) => { if (o !== tiger.group && o !== skyGroup) o.visible = false; });
  } else if (HASH === 'poster') {
    show(startCard, false);
    S.launch = { speed: 20, ph: 0, whoosh: true, flaps: 9 };
    setPhase('poster');
  } else if (HASH === 'fly') {
    show(startCard, false);
    startFlight(false);
  } else if (HASH === 'land') {
    show(startCard, false);
    startFlight(false);
    S.fly.pos.set(0, FLY_Y, ROAD_END.z + 300);
    tPos.copy(S.fly.pos);
    camPos.copy(tPos).add(V(0, 2.2, -8.5)); camLook.copy(tPos).add(V(0, 0.6, 8));
    startLanding();
  } else {
    setPhase('start');
  }
  // for grown-up testing in a browser console only; holds nothing about the player
  window.skyTigerDebug = {
    get phase() { return S.phase; },
    get tiger() { return tiger.group.position.clone(); },
    hold(name) { S.hold = name || null; },
    tweak(o) { S.tweak = o || null; },
    turn(a) { S.turn = (a === undefined || a === null) ? null : a; },
  };
  requestAnimationFrame(frame);
})();
