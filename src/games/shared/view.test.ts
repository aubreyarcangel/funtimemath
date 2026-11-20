// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { padSize, padValues, renderPad } from './view';

const keys = (el: Element) => [...el.querySelectorAll('.num-btn')].map((b) => Number(b.getAttribute('data-value')));

describe('the number pad and its place', () => {
  it('nothing asked: an empty place the size of the pad the question answers on', () => {
    const el = renderPad(document, null, { min: 0, max: 20 });
    expect(el.className).toBe('pad off');
    expect(el.getAttribute('data-size')).toBe('21');
    expect(keys(el)).toEqual([]);
  });

  it('a pad as large as its place is the pad alone', () => {
    const el = renderPad(document, { min: 0, max: 10 }, { min: 0, max: 10 });
    expect(el.className).toBe('pad');
    expect(el.getAttribute('data-size')).toBe('11');
    expect(keys(el)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('a pad smaller than its place stands in the larger pad’s kept place, so nothing above it moves', () => {
    const el = renderPad(document, { min: 0, max: 10 }, { min: 0, max: 20 });
    expect(el.className).toBe('pad-slot');
    const [place, pad] = [...el.children];
    expect(place!.className).toBe('pad off');
    expect(place!.getAttribute('data-size')).toBe('21');
    expect(place!.querySelectorAll('.num-btn')).toHaveLength(0);
    expect(pad!.className).toBe('pad');
    expect(pad!.getAttribute('data-size')).toBe('11');
    expect(keys(el)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});

describe('a pad\'s keys', () => {
  it('every whole number from min to max, or every step-th: the tens pad is 10 to 90', () => {
    expect(padValues({ min: 0, max: 10 })).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(padValues({ min: 10, max: 90, step: 10 })).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]);
    expect(padSize({ min: 10, max: 90, step: 10 })).toBe(9);
    expect(renderPad(document, { min: 10, max: 90, step: 10 }).className).toBe('pad tens-pad');
  });

  it('a step that is not a positive number is refused, never looped on', () => {
    for (const step of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) expect(() => padValues({ min: 10, max: 90, step }), String(step)).toThrow(RangeError);
  });
});
