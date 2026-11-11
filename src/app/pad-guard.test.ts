import { describe, expect, it } from 'vitest';
import { HELD_AT_MOST_MS, PAD_GUARD_MS, PRESS_WINDOW_MS, createPadGuard, type PadGuard } from './pad-guard';

function clock() {
  let t = 1_000;
  return { now: () => t, advance: (ms: number) => void (t += ms) };
}

describe('pad guard: a repeat tap cannot answer the next part', () => {
  it('a double tap: the second tap, soon after the first was released, is held back', () => {
    const c = clock();
    const g = createPadGuard(c.now);
    g.pressed('p1');
    c.advance(60);
    g.released('p1');
    g.answered();
    c.advance(120);
    g.pressed('p1');
    c.advance(60);
    g.released('p1');
    expect(g.accepts()).toBe(false);
  });

  it('a tap after the guard is answered as usual, and the guard is then gone', () => {
    const c = clock();
    const g = createPadGuard(c.now);
    g.pressed('p1');
    g.released('p1');
    g.answered();
    c.advance(PAD_GUARD_MS);
    expect(g.accepts()).toBe(true);
    expect(g.accepts()).toBe(true);
  });

  it('a key or finger still held when it answered keeps the next pad closed until it is released, then for the guard', () => {
    const c = clock();
    const g = createPadGuard(c.now);
    g.pressed('key:Enter');
    g.answered();
    c.advance(5_000);
    expect(g.accepts()).toBe(false);
    g.released('key:Enter');
    expect(g.accepts()).toBe(false);
    c.advance(PAD_GUARD_MS - 1);
    expect(g.accepts()).toBe(false);
    c.advance(1);
    expect(g.accepts()).toBe(true);
  });

  it('another finger lifting does not open it; only the presses that were down', () => {
    const c = clock();
    const g = createPadGuard(c.now);
    g.pressed('p1');
    g.answered();
    g.pressed('p2');
    g.released('p2');
    c.advance(PAD_GUARD_MS * 3);
    expect(g.accepts()).toBe(false);
    g.released('p1');
    c.advance(PAD_GUARD_MS);
    expect(g.accepts()).toBe(true);
  });

  it('a tap with no press behind it (an assistive click) is never held back', () => {
    const c = clock();
    const g = createPadGuard(c.now);
    expect(g.accepts()).toBe(true);
    g.answered();
    expect(g.accepts()).toBe(true);
    // A press long ago does not count either.
    g.pressed('p1');
    g.released('p1');
    c.advance(PRESS_WINDOW_MS + 1);
    g.answered();
    expect(g.accepts()).toBe(true);
  });

  it('the guard is short: about a double tap, far less than the time to hear a question', () => {
    expect(PAD_GUARD_MS).toBeGreaterThanOrEqual(250);
    expect(PAD_GUARD_MS).toBeLessThanOrEqual(500);
  });
});

/** A tap as a browser sends it: down, up, then the click is checked. */
function tap(g: PadGuard, id: string, key?: string): boolean {
  g.pressed(id);
  g.released(id);
  return g.accepts(key);
}

describe('pad guard: it can never lock the pads', () => {
  /** Answers with this press still down, as a second finger or a held key does. */
  function answeredHolding(id: string) {
    const c = clock();
    const g = createPadGuard(c.now);
    g.pressed('pointer:1');
    g.pressed(id);
    g.released('pointer:1');
    g.answered();
    return { c, g };
  }

  it('a release lost when the page is hidden (or the window blurred): a click and a new tap after the guard answer', () => {
    const { c, g } = answeredHolding('pointer:3');
    c.advance(PAD_GUARD_MS);
    expect(g.accepts()).toBe(false);
    g.releaseAll();
    expect(g.accepts()).toBe(true);
    expect(tap(g, 'pointer:3')).toBe(true);
  });

  it('a release lost with no event at all (a system gesture): a new press answers once the guard has passed', () => {
    const { c, g } = answeredHolding('pointer:3');
    c.advance(PAD_GUARD_MS);
    expect(tap(g, 'pointer:4')).toBe(true);
    // The same pointer id used again after its release was lost.
    c.advance(1);
    g.answered();
    c.advance(PAD_GUARD_MS);
    expect(tap(g, 'pointer:3')).toBe(true);
  });

  it('a press down for longer than a child would hold one is forgotten, so even a click with no press behind it answers', () => {
    const { c, g } = answeredHolding('pointer:3');
    c.advance(HELD_AT_MOST_MS);
    expect(g.accepts()).toBe(false);
    c.advance(1);
    expect(g.accepts()).toBe(true);
  });

  it('pointercancel and lostpointercapture end a press as pointerup does', () => {
    const { c, g } = answeredHolding('pointer:3');
    g.released('pointer:3');
    c.advance(PAD_GUARD_MS);
    expect(g.accepts()).toBe(true);
  });

  it('a key held when the window lost focus: keyup never comes; the next press answers', () => {
    const { c, g } = answeredHolding('key:Enter');
    c.advance(5_000);
    expect(g.accepts()).toBe(false);
    g.releaseAll();
    expect(g.accepts()).toBe(true);
    g.pressed('key:Enter');
    expect(g.accepts()).toBe(true);
  });

  it('a held keyboard key repeating its click does not answer the next part; pressed again, it does', () => {
    const { c, g } = answeredHolding('key:Enter');
    for (let i = 0; i < 20; i++) {
      c.advance(50);
      expect(g.accepts('5')).toBe(false);
    }
    g.released('key:Enter');
    c.advance(10);
    g.pressed('key:Enter');
    expect(g.accepts('5')).toBe(true);
  });

  it('a resting second finger does not hold back a tap with another', () => {
    const { c, g } = answeredHolding('pointer:9');
    c.advance(150);
    expect(tap(g, 'pointer:2')).toBe(false);
    c.advance(PAD_GUARD_MS);
    expect(tap(g, 'pointer:2')).toBe(true);
    // Still resting, its release never seen.
    c.advance(3_000);
    expect(tap(g, 'pointer:5')).toBe(true);
  });

  it('multi-touch: two fingers down together after the guard; the tap answers, and a lost release of one locks nothing', () => {
    const c = clock();
    const g = createPadGuard(c.now);
    expect(tap(g, 'pointer:1')).toBe(true);
    g.answered();
    c.advance(PAD_GUARD_MS + 10);
    g.pressed('pointer:2');
    g.pressed('pointer:3');
    g.released('pointer:3');
    expect(g.accepts()).toBe(true);
    // pointer:2's release is lost; a new tap after the next answer's guard still answers.
    g.answered();
    c.advance(PAD_GUARD_MS);
    expect(tap(g, 'pointer:4')).toBe(true);
  });

  it('a press that begins just before the guard passes is a repeat tap; one that begins as it passes is not', () => {
    const c = clock();
    const g = createPadGuard(c.now);
    tap(g, 'pointer:1');
    g.answered();
    c.advance(PAD_GUARD_MS - 1);
    g.pressed('pointer:1');
    c.advance(200);
    g.released('pointer:1');
    expect(g.accepts()).toBe(false);
    g.answered();
    c.advance(PAD_GUARD_MS);
    g.pressed('pointer:1');
    c.advance(200);
    g.released('pointer:1');
    expect(g.accepts()).toBe(true);
  });
});

