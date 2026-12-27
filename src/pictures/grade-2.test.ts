// @vitest-environment happy-dom
/** Grade 2's pictures: how many counters each state draws, in one size, and what they refuse. */
import { describe, expect, it } from 'vitest';
import { layoutPlaces, layoutShiftTen, layoutSplit, layoutTenPair, renderPlaces, renderShiftTen, renderSplit, renderTenPair, type PlacesState, type TenPairState } from './index';

const ARRANGEMENTS = ['wide', 'stacked'] as const;
const count = (el: Element, sel: string) => el.querySelectorAll(sel).length;
const boxOf = (el: Element) => el.getAttribute('viewBox')!.split(' ').map(Number) as [number, number, number, number];
/** Every counter drawn lies inside the drawing. */
const inside = (svg: Element) => {
  const [, , w, h] = boxOf(svg);
  for (const c of svg.querySelectorAll('circle')) {
    const [x, y, r] = ['cx', 'cy', 'r'].map((k) => Number(c.getAttribute(k))) as [number, number, number];
    expect(x - r >= 0 && y - r >= 0 && x + r <= w && y + r <= h, `${x},${y} in ${w}x${h}`).toBe(true);
  }
};

describe('three ten frames, two of which make ten', () => {
  it('keeps every counter and one size through the move', () => {
    const l = layoutTenPair([6, 5, 4]);
    expect([l.filled, l.moved, l.third]).toEqual([0, 2, 1]);
    const states: TenPairState[] = [{ kind: 'asked' }, { kind: 'highlighted', ms: 500 }, { kind: 'moving', ms: 600 }, { kind: 'made' }];
    for (const a of ARRANGEMENTS) {
      const drawn = states.map((s) => renderTenPair(document, l, s, a));
      for (const svg of drawn) expect(count(svg, '[data-cell]')).toBe(15);
      expect(new Set(drawn.map((s) => s.getAttribute('viewBox'))).size).toBe(1);
      expect(count(drawn[3]!, '[data-cell="ten"]')).toBe(10);
      drawn.forEach(inside);
    }
  });
  it('refuses numbers with no pair, or two', () => {
    expect(() => layoutTenPair([1, 2, 3])).toThrow(RangeError);
    expect(() => layoutTenPair([5, 5, 5])).toThrow(RangeError);
  });
});

describe('numbers in rows of tens and ones', () => {
  it.each([[[47, 25]], [[33, 56]], [[32, 49, 15]]])('%j: the same tens and ones in every state, in one size', (numbers) => {
    const l = layoutPlaces(numbers);
    const total = numbers.reduce((t, n) => t + n, 0);
    expect(l.tens * 10 + l.ones).toBe(total);
    for (const a of ARRANGEMENTS) {
      const drawn = (['rows', 'tens', 'all'] as const).map((together) => renderPlaces(document, l, { together, asking: null } satisfies PlacesState, a));
      for (const svg of drawn) {
        const small = count(svg, '[data-small-ten]');
        expect(small).toBe(l.tens);
        expect(count(svg, '[data-cell]') - 10 * small).toBe(l.ones);
        inside(svg);
      }
      expect(new Set(drawn.map((s) => s.getAttribute('viewBox'))).size).toBe(1);
      expect(count(renderPlaces(document, l, { together: 'none', asking: null }, a), '[data-cell]')).toBe(0);
    }
  });
  it('refuses what it cannot draw', () => {
    for (const bad of [[47], [20, 30], [60, 41], [59, 58]]) expect(() => layoutPlaces(bad), bad.join()).toThrow(RangeError);
  });
});

describe('a shifted ten with some taken', () => {
  it('crosses out exactly the tens and ones taken, from 51 to 99', () => {
    for (const n of [53, 72, 98]) {
      for (const arrangement of ARRANGEMENTS) {
        const svg = renderShiftTen(document, layoutShiftTen(n), { state: { kind: 'shifted' }, counters: 'shown', taken: { tens: 2, ones: 7 }, arrangement });
        expect(count(svg, '[data-taken]'), `${n} ${arrangement}`).toBe(9);
        inside(svg);
      }
    }
  });
});

describe('tens as units', () => {
  it('draws one disc marked 10 for each ten', () => {
    const svg = renderSplit(document, layoutSplit('ten-frame', 10, 6, 10), { kind: 'uncovered' });
    expect([...svg.querySelectorAll('text')].filter((t) => t.textContent === '10')).toHaveLength(10);
  });
});
