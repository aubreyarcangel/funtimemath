/**
 * The flight's rules as plain logic: its timeline, where the stars, rings, clouds and hoops
 * are, the steering, what is caught and the rainbow's power running down. No drawing, no
 * timers, no randomness but the course's own seeded one: the drawing (flight.ts) reads this
 * every step, and tests drive it directly (docs/app/64-the-rainbow-flight.md).
 *
 * Its length is fixed. Every phase is a function of the flight's own clock alone, so the end
 * never depends on what is caught, the score of the session or how fast the child answered.
 * Nothing in it can be failed or lost: the only events are things caught.
 *
 * Coordinates are world units with the end of the rainbow at the origin: x across, y up, z the
 * way the tiger flies.
 */

export interface Vec {
  x: number;
  y: number;
  z: number;
}

/** Which part is played: the play break's run-up alone, or the whole flight at the end of a session. */
export type FlightPart = 'runUp' | 'whole';

export type Phase = 'run' | 'stand' | 'launch' | 'fly' | 'land' | 'done';

// ---------------------------------------------------------------- the timeline

/** The run-up of the whole flight: from the start of the gallop to the end of the rainbow. */
export const WHOLE_RUN_S = 7.5;
/** The leap off the end of the rainbow, with its slow beat (the frame like the print). */
export const LAUNCH_S = 2.9;
/** The flying, while the rainbow's power runs down. */
export const FLY_S = 27;
/** The glide down to the moon and the landing beside the nest. */
export const LAND_S = 6;
/** Of the landing, the glide itself; then the tiger settles beside the nest. */
export const LAND_GLIDE_S = 4.4;
const FLY_AT = WHOLE_RUN_S + LAUNCH_S;
const LAND_AT = FLY_AT + FLY_S;
/** The whole flight, about 40 s. */
export const WHOLE_S = LAND_AT + LAND_S;

/** The play break's run-up: it speeds up for this long... */
const BREAK_GALLOP_S = 5;
/** ...then slows to a stop before the end of the rainbow, at this moment, and the part ends. */
export const BREAK_STOP_S = 8.5;

/** The gallop: it starts at this speed (units a second) and speeds up by this much each second. */
const RUN_V0 = 8;
const RUN_ACCEL = 1.5;
const gallop = (t: number) => RUN_V0 * t + (RUN_ACCEL / 2) * t * t;
/** How far the run-up runs to the end of the rainbow. */
export const ROAD_RUN = gallop(WHOLE_RUN_S);

/** The phase at `t` seconds into the part, and `at`, the seconds into that phase. */
export function phaseAt(part: FlightPart, t: number): { readonly phase: Phase; readonly at: number } {
  if (part === 'runUp') return t < BREAK_STOP_S ? { phase: 'run', at: t } : { phase: 'stand', at: t - BREAK_STOP_S };
  if (t < WHOLE_RUN_S) return { phase: 'run', at: t };
  if (t < FLY_AT) return { phase: 'launch', at: t - WHOLE_RUN_S };
  if (t < LAND_AT) return { phase: 'fly', at: t - FLY_AT };
  if (t < WHOLE_S) return { phase: 'land', at: t - LAND_AT };
  return { phase: 'done', at: t - WHOLE_S };
}

/** When the part ends by itself: the run-up when the tiger has stopped, the whole flight when it has landed. */
export function endsAt(part: FlightPart): number {
  return part === 'runUp' ? BREAK_STOP_S : WHOLE_S;
}

/** How far along the rainbow the tiger has galloped, `t` seconds into the run-up. */
export function runDistance(part: FlightPart, t: number): number {
  const c = Math.max(0, t);
  if (part === 'whole') return gallop(Math.min(c, WHOLE_RUN_S));
  if (c <= BREAK_GALLOP_S) return gallop(c);
  const v = RUN_V0 + RUN_ACCEL * BREAK_GALLOP_S;
  const slow = BREAK_STOP_S - BREAK_GALLOP_S;
  const u = Math.min(c, BREAK_STOP_S) - BREAK_GALLOP_S;
  return gallop(BREAK_GALLOP_S) + v * u - (v / slow / 2) * u * u;
}

