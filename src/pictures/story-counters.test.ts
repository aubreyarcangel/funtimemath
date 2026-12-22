// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { ONES_COLOUR, renderStoryCounters } from './index';

const at = (svg: Element) => [...svg.querySelectorAll('circle')].map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]);

describe('a number’s counters in a story box', () => {
  it('fill rows of five, top row first; past ten a second group stands beside the first', () => {
    expect(at(renderStoryCounters(document, 6, 10))).toEqual([[20, 20], [60, 20], [100, 20], [140, 20], [180, 20], [20, 60]]);
    expect(at(renderStoryCounters(document, 11, 20)).at(-1)).toEqual([244, 20]);
  });

  it('the drawing is one size whatever the number', () => {
    const box = (n: number) => renderStoryCounters(document, n, 20).getAttribute('viewBox');
    expect(new Set([0, 1, 10, 20].map(box)).size).toBe(1);
  });

  it('draws the known part hollow and the rest in the ones colour', () => {
    const svg = renderStoryCounters(document, 14, 20, 9);
    expect(svg.querySelectorAll('[data-cell="outlined"]')).toHaveLength(9);
    expect([...svg.querySelectorAll('[data-cell="ones"]')].map((c) => c.getAttribute('fill'))).toEqual(Array(5).fill(ONES_COLOUR));
  });

  it('refuses more than it holds', () => {
    expect(() => renderStoryCounters(document, 11, 10)).toThrow(RangeError);
    expect(() => renderStoryCounters(document, 4, 5, 5)).toThrow(RangeError);
  });
});
