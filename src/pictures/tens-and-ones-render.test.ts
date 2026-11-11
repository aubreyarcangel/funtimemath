// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { layoutFrame } from './layout';
import { ONES_COLOUR, TENS_COLOUR, renderFrames } from './render';
import { layoutTensAndOnes } from './tens-and-ones';
import { TENS_AND_ONES_GEOMETRY, renderTensAndOnes } from './tens-and-ones-render';

const draw = (total: number, more = 0, counters: 'shown' | 'hidden' = 'shown') =>
  renderTensAndOnes(document, layoutTensAndOnes(total, more), { counters });

const cells = (root: Element, cell: string) => root.querySelectorAll(`[data-cell="${cell}"]`);
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const viewBox = (svg: SVGSVGElement) => svg.getAttribute('viewBox')!.split(' ').map(Number);

/** The rectangle a small ten takes, from its own placing (translate and scale). */
function smallTenBox(g: Element): { x: number; y: number; w: number; h: number } {
  const m = /translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '');
  if (!m) throw new Error('a small ten is placed by translate and scale');
  const s = Number(m[3]);
  return { x: Number(m[1]), y: Number(m[2]), w: 500 * s, h: 200 * s };
}

describe('tens and ones renderer', () => {
  it('65 is six small filled ten frames in the tens colour and a working frame holding 5 ones, its empty boxes in view', () => {
    const svg = draw(65);
    const tens = svg.querySelectorAll('[data-small-ten]');
    expect(tens).toHaveLength(6);
    for (const t of tens) {
      expect(cells(t, 'ten')).toHaveLength(10);
      expect(t.querySelectorAll('[data-box]')).toHaveLength(10);
      expect(cells(t, 'ten')[0]!.getAttribute('fill')).toBe(TENS_COLOUR);
    }
    const working = svg.querySelector('[data-working]')!;
    expect(working.querySelectorAll('[data-box]')).toHaveLength(10);
    expect(cells(svg, 'one')).toHaveLength(5);
    expect(cells(svg, 'one')[0]!.getAttribute('fill')).toBe(ONES_COLOUR);
    expect(cells(svg, 'ten')).toHaveLength(60);
  });

  it('draws every total from 21 to 100 with the right counts', () => {
    for (let total = 21; total <= 100; total++) {
      const svg = draw(total);
      const tens = Math.floor(total / 10);
      expect(svg.querySelectorAll('[data-small-ten]'), `${total}`).toHaveLength(tens);
      expect(cells(svg, 'ten'), `${total}`).toHaveLength(tens * 10);
      expect(cells(svg, 'one'), `${total}`).toHaveLength(total % 10);
      expect(svg.querySelector('[data-working]')!.querySelectorAll('[data-box]'), `${total}`).toHaveLength(10);
    }
  });

  it('draws "how many more" as outlined counters on the working frame, after the ones', () => {
    const svg = draw(65, 5);
    const more = cells(svg, 'more');
    expect(more).toHaveLength(5);
    expect(more[0]!.getAttribute('fill')).toBe('none');
    expect(more[0]!.getAttribute('stroke')).toBe(ONES_COLOUR);
  });

  it('the working frame is a normal-size ten frame: the same box size as every other frame picture', () => {
    const working = draw(65).querySelector('[data-working]')!.querySelector('[data-box]')!;
    const plain = renderFrames(document, layoutFrame('ten-frame', 5), { counters: 'shown' }).querySelector('[data-box]')!;
    expect(num(working, 'width')).toBe(num(plain, 'width'));
    expect(num(working, 'height')).toBe(num(plain, 'height'));
  });

  it('is as wide as two ten frames, so where it is drawn as wide its working frame is the same size as theirs', () => {
    const two = renderFrames(document, layoutFrame('two-ten-frames', 14), { counters: 'shown' });
    expect(viewBox(draw(65))[2]).toBe(viewBox(two)[2]);
  });

  it('one picture size and one working frame place for every total, so nothing moves from 87 to 90 or between questions', () => {
    const first = draw(21);
    const box = (svg: SVGSVGElement) => {
      const b = svg.querySelector('[data-working] rect')!;
      return ['x', 'y', 'width', 'height'].map((a) => b.getAttribute(a)).join(',');
    };
    for (const [total, more] of [[29, 0], [65, 5], [87, 3], [90, 0], [99, 0], [99, 1], [100, 0]] as const) {
      const svg = draw(total, more);
      expect(svg.getAttribute('viewBox'), `${total}`).toBe(first.getAttribute('viewBox'));
      expect(box(svg), `${total}`).toBe(box(first));
    }
    // A small ten keeps its place when more come after it.
    const t = (svg: SVGSVGElement, i: number) => svg.querySelectorAll('[data-small-ten]')[i]!.getAttribute('transform');
    expect(t(draw(90), 7)).toBe(t(draw(100), 7));
    expect(t(draw(29), 1)).toBe(t(draw(99), 1));
  });

  it('small tens sit in one row, in order, apart from each other and from the working frame, inside the picture', () => {
    const svg = draw(100);
    const [, , w, h] = viewBox(svg);
    const boxes = [...svg.querySelectorAll('[data-small-ten]')].map(smallTenBox);
    expect(boxes).toHaveLength(10);
    const frame = svg.querySelector('[data-working] rect')!;
    const frameTop = num(frame, 'y');
    for (const [i, b] of boxes.entries()) {
      expect(b.y).toBe(boxes[0]!.y);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(w!);
      expect(b.y + b.h).toBeLessThan(frameTop);
      if (i > 0) expect(b.x).toBeGreaterThan(boxes[i - 1]!.x + boxes[i - 1]!.w);
    }
    expect(num(frame, 'y') + num(frame, 'height')).toBeLessThanOrEqual(h!);
  });

  it('a wider gap after five tens, so nine tens read as five and four', () => {
    const boxes = [...draw(100).querySelectorAll('[data-small-ten]')].map(smallTenBox);
    const gaps = boxes.slice(1).map((b, i) => b.x - (boxes[i]!.x + boxes[i]!.w));
    const fives = gaps[4]!;
    for (const [i, g] of gaps.entries()) if (i !== 4) expect(fives, `gap ${i}`).toBeGreaterThanOrEqual(3 * g);
    // The other gaps are equal.
    expect(new Set(gaps.filter((_, i) => i !== 4).map((g) => g.toFixed(6))).size).toBe(1);
  });

  it('a small ten is big enough to count: at least a sixth of the working frame across', () => {
    const svg = draw(65);
    const small = smallTenBox(svg.querySelector('[data-small-ten]')!);
    const frame = svg.querySelector('[data-working] rect')!;
    expect(small.w).toBeGreaterThanOrEqual(num(frame, 'width') / 6);
    expect(small.w / small.h).toBeCloseTo(num(frame, 'width') / num(frame, 'height'));
    expect(TENS_AND_ONES_GEOMETRY.smallScale).toBeGreaterThan(0);
  });

  it('shows and hides every counter as one group, the small tens with them', () => {
    const hidden = draw(65, 0, 'hidden');
    const groups = hidden.querySelectorAll('[data-counters]');
    expect(groups).toHaveLength(1);
    expect(groups[0]!.getAttribute('visibility')).toBe('hidden');
    // The small tens are inside the one group, so a hidden picture shows only the empty working frame.
    for (const t of hidden.querySelectorAll('[data-small-ten]')) expect(groups[0]!.contains(t)).toBe(true);
    expect(hidden.querySelector('[data-working]')!.closest('[data-counters]')).toBeNull();
    expect(hidden.querySelectorAll('[data-cell][visibility], [data-small-ten][visibility]')).toHaveLength(0);
    expect(draw(65).querySelector('[data-counters]')!.getAttribute('visibility')).toBe('visible');
  });

  it('a hidden picture emits no counters: the empty working frame alone, the same for every total, at the shown size', () => {
    const hidden = draw(65, 0, 'hidden');
    const group = hidden.querySelector('[data-counters]')!;
    expect(group.childNodes).toHaveLength(0);
    expect(hidden.querySelectorAll('[data-cell], [data-small-ten], ellipse')).toHaveLength(0);
    expect(hidden.querySelector('[data-working]')!.querySelectorAll('[data-box]')).toHaveLength(10);
    // Nothing in it carries the total: 62 and 67, and any other total, with or without "more" boxes, draw the same.
    for (const [total, more] of [[62, 0], [67, 0], [21, 0], [99, 1], [65, 5], [70, 0]] as const) {
      expect(draw(total, more, 'hidden').outerHTML).toBe(hidden.outerHTML);
    }
    expect(renderTensAndOnes(document, layoutTensAndOnes(65, 5, true), { counters: 'hidden' }).outerHTML).toBe(hidden.outerHTML);
    // The box it keeps is the shown picture's, for every total.
    for (const total of [21, 62, 67, 99, 100]) expect(draw(total).getAttribute('viewBox')).toBe(hidden.getAttribute('viewBox'));
  });

  it('is a decorative image, as the other pictures are, with a class for the stylesheet', () => {
    const svg = draw(65);
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('class')).toBe('tens-and-ones');
  });
});
