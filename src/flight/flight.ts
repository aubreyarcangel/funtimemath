/**
 * The flight's drawing: one renderer and one world, built once when this chunk loads, then each
 * part played into the host the app gives it. It follows the rules (rules.ts) by the clock:
 * every step asks the rules which phase it is, where the tiger is and what was caught, and draws
 * that. A slow device takes several small steps a frame, so the flight keeps to real time.
 * (docs/app/64-the-rainbow-flight.md)
 */
import * as THREE from 'three';
import { ActRun, type ActStage } from './acts/stage';
import { cloudPounce } from './acts/cloud-pounce';
import { moonDance } from './acts/moon-dance';
import { starTracks } from './acts/star-tracks';
import type { Flight, FlightEnd, FlightHooks, FlightPart, FlightRun, FlightWay } from './api';
import { HAND } from './hand';
import { createKit } from './materials';
import { clamp, ease, lerp, painter, smooth } from './paint';
import {
  CRUISE_Y,
  FLY_S,
  FLY_SPEED,
  LAND_GLIDE_S,
  LAND_S,
  LAUNCH_S,
  endsAt,
  hopHeight,
  landing,
  launchPosition,
  layoutCourse,
  loopOffset,
  phaseAt,
  power,
  runDistance,
  runSpeed,
  showsHint,
  showsTapHint,
  startFly,
  startRunUp,
  stepFly,
  stepRunUp,
  type Course,
  type FlyEvent,
  type FlyState,
  type Phase,
  type RunUpState,
  type Steer,
  type Vec,
} from './rules';
import { SKY, type SkyContext, type SkyScene } from './sky';
import type { ActName, SkyName } from './sky-rule';
import { createSound } from './sound';
import { POSE_GLIDE, POSE_READY, POSE_REAR, POSE_STAND, applyPose, blendPose, buildTiger, poseFly, poseGallop, type Pose } from './tiger';
import { buildWorld } from './world';