/** The gallop's speed `t` seconds into the run-up (for the stride and the camera). */
export function runSpeed(part: FlightPart, t: number): number {
  const c = Math.max(0, t);
  if (part === 'whole') return RUN_V0 + RUN_ACCEL * Math.min(c, WHOLE_RUN_S);
  if (c <= BREAK_GALLOP_S) return RUN_V0 + RUN_ACCEL * c;
  const v = RUN_V0 + RUN_ACCEL * BREAK_GALLOP_S;
  return Math.max(0, v * (1 - (c - BREAK_GALLOP_S) / (BREAK_STOP_S - BREAK_GALLOP_S)));
}

/** The rainbow's power, 1 to 0: full until the flying, running down over it, empty from the landing on. */
export function power(part: FlightPart, t: number): number {
  const { phase, at } = phaseAt(part, t);
  if (phase === 'land' || phase === 'done') return 0;
  if (phase !== 'fly') return 1;
  return Math.min(1, Math.max(0, 1 - at / FLY_S));
}

// ---------------------------------------------------------------- the leap

/** The leap's slow beat: from these seconds into the leap, time in the air runs at a tenth... */
export const LAUNCH_SLOW = [0.24, 1.6] as const;
/** ...then speeds back up over half a second. */
const LAUNCH_CATCH_UP = 0.5;

/** The leap's own clock: time in the air, `L` seconds into the leap (a tenth as fast during the slow beat). */
export function launchClock(L: number): number {
  const [s0, s1] = LAUNCH_SLOW;
  if (L < s0) return L;
  if (L < s1) return s0 + (L - s0) * 0.1;
  const a = s0 + (s1 - s0) * 0.1;
  const d = Math.min(L - s1, LAUNCH_CATCH_UP);
  const b = a + 0.1 * d + (0.9 * d * d) / (2 * LAUNCH_CATCH_UP);
  return b + Math.max(0, L - s1 - LAUNCH_CATCH_UP);
}

/** The flying height, above the end of the rainbow. */
export const CRUISE_Y = 3.2;
/** Forward speed while flying (units a second). */
export const FLY_SPEED = 13;

/** Where the tiger's body is, `L` seconds into the leap: off the end of the rainbow and up to the flying height. */
export function launchPosition(L: number): Vec {
  const tau = launchClock(Math.min(Math.max(0, L), LAUNCH_S));
  return { x: 0, y: CRUISE_Y * (1 - Math.exp(-3.5 * tau)), z: FLY_SPEED * tau };
}

// ---------------------------------------------------------------- the course

export interface Star {
  readonly p: Vec;
  got: boolean;
}
export interface Gate {
  readonly p: Vec;
  done: boolean;
}
export interface Course {
  readonly stars: Star[];
  /** Star rings to fly through, each with a star in the middle. */
  readonly rings: Gate[];
  /** Rainbow boost hoops: each flown through loops the loop. */
  readonly hoops: Gate[];
  /** Clouds that burst into glitter, each with stars behind it. */
  readonly clouds: Gate[];
}

/** How far the tiger can be steered: across, either side of the middle... */
export const STEER_X = 9;
/** ...and up and down, from the flying height. */
export const STEER_Y = [-4.5, 5.5] as const;

const MAX_STARS = 90;
const MAX_RINGS = 6;
const MAX_CLOUDS = 14;
/** Seconds into the flying of each boost hoop. */
const HOOP_AT = [8, 18];

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const within = (x: number, y: number, z: number): Vec => ({
  x: clamp(x, -STEER_X, STEER_X),
  y: clamp(y, CRUISE_Y + STEER_Y[0], CRUISE_Y + STEER_Y[1]),
  z,
});

export { COURSE_SEED, courseFor } from './sky-rule';

/**
 * The patterns a course is made of. Each block of four has a star ring, a cloud and two patterns of stars (a trail, a
 * zigzag or a wreath), in an order of the course's own, so every course has as many rings and clouds as any other.
 */
type Pattern = 'trail' | 'ring' | 'cloud' | 'zigzag' | 'wreath';
const STAR_PATTERNS: readonly Pattern[] = ['trail', 'zigzag', 'wreath'];
/** How far along each pattern takes (units), and so where the next begins. */
const PATTERN_LENGTH: Readonly<Record<Pattern, number>> = { trail: 22, ring: 20, cloud: 20, zigzag: 22, wreath: 18 };

