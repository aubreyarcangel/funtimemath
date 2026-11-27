import { describe, expect, it } from 'vitest';
import {
  BREAK_STOP_S,
  CRUISE_Y,
  FLY_S,
  FLY_SPEED,
  HINT_S,
  LAND_S,
  LAUNCH_S,
  ROAD_RUN,
  STEER_X,
  STEER_Y,
  WHOLE_RUN_S,
  WHOLE_S,
  COURSE_SEED,
  HIGH_STAR,
  HOP_S,
  TAP_HINT_S,
  courseFor,
  endsAt,
  hopHeight,
  showsTapHint,
  startRunUp,
  stepRunUp,
  landing,
  launchPosition,
  layoutCourse,
  loopOffset,
  phaseAt,
  power,
  runDistance,
  showsHint,
  startFly,
  stepFly,
  type FlyEvent,
  type FlyState,
  type Steer,
} from './rules';

const DT = 1 / 60;

/** Flies the whole of the flying part with the given steering; returns every event and the state at the end. */
function flyAll(steer: (s: FlyState) => Steer, seconds = FLY_S) {
  const s = startFly(layoutCourse(1));
  const events: FlyEvent[] = [];
  for (let t = 0; t < seconds; t += DT) events.push(...stepFly(s, DT, steer(s)));
  return { s, events };
}
const hands = (): Steer => ({ touching: false, target: null });

describe('the timeline', () => {
  it('the play break is the run-up alone: the tiger gallops, then stands before the end of the rainbow, and the part ends when it stops', () => {
    expect(phaseAt('runUp', 0).phase).toBe('run');
    expect(phaseAt('runUp', BREAK_STOP_S - 0.01).phase).toBe('run');
    expect(phaseAt('runUp', BREAK_STOP_S).phase).toBe('stand');
    expect(phaseAt('runUp', 600).phase).toBe('stand');
    expect(endsAt('runUp')).toBe(BREAK_STOP_S);
    // About 10 seconds with its spoken line; the gallop itself under that.
    expect(BREAK_STOP_S).toBeGreaterThan(6);
    expect(BREAK_STOP_S).toBeLessThanOrEqual(10);
  });

  it('it stops short of the end, which is in sight, and never goes past it', () => {
    const stop = runDistance('runUp', BREAK_STOP_S);
    expect(stop).toBeLessThan(ROAD_RUN - 8);
    expect(stop).toBeGreaterThan(ROAD_RUN - 30);
    expect(runDistance('runUp', 100)).toBe(stop);
    // Speeds up, then slows to a stop: never backwards.
    let last = -1;
    for (let t = 0; t <= BREAK_STOP_S + 1; t += 0.1) {
      const d = runDistance('runUp', t);
      expect(d).toBeGreaterThanOrEqual(last);
      last = d;
    }
    const speed = (t: number) => (runDistance('runUp', t + 0.05) - runDistance('runUp', t)) / 0.05;
    expect(speed(3)).toBeGreaterThan(speed(0.5));
    expect(speed(BREAK_STOP_S - 0.06)).toBeLessThan(1);
  });

  it('the whole flight is the run-up to the end of the rainbow, the leap, about 30 s of flying, and the landing: about 40 s, in that order', () => {
    expect(runDistance('whole', WHOLE_RUN_S)).toBeCloseTo(ROAD_RUN, 6);
    const order = [0, WHOLE_RUN_S, WHOLE_RUN_S + LAUNCH_S, WHOLE_RUN_S + LAUNCH_S + FLY_S, WHOLE_S].map((t) => phaseAt('whole', t).phase);
    expect(order).toEqual(['run', 'launch', 'fly', 'land', 'done']);
    expect(WHOLE_S).toBe(WHOLE_RUN_S + LAUNCH_S + FLY_S + LAND_S);
    expect(WHOLE_S).toBeGreaterThan(35);
    expect(WHOLE_S).toBeLessThan(50);
    expect(LAUNCH_S + FLY_S).toBeGreaterThanOrEqual(28);
    expect(endsAt('whole')).toBe(WHOLE_S);
    // Each phase's own clock starts at 0.
    expect(phaseAt('whole', WHOLE_RUN_S + 1).at).toBeCloseTo(1, 9);
    expect(phaseAt('whole', WHOLE_RUN_S + LAUNCH_S + 2).at).toBeCloseTo(2, 9);
  });

  it('the leap goes slow for a beat: time in the air runs at a tenth while the camera is to the side, then catches up', () => {
    const p = (L: number) => launchPosition(L);
    const fast = p(0.2).z - p(0.1).z;
    const slow = p(1.0).z - p(0.9).z;
    expect(slow).toBeLessThan(fast / 5);
    expect(p(LAUNCH_S - 0.05).z - p(LAUNCH_S - 0.15).z).toBeCloseTo(FLY_SPEED * 0.1, 1);
    // It rises from the end of the rainbow to the flying height.
    expect(p(0).y).toBe(0);
    expect(p(LAUNCH_S).y).toBeGreaterThan(CRUISE_Y - 0.1);
  });
});

