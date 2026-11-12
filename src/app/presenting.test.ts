import { describe, expect, it } from 'vitest';
import { LINES } from '../voice';
import { createPresenting, type PresentingDeps } from './presenting';

/** Fake effects: lines finish when the test says so; paints and timers run when flushed. */
function harness(reducedMotion = false) {
  const lines: { text: string; finish: () => void }[] = [];
  const paints: (() => void)[] = [];
  const timers: { ms: number; fn: () => void }[] = [];
  let current = 1;
  let presented = 0;
  const deps: PresentingDeps = {
    sayLine: () =>
      new Promise<void>((resolve) => {
        lines.push({ text: 'line', finish: resolve });
      }),
    afterPaint: (fn) => void paints.push(fn),
    later: (ms, fn) => void timers.push({ ms, fn }),
    still: (run) => run === current,
    presented: () => void presented++,
    reducedMotion: () => reducedMotion,
  };
  const settle = () => new Promise((r) => setTimeout(r, 0));
  return {
    p: createPresenting(deps),
    lines,
    paints,
    timers,
    presented: () => presented,
    newRun: () => ++current,
    run: () => current,
    settle,
  };
}

const TAP = { kind: 'tap' } as const;
const here = [LINES.hereAre(5)];

describe('presentation steps in the app', () => {
  it('a tap step opens only once its line has finished; a tap before that does nothing', async () => {
    const h = harness();
    h.p.enter(TAP, here, h.run());
    expect(h.lines).toHaveLength(1);
    expect(h.p.tap(TAP)).toBe(false);
    h.lines[0]!.finish();
    await h.settle();
    expect(h.p.tap(TAP)).toBe(true);
    expect(h.presented()).toBe(1);
    // Used once: a second tap does nothing.
    expect(h.p.tap(TAP)).toBe(false);
    expect(h.presented()).toBe(1);
  });

  it('a tap step with no line is open at once', () => {
    const h = harness();
    h.p.enter(TAP, null, h.run());
    expect(h.p.tap(TAP)).toBe(true);
  });

  it('a repeat closes the tap again until the repeated line has finished', async () => {
    const h = harness();
    h.p.enter(TAP, here, h.run());
    h.lines[0]!.finish();
    await h.settle();
    let finishRepeat = () => {};
    h.p.lineRepeated(new Promise<void>((r) => (finishRepeat = r)), h.run());
    expect(h.p.tap(TAP)).toBe(false);
    finishRepeat();
    await h.settle();
    expect(h.p.tap(TAP)).toBe(true);
  });

  it('a line that finishes after its effects were cancelled opens nothing', async () => {
    const h = harness();
    h.p.enter(TAP, here, h.run());
    h.newRun(); // hidden, or the phase changed
    h.p.close();
    h.lines[0]!.finish();
    await h.settle();
    expect(h.p.tap(TAP)).toBe(false);
  });

  it('closing shuts an open tap', () => {
    const h = harness();
    h.p.enter(TAP, null, h.run());
    h.p.close();
    expect(h.p.tap(TAP)).toBe(false);
  });

  it('a tap means nothing on a step that is not a tap step', () => {
    const h = harness();
    h.p.enter(TAP, null, h.run());
    expect(h.p.tap({ kind: 'wait', ms: 600 })).toBe(false);
    expect(h.p.tap(null)).toBe(false);
    expect(h.presented()).toBe(0);
  });

  it('a wait step lasts its time from when it is painted, then completes, unless its effects were cancelled', () => {
    const h = harness();
    h.p.enter({ kind: 'wait', ms: 600 }, null, h.run());
    expect(h.timers).toHaveLength(0);
    h.paints.shift()!();
    expect(h.timers.map((t) => t.ms)).toEqual([600]);
    h.timers.shift()!.fn();
    expect(h.presented()).toBe(1);

    h.p.enter({ kind: 'wait', ms: 600 }, null, h.run());
    h.paints.shift()!();
    h.newRun();
    h.timers.shift()!.fn();
    expect(h.presented()).toBe(1);
  });

  it('with reduced motion a wait step completes at once: nothing moves, so nothing is waited for', async () => {
    const h = harness(true);
    h.p.enter({ kind: 'wait', ms: 600 }, null, h.run());
    await h.settle();
    expect(h.paints).toHaveLength(0);
    expect(h.timers).toHaveLength(0);
    expect(h.presented()).toBe(1);
    // Still tied to its effect run.
    h.p.enter({ kind: 'wait', ms: 600 }, null, h.run());
    h.newRun();
    await h.settle();
    expect(h.presented()).toBe(1);
  });

  it('a still wait (a group highlighted before it moves, R49, R131) is held for its time with reduced motion too: it is a still picture, not a movement', async () => {
    for (const reduced of [false, true]) {
      const h = harness(reduced);
      h.p.enter({ kind: 'wait', ms: 500, still: true }, null, h.run());
      await h.settle();
      expect(h.presented(), String(reduced)).toBe(0);
      h.paints.shift()!();
      expect(h.timers.map((t) => t.ms)).toEqual([500]);
      h.timers.shift()!.fn();
      expect(h.presented()).toBe(1);
    }
  });
});
