// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R45: one colour for every ten, another for every one, the same everywhere.
import { describe, expect, it } from 'vitest';
import { layoutFrame } from './layout';
import { ONES_COLOUR, TENS_COLOUR, renderFrames } from './render';

const counters = (svg: SVGSVGElement, cell: string) => svg.querySelectorAll(`[data-cell="${cell}"]`);

describe('frame renderer', () => {
  it('draws one box per cell and one counter per filled cell, in the shared colours', () => {
    const svg = renderFrames(document, layoutFrame('two-ten-frames', 14), { counters: 'shown' });
    expect(svg.querySelectorAll('[data-box]')).toHaveLength(20);
    expect(counters(svg, 'ten')).toHaveLength(10);
    expect(counters(svg, 'one')).toHaveLength(4);
    expect(counters(svg, 'ten')[0]!.getAttribute('fill')).toBe(TENS_COLOUR);
    expect(counters(svg, 'one')[0]!.getAttribute('fill')).toBe(ONES_COLOUR);
  });

  it('shows and hides all counters as one group', () => {
    const shown = renderFrames(document, layoutFrame('ten-frame', 7), { counters: 'shown' });
    const hidden = renderFrames(document, layoutFrame('ten-frame', 7), { counters: 'hidden' });
    const groups = hidden.querySelectorAll('[data-counters]');
    expect(groups).toHaveLength(1);
    expect(groups[0]!.getAttribute('visibility')).toBe('hidden');
    expect(shown.querySelector('[data-counters]')!.getAttribute('visibility')).toBe('visible');
    // Hidden counters are not drawn one by one: no counter carries its own visibility.
    expect(hidden.querySelectorAll('[data-cell][visibility]')).toHaveLength(0);
  });

  it('a hidden picture emits no counters (no shine, no "more" outline): only its frames, the same for every count, at the shown size', () => {
    for (const kind of ['five-frame', 'ten-frame', 'two-ten-frames'] as const) {
      const empty = renderFrames(document, layoutFrame(kind, 0), { counters: 'hidden' });
      for (const [count, more] of kind === 'five-frame' ? [[2, 0], [4, 1], [5, 0]] : kind === 'ten-frame' ? [[3, 0], [8, 2], [10, 0]] : [[12, 0], [17, 3], [20, 0]]) {
        const hidden = renderFrames(document, layoutFrame(kind, count!, more!), { counters: 'hidden' });
        expect(hidden.querySelector('[data-counters]')!.childNodes).toHaveLength(0);
        expect(hidden.querySelectorAll('[data-cell], ellipse')).toHaveLength(0);
        expect(hidden.outerHTML).toBe(empty.outerHTML);
        // The box it keeps is the shown picture's.
        expect(hidden.getAttribute('viewBox')).toBe(renderFrames(document, layoutFrame(kind, count!, more!), { counters: 'shown' }).getAttribute('viewBox'));
      }
    }
  });

  it('draws the "more" part as outlined counters, distinct from ones and tens', () => {
    const svg = renderFrames(document, layoutFrame('ten-frame', 7, 3), { counters: 'shown' });
    const more = counters(svg, 'more');
    expect(more).toHaveLength(3);
    expect(more[0]!.getAttribute('fill')).toBe('none');
    expect(more[0]!.getAttribute('stroke')).toBe(ONES_COLOUR);
  });

  it('a blank frame has boxes and no counters', () => {
    const svg = renderFrames(document, layoutFrame('five-frame', 0), { counters: 'shown' });
    expect(svg.querySelectorAll('[data-box]')).toHaveLength(5);
    expect(svg.querySelectorAll('[data-cell]')).toHaveLength(0);
  });
});