describe('the rainbow power', () => {
  it('is full until the flying, runs down over the flying, and is empty when the tiger glides down', () => {
    expect(power('whole', 0)).toBe(1);
    expect(power('whole', WHOLE_RUN_S + LAUNCH_S)).toBe(1);
    expect(power('whole', WHOLE_RUN_S + LAUNCH_S + FLY_S / 2)).toBeCloseTo(0.5, 6);
    expect(power('whole', WHOLE_RUN_S + LAUNCH_S + FLY_S)).toBe(0);
    expect(phaseAt('whole', WHOLE_RUN_S + LAUNCH_S + FLY_S).phase).toBe('land');
    expect(power('runUp', 5)).toBe(1);
  });
});

describe('the course', () => {
  const course = layoutCourse(1);

  it('is the same for the same sky, and laid out ahead of the leap along the whole of the flying', () => {
    expect(layoutCourse(1)).toEqual(course);
    const end = launchPosition(LAUNCH_S).z + FLY_SPEED * FLY_S;
    for (const s of course.stars) {
      expect(s.p.z).toBeGreaterThan(10);
      expect(s.p.z).toBeLessThan(end);
    }
    expect(course.stars.length).toBeGreaterThan(30);
    expect(course.rings.length).toBeGreaterThan(2);
    expect(course.clouds.length).toBeGreaterThan(2);
    expect(course.hoops.length).toBe(2);
    expect(Math.max(...course.stars.map((s) => s.p.z))).toBeGreaterThan(end * 0.85);
  });

  it('puts everything within reach of the steering', () => {
    for (const t of [...course.stars, ...course.rings, ...course.hoops, ...course.clouds]) {
      expect(Math.abs(t.p.x)).toBeLessThanOrEqual(STEER_X);
      expect(t.p.y).toBeGreaterThanOrEqual(CRUISE_Y + STEER_Y[0]);
      expect(t.p.y).toBeLessThanOrEqual(CRUISE_Y + STEER_Y[1]);
    }
  });

  it('keeps stars clear of the boost hoops, so a loop-the-loop does not hide them', () => {
    for (const h of course.hoops) for (const s of course.stars) expect(Math.abs(s.p.z - h.p.z)).toBeGreaterThan(10);
  });
});