/** Where the stars, rings, clouds and hoops are: the same for the same seed. */
export function layoutCourse(seed: number): Course {
  const r = rng(seed);
  const stars: Star[] = [];
  const rings: Gate[] = [];
  const clouds: Gate[] = [];
  const z0 = launchPosition(LAUNCH_S).z;
  const hoopZ = HOOP_AT.map((s) => z0 + FLY_SPEED * s);
  const zEnd = z0 + FLY_SPEED * FLY_S - 30;
  let z = z0 + 26;
  let block: Pattern[] = [];
  while (z < zEnd && stars.length < MAX_STARS - 6) {
    // A pattern spans up to 16 units ahead: keep the whole of it clear of a hoop.
    if (hoopZ.some((hz) => hz > z - 12 && hz < z + 28)) {
      z += 6;
      continue;
    }
    if (block.length === 0) {
      // The next four patterns, shuffled.
      block = ['ring', 'cloud', STAR_PATTERNS[Math.floor(r() * 3)]!, STAR_PATTERNS[Math.floor(r() * 3)]!];
      for (let i = block.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [block[i], block[j]] = [block[j]!, block[i]!];
      }
    }
    const kind = block.pop()!;
    const cx = (r() - 0.5) * 11;
    const cy = CRUISE_Y + (r() - 0.4) * 6;
    if (kind === 'trail') {
      // A curving trail of stars.
      const dx = (r() - 0.5) * 8;
      const dy = (r() - 0.5) * 4;
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        stars.push({ p: within(cx + dx * t, cy + dy * Math.sin(t * Math.PI), z + i * 3.2), got: false });
      }
    } else if (kind === 'ring') {
      // A star ring with a star in the middle.
      const p = within(cx * 0.7, cy, z + 6);
      if (rings.length < MAX_RINGS) rings.push({ p, done: false });
      stars.push({ p: { ...p }, got: false });
    } else if (kind === 'cloud') {
      // A cloud to burst, with stars behind it.
      if (clouds.length < MAX_CLOUDS) clouds.push({ p: within(cx, cy, z + 4), done: false });
      for (let i = 0; i < 3; i++) stars.push({ p: within(cx + (i - 1) * 1.6, cy + 0.5, z + 9), got: false });
    } else if (kind === 'zigzag') {
      // Stars from side to side, or up and down.
      const across = r() < 0.6;
      for (let i = 0; i < 6; i++) {
        const w = i % 2 === 0 ? -1.6 : 1.6;
        stars.push({ p: within(cx * 0.8 + (across ? w : 0), cy + (across ? 0 : w), z + i * 3), got: false });
      }
    } else {
      // A wreath: a little circle of stars, all caught by flying through its middle.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + r() * 0.3;
        stars.push({ p: within(cx * 0.8 + Math.cos(a) * 1.5, cy + Math.sin(a) * 1.5, z + 8 + i * 0.35), got: false });
      }
    }
    z += PATTERN_LENGTH[kind];
  }
  const hoops = hoopZ.map((hz): Gate => ({ p: { x: 0, y: CRUISE_Y + 0.5, z: hz }, done: false }));
  return { stars, rings, hoops, clouds };
}

// ---------------------------------------------------------------- the play break's run-up: hops and stars

/** A hop: how long it lasts and how high it goes (above the tiger's back on the rainbow); at the stop, a smaller one. */
export const HOP_S = 0.7;
export const HOP_H = 2.4;
export const STAND_HOP_H = 1.1;
/** How near a run-up star must be (along the rainbow, and up) to be caught. */
const RUN_CATCH_ALONG = 1.6;
const RUN_CATCH_UP = 0.9;
/** The run-up's stars: low ones the tiger gallops through, high ones a hop reaches. */
const RUN_STARS = 8;
export const HIGH_STAR = 1.9;
/** The drawn finger that shows to tap goes at the first tap, or after this long. */
export const TAP_HINT_S = 4;

export interface RunStar {
  /** How far along the rainbow (the same measure as runDistance), and how high above the tiger's back. */
  readonly s: number;
  readonly h: number;
  got: boolean;
}

