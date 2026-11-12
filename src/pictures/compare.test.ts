// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { COMPARE_GEOMETRY, layoutCompare, renderCompare } from './compare';
import { layoutFrame } from './layout';
import { FRAME_LINE, ONES_COLOUR, TENS_COLOUR, renderFrames } from './render';
import { layoutSplit, renderSplit } from './split';

const counters = (svg: SVGSVGElement, row: 'top' | 'bottom') => [...svg.querySelectorAll(`[data-row="${row}"] [data-cell]`)];
const boxes = (svg: SVGSVGElement, row: 'top' | 'bottom') => [...svg.querySelectorAll(`[data-boxes="${row}"] [data-box]`)];
const centre = (el: Element) => [Number(el.getAttribute('x')) + Number(el.getAttribute('width')) / 2, Number(el.getAttribute('y')) + Number(el.getAttribute('height')) / 2];

describe('the comparing picture: each number one unbroken strip, five marked inside it, one strip over the other (owner\'s choices, 2026-11-12)', () => {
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

  it('draws every box of both strips, the empty ones too, and each number as one unbroken board round all its boxes (owner, 2026-11-12)', () => {
    for (const [kind, n] of [['five-frame', 5], ['ten-frame', 10], ['two-ten-frames', 20]] as const) {
      const svg = renderCompare(document, layoutCompare(kind, 1, 2), { matched: false });
      for (const row of ['top', 'bottom'] as const) {
        expect(boxes(svg, row), kind).toHaveLength(n);
        const outlines = [...svg.querySelectorAll(`[data-boxes="${row}"] > rect:not([data-box])`)];
        expect(outlines, `${kind} ${row}`).toHaveLength(1);
        const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((a) => Number(outlines[0]!.getAttribute(a)));
        for (const b of boxes(svg, row)) {
          const [bx, by, bw, bh] = ['x', 'y', 'width', 'height'].map((a) => Number(b.getAttribute(a)));
          expect(bx! >= x! && bx! + bw! <= x! + w! && by! >= y! && by! + bh! <= y! + h!, `${kind} ${row}: a box outside its board`).toBe(true);
        }
      }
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

  it('leaves a little extra space after every five, and more after ten, inside the board', () => {
    const svg = renderCompare(document, layoutCompare('two-ten-frames', 1, 1), { matched: false });
    const xs = boxes(svg, 'top').map((b) => centre(b)[0]!);
    const steps = xs.slice(1).map((x, i) => x - xs[i]!);
    const plain = steps[0]!;
    expect(steps[4]).toBeGreaterThan(plain); // after five
    expect(steps[9]).toBeGreaterThan(steps[4]!); // after ten
    expect(steps[14]).toBe(steps[4]); // after fifteen
    expect(steps.filter((s, i) => ![4, 9, 14].includes(i)).every((s) => s === plain)).toBe(true);
  });

  it('the gap between the two strips is at least twice the widest gap inside a strip, ink to ink, for every strip length (owner, 2026-11-12)', () => {
    const edges = (r: Element) => {
      const [x, y, w, h, sw] = ['x', 'y', 'width', 'height', 'stroke-width'].map((a) => Number(r.getAttribute(a)));
      return { left: x! - sw! / 2, right: x! + w! + sw! / 2, top: y! - sw! / 2, bottom: y! + h! + sw! / 2 };
    };
    for (const kind of ['five-frame', 'ten-frame', 'two-ten-frames'] as const) {
      const svg = renderCompare(document, layoutCompare(kind, 1, 1), { matched: false });
      const top = edges(svg.querySelector('[data-boxes="top"] > rect:not([data-box])')!);
      const bottom = edges(svg.querySelector('[data-boxes="bottom"] > rect:not([data-box])')!);
      const between = bottom.top - top.bottom;
      const wells = boxes(svg, 'top').map(edges);
      const widest = Math.max(...wells.slice(1).map((w, i) => w.left - wells[i]!.right));
      expect(widest, kind).toBeGreaterThan(0);
      expect(between, `${kind}: ${between} between the strips, ${widest} inside one`).toBeGreaterThanOrEqual(2 * widest);
    }
  });

  it('within 5 the picture is no taller for its width than it was (512 by 252), so its counters, sized by height in portrait, do not shrink', () => {
    const g = COMPARE_GEOMETRY['five-frame'];
    expect(g.width / g.height).toBeGreaterThanOrEqual(512 / 252);
  });

  it('marks five inside the board: a light dashed divider in the space after the fifth (and fifteenth) box, not touching the outline', () => {
    const width = (kind: 'ten-frame' | 'two-ten-frames') => {
      const svg = renderCompare(document, layoutCompare(kind, 1, 1), { matched: false });
      return Number(svg.querySelector('[data-mark="five"]')!.getAttribute('stroke-width'));
    };
    for (const [kind, at] of [['five-frame', []], ['ten-frame', [5]], ['two-ten-frames', [5, 15]]] as const) {
      const svg = renderCompare(document, layoutCompare(kind, 1, 1), { matched: false });
      for (const row of ['top', 'bottom'] as const) {
        const marks = [...svg.querySelectorAll(`[data-boxes="${row}"] [data-mark="five"]`)];
        expect(marks, `${kind} ${row}`).toHaveLength(at.length);
        const outline = svg.querySelector(`[data-boxes="${row}"] > rect:not([data-box])`)!;
        const [oy, oh, osw] = ['y', 'height', 'stroke-width'].map((a) => Number(outline.getAttribute(a)));
        const wells = boxes(svg, row);
        marks.forEach((m, j) => {
          const before = wells[at[j]! - 1]!;
          const after = wells[at[j]!]!;
          const mid = (Number(before.getAttribute('x')) + Number(before.getAttribute('width')) + Number(after.getAttribute('x'))) / 2;
          expect(Number(m.getAttribute('x1')), kind).toBe(mid);
          expect(m.getAttribute('x2')).toBe(m.getAttribute('x1'));
          const half = Number(m.getAttribute('stroke-width')) / 2;
          expect(Math.min(Number(m.getAttribute('y1')), Number(m.getAttribute('y2'))) - half, 'clear of the outline').toBeGreaterThan(oy! + osw! / 2);
          expect(Math.max(Number(m.getAttribute('y1')), Number(m.getAttribute('y2'))) + half, 'clear of the outline').toBeLessThan(oy! + oh! - osw! / 2);
          expect(m.getAttribute('stroke-dasharray'), 'dashed').toMatch(/^\d/);
          expect(m.getAttribute('stroke'), 'light, not the frame ink').not.toBe(FRAME_LINE);
        });
      }
    }
    // The strip of 20 is drawn at about half the scale, so its marks are drawn heavier.
    expect(width('two-ten-frames')).toBeGreaterThan(width('ten-frame'));
  });

  it('marks ten, in a strip of 20 only, with one heavier dashed line straight down through both strips and the gap, ending just outside the outlines', () => {
    for (const kind of ['five-frame', 'ten-frame'] as const) {
      expect(renderCompare(document, layoutCompare(kind, 2, 1), { matched: false }).querySelectorAll('[data-mark="ten"]'), kind).toHaveLength(0);
    }
    const svg = renderCompare(document, layoutCompare('two-ten-frames', 13, 9), { matched: false });
    const tens = [...svg.querySelectorAll('[data-mark="ten"]')];
    expect(tens).toHaveLength(1);
    const ten = tens[0]!;
    const wells = boxes(svg, 'top');
    const mid = (Number(wells[9]!.getAttribute('x')) + Number(wells[9]!.getAttribute('width')) + Number(wells[10]!.getAttribute('x'))) / 2;
    expect(Number(ten.getAttribute('x1'))).toBe(mid);
    expect(ten.getAttribute('x2')).toBe(ten.getAttribute('x1'));
    const outline = (row: string) => {
      const r = svg.querySelector(`[data-boxes="${row}"] > rect:not([data-box])`)!;
      const [y, h, sw] = ['y', 'height', 'stroke-width'].map((a) => Number(r.getAttribute(a)));
      return { top: y! - sw! / 2, bottom: y! + h! + sw! / 2 };
    };
    const y1 = Number(ten.getAttribute('y1'));
    const y2 = Number(ten.getAttribute('y2'));
    // Just outside the outlines (the shorter line, the owner's choice), not out to the panel's lanes:
    // 8 units beyond each outline's ink, top and bottom alike.
    expect(outline('top').top - y1).toBeCloseTo(8, 0);
    expect(y2 - outline('bottom').bottom).toBeCloseTo(8, 0);
    // Inside the picture, so it is never clipped.
    expect(y1).toBeGreaterThanOrEqual(0);
    expect(y2).toBeLessThanOrEqual(COMPARE_GEOMETRY['two-ten-frames'].height);
    expect(ten.getAttribute('stroke')).toBe(FRAME_LINE);
    expect(ten.getAttribute('stroke-linecap')).toBe('butt');
    expect(ten.getAttribute('stroke-dasharray')).toMatch(/^\d/);
    const five = svg.querySelector('[data-mark="five"]')!;
    expect(Number(ten.getAttribute('stroke-width'))).toBeGreaterThan(Number(five.getAttribute('stroke-width')));
    // It replaces any tick at ten: nothing else is drawn in the space at ten, and no mark is solid.
    const all = [...svg.querySelectorAll('line')];
    expect(all.filter((l) => l.getAttribute('x1') === String(mid))).toEqual([ten]);
    expect(all.every((l) => /^\d/.test(l.getAttribute('stroke-dasharray') ?? ''))).toBe(true);
  });

  it('the line at ten is the same whatever the numbers, both below ten too: it marks the strip, not a count', () => {
    const line = (top: number, bottom: number) => renderCompare(document, layoutCompare('two-ten-frames', top, bottom), { matched: false }).querySelector('[data-mark="ten"]')?.outerHTML;
    const at = line(13, 9);
    expect(at).toBeDefined();
    for (const [t, b] of [[4, 7], [7, 4], [3, 3], [1, 9], [10, 14], [20, 20]] as const) expect(line(t, b), `${t} over ${b}`).toBe(at);
  });

  it('the line at ten starts and ends on a whole dash, the same at the top as at the bottom', () => {
    const ten = renderCompare(document, layoutCompare('two-ten-frames', 4, 7), { matched: false }).querySelector('[data-mark="ten"]')!;
    const length = Number(ten.getAttribute('y2')) - Number(ten.getAttribute('y1'));
    const [dash, gap] = ten.getAttribute('stroke-dasharray')!.split(/[ ,]+/).map(Number);
    expect(ten.getAttribute('stroke-dashoffset') ?? '0').toBe('0');
    // dash, gap, dash, ..., dash: a whole number of dashes and one fewer gaps fill the line exactly.
    const dashes = (length + gap!) / (dash! + gap!);
    expect(Math.abs(dashes - Math.round(dashes))).toBeLessThan(1e-9);
    expect(dash!).toBeGreaterThan(gap!);
  });

  it('wider space at ten than at five, in a strip of 20', () => {
    const svg = renderCompare(document, layoutCompare('two-ten-frames', 1, 1), { matched: false });
    const w = boxes(svg, 'top');
    const space = (i: number) => Number(w[i]!.getAttribute('x')) - Number(w[i - 1]!.getAttribute('x')) - Number(w[i - 1]!.getAttribute('width'));
    expect(space(10)).toBeGreaterThan(space(5));
    expect(space(5)).toBeGreaterThan(space(1));
    expect(space(15)).toBe(space(5));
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
    expect(svg.querySelectorAll('[data-lines] line, line:not([data-mark]), [data-ring]')).toHaveLength(0);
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