describe('a new course each session', () => {
  const courses = Array.from({ length: 60 }, (_, n) => layoutCourse(courseFor(n)));
  const where = (c: ReturnType<typeof layoutCourse>) => c.stars.map((s) => `${s.p.x.toFixed(2)},${s.p.y.toFixed(2)},${s.p.z.toFixed(1)}`).join(' ');

  it("comes from the profile's count of finished sessions alone: the first flight flies the first course, every session the next", () => {
    expect(courseFor(0)).toBe(COURSE_SEED);
    expect(courseFor(7)).toBe(COURSE_SEED + 7);
    for (const odd of [-3, Number.NaN, Infinity]) expect(courseFor(odd)).toBe(COURSE_SEED);
    expect(courseFor(2.9)).toBe(courseFor(2));
  });

  it('lays the stars out differently from one session to the next', () => {
    const seen = new Set(courses.map(where));
    expect(seen.size).toBe(courses.length);
    for (let n = 1; n < courses.length; n++) expect(where(courses[n]!), `session ${n}`).not.toBe(where(courses[n - 1]!));
  });

  it('every course is as full as any other, all within reach of the steering, along the whole flying, and clear of the hoops', () => {
    const end = launchPosition(LAUNCH_S).z + FLY_SPEED * FLY_S;
    const counts = courses.map((c) => c.stars.length);
    // No course is better than another: about the same number of stars, rings and clouds in each.
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(4);
    for (const c of courses) {
      expect(c.stars.length).toBeGreaterThan(30);
      expect(c.rings.length).toBeGreaterThanOrEqual(3);
      expect(c.clouds.length).toBeGreaterThanOrEqual(3);
      expect(c.hoops.length).toBe(2);
      expect(Math.max(...c.stars.map((s) => s.p.z))).toBeGreaterThan(end * 0.85);
      for (const t of [...c.stars, ...c.rings, ...c.hoops, ...c.clouds]) {
        expect(Math.abs(t.p.x)).toBeLessThanOrEqual(STEER_X);
        expect(t.p.y).toBeGreaterThanOrEqual(CRUISE_Y + STEER_Y[0]);
        expect(t.p.y).toBeLessThanOrEqual(CRUISE_Y + STEER_Y[1]);
        expect(t.p.z).toBeGreaterThan(10);
        expect(t.p.z).toBeLessThan(end);
      }
      for (const h of c.hoops) for (const s of c.stars) expect(Math.abs(s.p.z - h.p.z)).toBeGreaterThan(10);
    }
  });

  it('left alone, the tiger still flies itself to the stars of any course', () => {
    for (const n of [0, 3, 11, 42]) {
      const s = startFly(layoutCourse(courseFor(n)));
      for (let t = 0; t < FLY_S; t += DT) stepFly(s, DT, hands());
      expect(s.caught, `session ${n}`).toBeGreaterThan(s.course.stars.length / 2);
    }
  });
});

describe("the play break's run-up: a tap hops", () => {
  /** Plays the run-up with taps at these seconds; returns the state and every event. */
  function runUp(taps: readonly number[], until = BREAK_STOP_S + 3, seed = COURSE_SEED) {
    const s = startRunUp(seed);
    const events: ReturnType<typeof stepRunUp> = [];
    const left = [...taps];
    for (let t = 0; t < until; t += 0.05) {
      const tapped = left.length > 0 && left[0]! <= t;
      if (tapped) left.shift();
      events.push(...stepRunUp(s, t, tapped));
    }
    return { s, events };
  }

  it('has stars along the gallop before the stop: some low, galloped through, and some high, for a hop', () => {
    for (let n = 0; n < 30; n++) {
      const s = startRunUp(courseFor(n));
      const stop = runDistance('runUp', BREAK_STOP_S);
      expect(s.stars.filter((x) => x.h === 0).length).toBeGreaterThanOrEqual(2);
      expect(s.stars.filter((x) => x.h === HIGH_STAR).length).toBeGreaterThanOrEqual(2);
      for (const x of s.stars) {
        expect(x.s).toBeGreaterThan(10);
        expect(x.s).toBeLessThan(stop - 4);
      }
    }
  });

  it('untouched, the tiger gallops through the low stars and passes the high ones by; nothing else changes', () => {
    const { s, events } = runUp([]);
    expect(events.every((e) => e.kind === 'star')).toBe(true);
    for (const x of s.stars) expect(x.got).toBe(x.h === 0);
    expect(hopHeight(s, 4)).toBe(0);
  });

  it('a tap makes a hop that goes up and comes down within HOP_S, and a tap mid-hop does not start another', () => {
    const s = startRunUp(COURSE_SEED);
    expect(stepRunUp(s, 2, true)).toContainEqual({ kind: 'hop', standing: false });
    expect(hopHeight(s, 2 + HOP_S / 2)).toBeGreaterThan(2);
    expect(stepRunUp(s, 2 + HOP_S / 3, true).some((e) => e.kind === 'hop')).toBe(false);
    expect(hopHeight(s, 2 + HOP_S + 0.01)).toBe(0);
  });

  it('a hop just before a high star catches it, and the chime goes up one step a star', () => {
    const s0 = startRunUp(COURSE_SEED);
    const high = s0.stars.find((x) => x.h === HIGH_STAR)!;
    // When the gallop reaches it, and a tap a little before.
    let reach = 0;
    while (runDistance('runUp', reach) < high.s) reach += 0.01;
    const { s, events } = runUp([reach - HOP_S / 2]);
    expect(s.stars.find((x) => x.s === high.s)!.got).toBe(true);
    const chimes = events.flatMap((e) => (e.kind === 'star' ? [e.chime] : []));
    expect(chimes).toEqual(chimes.map((_, i) => i));
  });

  it('tapping all the way catches every star', () => {
    const taps = Array.from({ length: 200 }, (_, i) => i * 0.05);
    expect(runUp(taps).s.stars.every((x) => x.got)).toBe(true);
  });

  it('at the stop a tap is a small hop, and the run-up still ends when the tiger stops, whatever was tapped', () => {
    const s = startRunUp(COURSE_SEED);
    expect(stepRunUp(s, BREAK_STOP_S + 1, true)).toContainEqual({ kind: 'hop', standing: true });
    const top = Math.max(...Array.from({ length: 20 }, (_, i) => hopHeight(s, BREAK_STOP_S + 1 + (i / 20) * HOP_S)));
    expect(top).toBeLessThan(1.5);
    expect(endsAt('runUp')).toBe(BREAK_STOP_S);
  });

  it('the drawn finger that shows to tap goes at the first tap, or after TAP_HINT_S', () => {
    const a = startRunUp(COURSE_SEED);
    expect(showsTapHint(a, 0)).toBe(true);
    expect(showsTapHint(a, TAP_HINT_S - 0.1)).toBe(true);
    expect(showsTapHint(a, TAP_HINT_S + 0.1)).toBe(false);
    stepRunUp(a, 1, true);
    expect(showsTapHint(a, 1.1)).toBe(false);
  });
});

