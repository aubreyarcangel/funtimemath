// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { holdToConfirm } from './hold-confirm';

const MS = 2000;

function setup() {
  document.body.innerHTML = '<button type="button">Yes</button>';
  const el = document.querySelector('button')!;
  const done = vi.fn();
  const progress: number[] = [];
  const states: string[] = [];
  const control = holdToConfirm(el, {
    ms: MS,
    onProgress: (p) => progress.push(p),
    onState: (s) => states.push(s),
    onDone: done,
  });
  return { el, done, progress, states, control };
}
const pointer = (el: Element, type: string, id = 1) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, bubbles: true, cancelable: true }));
const key = (el: Element, type: string, k = 'Enter', repeat = false) => el.dispatchEvent(new KeyboardEvent(type, { key: k, repeat, bubbles: true, cancelable: true }));

describe('a button held to confirm', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('a tap, or a click with no press behind it, does nothing', async () => {
    const { el, done } = setup();
    el.click();
    pointer(el, 'pointerdown');
    pointer(el, 'pointerup');
    el.click();
    await vi.advanceTimersByTimeAsync(MS * 3);
    expect(done).not.toHaveBeenCalled();
  });

  it.each(['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'])('a press ended early by %s cancels, and the bar empties', async (end) => {
    const { el, done, progress, states } = setup();
    pointer(el, 'pointerdown');
    await vi.advanceTimersByTimeAsync(MS - 50);
    expect(progress.at(-1)!).toBeGreaterThan(0.9);
    pointer(el, end);
    expect(progress.at(-1)).toBe(0);
    expect(states).toEqual(['holding', 'idle']);
    await vi.advanceTimersByTimeAsync(MS * 3);
    expect(done).not.toHaveBeenCalled();
  });

  it('held for the whole time, it confirms once, exactly at the end', async () => {
    const { el, done, progress, states } = setup();
    pointer(el, 'pointerdown');
    await vi.advanceTimersByTimeAsync(MS / 2);
    expect(progress.at(-1)).toBeCloseTo(0.5, 1);
    await vi.advanceTimersByTimeAsync(MS / 2 - 1);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toHaveBeenCalledTimes(1);
    // Then it is ready again (if the confirmation was ignored, it must not stay "done").
    expect(progress.slice(-2)).toEqual([1, 0]);
    expect(states).toEqual(['holding', 'done', 'idle']);
    pointer(el, 'pointerup');
    await vi.advanceTimersByTimeAsync(MS * 2);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a second finger neither restarts nor ends the hold', async () => {
    const { el, done } = setup();
    pointer(el, 'pointerdown', 1);
    await vi.advanceTimersByTimeAsync(1000);
    pointer(el, 'pointerdown', 2);
    pointer(el, 'pointerup', 2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('after an early release, a fresh press needs the whole time again', async () => {
    const { el, done } = setup();
    pointer(el, 'pointerdown');
    await vi.advanceTimersByTimeAsync(1500);
    pointer(el, 'pointerup');
    pointer(el, 'pointerdown');
    await vi.advanceTimersByTimeAsync(1500);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(500);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('Enter or Space held works the same; a repeat does not restart it; letting go cancels', async () => {
    const { el, done } = setup();
    key(el, 'keydown', ' ');
    await vi.advanceTimersByTimeAsync(1000);
    key(el, 'keydown', ' ', true);
    key(el, 'keyup', ' ');
    await vi.advanceTimersByTimeAsync(MS);
    expect(done).not.toHaveBeenCalled();
    key(el, 'keydown', 'Enter');
    await vi.advanceTimersByTimeAsync(1000);
    key(el, 'keydown', 'Enter', true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('cancel() from outside (the page hidden) stops a hold', async () => {
    const { el, done, control } = setup();
    pointer(el, 'pointerdown');
    await vi.advanceTimersByTimeAsync(1000);
    control.cancel();
    await vi.advanceTimersByTimeAsync(MS * 2);
    expect(done).not.toHaveBeenCalled();
  });

  it('works where pointer capture throws; a finger moved off it then ends the hold', async () => {
    const { el, done } = setup();
    el.setPointerCapture = () => {
      throw new DOMException('no capture', 'NotFoundError');
    };
    pointer(el, 'pointerdown');
    await vi.advanceTimersByTimeAsync(1000);
    pointer(el, 'pointerleave');
    await vi.advanceTimersByTimeAsync(MS * 2);
    expect(done).not.toHaveBeenCalled();
    pointer(el, 'pointerdown');
    await vi.advanceTimersByTimeAsync(MS);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('takes no callout or menu on a long press', () => {
    const { el } = setup();
    const menu = new Event('contextmenu', { bubbles: true, cancelable: true });
    el.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
  });
});
