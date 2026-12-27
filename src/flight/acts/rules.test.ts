import { describe, expect, it } from 'vitest';
import {
  DANCE_IDLE_S,
  DANCE_MOVES,
  Dance,
  MAKE_S,
  POUNCE_S,
  Pounces,
  TRACK_IDLE_S,
  TRACK_LIMIT_S,
  TRACK_STEPS,
  Tracks,
  pounceParts,
  shareOf,
  stepsOf,
  trackTime,
  type DanceEvent,
  type Dot,
  type PounceEvent,
} from './rules';

const DT = 0.05;

describe("sharing out the picture's stars", () => {
  it('sends every star by the last turn, never more, and some on the first', () => {
    for (const stars of [5, 9, 27]) {
      for (const of of [1, 8, 9]) {
        const shares = Array.from({ length: of + 3 }, (_, i) => shareOf(stars, i, of));
        expect(shares[0]).toBe(0);
        expect(shares[1]).toBeGreaterThan(0);
        expect(shares[of]).toBe(stars);
        expect(shares.at(-1)).toBe(stars);
        expect([...shares].sort((a, b) => a - b)).toEqual(shares);
      }
    }
  });
});

describe('Star tracks', () => {
  const line = (n: number): Dot[] => Array.from({ length: n }, (_, i) => [i, i]);
  /** The tiger takes each step the moment it may. */
  const play = (t: Tracks, seconds: number, touching = false) => {
    for (let s = 0; s < seconds && !t.finished; s += DT) {
      t.step(DT, touching);
      while (t.next());
    }
  };

  it('goes along every stroke in turn, with a leap to the start of each', () => {
    const steps = stepsOf([
      [
        [0, 0],
        [1, 0],
      ],
      [
        [5, 5],
        [6, 5],
      ],
    ]);
    expect(steps.map((s) => s.from)).toEqual([null, [0, 0], null, [5, 5]]);
    expect(steps.map((s) => s.to)).toEqual([
      [0, 0],
      [1, 0],
      [5, 5],
      [6, 5],
    ]);
  });

  it('the child leads a small picture to its last star', () => {
    const t = new Tracks([line(5)]);
    expect(t.next()?.to).toEqual([0, 0]);
    for (let i = 1; i < 5; i++) {
      expect(t.goal?.to).toEqual([i, i]);
      t.reach();
      expect(t.next()?.to).toEqual([i, i]);
    }
    expect(t.goal).toBeNull();
    expect(t.finished).toBe(true);
    t.reach();
    expect(t.next()).toBeNull();
  });

  it('of a big picture the child draws the first steps, and the tiger the rest', () => {
    const t = new Tracks([line(40)]);
    let led = 0;
    while (t.goal) {
      t.reach();
      led++;
    }
    expect(led).toBe(TRACK_STEPS - 1); // the first star is the tiger's leap in
    expect(t.finishing).toBe(true);
    while (t.next());
    expect(t.finished).toBe(true);
  });

  it('left alone, the tiger goes on by itself, and the picture is whole soon after the limit at the latest', () => {
    const t = new Tracks([line(12)]);
    play(t, TRACK_IDLE_S - 0.5);
    expect(t.asked).toBe(0);
    play(t, 1);
    expect(t.asked).toBe(1);
    play(t, TRACK_LIMIT_S);
    expect(t.finished).toBe(true);
  });

  it('a finger resting on the screen holds the tiger back, but not past the limit', () => {
    const t = new Tracks([line(12)]);
    play(t, TRACK_LIMIT_S - 1, true);
    expect(t.asked).toBe(0);
    play(t, 2, true);
    expect(t.finished).toBe(true);
  });

  it('takes longer over a longer line, and hurries once the tiger is finishing', () => {
    const along = { to: [1, 1] as Dot, from: [0, 0] as Dot };
    expect(trackTime(along, 10, false)).toBeGreaterThan(trackTime(along, 5, false));
    expect(trackTime(along, 100, false)).toBeLessThan(1);
    expect(trackTime(along, 100, true)).toBeLessThanOrEqual(0.3);
  });
});