describe('flying', () => {
  it('moves forward at a fixed speed, whatever the steering', () => {
    const z0 = launchPosition(LAUNCH_S).z;
    const a = flyAll(hands, 5).s.pos.z;
    const b = flyAll(() => ({ touching: true, target: { x: 9, y: 0 } }), 5).s.pos.z;
    expect(a - z0).toBeCloseTo(FLY_SPEED * 5, 0);
    expect(b).toBeCloseTo(a, 6);
  });

  it('after the finger lifts, it holds its line for a moment before flying itself', () => {
    const s = startFly(layoutCourse(1));
    stepFly(s, DT, { touching: true, target: { x: -8, y: CRUISE_Y } });
    for (let t = 0; t < 1; t += DT) stepFly(s, DT, hands());
    expect(Math.abs(s.vel.x)).toBeLessThan(0.5);
  });

  it('flies toward the finger, and no further than the steering allows', () => {
    const { s } = flyAll(() => ({ touching: true, target: { x: 40, y: 40 } }), 4);
    expect(s.pos.x).toBeCloseTo(STEER_X, 0);
    expect(s.pos.y).toBeCloseTo(CRUISE_Y + STEER_Y[1], 0);
    expect(s.pos.x).toBeLessThanOrEqual(STEER_X + 1e-9);
  });

  it('left alone, it flies itself to the stars and catches them', () => {
    const { events } = flyAll(hands);
    const stars = events.filter((e) => e.kind === 'star');
    expect(stars.length).toBeGreaterThan(layoutCourse(1).stars.length / 2);
  });

  it('a caught star chimes up the scale, one step per star; each star, ring, hoop and cloud is caught once', () => {
    const { events } = flyAll(hands);
    const stars = events.filter((e): e is Extract<FlyEvent, { kind: 'star' }> => e.kind === 'star');
    expect(stars.map((e) => e.chime)).toEqual(stars.map((_, i) => i));
    for (const kind of ['star', 'ring', 'hoop', 'cloud'] as const) {
      const ids = events.filter((e) => e.kind === kind).map((e) => (e as { index: number }).index);
      expect(new Set(ids).size, kind).toBe(ids.length);
    }
  });

  it('a boost hoop flown through loops the loop, and the loop is over in under 2 s', () => {
    const s = startFly(layoutCourse(1));
    const hoop = s.course.hoops[0]!;
    s.pos.z = hoop.p.z - 1;
    s.pos.x = hoop.p.x;
    s.pos.y = hoop.p.y;
    const events = stepFly(s, 0.1, { touching: true, target: { x: hoop.p.x, y: hoop.p.y } });
    expect(events.map((e) => e.kind)).toContain('hoop');
    expect(loopOffset(s).pitch).toBe(0);
    stepFly(s, 0.7, hands());
    expect(Math.abs(loopOffset(s).pitch)).toBeGreaterThan(1);
    for (let i = 0; i < 20; i++) stepFly(s, 0.1, hands());
    expect(loopOffset(s)).toEqual({ x: 0, y: 0, z: 0, pitch: 0 });
  });

  it('nothing can be failed or lost: no event takes anything away, and a star missed is just passed by', () => {
    // Fly along the very edge, away from everything.
    const { events, s } = flyAll(() => ({ touching: true, target: { x: -40, y: -40 } }));
    expect(events.filter((e) => !['star', 'ring', 'hoop', 'cloud'].includes(e.kind))).toEqual([]);
    expect(s.caught).toBeGreaterThanOrEqual(0);
  });
});

