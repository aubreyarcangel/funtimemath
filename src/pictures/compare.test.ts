// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { COMPARE_GEOMETRY, layoutCompare, renderCompare } from './compare';
import { layoutFrame } from './layout';
import { ONES_COLOUR, TENS_COLOUR, renderFrames } from './render';

const counters = (svg: SVGSVGElement, row: 'top' | 'bottom') => svg.querySelectorAll(`[data-row="${row}"] [data-cell]`);

describe('the comparing picture: two numbers, one above the other, box over box', () => {
  it('lays each number out as its own frame picture, in the shared order (top row first, left to right)', () => {
    const l = layoutCompare('ten-frame', 4, 7);
    expect(l.top.count).toBe(4);
    expect(l.bottom.count).toBe(7);
    expect(l.top.kind).toBe('ten-frame');
    expect(l.matched).toBe(4);
    expect(l.extras).toEqual({ row: 'bottom', count: 3 });
    expect(layoutCompare('five-frame', 3, 3).extras).toEqual({ row: null, count: 0 });
    expect(layoutCompare('two-ten-frames', 15, 12).extras).toEqual({ row: 'top', count: 3 });
  });

  it('refuses a number its frame cannot hold, and an empty row', () => {
    expect(() => layoutCompare('five-frame', 6, 2)).toThrow(RangeError);
    expect(() => layoutCompare('ten-frame', 0, 2)).toThrow(RangeError);
    expect(() => layoutCompare('ten-frame', 3, 2.5)).toThrow(RangeError);
  });

  it('draws both numbers in the shared colours, a full first frame of two in the tens colour', () => {
    const svg = renderCompare(document, layoutCompare('two-ten-frames', 15, 10), { matched: false });
    const top = [...counters(svg, 'top')];
    const bottom = [...counters(svg, 'bottom')];
    expect(top).toHaveLength(15);
    expect(bottom).toHaveLength(10);
    expect(top.filter((c) => c.getAttribute('fill') === TENS_COLOUR)).toHaveLength(10);
    expect(bottom.every((c) => c.getAttribute('fill') === TENS_COLOUR)).toBe(true);
    // Two rows of two frames each: 40 boxes.
    expect(svg.querySelectorAll('[data-box]')).toHaveLength(40);
  });

  it('puts box over box: each counter sits straight above the one it matches', () => {
    for (const kind of ['five-frame', 'ten-frame', 'two-ten-frames'] as const) {
      const cap = kind === 'five-frame' ? 5 : kind === 'ten-frame' ? 10 : 20;
      const svg = renderCompare(document, layoutCompare(kind, cap, cap), { matched: false });
      const top = [...counters(svg, 'top')];
      const bottom = [...counters(svg, 'bottom')];
      top.forEach((c, i) => expect(c.getAttribute('cx'), `${kind} ${i}`).toBe(bottom[i]!.getAttribute('cx')));
      const gap = Number(bottom[0]!.getAttribute('cy')) - Number(top[0]!.getAttribute('cy'));
      expect(gap).toBe(COMPARE_GEOMETRY[kind].rowStep);
    }
  });

  it('splits into a top half and a bottom half of the same height, so each can be tapped as half the picture', () => {
    for (const kind of ['five-frame', 'ten-frame', 'two-ten-frames'] as const) {
      const g = COMPARE_GEOMETRY[kind];
      expect(g.height % 2, kind).toBe(0);
      const svg = renderCompare(document, layoutCompare(kind, 2, 1), { matched: false });
      expect(svg.getAttribute('viewBox')).toBe(`0 0 ${g.width} ${g.height}`);
      const boards = [...svg.querySelectorAll('[data-boxes] > rect:not([data-box])')].map((r) => Number(r.getAttribute('y')) + Number(r.getAttribute('height')) / 2);
      for (const y of boards.slice(0, boards.length / 2)) expect(y, kind).toBeLessThan(g.height / 2);
      for (const y of boards.slice(boards.length / 2)) expect(y, kind).toBeGreaterThan(g.height / 2);
    }
  });

  it('as asked, holds no line and no ring: the matching is not drawn before an answer', () => {
    const svg = renderCompare(document, layoutCompare('ten-frame', 4, 7), { matched: false });
    expect(svg.querySelectorAll('line, [data-ring]')).toHaveLength(0);
    // Its groups are there, empty, so the picture is element for element the same whichever row has more.
    expect(svg.querySelector('[data-lines]')!.childNodes).toHaveLength(0);
    expect(svg.querySelector('[data-rings]')!.childNodes).toHaveLength(0);
  });

  it('as the help model: a line joins each counter to the one beneath it, and a ring goes round each extra (R51)', () => {
    const svg = renderCompare(document, layoutCompare('ten-frame', 4, 7), { matched: true });
    const lines = [...svg.querySelectorAll('[data-lines] line')];
    expect(lines).toHaveLength(4);
    const top = [...counters(svg, 'top')];
    const bottom = [...counters(svg, 'bottom')];
    lines.forEach((ln, i) => {
      expect(ln.getAttribute('x1')).toBe(top[i]!.getAttribute('cx'));
      expect(ln.getAttribute('y1')).toBe(top[i]!.getAttribute('cy'));
      expect(ln.getAttribute('x2')).toBe(bottom[i]!.getAttribute('cx'));
      expect(ln.getAttribute('y2')).toBe(bottom[i]!.getAttribute('cy'));
    });
    const rings = [...svg.querySelectorAll('[data-ring]')];
    expect(rings).toHaveLength(3);
    rings.forEach((r, i) => {
      expect(r.getAttribute('cx')).toBe(bottom[4 + i]!.getAttribute('cx'));
      expect(r.getAttribute('cy')).toBe(bottom[4 + i]!.getAttribute('cy'));
      // The ring is not the ones colour's outline that marks "how many more make 10" in Flash frame.
      expect(r.getAttribute('stroke')).not.toBe(ONES_COLOUR);
    });
  });

  it('the same: every counter joined, nothing ringed', () => {
    const svg = renderCompare(document, layoutCompare('five-frame', 3, 3), { matched: true });
    expect(svg.querySelectorAll('[data-lines] line')).toHaveLength(3);
    expect(svg.querySelectorAll('[data-ring]')).toHaveLength(0);
  });

  it('keeps one size and place whether matched or not, so nothing moves when the help appears', () => {
    const plain = renderCompare(document, layoutCompare('two-ten-frames', 12, 15), { matched: false });
    const helped = renderCompare(document, layoutCompare('two-ten-frames', 12, 15), { matched: true });
    expect(helped.getAttribute('viewBox')).toBe(plain.getAttribute('viewBox'));
    expect([...helped.querySelectorAll('[data-cell]')].map((c) => `${c.getAttribute('cx')},${c.getAttribute('cy')}`)).toEqual(
      [...plain.querySelectorAll('[data-cell]')].map((c) => `${c.getAttribute('cx')},${c.getAttribute('cy')}`),
    );
  });

  it('is hidden from a screen reader, so no count is read out of it', () => {
    const svg = renderCompare(document, layoutCompare('ten-frame', 4, 7), { matched: false });
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.outerHTML).not.toMatch(/aria-label|<title|<text/);
  });

  it('colours a full first frame the same on both rows when each number has two frames: 10 over 14 is a ten over a ten', () => {
    const svg = renderCompare(document, layoutCompare('two-ten-frames', 10, 14), { matched: true });
    const top = [...counters(svg, 'top')];
    const bottom = [...counters(svg, 'bottom')];
    expect(top.every((c) => c.getAttribute('fill') === TENS_COLOUR)).toBe(true);
    expect(bottom.slice(0, 10).every((c) => c.getAttribute('fill') === TENS_COLOUR)).toBe(true);
    expect(bottom.slice(10).every((c) => c.getAttribute('fill') === ONES_COLOUR)).toBe(true);
    // Below ten nothing changes: 9 over 12 keeps 9 ones over a ten and 2 ones.
    const nine = renderCompare(document, layoutCompare('two-ten-frames', 9, 12), { matched: false });
    expect([...counters(nine, 'top')].every((c) => c.getAttribute('fill') === ONES_COLOUR)).toBe(true);
    // On one ten frame a full frame stays in the ones colour, as everywhere.
    const one = renderCompare(document, layoutCompare('ten-frame', 10, 7), { matched: false });
    expect([...counters(one, 'top')].every((c) => c.getAttribute('fill') === ONES_COLOUR)).toBe(true);
  });

  it('changes nothing for other games: the shared layout of 10 on two ten frames is still the ones colour, byte for byte', () => {
    const before = renderFrames(document, layoutFrame('two-ten-frames', 10), { counters: 'shown' }).outerHTML;
    layoutCompare('two-ten-frames', 10, 14);
    expect(renderFrames(document, layoutFrame('two-ten-frames', 10), { counters: 'shown' }).outerHTML).toBe(before);
    expect(before).not.toContain(TENS_COLOUR);
    expect(layoutFrame('two-ten-frames', 10).frames[0]!.flat().every((c) => c === 'one')).toBe(true);
  });
});
