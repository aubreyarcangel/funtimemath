// @vitest-environment happy-dom
// Two ten frames stacked (owner decision 3 of issue #102; arrangement.ts): one above the other, the same picture.
import { describe, expect, it } from 'vitest';
import { crowded, region, shown, sizeOf } from './arrangement-test-support';
import { layoutFrame } from './layout';
import { renderFrames } from './render';

const draw = (count: number, more: number, counters: 'shown' | 'hidden', arrangement?: 'wide' | 'stacked' | 'rows') =>
  renderFrames(document, layoutFrame('two-ten-frames', count, more), { counters, ...(arrangement ? { arrangement } : {}) });

describe('two ten frames, stacked', () => {
  it('every count, with and without "how many more": the counters the wide picture shows, in the same boxes of the same frames, fives first', () => {
    for (let count = 0; count <= 20; count++) {
      for (const more of count < 20 ? [0, 20 - count] : [0]) {
        for (const arrangement of ['stacked', 'rows'] as const) {
          expect(shown(draw(count, more, 'shown', arrangement)), `${count} + ${more} ${arrangement}`).toEqual(shown(draw(count, more, 'shown', 'wide')));
        }
      }
    }
  });

  it('the second frame stands under the first, as wide as it, a frame gap below; nothing overlaps and both are inside the picture', () => {
    const svg = draw(14, 0, 'shown', 'stacked');
    const [a, b] = [region(svg, 'frame:0'), region(svg, 'frame:1')];
    expect(b.x).toBe(a.x);
    expect(b.width).toBe(a.width);
    expect(b.y).toBe(a.y + a.height + 40);
    expect(sizeOf(svg)).toEqual({ width: a.width + 2 * a.x, height: b.y + b.height + a.y });
    expect(crowded(svg)).toEqual([]);
  });

  it('a hidden picture holds no counter and is the same markup for every count, at the shown picture’s size', () => {
    const empty = draw(0, 0, 'hidden', 'stacked');
    for (const [count, more] of [[11, 0], [12, 0], [17, 3], [20, 0]] as const) {
      const hidden = draw(count, more, 'hidden', 'stacked');
      expect(hidden.querySelectorAll('[data-cell], ellipse')).toHaveLength(0);
      expect(hidden.outerHTML).toBe(empty.outerHTML);
      expect(hidden.getAttribute('viewBox')).toBe(draw(count, more, 'shown', 'stacked').getAttribute('viewBox'));
    }
  });

  it('the default is the wide picture exactly, and a picture of one frame is never rearranged', () => {
    expect(draw(14, 0, 'shown').outerHTML).toBe(draw(14, 0, 'shown', 'wide').outerHTML);
    for (const [kind, n] of [['five-frame', 3], ['ten-frame', 7]] as const) {
      const wide = renderFrames(document, layoutFrame(kind, n), { counters: 'shown' }).outerHTML;
      expect(renderFrames(document, layoutFrame(kind, n), { counters: 'shown', arrangement: 'stacked' }).outerHTML).toBe(wide);
    }
  });
});
