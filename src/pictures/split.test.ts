// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R34: the part moves out as one group.
import { describe, expect, it } from 'vitest';
import { ONES_COLOUR } from './render';
import { COVER_COLOUR, layoutSplit, renderSplit, type SplitState } from './split';

/** One string per group: rows joined by "/", o = counter, . = empty. */
function draw(kind: Parameters<typeof layoutSplit>[0], total: number, part: number): string {
  const l = layoutSplit(kind, total, part);
  const rows = (g: typeof l.visible) => g.map((row) => row.map((c) => (c === 'one' ? 'o' : '.')).join('')).join('/');
  return `${rows(l.whole)} > ${rows(l.visible)} | ${rows(l.covered)}`;
}

describe('split layout', () => {
  it('the whole in the frame; the part that moves out and the rest, each in rows of five, fives first', () => {
    expect(draw('five-frame', 5, 2)).toBe('ooooo > oo... | ooo..');
    expect(draw('ten-frame', 7, 2)).toBe('ooooo/oo... > oo.../..... | ooooo/.....');
    expect(draw('ten-frame', 10, 7)).toBe('ooooo/ooooo > ooooo/oo... | ooo../.....');
    expect(draw('ten-frame', 9, 3)).toBe('ooooo/oooo. > ooo../..... | ooooo/o....');
  });

  it('a part of 0 is an empty group, and a rest of 0 is nothing under the cover', () => {
    expect(draw('ten-frame', 6, 0)).toBe('ooooo/o.... > ...../..... | ooooo/o....');
    expect(draw('ten-frame', 6, 6)).toBe('ooooo/o.... > ooooo/o.... | ...../.....');
  });

  it('reports the numbers it laid out', () => {
    expect(layoutSplit('ten-frame', 8, 3)).toMatchObject({ kind: 'ten-frame', total: 8, part: 3, rest: 5 });
  });

  it('refuses a split that does not fit', () => {
    expect(() => layoutSplit('five-frame', 6, 1)).toThrow();
    expect(() => layoutSplit('ten-frame', 5, 6)).toThrow();
    expect(() => layoutSplit('ten-frame', 5, -1)).toThrow();
    expect(() => layoutSplit('ten-frame', 2.5, 1)).toThrow();
  });
});

describe('split renderer', () => {
  const render = (total: number, part: number, options: SplitState, kind: 'five-frame' | 'ten-frame' = 'ten-frame') =>
    renderSplit(document, layoutSplit(kind, total, part), options);
  const cells = (svg: Element, group: string) => svg.querySelectorAll(`[data-group="${group}"] [data-cell]`);
  const x = (svg: Element, selector: string) => Number(svg.querySelector(selector)!.getAttribute('x'));

  it('before the split, the whole sits in the skill’s frame, and the part’s place is not shown yet', () => {
    const svg = render(7, 2, { kind: 'whole', tap: false });
    expect(svg.querySelectorAll('[data-frame] [data-box]')).toHaveLength(10);
    expect(cells(svg, 'whole')).toHaveLength(7);
    expect(svg.querySelector('[data-tray="part"]')!.getAttribute('visibility')).toBe('hidden');
    expect(svg.querySelector('[data-cover]')).toBeNull();
  });

  it('split, uncovered: the part in its own place and the rest in the frame, both ones, the same size as the whole', () => {
    const whole = render(7, 2, { kind: 'whole', tap: false });
    const svg = render(7, 2, { kind: 'uncovered' });
    expect(svg.getAttribute('viewBox')).toBe(whole.getAttribute('viewBox'));
    expect(cells(svg, 'part')).toHaveLength(2);
    expect(cells(svg, 'rest')).toHaveLength(5);
    for (const c of svg.querySelectorAll('[data-cell]')) {
      expect(c.getAttribute('fill')).toBe(ONES_COLOUR);
      expect(c.getAttribute('r')).toBe(whole.querySelector('[data-cell]')!.getAttribute('r'));
    }
    expect(svg.querySelector('[data-tray="part"]')!.getAttribute('visibility')).toBe('visible');
  });

  it('under the cover nothing of the rest is drawn, so nothing on the page gives its count away', () => {
    const svg = render(7, 2, { kind: 'covered', moveMs: null });
    const cover = svg.querySelectorAll('[data-cover]');
    expect(cover).toHaveLength(1);
    expect(cover[0]!.getAttribute('fill')).toBe(COVER_COLOUR);
    expect(cells(svg, 'rest')).toHaveLength(0);
    // The same part with a different rest draws exactly the same picture.
    expect(render(9, 2, { kind: 'covered', moveMs: null }).outerHTML).toBe(svg.outerHTML);
    expect(render(2, 2, { kind: 'covered', moveMs: null }).outerHTML).toBe(svg.outerHTML);
  });

  it('an empty frame: nothing drawn, and the part’s place not shown', () => {
    const svg = render(7, 2, { kind: 'empty' });
    expect(svg.querySelectorAll('[data-frame] [data-box]')).toHaveLength(10);
    expect(svg.querySelectorAll('[data-cell], [data-cover]')).toHaveLength(0);
    expect(svg.querySelector('[data-tray="part"]')!.getAttribute('visibility')).toBe('hidden');
    expect(render(3, 1, { kind: 'empty' }).outerHTML).toBe(svg.outerHTML);
  });

  it('hidden counters are not drawn at all; the groups and the cover hide together', () => {
    const svg = render(8, 3, { kind: 'hidden' });
    expect(svg.querySelectorAll('[data-cell]')).toHaveLength(0);
    for (const g of svg.querySelectorAll('[data-group], [data-cover]')) expect(g.getAttribute('visibility')).toBe('hidden');
    expect(render(5, 3, { kind: 'hidden' }).outerHTML).toBe(svg.outerHTML);
  });

  it('the part moves out as one group, from the frame to its place, in front of the cover', () => {
    const svg = render(8, 3, { kind: 'covered', moveMs: 500 });
    const moving = svg.querySelectorAll('.moving');
    expect(moving).toHaveLength(1);
    expect(moving[0]!.getAttribute('data-group')).toBe('part');
    expect(svg.lastElementChild).toBe(moving[0]);
    // It starts where the same counters sat in the frame: the distance from its place to the frame.
    const from = x(svg, '[data-frame] > rect') - x(svg, '[data-tray="part"]');
    expect(from).toBeGreaterThan(0);
    expect(moving[0]!.getAttribute('style')).toBe(`--split-from: ${from}px; animation-duration: 500ms`);
    expect(render(8, 3, { kind: 'covered', moveMs: null }).querySelector('.moving')).toBeNull();
  });
});