describe('pad guard: after a wrong first try only a repeat tap on the same key is held back', () => {
  function wrongFirstTry(key: string) {
    const c = clock();
    const g = createPadGuard(c.now);
    tap(g, 'pointer:1', key);
    g.answered({ fix: true, key });
    return { c, g };
  }

  it('a quick tap on another key answers the fix at once', () => {
    const { c, g } = wrongFirstTry('7');
    c.advance(120);
    expect(tap(g, 'pointer:1', '8')).toBe(true);
  });

  it('a quick second tap on the same key is held back, then that key answers as usual', () => {
    const { c, g } = wrongFirstTry('7');
    c.advance(120);
    expect(tap(g, 'pointer:1', '7')).toBe(false);
    c.advance(PAD_GUARD_MS);
    expect(tap(g, 'pointer:1', '7')).toBe(true);
  });

  it('a held key repeating its click on the same key does not answer the fix', () => {
    const c = clock();
    const g = createPadGuard(c.now);
    g.pressed('key:Enter');
    expect(g.accepts('7')).toBe(true);
    g.answered({ fix: true, key: '7' });
    c.advance(600);
    expect(g.accepts('7')).toBe(false);
  });

  it('a right answer after the fix guards every key again', () => {
    const { c, g } = wrongFirstTry('7');
    c.advance(PAD_GUARD_MS);
    expect(tap(g, 'pointer:1', '8')).toBe(true);
    g.answered();
    c.advance(100);
    expect(tap(g, 'pointer:1', '3')).toBe(false);
  });
});

describe('pad guard: the invariant over any events', () => {
  /** A small seeded generator, so a failure can be replayed. */
  function rng(seed: number) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 2 ** 32;
    };
  }
  const IDS = ['pointer:1', 'pointer:2', 'pointer:3', 'key:Enter', 'key:Space', 'key:Digit5'];
  const KEYS = ['0', '1', '2', '7', 'tens:90', 'ones:4'];

  it('from any reachable state, a new press that starts at least PAD_GUARD_MS after the last answer is accepted', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const r = rng(seed);
      const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
      const c = clock();
      const g = createPadGuard(c.now);
      let lastAnswer = -Infinity;
      const log: string[] = [];
      const steps = 10 + Math.floor(r() * 60);
      for (let i = 0; i < steps; i++) {
        const roll = r();
        if (roll < 0.3) {
          const id = pick(IDS);
          g.pressed(id);
          log.push(`down ${id}`);
        } else if (roll < 0.5) {
          const id = pick(IDS);
          g.released(id);
          log.push(`up ${id}`);
        } else if (roll < 0.55) {
          g.releaseAll();
          log.push('releaseAll');
        } else if (roll < 0.75) {
          const how = r() < 0.4 ? { fix: true as const, key: pick(KEYS) } : { fix: false as const };
          g.answered(how);
          lastAnswer = c.now();
          log.push(`answered ${JSON.stringify(how)}`);
        } else if (roll < 0.85) {
          const k = pick(KEYS);
          g.accepts(k);
          log.push(`accepts ${k}`);
        } else {
          const ms = Math.floor(r() * (r() < 0.2 ? 15_000 : 500));
          c.advance(ms);
          log.push(`+${ms}`);
        }
      }
      // A new deliberate press once the guard has passed: a finger (the click comes on release) or a key (on keydown).
      const wait = Math.max(0, lastAnswer + PAD_GUARD_MS - c.now()) + Math.floor(r() * 50);
      c.advance(wait);
      const id = pick(IDS);
      const key = pick(KEYS);
      g.pressed(id);
      const byKey = r() < 0.5;
      if (!byKey) {
        c.advance(Math.floor(r() * 300));
        g.released(id);
      }
      expect(g.accepts(key), `seed ${seed}: ${log.join(', ')}, then +${wait}, ${byKey ? 'keydown' : 'tap'} ${id} on ${key}`).toBe(true);
    }
  });
});
