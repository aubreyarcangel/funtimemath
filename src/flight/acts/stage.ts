/**
 * One act being played (docs/app/82-the-tigers-acts.md): the clock, the finger, the camera and the end, the same for
 * all three. Each act (star-tracks.ts, cloud-pounce.ts, moon-dance.ts) draws its own scene with the flight's own
 * renderer, world, tiger and sounds.
 */
import * as THREE from 'three';
import type { ActStars, FlightEnd, FlightHooks, FlightRun, StarPicture, PicturePlace, ViewPoint } from '../api';
import { HAND } from '../hand';
import type { Kit } from '../materials';
import { clamp } from '../paint';
import type { Sound } from '../sound';
import type { Tiger } from '../tiger';
import type { World } from '../world';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** What the acts share with the flight (flight.ts). */
export interface ActStage {
  readonly doc: Document;
  readonly win: Window;
  readonly renderer: THREE.WebGLRenderer;
  readonly canvas: HTMLCanvasElement;
  readonly kit: Kit;
  readonly world: World;
  readonly tiger: Tiger;
  readonly camera: THREE.PerspectiveCamera;
  readonly sound: Sound;
  readonly clock: () => number;
  /** The flying height, and where along the way the flying starts: the skies are built round them. */
  readonly flyY: number;
  readonly fromZ: number;
  updateSky(dt: number, time: number, eye: THREE.Vector3): void;
  drew(): void;
  lost(): boolean;
  /** A frame threw: nothing is drawn again in this visit. */
  broke(): void;
  left(run: ActRun): void;
}

/** A point of the view in px, from its top left. */
export interface Px {
  readonly x: number;
  readonly y: number;
}

/** The drawn finger that shows what to do. */
export interface Hand {
  show(at: Px, how: 'tap' | 'slide'): void;
  hide(): void;
}

/** What an act draws and does each step. */
export interface Act {
  /** Moves on by `dt`; `t` is the seconds since it began. True once it is over. */
  step(dt: number, t: number): boolean;
  /** The view changed size. */
  resized?(): void;
  down?(p: Px): void;
  move?(p: Px): void;
  up?(): void;
  /** Takes down what it put on the page. Its group is taken from the scene for it. */
  dispose?(): void;
}
export type MakeAct = (run: ActRun) => Act;

const STEP_S = 0.05;
const MAX_FRAME_S = 1;
const FOV = 50;

export class ActRun implements FlightRun {
  readonly ended: Promise<FlightEnd>;
  /** The act's own things in the scene. */
  readonly group = new THREE.Group();
  readonly eye = V();
  readonly lookAt = V();
  readonly hand: Hand;
  w = 1;
  h = 1;
  time = 0;
  private readonly act: Act;
  private readonly off: (() => void)[] = [];
  private finish!: (e: FlightEnd) => void;
  private t = 0;
  private raf = 0;
  private last = 0;
  private size = '';
  private pointer = -1;
  private done = false;
  private stopped = false;
  private paused = false;
  private failed = false;
  private readonly ray = new THREE.Raycaster();
  private readonly pictures: StarPicture[] = [];

  constructor(
    readonly stage: ActStage,
    readonly host: HTMLElement,
    make: MakeAct,
    readonly stars: ActStars,
    readonly hooks: FlightHooks,
  ) {
    this.ended = new Promise((resolve) => (this.finish = resolve));
    const { world, canvas, doc } = stage;
    host.append(canvas);
    const el = this.add(doc.createElement('div'));
    el.className = 'act-hand';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = HAND;
    this.hand = {
      show(at, how) {
        el.className = `act-hand on ${how}`;
        el.style.left = `${at.x}px`;
        el.style.top = `${at.y}px`;
      },
      hide: () => void (el.className = 'act-hand'),
    };
    world.things.reset();
    world.glitter.reset();
    world.resetClouds();
    world.moon.group.visible = false;
    world.trail.on(0);
    (world.skyBow.material as THREE.ShaderMaterial).uniforms.on!.value = 0;
    world.scene.add(this.group);
    try {
      this.resize();
      this.act = make(this);
      this.listen();
      this.last = stage.clock();
      this.draw();
    } catch (e) {
      // Nothing half built stays behind: the app plays no act and goes on to the rest card.
      this.stop();
      throw e;
    }
    this.raf = stage.win.requestAnimationFrame(() => this.frame());
  }

  /** Puts something on the page over the view, taken away with the act. */
  add<T extends HTMLElement>(el: T): T {
    this.host.append(el);
    this.off.push(() => el.remove());
    return el;
  }
  picture(place: PicturePlace): StarPicture {
    const p = this.stars.picture(place);
    this.pictures.push(p);
    return p;
  }
  /** A point of the world on the view, in px. */
  px(p: THREE.Vector3): Px {
    const v = p.clone().project(this.stage.camera);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }
  /** The same as fractions of the view, for the app. */
  at(p: THREE.Vector3): ViewPoint {
    const q = this.px(p);
    return { x: q.x / this.w, y: q.y / this.h };
  }
  /** Where the line of sight through a point of the view meets a plane. */
  onPlane(p: Px, plane: THREE.Plane): THREE.Vector3 | null {
    this.ray.setFromCamera(new THREE.Vector2((p.x / this.w) * 2 - 1, 1 - (p.y / this.h) * 2), this.stage.camera);
    return this.ray.ray.intersectPlane(plane, V());
  }
  aim() {
    const { camera } = this.stage;
    camera.position.copy(this.eye);
    camera.lookAt(this.lookAt);
    camera.updateMatrixWorld();
  }