/** The play break's run-up as the child plays it: its stars, and when the last hop began. */
export interface RunUpState {
  readonly stars: RunStar[];
  /** Seconds into the part the last hop began, or null. */
  hopAt: number | null;
  /** The first tap, seconds into the part, or null: the drawn finger goes. */
  tappedAt: number | null;
  /** How many stars were caught: the chime's step up the scale. Never shown. */
  caught: number;
}

/** Where the run-up's stars are, from the course's seed: a few low, a few high, along the gallop before the stop. */
export function startRunUp(seed: number): RunUpState {
  const r = rng(seed * 7 + 1);
  const stop = runDistance('runUp', BREAK_STOP_S);
  const from = 18;
  const to = stop - 6;
  const stars: RunStar[] = [];
  for (let i = 0; i < RUN_STARS; i++) {
    const s = from + ((to - from) * (i + 0.2 + r() * 0.6)) / RUN_STARS;
    stars.push({ s, h: r() < 0.5 ? HIGH_STAR : 0, got: false });
  }
  // At least two of each, so there is always something to hop for and something caught without one.
  const highs = stars.filter((x) => x.h > 0).length;
  if (highs < 2) for (const i of [2, 5]) (stars[i] as { h: number }).h = HIGH_STAR;
  if (highs > RUN_STARS - 2) for (const i of [0, 4]) (stars[i] as { h: number }).h = 0;
  return { stars, hopAt: null, tappedAt: null, caught: 0 };
}

/** How high the tiger is off the rainbow now, `t` seconds into the part (0 when not hopping). */
export function hopHeight(s: RunUpState, t: number): number {
  if (s.hopAt === null) return 0;
  const u = (t - s.hopAt) / HOP_S;
  if (u <= 0 || u >= 1) return 0;
  const top = phaseAt('runUp', s.hopAt).phase === 'stand' ? STAND_HOP_H : HOP_H;
  return top * 4 * u * (1 - u);
}

/** Whether the drawn finger that shows to tap is still shown: until the first tap, for TAP_HINT_S. */
export function showsTapHint(s: RunUpState, t: number): boolean {
  return s.tappedAt === null && t < TAP_HINT_S;
}

export type RunUpEvent = { readonly kind: 'hop'; readonly standing: boolean } | { readonly kind: 'star'; readonly index: number; readonly chime: number };

/**
 * One step of the play break's run-up, `t` seconds into it: a tap starts a hop (not while one is under way), and a star
 * the tiger reaches, galloping or hopping, is caught. Nothing is lost: a star passed by is only passed by.
 */
export function stepRunUp(s: RunUpState, t: number, tapped: boolean): RunUpEvent[] {
  const events: RunUpEvent[] = [];
  if (tapped) {
    if (s.tappedAt === null) s.tappedAt = t;
    if (hopHeight(s, t) === 0) {
      s.hopAt = t;
      events.push({ kind: 'hop', standing: phaseAt('runUp', t).phase === 'stand' });
    }
  }
  const at = runDistance('runUp', t);
  const up = hopHeight(s, t);
  s.stars.forEach((st, index) => {
    if (st.got || Math.abs(st.s - at) > RUN_CATCH_ALONG || Math.abs(st.h - up) > RUN_CATCH_UP) return;
    st.got = true;
    events.push({ kind: 'star', index, chime: s.caught++ });
  });
  return events;
}

// ---------------------------------------------------------------- flying

export interface FlyState {
  readonly course: Course;
  readonly pos: Vec;
  readonly vel: { x: number; y: number };
  /** Seconds into the flying. */
  t: number;
  /** Seconds since a finger was last on the screen. */
  sinceTouch: number;
  /** When the last loop-the-loop began (seconds into the flying), or null. */
  loopAt: number | null;
  /** How many stars were caught: the chime's step up the scale. Never shown. */
  caught: number;
}

/** The steering this step: whether a finger is down, and where it points, at the tiger's distance ahead. */
export interface Steer {
  readonly touching: boolean;
  readonly target: { readonly x: number; readonly y: number } | null;
}

export type FlyEvent =
  | { readonly kind: 'star'; readonly index: number; readonly chime: number }
  | { readonly kind: 'ring'; readonly index: number }
  | { readonly kind: 'hoop'; readonly index: number }
  | { readonly kind: 'cloud'; readonly index: number };

