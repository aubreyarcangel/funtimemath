// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { COMPARE_GEOMETRY, layoutCompare, renderCompare } from './compare';
import { layoutFrame } from './layout';
import { ONES_COLOUR, TENS_COLOUR, renderFrames } from './render';
import { layoutSplit, renderSplit } from './split';

const counters = (svg: SVGSVGElement, row: 'top' | 'bottom') => [...svg.querySelectorAll(`[data-row="${row}"] [data-cell]`)];
const boxes = (svg: SVGSVGElement, row: 'top' | 'bottom') => [...svg.querySelectorAll(`[data-boxes="${row}"] [data-box]`)];
const centre = (el: Element) => [Number(el.getAttribute('x')) + Number(el.getAttribute('width')) / 2, Number(el.getAttribute('y')) + Number(el.getAttribute('height')) / 2];

describe('the comparing picture: each number one strip, a gap after five, one strip over the other (owner\'s choice, 2026-11-12)', () => {
  it('lays each number out as one strip of 5, 10 or 20 boxes, the skill\'s frame deciding how many', () => {
    const l = layoutCompare('ten-frame', 4, 7);
    expect(l.boxes).toBe(10);
    expect(l.top.count).toBe(4);
    expect(l.bottom.count).toBe(7);
    expect(l.top.cells).toEqual(['one', 'one', 'one', 'one', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty']);
    expect(l.matched).toBe(4);
    expect(l.extras).toEqual({ row: 'bottom', count: 3 });
    expect(layoutCompare('five-frame', 3, 3)).toMatchObject({ boxes: 5, extras: { row: null, count: 0 } });
    expect(layoutCompare('two-ten-frames', 15, 12)).toMatchObject({ boxes: 20, extras: { row: 'top', count: 3 } });
  });

  it('refuses a number its strip cannot hold, and an empty row', () => {
    expect(() => layoutCompare('five-frame', 6, 2)).toThrow(RangeError);
    expect(() => layoutCompare('ten-frame', 0, 2)).toThrow(RangeError);
    expect(() => layoutCompare('ten-frame', 3, 2.5)).toThrow(RangeError);
  });

  it('draws every box of both strips, the empty ones too, in groups of five: one board per five', () => {
    for (const [kind, n] of [['five-frame', 5], ['ten-frame', 10], ['two-ten-frames', 20]] as const) {
      const svg = renderCompare(document, layoutCompare(kind, 1, 2), { matched: false });
      expect(boxes(svg, 'top'), kind).toHaveLength(n);
      expect(boxes(svg, 'bottom'), kind).toHaveLength(n);
      expect(svg.querySelectorAll('[data-boxes] > rect:not([data-box])'), kind).toHaveLength((2 * n) / 5);
    }
  });

  it('every box is in one row, and the boxes line up column for column: a box sits straight above its partner', () => {
    for (const kind of ['five-frame', 'ten-frame', 'two-ten-frames'] as const) {
      const svg = renderCompare(document, layoutCompare(kind, 1, 1), { matched: false });
      const top = boxes(svg, 'top').map(centre);
      const bottom = boxes(svg, 'bottom').map(centre);
      expect(new Set(top.map(([, y]) => y)).size, kind).toBe(1);
      expect(new Set(bottom.map(([, y]) => y)).size, kind).toBe(1);
      top.forEach(([x], i) => expect(x, `${kind} ${i}`).toBe(bottom[i]![0]));
      expect(bottom[0]![1]! - top[0]![1]!).toBe(COMPARE_GEOMETRY[kind].rowStep);
    }
  });

  it('leaves a gap after every five, and a wider one after ten', () => {
    const svg = renderCompare(document, layoutCompare('two-ten-frames', 1, 1), { matched: false });
    const xs = boxes(svg, 'top').map((b) => centre(b)[0]!);
    const steps = xs.slice(1).map((x, i) => x - xs[i]!);
    const plain = steps[0]!;
    expect(steps[4]).toBeGreaterThan(plain); // after five
    expect(steps[9]).toBeGreaterThan(steps[4]!); // after ten
    expect(steps[14]).toBe(steps[4]); // after fifteen
    expect(steps.filter((s, i) => ![4, 9, 14].includes(i)).every((s) => s === plain)).toBe(true);
  });

  it('fills left to right, the counters in their boxes, in the shared colours; a full first ten in the tens colour when the strip holds 20', () => {
    const svg = renderCompare(document, layoutCompare('two-ten-frames', 15, 10), { matched: false });
    const top = counters(svg, 'top');
    const bottom = counters(svg, 'bottom');
    expect(top).toHaveLength(15);
    expect(bottom).toHaveLength(10);
    expect(top.slice(0, 10).every((c) => c.getAttribute('fill') === TENS_COLOUR)).toBe(true);
    expect(top.slice(10).every((c) => c.getAttribute('fill') === ONES_COLOUR)).toBe(true);
    // 10 over 14: a ten over a ten, one colour (review item B4).
    expect(bottom.every((c) => c.getAttribute('fill') === TENS_COLOUR)).toBe(true);
    const tb = boxes(svg, 'top').map(centre);
    top.forEach((c, i) => expect([Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]).toEqual(tb[i]));
    // Below ten, and on a strip of ten, the ones colour, as everywhere.
    expect(counters(renderCompare(document, layoutCompare('two-ten-frames', 9, 12), { matched: false }), 'top').every((c) => c.getAttribute('fill') === ONES_COLOUR)).toBe(true);
    expect(counters(renderCompare(document, layoutCompare('ten-frame', 10, 7), { matched: false }), 'top').every((c) => c.getAttribute('fill') === ONES_COLOUR)).toBe(true);
  });

  it('splits into a top half and a bottom half of the same height, so each can be tapped as half the picture', () => {
    for (const kind of ['five-frame', 'ten-frame', 'two-ten-frames'] as const) {
      const g = COMPARE_GEOMETRY[kind];
      const svg = renderCompare(document, layoutCompare(kind, 2, 1), { matched: false });
      expect(svg.getAttribute('viewBox')).toBe(`0 0 ${g.width} ${g.height}`);
      for (const b of boxes(svg, 'top')) expect(centre(b)[1]!, kind).toBeLessThan(g.height / 2);
      for (const b of boxes(svg, 'bottom')) expect(centre(b)[1]!, kind).toBeGreaterThan(g.height / 2);
    }
  });

  it('as asked, holds no line and no ring: the matching is not drawn before an answer', () => {
    const svg = renderCompare(document, layoutCompare('ten-frame', 4, 7), { matched: false });
    expect(svg.querySelectorAll('line, [data-ring]')).toHaveLength(0);
    expect(svg.querySelector('[data-lines]')!.childNodes).toHaveLength(0);
    expect(svg.querySelector('[data-rings]')!.childNodes).toHaveLength(0);
  });

  it('as the help model: every line drops straight down from a counter to the one beneath it, crossing no other box, and a ring goes round each extra (R51)', () => {
    const svg = renderCompare(document, layoutCompare('ten-frame', 8, 6), { matched: true });
    const lines = [...svg.querySelectorAll('[data-lines] line')];
    expect(lines).toHaveLength(6);
    const top = counters(svg, 'top');
    const bottom = counters(svg, 'bottom');
    lines.forEach((ln, i) => {
      expect(ln.getAttribute('x1')).toBe(ln.getAttribute('x2'));
      expect(ln.getAttribute('x1')).toBe(top[i]!.getAttribute('cx'));
      // From the bottom of the top counter to the top of the bottom one: only the gap between the strips.
      expect(Number(ln.getAttribute('y1'))).toBeGreaterThan(Number(top[i]!.getAttribute('cy')));
      expect(Number(ln.getAttribute('y2'))).toBeLessThan(Number(bottom[i]!.getAttribute('cy')));
    });
    const rings = [...svg.querySelectorAll('[data-ring]')];
    expect(rings.map((r) => r.getAttribute('cx'))).toEqual(top.slice(6).map((c) => c.getAttribute('cx')));
    for (const r of rings) expect(r.getAttribute('stroke')).not.toBe(ONES_COLOUR);
  });

  it('the same: every counter joined, nothing ringed', () => {
    const svg = renderCompare(document, layoutCompare('five-frame', 3, 3), { matched: true });
    expect(svg.querySelectorAll('[data-lines] line')).toHaveLength(3);
    expect(svg.querySelectorAll('[data-ring]')).toHaveLength(0);
  });

  it('keeps one shape, size and place whether matched or not: the question and the help are the same strips', () => {
    const plain = renderCompare(document, layoutCompare('two-ten-frames', 12, 15), { matched: false });
    const helped = renderCompare(document, layoutCompare('two-ten-frames', 12, 15), { matched: true });
    expect(helped.getAttribute('viewBox')).toBe(plain.getAttribute('viewBox'));
    expect(helped.querySelector('[data-boxes]')!.outerHTML).toBe(plain.querySelector('[data-boxes]')!.outerHTML);
    const at = (svg: SVGSVGElement) => [...svg.querySelectorAll('[data-cell]')].map((c) => `${c.getAttribute('cx')},${c.getAttribute('cy')}`);
    expect(at(helped)).toEqual(at(plain));
  });

  it('is hidden from a screen reader, so no count is read out of it', () => {
    const svg = renderCompare(document, layoutCompare('ten-frame', 4, 7), { matched: false });
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.outerHTML).not.toMatch(/aria-label|<title|<text/);
  });

  it('changes no other picture: Flash frame\'s frames and Bond builder\'s split are byte for byte as before', () => {
    const frames = () =>
      (['five-frame', 'ten-frame', 'two-ten-frames'] as const).flatMap((k) => [0, 3, 5, 10, 14].filter((n) => n <= (k === 'five-frame' ? 5 : k === 'ten-frame' ? 10 : 20)).map((n) => renderFrames(document, layoutFrame(k, n), { counters: 'shown' }).outerHTML));
    const split = () => [renderSplit(document, layoutSplit('ten-frame', 7, 3), { kind: 'whole', tap: false }).outerHTML, renderSplit(document, layoutSplit('ten-frame', 7, 3), { kind: 'covered', moveMs: null }).outerHTML];
    const before = [frames(), split()];
    layoutCompare('two-ten-frames', 10, 14);
    renderCompare(document, layoutCompare('two-ten-frames', 10, 14), { matched: true });
    expect([frames(), split()]).toEqual(before);
    // The shared layout still draws exactly 10 on two ten frames in the ones colour.
    expect(renderFrames(document, layoutFrame('two-ten-frames', 10), { counters: 'shown' }).outerHTML).not.toContain(TENS_COLOUR);
  });
});