  pause() {
    if (this.stopped || this.paused) return;
    this.paused = true;
    // A finger lifted while the page is hidden may never be heard of.
    this.letGo();
    this.stage.win.cancelAnimationFrame(this.raf);
    this.stage.sound.pause();
  }
  resume() {
    if (this.stopped || !this.paused || this.failed) return;
    this.paused = false;
    this.stage.sound.resume();
    this.last = this.stage.clock();
    this.raf = this.stage.win.requestAnimationFrame(() => this.frame());
  }
  stop() {
    if (this.stopped) return;
    this.stopped = true;
    const { win, canvas, world, tiger } = this.stage;
    win.cancelAnimationFrame(this.raf);
    this.act?.dispose?.();
    for (const f of this.off) f();
    canvas.remove();
    world.scene.remove(this.group);
    this.group.traverse((o) => {
      // The glow's picture is shared by every act, and stays.
      if (o instanceof THREE.Sprite) o.material.dispose();
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    // As the flight expects to find them.
    world.moon.group.visible = false;
    world.moon.group.rotation.y = 0;
    tiger.group.scale.setScalar(1);
    this.stage.left(this);
  }
  fail() {
    this.failed = true;
    this.stage.win.cancelAnimationFrame(this.raf);
    this.end('failed');
  }

  private end(how: FlightEnd) {
    if (this.done) return;
    this.done = true;
    this.finish(how);
  }
  private frame() {
    if (this.stopped || this.paused || this.failed) return;
    this.raf = this.stage.win.requestAnimationFrame(() => this.frame());
    if (this.stage.lost()) return this.fail();
    try {
      this.draw();
    } catch {
      // As the flight: a frame that throws would only throw again.
      this.stage.broke();
      this.fail();
    }
  }
  private draw() {
    const { world, renderer, camera, clock } = this.stage;
    const now = clock();
    const real = clamp((now - this.last) / 1000, 0, MAX_FRAME_S);
    this.last = now;
    if (this.resize()) this.act.resized?.();
    const n = Math.max(1, Math.ceil(real / STEP_S));
    for (let i = 0; i < n; i++) this.step(real / n);
    this.aim();
    world.skyGroup.position.copy(camera.position);
    renderer.render(world.scene, camera);
    this.stage.drew();
  }
  private step(dt: number) {
    const { world, kit } = this.stage;
    this.t += dt;
    this.time += dt;
    kit.time.value = this.time;
    if (this.act.step(dt, this.t)) this.end('ended');
    for (const p of this.pictures) p.step(dt);
    this.stage.updateSky(dt, this.time, this.eye);
    world.things.sync(null, this.time, dt);
    world.glitter.update(dt);
    world.recycleClouds(this.eye.z);
  }
  private resize(): boolean {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    if (this.size === `${w}x${h}`) return false;
    this.size = `${w}x${h}`;
    this.w = w;
    this.h = h;
    const { renderer, camera, kit, win } = this.stage;
    // The flight's own limit on what is drawn (flight.ts, resize).
    renderer.setDrawingBufferSize(w, h, Math.min(win.devicePixelRatio || 1, 2, Math.sqrt(2_000_000 / (w * h))));
    camera.aspect = w / h;
    camera.fov = FOV;
    camera.updateProjectionMatrix();
    kit.pix.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan((FOV * Math.PI) / 360));
    kit.dpr.value = renderer.getPixelRatio();
    return true;
  }
  private letGo() {
    if (this.pointer === -1) return;
    this.pointer = -1;
    this.act.up?.();
  }
  /** One finger on the view: the newest, as in the flight, so a thumb resting on the edge stops nothing. */
  private listen() {
    const { canvas } = this.stage;
    const on = (type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', f: (e: PointerEvent) => void) => {
      canvas.addEventListener(type, f);
      this.off.push(() => canvas.removeEventListener(type, f));
    };
    const at = (e: PointerEvent): Px => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    on('pointerdown', (e) => {
      if (this.paused || this.failed) return;
      this.letGo();
      this.pointer = e.pointerId;
      // Heard of again if it lifts off the view; a pointer already gone cannot be held.
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // nothing to hold
      }
      this.act.down?.(at(e));
    });
    on('pointermove', (e) => {
      if (e.pointerId === this.pointer) this.act.move?.(at(e));
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId === this.pointer) this.letGo();
    };
    on('pointerup', up);
    on('pointercancel', up);
  }
}

const euler = new THREE.Euler();
/** Stands the tiger with its feet at `feet`, turned by `yaw` (0 is away from the camera), leaning by `pitch` and `roll`. */
export function standTiger(run: ActRun, feet: THREE.Vector3, yaw = 0, pitch = 0, roll = 0) {
  const g = run.stage.tiger.group;
  g.position.set(feet.x, feet.y + 1.3 * g.scale.x, feet.z);
  g.quaternion.setFromEuler(euler.set(pitch, yaw, roll, 'YXZ'));
}

/** `a` moved by whole turns to within half a turn of `b`, so a turn goes the short way round. */
export const nearTurn = (a: number, b: number) => a + Math.round((b - a) / (Math.PI * 2)) * Math.PI * 2;

/** How tall the view is: 0 on the iPad held sideways or wider, 1 on a phone held upright. */
export const tallness = (run: ActRun) => clamp((1.25 - run.w / run.h) / 0.7, 0, 1);

let glowMap: THREE.Texture | null = null;
/** A soft round light that always faces the camera. */
export function glow(doc: Document, color: number): THREE.Sprite {
  if (!glowMap) {
    const c = doc.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    glowMap = new THREE.CanvasTexture(c);
  }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
}
