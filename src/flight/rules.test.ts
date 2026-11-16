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
  endsAt,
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