describe('Cloud pounce', () => {
  const play = (p: Pounces, seconds: number) => {
    const out: PounceEvent[] = [];
    for (let s = 0; s < seconds; s += DT) out.push(...p.step(DT));
    return out;
  };

  it('a tap is a crouch, a leap and a landing, in that order', () => {
    const p = new Pounces();
    p.ask({ cloud: 2 });
    const seen = play(p, 3);
    expect(seen.map((e) => e.kind)).toEqual(['crouch', 'leap', 'land']);
    expect(seen.every((e) => e.kind !== 'over' && 'cloud' in e.pounce.prey && e.pounce.prey.cloud === 2)).toBe(true);
    expect(p.now).toBeNull();
  });

  it('keeps two taps made during a pounce, and lets the rest go', () => {
    const p = new Pounces();
    p.ask({ cloud: 0 });
    p.step(DT);
    for (const cloud of [1, 2, 3, 4]) p.ask({ cloud });
    const landed = play(p, 10).flatMap((e) => (e.kind === 'land' && 'cloud' in e.pounce.prey ? [e.pounce.prey.cloud] : []));
    expect(landed).toEqual([0, 1, 2]);
  });

  it('every fourth pounce is a high one, which takes longer', () => {
    const p = new Pounces();
    const high: boolean[] = [];
    for (let i = 0; i < 8; i++) {
      p.ask({ x: 0, z: 0 });
      for (const e of play(p, 2.2)) if (e.kind === 'land') high.push(e.pounce.high);
    }
    expect(high).toEqual([false, false, false, true, false, false, false, true]);
    expect(pounceParts({ prey: { cloud: 0 }, high: true, t: 1, landed: false }).leap).toBeLessThan(pounceParts({ prey: { cloud: 0 }, high: false, t: 1, landed: false }).leap);
  });

  it('is over once, after its time, however many taps there were, and lets the last pounce land', () => {
    for (const every of [Infinity, 0.3]) {
      const p = new Pounces();
      const seen: PounceEvent[] = [];
      let next = every;
      for (let s = 0; s < POUNCE_S + 6; s += DT) {
        if (s > next) {
          p.ask({ cloud: 1 });
          next += every;
        }
        seen.push(...p.step(DT));
      }
      const count = (k: PounceEvent['kind']) => seen.filter((e) => e.kind === k).length;
      expect(count('over')).toBe(1);
      expect(seen.at(-1)?.kind).toBe('over');
      expect(count('land')).toBe(count('crouch'));
    }
  });
});

describe('Moon dance', () => {
  const play = (d: Dance, seconds: number) => {
    const out: DanceEvent[] = [];
    for (let s = 0; s < seconds; s += DT) out.push(...d.step(DT));
    return out;
  };
  const back = (es: DanceEvent[]) => es.flatMap((e) => (e.kind === 'move' && e.back ? [e.move] : []));

  it('dances back the moves the child made, in their order', () => {
    const d = new Dance();
    for (const m of [4, 0, 0, 2]) {
      d.press(m);
      play(d, 1.2);
    }
    // Four moves take 4.8 s; the tiger adds some of its own while nobody taps.
    const mine = d.made.slice();
    expect(mine).toEqual([4, 0, 0, 2]);
    const rest = play(d, 60);
    expect(rest.filter((e) => e.kind === 'watch')).toHaveLength(1);
    expect(back(rest)).toEqual([...d.dance]);
    expect(d.dance.slice(0, 4)).toEqual(mine);
    expect(rest.at(-1)?.kind).toBe('over');
  });

  it('dances back only the last moves of a long dance', () => {
    const d = new Dance();
    for (let s = 0; s < MAKE_S; s += DT) {
      d.press(Math.floor(s) % 5);
      d.step(DT);
    }
    expect(d.made.length).toBeGreaterThan(DANCE_MOVES);
    expect(back(play(d, 30))).toEqual(d.made.slice(-DANCE_MOVES));
  });

  it('a tap early in a move waits for its turn; the newest tap counts', () => {
    const d = new Dance();
    d.press(0);
    d.step(DT);
    d.press(1);
    d.press(2);
    play(d, 1.5);
    expect(d.made).toEqual([0, 2]);
  });

  it('left alone, the tiger makes a dance of its own, and it ends', () => {
    const d = new Dance();
    const seen = play(d, DANCE_IDLE_S + 1);
    expect(seen.some((e) => e.kind === 'move')).toBe(true);
    expect(play(d, 60).at(-1)?.kind).toBe('over');
    expect(d.dance.length).toBeGreaterThan(0);
  });

  it('a stone tapped while the dance is danced back changes nothing', () => {
    const d = new Dance();
    d.press(3);
    play(d, MAKE_S + 1);
    expect(d.mode).not.toBe('make');
    const was = [...d.made];
    d.press(1);
    expect(back(play(d, 30))).toEqual(was.slice(-DANCE_MOVES));
  });
});
