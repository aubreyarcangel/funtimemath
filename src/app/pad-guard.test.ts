import { describe, expect, it } from 'vitest';
import { PAD_GUARD_MS, PRESS_WINDOW_MS, createPadGuard } from './pad-guard';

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
