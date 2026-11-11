// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { ONES_COLOUR } from './render';
import { COVER_COLOUR, layoutSplit, renderSplit } from './split';

/** One string per group: rows joined by "/", o = counter, . = empty. */
function draw(kind: Parameters<typeof layoutSplit>[0], total: number, part: number): string {
  const l = layoutSplit(kind, total, part);
  const rows = (g: typeof l.visible) => g.map((row) => row.map((c) => (c === 'one' ? 'o' : '.')).join('')).join('/');
  return `${rows(l.visible)} | ${rows(l.covered)}`;
}

describe('split layout', () => {
  it('splits a total into the part that moves out and the rest, each in rows of five', () => {
    expect(draw('five-frame', 5, 2)).toBe('oo... | ooo..');
    expect(draw('ten-frame', 7, 2)).toBe('oo.../..... | ooooo/.....');
    expect(draw('ten-frame', 10, 7)).toBe('ooooo/oo... | ooo../.....');
    expect(draw('ten-frame', 9, 3)).toBe('ooo../..... | ooooo/o....');
  });

  it('a part of 0 is an empty group, and a rest of 0 is nothing under the cover', () => {
    expect(draw('ten-frame', 6, 0)).toBe('...../..... | ooooo/o....');
    expect(draw('ten-frame', 6, 6)).toBe('ooooo/o.... | ...../.....');
    expect(draw('ten-frame', 1, 0)).toBe('...../..... | o..../.....');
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
  const cells = (svg: Element, group: string) => svg.querySelectorAll(`[data-group="${group}"] [data-cell]`);

  it('draws each part as one group of counters, both in the ones colour', () => {
    const svg = renderSplit(document, layoutSplit('ten-frame', 7, 2), { counters: 'shown', cover: 'off' });
    expect(svg.querySelectorAll('[data-group]')).toHaveLength(2);
    expect(cells(svg, 'visible')).toHaveLength(2);
    expect(cells(svg, 'covered')).toHaveLength(5);
    for (const c of svg.querySelectorAll('[data-cell]')) expect(c.getAttribute('fill')).toBe(ONES_COLOUR);
    // Each part has its own place, so an empty part still shows where it is.
    expect(svg.querySelectorAll('[data-tray]')).toHaveLength(2);
  });

  it('the cover is a plain neutral shape over the rest, drawn only when it is on', () => {
    const on = renderSplit(document, layoutSplit('five-frame', 5, 2), { counters: 'shown', cover: 'on' });
    const cover = on.querySelectorAll('[data-cover]');
    expect(cover).toHaveLength(1);
    expect(cover[0]!.getAttribute('fill')).toBe(COVER_COLOUR);
    expect(cover[0]!.getAttribute('visibility')).toBe('visible');
    const off = renderSplit(document, layoutSplit('five-frame', 5, 2), { counters: 'shown', cover: 'off' });
    expect(off.querySelector('[data-cover]')).toBeNull();
  });

  it('hides both groups and the cover together, never counter by counter', () => {
    const svg = renderSplit(document, layoutSplit('ten-frame', 8, 3), { counters: 'hidden', cover: 'on' });
    for (const g of svg.querySelectorAll('[data-group], [data-cover]')) expect(g.getAttribute('visibility')).toBe('hidden');
    expect(svg.querySelectorAll('[data-cell][visibility]')).toHaveLength(0);
  });

  it('moves the part out as one group: only the group carries the move', () => {
    const svg = renderSplit(document, layoutSplit('ten-frame', 8, 3), { counters: 'shown', cover: 'on', moveMs: 500 });
    const moving = svg.querySelectorAll('.moving');
    expect(moving).toHaveLength(1);
    expect(moving[0]!.getAttribute('data-group')).toBe('visible');
    expect(moving[0]!.getAttribute('style')).toContain('animation-duration: 500ms');
    expect(renderSplit(document, layoutSplit('ten-frame', 8, 3), { counters: 'shown', cover: 'on' }).querySelector('.moving')).toBeNull();
  });
});