/** The drawn finger that shows how to steer goes once the child steers while flying, or after this long. */
export const HINT_S = 6;

/**
 * Whether the drawn finger that shows how to steer is still shown: from the start of the flying until the child
 * first steers (a finger on the screen while flying), or for HINT_S. A touch before the flying (in the run-up or
 * the leap) does not count: it is not in the flying's state.
 */
export function showsHint(s: FlyState): boolean {
  return s.sinceTouch === Infinity && s.t < HINT_S;
}

/** After the finger lifts, the tiger holds its line this long before it flies itself to the stars. */
export const HOLD_AFTER_TOUCH_S = 1.5;
const LOOP_S = 1.8;
const LOOP_R = 3.4;
const STAR_CATCH = 1.9;
const STAR_MAGNET = 3.4;
const RING_R = 2.9;
const HOOP_R = 3.6;
const CLOUD_R = 3.0;

export function startFly(course: Course): FlyState {
  const copy: Course = {
    stars: course.stars.map((s) => ({ p: { ...s.p }, got: s.got })),
    rings: course.rings.map((g) => ({ p: { ...g.p }, done: g.done })),
    hoops: course.hoops.map((g) => ({ p: { ...g.p }, done: g.done })),
    clouds: course.clouds.map((g) => ({ p: { ...g.p }, done: g.done })),
  };
  // Nobody has touched yet: it flies itself from the start.
  return { course: copy, pos: launchPosition(LAUNCH_S), vel: { x: 0, y: 0 }, t: 0, sinceTouch: Infinity, loopAt: null, caught: 0 };
}