export interface FlightOptions {
  /** The clock in ms (default: the page's). The measuring harness runs it faster. */
  readonly now?: () => number;
  /**
   * Told what each frame drew (the flight check measures the busiest), and where the tiger was on the view: the box
   * round it, wings and all, as fractions of the view's width and height from its top left (the check holds the held
   * poses inside the screen).
   */
  readonly drew?: (info: {
    readonly calls: number;
    readonly triangles: number;
    readonly points: number;
    readonly tiger: () => { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  }) => void;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
/** The longest real time one frame may account for; a longer gap (a stall) counts as this. */
const MAX_FRAME_S = 1;
const STEP_S = 0.05;
/** The leap's camera: when it swings to the side and back (seconds into the leap). */
const SWING = { out: [0.15, 0.9], back: [1.75, 0.95] } as const;

/** How the camera frames the tiger on a screen of this shape: closer on a wide screen, further and following more on a tall one. */
interface Framing {
  readonly fov: number;
  /** Multiplies the camera's distances. */
  readonly zoom: number;
  /** How much the camera follows the tiger across while flying, so it never leaves a narrow screen. */
  readonly follow: number;
  /** 0 on the iPad held sideways, 1 on a phone held upright. */
  readonly narrow: number;
}
export function framingFor(aspect: number): Framing {
  // 0 on the iPad held sideways (1.44), 1 on a phone held upright (0.6).
  const narrow = clamp((1.3 - aspect) / 0.7, 0, 1);
  const fov = lerp(50, 62, narrow);
  // On a tall screen the camera comes closer, to about 2.8 units either side of the tiger at its distance, so the
  // tiger is as big as the screen's width allows; it follows the tiger across almost fully, so the wings stay on it.
  const half = Math.tan((fov * Math.PI) / 360) * aspect * 8.5;
  const zoom = lerp(1, clamp(2.8 / half, 0.75, 1.3), narrow);
  return { fov, zoom, follow: lerp(0.55, 0.97, narrow), narrow };
}

export function createFlight(doc: Document, options: FlightOptions = {}): Flight {
  const win = doc.defaultView;
  if (!win) throw new Error('no window');
  const clock = options.now ?? (() => win.performance.now());
  const canvas = doc.createElement('canvas');
  canvas.className = 'flight-canvas';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x0e0c11, 1);
  const kit = createKit(renderer);
  const paint = painter(doc);
  const world = buildWorld(kit, paint);
  const tiger = buildTiger(kit, paint);
  world.scene.add(tiger.group);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1500);
  const sound = createSound(doc);
  const flyY = world.road.end.y + CRUISE_Y;
  let lost = false;
  /** A frame threw: nothing more is drawn in this visit. */
  let broken = false;
  let player: Player | null = null;
  /** An act that is not the flight, while one is played. */
  let act: ActRun | null = null;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    player?.fail();
    act?.fail();
  });

  /** The courses laid out so far, by seed: a session's run-up and its flight fly the same one. */
  const courses = new Map<number, Course>();
  function courseOf(seed: number): Course {
    let c = courses.get(seed);
    if (!c) {
      c = layoutCourse(seed);
      if (courses.size > 8) courses.clear();
      courses.set(seed, c);
    }
    return c;
  }

  // ---------------------------------------------------------------- the sky
  const fromZ = world.toWorld(launchPosition(LAUNCH_S)).z;
  const skyCtx: SkyContext = {
    kit,
    paint,
    end: world.road.end,
    flyY,
    fromZ,
    toZ: fromZ + FLY_SPEED * FLY_S,
    cloud: world.cloud,
    sparkles: world.glitter.sparkles,
    sparks: (p) => world.glitter.burst(p, 30, 4, 0.9, 0.35, false),
    wonder: () => sound.wonder(),
  };
  /** Each sky's scene, built the first time it is flown through, and kept. */
  const scenes = new Map<SkyName, SkyScene>();
  let sky: SkyScene | null = null;
  function useSky(name: SkyName) {
    let scene = scenes.get(name);
    if (!scene) {
      scene = SKY[name].build(skyCtx);
      world.scene.add(scene.group);
      scenes.set(name, scene);
      renderer.compile(world.scene, camera);
    }
    for (const s of scenes.values()) s.group.visible = s === scene;
    world.glitter.sparkles.show(0);
    world.setLook(SKY[name].look);
    scene.enter();
    sky = scene;
  }
  useSky('cloudCanyon');
  renderer.compile(world.scene, camera);

  // ---------------------------------------------------------------- input: one finger steers
  canvas.addEventListener('pointerdown', (e) => {
    if (!player) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // not capturable: moves still arrive while the finger is on the canvas
    }
    player.pointer = pointerAt(e);
    player.pointerId = e.pointerId;
    player.tapped = true;
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (player?.pointer && e.pointerId === player.pointerId) player.pointer = pointerAt(e);
  });
  const lift = (e: PointerEvent) => {
    if (player && e.pointerId === player.pointerId) player.pointer = null;
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  function pointerAt(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, h: r.height };
  }

  /**
   * The box round the tiger on the view as last drawn: every few points of every part of it projected (for the flight
   * check only, asked between frames; it costs nothing until it is asked).
   */
  const corner = new THREE.Vector3();
  function tigerOnView() {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    tiger.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const pos = mesh.isMesh && mesh.visible ? mesh.geometry.attributes.position : undefined;
      if (!pos) return;
      for (let i = 0; i < pos.count; i += 3) {
        corner.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).project(camera);
        x0 = Math.min(x0, (corner.x + 1) / 2);
        x1 = Math.max(x1, (corner.x + 1) / 2);
        y0 = Math.min(y0, (1 - corner.y) / 2);
        y1 = Math.max(y1, (1 - corner.y) / 2);
      }
    });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function report() {
    const r = renderer.info.render;
    options.drew?.({ calls: r.calls, triangles: r.triangles, points: r.points, tiger: tigerOnView });
  }

  // ---------------------------------------------------------------- placing things
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  function placeTiger(c: THREE.Vector3, dir: THREE.Vector3, roll = 0, pitchExtra = 0) {
    const d = dir.clone().normalize();
    euler.set(-Math.asin(clamp(d.y, -1, 1)) + pitchExtra, Math.atan2(d.x, d.z), roll, 'YXZ');
    tiger.group.position.copy(c);
    tiger.group.quaternion.setFromEuler(euler);
  }
  function roadFrame(s: number, out: THREE.Vector3, dir: THREE.Vector3) {
    const u = clamp(s / world.road.length, 0, 1);
    out.copy(world.road.curve.getPointAt(u));
    dir.copy(world.road.curve.getTangentAt(u));
  }
  const setRoad = (opacity: number, visible: boolean) => {
    for (const m of world.road.meshes) {
      m.visible = visible;
      const u = (m.material as THREE.ShaderMaterial).uniforms.fade;
      if (u) u.value = opacity;
    }
  };

  class Player implements FlightRun {
    readonly ended: Promise<FlightEnd>;
    pointer: { x: number; y: number; h: number } | null = null;
    pointerId = -1;
    /** The screen was tapped since the last step (the play break's run-up: a hop). */
    tapped = false;
    private finish!: (e: FlightEnd) => void;
    private done = false;
    private failed = false;
    private stopped = false;
    private paused = false;
    private raf = 0;
    private last = 0;
    /** Seconds into the part, and the drawing's own clock (for waves and spins). */
    private t = 0;
    private time = 0;
    private phase: Phase | null = null;
    private gph = 0;
    private wingPh = 0;
    private roll = 0;
    private whooshed = false;
    private flaps = 0;
    private hopFlaps = 0;
    private fly: FlyState | null = null;
    /** The play break's run-up as played: its stars and hops (null in the whole flight). */
    private readonly runUp: RunUpState | null;
    /** The run-up's stars as a course the world draws (stars only; rules' coordinates). */
    private readonly runStars: Course | null;
    private landFrom: Vec | null = null;
    /** The app's drawing over the glide (FlightHooks.gliding), called each frame with the seconds into the landing. */
    private glide: ((seconds: number) => void) | null = null;
    private landed = false;
    private framing = framingFor(1.44);
    private size = { w: 0, h: 0 };
    private readonly camPos = new THREE.Vector3();
    private readonly camLook = new THREE.Vector3();
    private readonly hud: HTMLElement | null;
    private readonly fill: HTMLElement | null;
    private readonly hint: HTMLElement | null;
    private readonly ray = new THREE.Raycaster();

    constructor(
      private readonly host: HTMLElement,
      private readonly part: FlightPart,
      private readonly course: Course,
      private readonly hooks: FlightHooks,
      seed: number,
    ) {
      this.ended = new Promise((resolve) => (this.finish = resolve));
      host.append(canvas);
      if (part === 'runUp') {
        this.runUp = startRunUp(seed);
        // Each star over the rainbow where the tiger's body passes, raised for a hop where it is high.
        const at = new THREE.Vector3();
        const dir = new THREE.Vector3();
        const e = world.road.end;
        this.runStars = {
          stars: this.runUp.stars.map((st) => {
            roadFrame(world.road.start + st.s, at, dir);
            return { p: { x: at.x - e.x, y: at.y + 1.3 + st.h - e.y, z: at.z - e.z }, got: false };
          }),
          rings: [],
          hoops: [],
          clouds: [],
        };
      } else {
        this.runUp = null;
        this.runStars = null;
      }
      if (part === 'whole') {
        this.hud = doc.createElement('div');
        this.hud.className = 'flight-power';
        this.hud.setAttribute('aria-hidden', 'true');
        this.fill = doc.createElement('div');
        this.fill.className = 'flight-power-fill';
        this.hud.append(this.fill);
        this.hint = doc.createElement('div');
        this.hint.className = 'flight-hint';
        this.hint.setAttribute('aria-hidden', 'true');
        this.hint.innerHTML = HAND;
        host.append(this.hud, this.hint);
      } else {
        this.hud = this.fill = null;
        // How to hop: a finger tapping, until the first tap.
        this.hint = doc.createElement('div');
        this.hint.className = 'flight-hint tap on';
        this.hint.setAttribute('aria-hidden', 'true');
        this.hint.innerHTML = HAND;
        host.append(this.hint);
      }
      world.things.reset();
      world.glitter.reset();
      world.resetClouds();
      world.moon.group.visible = false;
      world.trail.on(0);
      (world.skyBow.material as THREE.ShaderMaterial).uniforms.on!.value = 0;
      setRoad(1, true);
      this.last = clock();
      this.frame();
    }

    pause() {
      if (this.stopped || this.paused) return;
      this.paused = true;
      win!.cancelAnimationFrame(this.raf);
      sound.pause();
    }
    resume() {
      if (this.stopped || !this.paused || this.failed) return;
      this.paused = false;
      sound.resume();
      this.last = clock();
      this.raf = win!.requestAnimationFrame(() => this.frame());
    }
    stop() {
      if (this.stopped) return;
      this.stopped = true;
      win!.cancelAnimationFrame(this.raf);
      canvas.remove();
      this.hud?.remove();
      this.hint?.remove();
      if (player === this) player = null;
    }
    /** It can no longer be drawn: its loop stops for good, and a part still playing ends as 'failed'. */
    fail() {
      this.failed = true;
      if (!this.done) {
        this.done = true;
        this.finish('failed');
      }
      win!.cancelAnimationFrame(this.raf);
    }

    private frame() {
      if (this.stopped || this.paused || this.failed) return;
      this.raf = win!.requestAnimationFrame(() => this.frame());
      if (lost) return this.fail();
      try {
        this.draw();
      } catch {
        // A frame that throws is a drawing that cannot go on, like a lost context: this loop stops (it would only
        // throw again, every frame, under the questions), the part fails, and the flight is not played again.
        broken = true;
        this.fail();
      }
    }

    private draw() {
      const t = clock();
      const real = clamp((t - this.last) / 1000, 0, MAX_FRAME_S);
      this.last = t;
      this.resize();
      const n = Math.max(1, Math.ceil(real / STEP_S));
      for (let i = 0; i < n; i++) this.step(real / n);
      camera.position.copy(this.camPos);
      camera.lookAt(this.camLook);
      if (this.glide) {
        const { phase, at } = phaseAt(this.part, this.t);
        this.glided(phase === 'done' ? LAND_S + at : at);
      }
      world.skyGroup.position.copy(camera.position);
      renderer.render(world.scene, camera);
      report();
    }

    private resize() {
      const w = Math.max(1, this.host.clientWidth);
      const h = Math.max(1, this.host.clientHeight);
      if (w === this.size.w && h === this.size.h) return;
      this.size = { w, h };
      // Limit multisampled fill to about 1.5x per axis on a full-screen 1080 x 810 iPad.
      renderer.setDrawingBufferSize(w, h, Math.min(win!.devicePixelRatio || 1, 2, Math.sqrt(2_000_000 / (w * h))));
      this.framing = framingFor(w / h);
      camera.aspect = w / h;
      camera.fov = this.framing.fov;
      camera.updateProjectionMatrix();
      kit.pix.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan((camera.fov * Math.PI) / 360));
      kit.dpr.value = renderer.getPixelRatio();
    }

    private step(dt: number) {
      this.t += dt;
      this.time += dt;
      kit.time.value = this.time;
      const { phase, at } = phaseAt(this.part, this.t);
      if (phase !== this.phase) this.enter(phase);
      if (this.runUp) this.playRunUp();
      switch (phase) {
        case 'run':
          this.run(at, dt);
          break;
        case 'stand':
          this.stand(at, dt);
          break;
        case 'launch':
          this.launch(at, dt);
          break;
        case 'fly':
          this.flyStep(at, dt);
          break;
        case 'land':
        case 'done':
          this.land(phase === 'done' ? LAND_GLIDE_S + 10 : at, dt);
          break;
      }
      sky!.update({ time: this.time, dt, tiger: tiger.group.position, camera: this.camPos, flying: phase === 'fly', aspect: camera.aspect });
      world.things.sync(phase === 'fly' ? this.fly!.course : this.runStars, this.time, dt, this.runStars ? tiger.group.position.z : undefined);
      world.glitter.update(dt);
      if (phase === 'fly' || phase === 'land' || phase === 'done') world.recycleClouds(this.camPos.z);
      if (!this.done && this.t >= endsAt(this.part)) {
        this.done = true;
        this.finish('ended');
      }
    }

    private enter(phase: Phase) {
      const first = this.phase === null;
      this.phase = phase;
      if (phase === 'fly') {
        this.fly = startFly(this.course);
        world.trail.reset(world.toWorld(this.fly.pos));
        this.hint?.classList.add('on');
        this.hud?.classList.add('on');
        this.hooks.flying?.();
      }
      if (phase === 'land') {
        this.landFrom = this.fly ? { ...this.fly.pos } : launchPosition(9);
        world.moon.place(world.toWorld(landing(this.landFrom, 0).top));
        world.trail.on(0);
        this.hint?.classList.remove('on');
        this.hud?.classList.remove('on');
        setRoad(0, false);
        this.startGlide();
      }
      if (first && phase === 'run') {
        const c = new THREE.Vector3();
        const d = new THREE.Vector3();
        roadFrame(world.road.start, c, d);
        this.camPos.copy(c).add(V(0, 3 + 1.3, -9 * this.framing.zoom));
        this.camLook.copy(c);
      }
    }

    /** Tells the app the glide has begun and where the tiger is on the view; keeps what it gives to draw each frame. */
    private startGlide() {
      if (!this.hooks.gliding) return;
      camera.position.copy(this.camPos);
      camera.lookAt(this.camLook);
      camera.updateMatrixWorld();
      const v = tiger.group.position.clone().project(camera);
      const at = { x: clamp((v.x + 1) / 2, 0, 1), y: clamp((1 - v.y) / 2, 0, 1) };
      try {
        this.glide = this.hooks.gliding(at) ?? null;
      } catch {
        this.glide = null;
      }
    }

    private glided(seconds: number) {
      try {
        this.glide?.(seconds);
      } catch {
        // The app's drawing threw: it is not asked again, and the flight goes on.
        this.glide = null;
      }
    }

    private chase(c: THREE.Vector3, dir: THREE.Vector3, back: number, height: number, ahead: number, k: number, dt: number) {
      const z = this.framing.zoom;
      const flat = V(dir.x, 0, dir.z).normalize();
      const want = c.clone().addScaledVector(flat, -back * z).add(V(0, height * z, 0));
      const look = V(c.x, c.y + 0.7, c.z).addScaledVector(dir, ahead);
      const a = 1 - Math.exp(-k * dt);
      this.camPos.lerp(want, a);
      this.camLook.lerp(look, a);
    }

    private run(at: number, dt: number) {
      const v = runSpeed(this.part, at);
      const pos = new THREE.Vector3();
      const dir = new THREE.Vector3();
      roadFrame(world.road.start + runDistance(this.part, at), pos, dir);
      const before = this.gph;
      this.gph = (this.gph + (1.1 + v * 0.075) * dt) % 1;
      const going = smooth(at / 0.4) * clamp(v / 6, 0, 1);
      const p = blendPose(POSE_STAND(), poseGallop(this.gph), going);
      this.breathe(p, at);
      const up = this.hop(p, dt);
      // Gallop taps at the four footfalls, while it gallops.
      if (v > 2) {
        for (const o of [0.02, 0.12, 0.52, 0.62]) {
          if ((this.gph - o + 1) % 1 < (before - o + 1) % 1) {
            sound.tap(o > 0.5 ? 1 : 0.7);
            if (up < 0.05) {
              const paw = pos.clone().addScaledVector(dir, o > 0.5 ? -0.85 : 0.85);
              paw.x += o === 0.02 || o === 0.52 ? 0.34 : -0.34;
              paw.y += 0.12;
              world.glitter.burst(paw, 5, 2.2, 0.38, 0.22, false);
            }
          }
        }
      }
      const c = pos.clone().add(V(0, 1.3 + up, 0));
      placeTiger(c, dir);
      applyPose(tiger, p, this.time);
      this.chase(c, dir, 8 + v * 0.05, 2.6, 5, 4, dt);
    }

    /** The play break's run-up as the child plays it: a tap hops, and a star reached is caught. */
    private playRunUp() {
      const R = this.runUp!;
      const events = stepRunUp(R, this.t, this.tapped);
      this.tapped = false;
      if (this.hint && !showsTapHint(R, this.t)) this.hint.classList.remove('on');
      for (const e of events) {
        if (e.kind === 'hop') {
          sound.hop();
          this.hopFlaps = 0;
        } else {
          this.runStars!.stars[e.index]!.got = true;
          world.things.caught('star', e.index);
          sound.chime(e.chime);
          world.glitter.burst(world.toWorld(this.runStars!.stars[e.index]!.p), 22, 4, 0.9, 0.35, false);
        }
      }
    }

    /** A hop under way: the tiger off the rainbow by `up`, its wings beating. Changes the pose and says how high. */
    private hop(p: Pose, dt: number): number {
      const up = this.runUp ? hopHeight(this.runUp, this.t) : 0;
      if (up <= 0) return 0;
      const before = this.wingPh;
      this.wingPh = (this.wingPh + dt * 2.6) % 1;
      if (this.wingPh < before && this.hopFlaps++ < 1) sound.flap();
      const k = Math.min(1, up / 0.6);
      const f = poseFly(this.wingPh);
      const b = blendPose(p, f, 0.75 * k);
      Object.assign(p, b);
      return up;
    }

    private breathe(p: Pose, at: number) {
      p.lift += 0.02 * Math.sin(at * 2.2);
      p.head += 0.04 * Math.sin(at * 0.7);
    }

    /** The play break: the tiger stands short of the end of the rainbow, looking out; the camera comes round beside it. */
    private stand(at: number, dt: number) {
      const pos = new THREE.Vector3();
      const dir = new THREE.Vector3();
      roadFrame(world.road.start + runDistance(this.part, 1e9), pos, dir);
      // The wings open as it stops, so the frame a child looks at longest shows their feathers.
      const p = blendPose(POSE_STAND(), POSE_READY(), ease(at / 1.2));
      this.breathe(p, at + 3);
      p.tWave = 0.12;
      const up = this.hop(p, dt);
      const c = pos.clone().add(V(0, 1.3 + up, 0));
      placeTiger(c, dir);
      applyPose(tiger, p, this.time);
      const k = ease(at / 2.5);
      // Turn toward the orbiting camera as the wings settle.
      tiger.head.rotation.y = -0.3 * k;
      // On a narrow screen the camera stands a little further off, so the opened wings stay inside the screen with room
      // to spare (the flight check holds them there).
      const z = this.framing.zoom * lerp(1, 1.34, this.framing.narrow);
      const flat = V(dir.x, 0, dir.z).normalize();
      const side = new THREE.Vector3().crossVectors(flat, UP).normalize();
      // Orbit at a fixed radius so neither wing sweeps through the lens.
      const angle = k * 2.19;
      const want = c.clone().addScaledVector(flat, -8.1 * z * Math.cos(angle))
        .addScaledVector(side, 8.1 * z * Math.sin(angle)).add(V(0, lerp(2.6, 1.45, k) * z, 0));
      const look = c.clone().addScaledVector(flat, lerp(5, 0.25, k)).add(V(0, lerp(0.7, 0.5, k), 0));
      const a = 1 - Math.exp(-3 * dt);
      this.camPos.lerp(want, a);
      this.camLook.lerp(look, a);
    }

    private launch(L: number, dt: number) {
      const flat = V(0, 0, 1);
      const tPos = world.toWorld(launchPosition(L));
      const c = tPos.clone().add(V(0, 1.3 * (1 - smooth(L / 0.4)), 0));
      // The pose: the gallop, then the rearing leap held through the slow beat, then flying.
      const flyPh = Math.max(0, L - 1.45) * 2.4;
      let p: Pose;
      if (L < 0.24) p = blendPose(poseGallop(this.gph), POSE_REAR(), ease(L / 0.24));
      else if (L < 1.5) p = POSE_REAR();
      else p = blendPose(POSE_REAR(), poseFly(flyPh), ease((L - 1.5) / 0.7));
      p.head += 0.03 * Math.sin(this.time * 2);
      placeTiger(c, flat);
      applyPose(tiger, p, this.time);
      this.wingPh = flyPh % 1;
      // The camera swings round to the side for the frame like the print, then back behind.
      const [o0, o1] = SWING.out;
      const [b0, b1] = SWING.back;
      const swing = L < o0 ? 0 : L < o0 + o1 ? ease((L - o0) / o1) : L < b0 ? 1 : 1 - ease((L - b0) / b1);
      const z = this.framing.zoom;
      const ang = Math.PI * 0.43 * swing;
      const dist = lerp(8.6, 9.9, swing) * z;
      const hgt = lerp(2.7, 0.4, swing) * z;
      const offs = V(0, 0, -1).applyAxisAngle(UP, ang).multiplyScalar(dist);
      this.camPos.copy(c).add(offs).add(V(0, hgt, 0)).addScaledVector(flat, -swing * 1.6);
      this.camLook.copy(c).add(V(0, lerp(0.8, 0.52, swing), 0)).addScaledVector(flat, lerp(5, -2.0, swing));
      (world.skyBow.material as THREE.ShaderMaterial).uniforms.on!.value = swing;
      // The rainbow road seen from the side would be a second, thin rainbow under the print's broad one: it fades.
      setRoad(1 - smooth(swing / 0.6), true);
      if (!this.whooshed && L > 0.05) {
        this.whooshed = true;
        sound.whoosh();
      }
      if (L > 1.6 && this.flaps < 3) {
        const k = Math.floor((L - 1.6) / 0.42);
        if (k >= this.flaps) {
          this.flaps = k + 1;
          sound.flap();
        }
      }
      if (L > 0.2 && L - dt <= 0.2) world.glitter.burst(tPos, 40, 6, 1.2, 0.5, true);
    }

    private steer(F: FlyState): Steer {
      if (!this.pointer) return { touching: false, target: null };
      const ndc = new THREE.Vector2(this.pointer.x * 2 - 1, -((this.pointer.y - 70 / this.pointer.h) * 2 - 1));
      camera.position.copy(this.camPos);
      camera.lookAt(this.camLook);
      camera.updateMatrixWorld();
      this.ray.setFromCamera(ndc, camera);
      const { origin: o, direction: d } = this.ray.ray;
      const z = world.toWorld(F.pos).z;
      const tt = Math.max(1, (z - o.z) / (d.z || 1e-4));
      const w = o.clone().addScaledVector(d, tt);
      const e = world.road.end;
      return { touching: true, target: { x: w.x - e.x, y: w.y - e.y } };
    }

    private flyStep(at: number, dt: number) {
      const F = this.fly!;
      if (this.fill) this.fill.style.transform = `scaleX(${power(this.part, this.t).toFixed(3)})`;
      const events = stepFly(F, dt, this.steer(F));
      if (this.hint && !showsHint(F)) this.hint.classList.remove('on');
      for (const e of events) this.caught(e);
      const prev = Math.sin(Math.PI * 2 * this.wingPh);
      this.wingPh = (this.wingPh + dt * 1.6) % 1;
      if (prev > 0 && Math.sin(Math.PI * 2 * this.wingPh) <= 0) sound.flap();
      const lo = loopOffset(F);
      const tPos = world.toWorld({ x: F.pos.x + lo.x, y: F.pos.y + lo.y, z: F.pos.z + lo.z });
      this.roll = lerp(this.roll, clamp(-F.vel.x * 0.07, -0.7, 0.7), 1 - Math.exp(-5 * dt));
      placeTiger(tPos, V(F.vel.x * 0.04, clamp(F.vel.y * 0.035, -0.4, 0.4), 1), this.roll, lo.pitch);
      applyPose(tiger, poseFly(this.wingPh), this.time);
      tiger.group.updateMatrixWorld();
      world.trail.push(V(0, 0.15, -1.25).applyMatrix4(tiger.group.matrixWorld), V(1, 0, 0).applyQuaternion(tiger.group.quaternion));
      world.trail.on(Math.min(1, at * 2));
      // The camera behind, following partly, so the tiger moves across the screen toward the finger.
      const { zoom, follow } = this.framing;
      const wp = world.toWorld(F.pos);
      const lift = lo.y * 0.6;
      const want = V(wp.x * follow, wp.y * 0.55 + flyY * 0.45 + 2.2 * zoom + lift, wp.z - 8.5 * zoom);
      const look = V(wp.x * lerp(0.75, 1, (follow - 0.55) / 0.42), wp.y * 0.75 + flyY * 0.25 + 0.6 + lift * 0.8, wp.z + 8);
      this.camPos.lerp(want, 1 - Math.exp(-4 * dt));
      this.camLook.lerp(look, 1 - Math.exp(-5 * dt));
    }

    private caught(e: FlyEvent) {
      const F = this.fly!;
      world.things.caught(e.kind, e.index);
      if (e.kind === 'star') {
        sound.chime(e.chime);
        world.glitter.burst(world.toWorld(F.course.stars[e.index]!.p), 22, 4, 0.9, 0.35, false);
      } else if (e.kind === 'ring') {
        sound.ring();
        world.glitter.burst(world.toWorld(F.course.rings[e.index]!.p), 60, 7, 1.1, 0.4, true);
      } else if (e.kind === 'hoop') {
        sound.boost();
        world.glitter.burst(world.toWorld(F.course.hoops[e.index]!.p), 90, 9, 1.3, 0.45, true);
      } else {
        sound.puff();
        world.glitter.burst(world.toWorld(F.course.clouds[e.index]!.p), 80, 6, 1.4, 0.4, true);
      }
    }

    private land(at: number, dt: number) {
      const L = landing(this.landFrom!, at);
      const p = world.toWorld(L.pos);
      const u = L.u;
      this.wingPh = (this.wingPh + dt * (u < 0.8 ? 0.9 : 1.8)) % 1;
      let ps: Pose;
      if (u < 0.75) ps = blendPose(poseFly(this.wingPh), POSE_GLIDE(), smooth(u / 0.3) * 0.7);
      else if (u < 1) ps = blendPose(poseFly(this.wingPh), POSE_REAR(), smooth((u - 0.75) / 0.25) * 0.8);
      else {
        const k = smooth((at - LAND_GLIDE_S) / 0.6);
        // Settled by the nest, the wings stay half-raised, so the camera in front sees their feathers.
        ps = blendPose(POSE_REAR(), POSE_STAND(), k);
        ps.wRaise = lerp(1.0, 0.66, k);
        ps.wYaw = lerp(ps.wYaw, .12, k);
        ps.wTwist = lerp(ps.wTwist, .45, k);
      }
      ps.head += 0.03 * Math.sin(this.time * 1.5);
      placeTiger(p, V(L.dir.x, L.dir.y, L.dir.z));
      applyPose(tiger, ps, this.time);
      if (!this.landed && L.landed) {
        this.landed = true;
        sound.land();
        world.glitter.burst(p.clone().add(V(0, -1.2, 0)), 50, 4, 1.0, 0.4, true);
      }
      // The camera follows behind, then swings out wide round the tiger to a front three-quarter view of the
      // nest, so the tiger never passes through it.
      const k = ease(clamp((at - 0.8) / (LAND_GLIDE_S - 0.6), 0, 1));
      const z = this.framing.zoom * lerp(1, 1.1, this.framing.narrow);
      const top = world.toWorld(L.top);
      // In front of it, so both its half-raised wings show either side of its head, the nest beside it.
      const camEnd = top.clone().add(V(-1.0 * z, 3.0 * z, 9.4 * z));
      const lookEnd = top.clone().add(V(0.6, 1.0, 0));
      const chase = p.clone().add(V(0, 2.2 * z, -8.5 * z));
      const wide = Math.sin(Math.PI * k);
      this.camPos.copy(chase).lerp(camEnd, k).add(V(9 * wide * z, 2 * wide * z, 0));
      this.camLook.copy(p.clone().add(V(0, 0.6, lerp(8, 2, k)))).lerp(lookEnd, k * k);
      // The egg in the nest rocks a little: it hatches on the rest card.
      const te = at - (LAND_GLIDE_S + 0.4);
      world.moon.egg.rotation.z = te > 0 ? Math.sin(te * 7) * 0.12 * Math.min(1, te) : 0;
    }
  }

  /** What the acts share with the flight: its renderer, world, tiger and sounds. */
  const stage: ActStage = {
    doc,
    win,
    renderer,
    canvas,
    kit,
    world,
    tiger,
    camera,
    sound,
    clock,
    flyY,
    fromZ,
    updateSky: (dt, time, eye) => sky!.update({ time, dt, tiger: tiger.group.position, camera: eye, flying: false, aspect: camera.aspect }),
    drew: report,
    lost: () => lost,
    broke: () => (broken = true),
    left: (run) => {
      if (act === run) act = null;
    },
  };

  return {
    play(host, part, way: FlightWay, hooks = {}) {
      if (lost || broken) throw new Error('the drawing context is lost, or a frame could not be drawn');
      player?.stop();
      act?.stop();
      useSky(way.sky);
      if (part === 'whole' && way.act !== 'flight' && hooks.stars) {
        setRoad(0, false);
        act = new ActRun(stage, host, ACT[way.act], hooks.stars, hooks);
        return act;
      }
      player = new Player(host, part, courseOf(way.course), hooks, way.course);
      return player;
    },
  };
}

/** The acts that are not the flight (Interpretation 79). */
const ACT = { starTracks, cloudPounce, moonDance } satisfies Record<Exclude<ActName, 'flight'>, unknown>;
