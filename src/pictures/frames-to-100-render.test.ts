// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { layoutFramesTo100 } from './frames-to-100';
import { FRAMES_TO_100_GEOMETRY, renderFramesTo100 } from './frames-to-100-render';
import { layoutFrame } from './layout';
import { ONES_COLOUR, TENS_COLOUR, renderFrames } from './render';

const draw = (count: number, counters: 'shown' | 'hidden' = 'shown') => renderFramesTo100(document, layoutFramesTo100(count), { counters });
const cells = (root: Element, cell: string) => root.querySelectorAll(`[data-cell="${cell}"]`);
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));

describe('ten ten frames renderer', () => {
  it('37: ten full-size frames, 30 tens in the tens colour and 7 ones in the ones colour', () => {
    const svg = draw(37);
    expect(svg.querySelectorAll('[data-frame]')).toHaveLength(10);
    expect(svg.querySelectorAll('[data-box]')).toHaveLength(100);
    expect(cells(svg, 'ten')).toHaveLength(30);
    expect(cells(svg, 'one')).toHaveLength(7);
    expect(cells(svg, 'ten')[0]!.getAttribute('fill')).toBe(TENS_COLOUR);
    expect(cells(svg, 'one')[0]!.getAttribute('fill')).toBe(ONES_COLOUR);
  });

  it('each frame is the very ten frame every other picture draws: the same board, wells and counters, at full size', () => {
    const svg = draw(84);
    const two = renderFrames(document, layoutFrame('two-ten-frames', 14), { counters: 'shown' });
    const board = (root: Element) => root.querySelector('rect:not([data-box])')!;
    const ours = board(svg.querySelector('[data-frame="0"]')!);
    expect([num(ours, 'width'), num(ours, 'height'), ours.getAttribute('rx'), ours.getAttribute('stroke-width')]).toEqual([
      num(board(two), 'width'),
      num(board(two), 'height'),
      board(two).getAttribute('rx'),
      board(two).getAttribute('stroke-width'),
    ]);
    const box = (root: Element) => root.querySelector('[data-box]')!;
    expect(num(box(svg), 'width')).toBe(num(box(two), 'width'));
    const counter = (root: Element) => root.querySelector('[data-cell="ten"]')!;
    expect(num(counter(svg), 'r')).toBe(num(counter(two), 'r'));
    expect(counter(svg).getAttribute('stroke')).toBe(counter(two).getAttribute('stroke'));
  });

  it('lays the frames in two rows of five, the top row first, left to right', () => {
    const svg = draw(0);
    const g = FRAMES_TO_100_GEOMETRY;
    const boards = [...svg.querySelectorAll('[data-frame]')].map((f) => f.querySelector('rect:not([data-box])')!);
    boards.forEach((b, i) => {
      expect(num(b, 'x'), `frame ${i} x`).toBe(g.pad + (i % 5) * (g.frameW + g.gap));
      expect(num(b, 'y'), `frame ${i} y`).toBe(g.pad + Math.floor(i / 5) * (g.frameH + g.rowGap));
    });
    expect(svg.getAttribute('viewBox')).toBe(`0 0 ${g.width} ${g.height}`);
    expect(g.width).toBe(2 * g.pad + 5 * g.frameW + 4 * g.gap);
    expect(g.height).toBe(2 * g.pad + 2 * g.frameH + g.rowGap);
  });

  it('84: the tens fill the top row of frames, then the bottom row, then the ones', () => {
    const svg = draw(84);
    expect(cells(svg, 'ten')).toHaveLength(80);
    const g = FRAMES_TO_100_GEOMETRY;
    const ones = [...cells(svg, 'one')];
    expect(ones).toHaveLength(4);
    // The ones sit in the ninth frame (bottom row, fourth along), top row of it.
    for (const o of ones) {
      expect(num(o, 'cx')).toBeGreaterThan(g.pad + 3 * (g.frameW + g.gap));
      expect(num(o, 'cx')).toBeLessThan(g.pad + 3 * (g.frameW + g.gap) + g.frameW);
      expect(num(o, 'cy')).toBeGreaterThan(g.pad + g.frameH + g.rowGap);
      expect(num(o, 'cy')).toBeLessThan(g.pad + g.frameH + g.rowGap + g.frameH / 2);
    }
  });

  it('shows and hides every counter as one group', () => {
    const shown = draw(37);
    expect(shown.querySelectorAll('[data-counters]')).toHaveLength(1);
    expect(shown.querySelector('[data-counters]')!.getAttribute('visibility')).toBe('visible');
    expect(shown.querySelectorAll('[data-cell][visibility]')).toHaveLength(0);
    expect(draw(37, 'hidden').querySelector('[data-counters]')!.getAttribute('visibility')).toBe('hidden');
  });

  it('a hidden picture holds no answer: no counter, no shine, the same markup for every count, at the shown size', () => {
    const empty = draw(0, 'hidden');
    for (const count of [21, 37, 49, 51, 84, 99, 100]) {
      const hidden = draw(count, 'hidden');
      expect(hidden.querySelector('[data-counters]')!.childNodes).toHaveLength(0);
      expect(hidden.querySelectorAll('[data-cell], ellipse')).toHaveLength(0);
      expect(hidden.outerHTML, `${count}`).toBe(empty.outerHTML);
      expect(hidden.getAttribute('viewBox')).toBe(draw(count).getAttribute('viewBox'));
    }
  });

  it('a blank picture is the ten empty frames', () => {
    const svg = draw(0);
    expect(svg.querySelectorAll('[data-box]')).toHaveLength(100);
    expect(svg.querySelectorAll('[data-cell]')).toHaveLength(0);
  });
});