const ease = (t: number) => {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

/** The loop-the-loop's offset from the flying line and its extra pitch, now (all 0 when not looping). */
export function loopOffset(s: FlyState): Vec & { readonly pitch: number } {
  const u = s.loopAt === null ? 1 : (s.t - s.loopAt) / LOOP_S;
  if (u <= 0 || u >= 1) return { x: 0, y: 0, z: 0, pitch: 0 };
  const th = ease(u) * Math.PI * 2;
  return { x: 0, y: LOOP_R * (1 - Math.cos(th)), z: LOOP_R * Math.sin(th) - LOOP_R * th * 0.15, pitch: -th };
}

/** Where it flies itself: the nearest star or hoop ahead, or a gentle weave. */
function autoTarget(s: FlyState): { x: number; y: number } {
  let best: Vec | null = null;
  let bd = Infinity;
  for (const st of s.course.stars) {
    const d = st.p.z - s.pos.z;
    if (!st.got && d > 4 && d < bd) [bd, best] = [d, st.p];
  }
  for (const h of s.course.hoops) {
    const d = h.p.z - s.pos.z;
    if (!h.done && d > 4 && d < bd) [bd, best] = [d, h.p];
  }
  return best ? { x: best.x, y: best.y } : { x: Math.sin(s.t * 0.5) * 3, y: CRUISE_Y + Math.sin(s.t * 0.7) };
}

const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** One step of the flying: steer, move on, and catch. Returns what was caught. */
export function stepFly(s: FlyState, dt: number, steer: Steer): FlyEvent[] {
  s.t += dt;
  s.sinceTouch = steer.touching ? 0 : s.sinceTouch + dt;
  const aim = steer.touching && steer.target ? steer.target : s.sinceTouch > HOLD_AFTER_TOUCH_S ? autoTarget(s) : { x: s.pos.x, y: s.pos.y };
  const tx = clamp(aim.x, -STEER_X, STEER_X);
  const ty = clamp(aim.y, CRUISE_Y + STEER_Y[0], CRUISE_Y + STEER_Y[1]);
  let wx = (tx - s.pos.x) * 2.6;
  let wy = (ty - s.pos.y) * 2.6;
  const wl = Math.hypot(wx, wy);
  if (wl > 11) [wx, wy] = [(wx / wl) * 11, (wy / wl) * 11];
  const k = 1 - Math.exp(-6 * dt);
  s.vel.x += (wx - s.vel.x) * k;
  s.vel.y += (wy - s.vel.y) * k;
  s.pos.x = clamp(s.pos.x + s.vel.x * dt, -STEER_X, STEER_X);
  s.pos.y = clamp(s.pos.y + s.vel.y * dt, CRUISE_Y + STEER_Y[0], CRUISE_Y + STEER_Y[1]);
  s.pos.z += FLY_SPEED * dt;

  const events: FlyEvent[] = [];
  const lo = loopOffset(s);
  const at: Vec = { x: s.pos.x + lo.x, y: s.pos.y + lo.y, z: s.pos.z + lo.z };
  s.course.stars.forEach((st, index) => {
    if (st.got) return;
    const d = dist(st.p, at);
    // A little magnet: a star nearly reached comes the rest of the way.
    if (d < STAR_MAGNET && d > 1.6) {
      const m = 1 - Math.exp(-4 * dt);
      st.p.x += (at.x - st.p.x) * m;
      st.p.y += (at.y - st.p.y) * m;
      st.p.z += (at.z - st.p.z) * m;
    }
    if (dist(st.p, at) < STAR_CATCH) {
      st.got = true;
      events.push({ kind: 'star', index, chime: s.caught++ });
    }
  });
  const crossed = (g: Gate, r: number) => !g.done && s.pos.z >= g.p.z && s.pos.z - FLY_SPEED * dt < g.p.z && Math.hypot(s.pos.x - g.p.x, s.pos.y - g.p.y) < r;
  s.course.rings.forEach((g, index) => {
    if (!crossed(g, RING_R)) return;
    g.done = true;
    events.push({ kind: 'ring', index });
  });
  s.course.hoops.forEach((g, index) => {
    if (!crossed(g, HOOP_R)) return;
    g.done = true;
    s.loopAt = s.t;
    events.push({ kind: 'hoop', index });
  });
  s.course.clouds.forEach((g, index) => {
    if (g.done || dist(g.p, at) >= CLOUD_R) return;
    g.done = true;
    events.push({ kind: 'cloud', index });
  });
  return events;
}

// ---------------------------------------------------------------- the landing

export interface Landing {
  readonly pos: Vec;
  /** Which way the tiger faces (not normalised). */
  readonly dir: Vec;
  /** How far through the glide, 0 to 1. */
  readonly u: number;
  readonly landed: boolean;
  /** The top of the moon, where the landing ends. */
  readonly top: Vec;
  /** The nest with the egg in it, beside where the tiger lands. */
  readonly nest: Vec;
}

const add = (a: Vec, x: number, y: number, z: number): Vec => ({ x: a.x + x, y: a.y + y, z: a.z + z });
/** The nest, from the top of the moon. */
export const NEST_FROM_TOP: Vec = { x: 1.6, y: 0, z: 0.9 };

function bez(a: Vec, b: Vec, c: Vec, d: Vec, t: number): Vec {
  const u = 1 - t;
  const [ka, kb, kc, kd] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return { x: a.x * ka + b.x * kb + c.x * kc + d.x * kd, y: a.y * ka + b.y * kb + c.y * kc + d.y * kd, z: a.z * ka + b.z * kb + c.z * kc + d.z * kd };
}

/** The glide down to the moon from where the flying ended (`from`), `t` seconds into the landing. */
export function landing(from: Vec, t: number): Landing {
  const top = add(from, 0, -8, 62);
  const end = add(top, -0.4, 1.32, -0.4);
  const p1 = add(from, 0, 1.5, 26);
  const p2 = add(end, 0, 6, -12);
  const u = clamp(t / LAND_GLIDE_S, 0, 1);
  const e = 1 - Math.pow(1 - u, 2.2);
  const pos = u >= 1 ? end : bez(from, p1, p2, end, e);
  const ahead = bez(from, p1, p2, end, Math.min(1, e + 0.02));
  let dir: Vec = { x: ahead.x - pos.x, y: (ahead.y - pos.y) * 0.6, z: ahead.z - pos.z };
  if (u >= 1 || Math.hypot(dir.x, dir.y, dir.z) < 1e-3) dir = { x: 0, y: 0, z: 1 };
  return { pos, dir, u, landed: u >= 1, top, nest: add(top, NEST_FROM_TOP.x, NEST_FROM_TOP.y, NEST_FROM_TOP.z) };
}