describe('a fixed length', () => {
  it('ends at the same moment whatever is caught: the end depends on nothing but the clock', () => {
    // The flight's phases are a function of its clock alone; the flying's events change only what is drawn.
    const busy = flyAll(hands);
    const idle = flyAll(() => ({ touching: true, target: { x: -40, y: -40 } }));
    expect(busy.events.length).toBeGreaterThan(idle.events.length);
    expect(endsAt('whole')).toBe(WHOLE_S);
    expect(phaseAt('whole', WHOLE_S - 0.01).phase).toBe('land');
    expect(phaseAt('whole', WHOLE_S).phase).toBe('done');
  });
});

describe('the landing', () => {
  it('glides down from wherever the flying ended to the nest on the moon, and stays there', () => {
    const from = { x: 6, y: CRUISE_Y + 3, z: 300 };
    const start = landing(from, 0);
    expect(start.pos).toEqual(from);
    const end = landing(from, LAND_S);
    expect(end.landed).toBe(true);
    expect(end.pos.y).toBeLessThan(from.y);
    expect(end.pos.z).toBeGreaterThan(from.z);
    expect(landing(from, LAND_S + 10).pos).toEqual(end.pos);
    // The nest is beside where it lands.
    const d = Math.hypot(end.nest.x - end.pos.x, end.nest.z - end.pos.z);
    expect(d).toBeGreaterThan(1);
    expect(d).toBeLessThan(4);
    expect(landing(from, LAND_S * 0.5).landed).toBe(false);
  });
});

describe('the drawn finger that shows how to steer', () => {
  const touch = (x: number): Steer => ({ touching: true, target: { x, y: CRUISE_Y } });

  it('shows from the start of the flying until the child first steers', () => {
    // A flight starts with nobody steering, whatever was touched before it (the run-up, the leap): only the flying counts.
    const s = startFly(layoutCourse(1));
    expect(showsHint(s)).toBe(true);
    for (let t = 0; t < 2; t += DT) stepFly(s, DT, hands());
    expect(showsHint(s)).toBe(true);
    stepFly(s, DT, touch(3));
    expect(showsHint(s)).toBe(false);
    // Lifting the finger does not bring it back.
    for (let t = 0; t < 1; t += DT) stepFly(s, DT, hands());
    expect(showsHint(s)).toBe(false);
  });

  it('goes by itself after HINT_S when the screen is never touched', () => {
    const s = startFly(layoutCourse(1));
    while (s.t < HINT_S - 0.05) stepFly(s, DT, hands());
    expect(showsHint(s)).toBe(true);
    while (s.t < HINT_S + 0.05) stepFly(s, DT, hands());
    expect(showsHint(s)).toBe(false);
    expect(HINT_S).toBe(6);
  });
});
