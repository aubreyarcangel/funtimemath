// @vitest-environment happy-dom
// Ten frames to 100 stacked (owner decision 4 of issue #102; arrangement.ts): five rows of two frames, filled a
// column at a time, so the left column is the first 50.
import { describe, expect, it } from 'vitest';
import { HEAVY_MS, nextTask } from '../test-support';
import { crowded, region, shown } from './arrangement-test-support';
import { layoutFramesTo100 } from './frames-to-100';
import { FRAMES_TO_100_GEOMETRY as G, renderFramesTo100 } from './frames-to-100-render';

const draw = (count: number, counters: 'shown' | 'hidden', arrangement: 'wide' | 'stacked' | 'rows') => renderFramesTo100(document, layoutFramesTo100(count), { counters, arrangement });

describe('ten frames to 100, stacked', () => {
  it('every count from 0 to 100: what the wide picture shows, each counter in the same box of the same frame', async () => {
    for (let count = 0; count <= 100; count++) {
      await nextTask();
      for (const arrangement of ['stacked', 'rows'] as const) expect(shown(draw(count, 'shown', arrangement)), `${count}`).toEqual(shown(draw(count, 'shown', 'wide')));
    }
  }, HEAVY_MS);

  it('five rows of two frames: frames 0 to 4 down the left column, 5 to 9 down the right; nothing overlaps', () => {
    const svg = draw(0, 'shown', 'stacked');
    for (let f = 0; f < 10; f++) {
      const r = region(svg, `frame:${f}`);
      expect([r.x, r.y], `frame ${f}`).toEqual([G.pad + Math.floor(f / 5) * (G.frameW + G.gap), G.pad + (f % 5) * (G.frameH + G.rowGap)]);
    }
    expect(svg.getAttribute('viewBox')).toBe(`0 0 ${2 * G.pad + 2 * G.frameW + G.gap} ${2 * G.pad + 5 * G.frameH + 4 * G.rowGap}`);
    expect(crowded(svg)).toEqual([]);
  });

  it('a full column is fifty: 50 fills the left column and leaves the right empty; 84 has its four ones in the right column’s fourth frame', () => {
    const fifty = shown(draw(50, 'shown', 'stacked'));
    expect(fifty.filter((l) => l.includes('frame:') && /frame:[0-4] /.test(l))).toHaveLength(50);
    const svg = draw(84, 'shown', 'stacked');
    const ninth = region(svg, 'frame:8');
    expect(ninth.x).toBeGreaterThan(region(svg, 'frame:3').x);
    expect(shown(svg).filter((l) => l.startsWith('one '))).toEqual(['one #0f8a7e at frame:8 0 0', 'one #0f8a7e at frame:8 0 1', 'one #0f8a7e at frame:8 0 2', 'one #0f8a7e at frame:8 0 3']);
  });

  it('a hidden picture holds no answer: no counter, the same markup for every count, at the shown size', () => {
    const empty = draw(0, 'hidden', 'stacked');
    for (const count of [21, 37, 49, 51, 84, 99, 100]) {
      const hidden = draw(count, 'hidden', 'stacked');
      expect(hidden.querySelectorAll('[data-cell], ellipse')).toHaveLength(0);
      expect(hidden.outerHTML, `${count}`).toBe(empty.outerHTML);
      expect(hidden.getAttribute('viewBox')).toBe(draw(count, 'shown', 'stacked').getAttribute('viewBox'));
    }
  });
});
