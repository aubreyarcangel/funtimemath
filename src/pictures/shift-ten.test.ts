// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { BOND_UNKNOWN, bondNum } from './bond';
import { TENS_COLOUR } from './render';
import { ASKING_R, layoutShiftTen, renderShiftBond, renderShiftTen, SHIFT_ARROW_COLOUR } from './shift-ten';
import { TENS_AND_ONES_GEOMETRY } from './tens-and-ones-render';

const viewBox = (svg: SVGSVGElement) => svg.getAttribute('viewBox');
const texts = (svg: Element) => [...svg.querySelectorAll('text')].map((t) => t.textContent);

describe('shifting a ten: the layout', () => {
  it('43 is four tens and 3 ones; the ten shifted is the last of the row', () => {
    expect(layoutShiftTen(43)).toMatchObject({ total: 43, tens: 4, ones: 3 });
  });

  it('only 21 to 99 with some ones: a ten is left after the shift, and there are ones for it to join', () => {
    for (const n of [20, 30, 40, 19, 100, 3]) expect(() => layoutShiftTen(n), String(n)).toThrow(RangeError);
    expect(() => layoutShiftTen(21)).not.toThrow();
  });
});

describe('shifting a ten: the tens and ones picture', () => {
  it('before the shift it is the tens and ones picture of 43, nothing crossed out and nothing beside the ones', () => {
    const svg = renderShiftTen(document, layoutShiftTen(43), { counters: 'shown', state: { kind: 'before' } });
    expect(svg.querySelectorAll('[data-small-ten]')).toHaveLength(4);
    expect(svg.querySelectorAll('[data-cell="one"]')).toHaveLength(3);
    expect(svg.querySelector('[data-crossed]')).toBeNull();
    expect(svg.querySelector('[data-shifted-ten]')).toBeNull();
    expect(viewBox(svg)).toBe(`0 0 ${TENS_AND_ONES_GEOMETRY.width} ${TENS_AND_ONES_GEOMETRY.height}`);
  });

  it('shifted: the last small ten is crossed out where it was, and the ten is drawn full size beside the ones, in the tens colour', () => {
    const svg = renderShiftTen(document, layoutShiftTen(43), { counters: 'shown', state: { kind: 'shifted' } });
    const row = [...svg.querySelectorAll('[data-small-ten]')];
    expect(row).toHaveLength(4);
    expect(row.filter((g) => g.hasAttribute('data-crossed'))).toEqual([row[3]]);
    expect(svg.querySelectorAll('[data-cross]')).toHaveLength(1);
    const moved = svg.querySelector('[data-shifted-ten]')!;
    const tens = moved.querySelectorAll('[data-cell="ten"]');
    expect(tens).toHaveLength(10);
    expect(tens[0]!.getAttribute('fill')).toBe(TENS_COLOUR);
    // Full size, in the second place, right of the working frame, inside the picture.
    const board = moved.querySelector('rect')!;
    const { working, width } = TENS_AND_ONES_GEOMETRY;
    expect(Number(board.getAttribute('width'))).toBe(working.width);
    expect(Number(board.getAttribute('y'))).toBe(working.y);
    expect(Number(board.getAttribute('x'))).toBeGreaterThan(working.x + working.width);
    expect(Number(board.getAttribute('x')) + working.width).toBeLessThanOrEqual(width);
    // The ones stay where they were, and no number is written in the picture.
    expect(svg.querySelectorAll('[data-cell="one"]')).toHaveLength(3);
    expect(texts(svg)).toEqual([]);
  });

  /** A small ten's box, from its placing in the row (translate and scale). */
  const placed = (g: Element) => {
    const m = /translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '')!;
    return { x: Number(m[1]), y: Number(m[2]), scale: Number(m[3]) };
  };

  it('the layout says where the ten that shifts stands: the last small ten of the row, for every number', () => {
    for (const n of [21, 27, 43, 47, 49]) {
      const layout = layoutShiftTen(n);
      const row = [...renderShiftTen(document, layout, { counters: 'shown', state: { kind: 'before' } }).querySelectorAll('[data-small-ten]')];
      const at = placed(row.at(-1)!);
      expect([layout.last.x, layout.last.y, layout.last.scale], String(n)).toEqual([at.x, at.y, at.scale]);
      expect([layout.last.width, layout.last.height]).toEqual([500 * at.scale, 200 * at.scale]);
    }
  });

  it('the cross-out stands on the last small ten, wherever it is in the row (47: the fourth)', () => {
    const layout = layoutShiftTen(47);
    const line = renderShiftTen(document, layout, { counters: 'shown', state: { kind: 'shifted' } }).querySelector('[data-cross]')!;
    const { x, y, width, height } = layout.last;
    expect(Number(line.getAttribute('x1'))).toBeCloseTo(x - 4);
    expect(Number(line.getAttribute('x2'))).toBeCloseTo(x + width + 4);
    expect(Number(line.getAttribute('y1'))).toBeCloseTo(y + height + 4);
    expect(x).toBeGreaterThan(100);
  });

  it('moving: the ten starts as the small ten, where and as small as it stands, and lands full size beside the ones', () => {
    for (const n of [21, 47, 49]) {
      const layout = layoutShiftTen(n);
      const svg = renderShiftTen(document, layout, { counters: 'shown', state: { kind: 'moving', ms: 600 } });
      const moved = svg.querySelector('[data-shifted-ten]')!;
      expect(moved.getAttribute('class')).toBe('moving');
      expect(moved.getAttribute('style')).toContain('--move-ms: 600ms');
      const piece = moved.querySelector(':scope > g')!;
      const style = piece.getAttribute('style') ?? '';
      const v = (name: string) => Number(new RegExp(`${name}:\\s*(-?[\\d.]+)`).exec(style)![1]);
      const origin = /transform-origin:\s*(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(style)!;
      const [ox, oy] = [Number(origin[1]), Number(origin[2])];
      const board = piece.querySelector('rect:not([data-highlight])')!;
      const [bx, by, bw, bh] = ['x', 'y', 'width', 'height'].map((a) => Number(board.getAttribute(a))) as [number, number, number, number];
      // The first frame: translate(--dx, --dy) scale(--s) about the origin, as the stylesheet's make-ten-move does.
      const start = (px: number, py: number): [number, number] => [ox + v('--dx') + v('--s') * (px - ox), oy + v('--dy') + v('--s') * (py - oy)];
      const [x0, y0] = start(bx, by);
      const [x1, y1] = start(bx + bw, by + bh);
      const { x, y, width, height } = layout.last;
      expect(x0, String(n)).toBeCloseTo(x);
      expect(y0, String(n)).toBeCloseTo(y);
      expect(x1 - x0, String(n)).toBeCloseTo(width);
      expect(y1 - y0, String(n)).toBeCloseTo(height);
      // The last frame (no offset, no scale): the full-size board beside the working frame.
      expect([bw, bh]).toEqual([TENS_AND_ONES_GEOMETRY.working.width, TENS_AND_ONES_GEOMETRY.working.height]);
      expect(by).toBe(TENS_AND_ONES_GEOMETRY.working.y);
      expect(svg.querySelectorAll('[data-crossed]')).toHaveLength(1);
    }
  });

  it('hidden, in any state, it is the empty working frame alone: the same markup for every number', () => {
    const hidden = (n: number, kind: 'before' | 'shifted') => renderShiftTen(document, layoutShiftTen(n), { counters: 'hidden', state: { kind } }).outerHTML;
    const one = hidden(43, 'before');
    for (const n of [21, 27, 43, 49]) for (const k of ['before', 'shifted'] as const) expect(hidden(n, k), `${n} ${k}`).toBe(one);
    expect(one).not.toMatch(/data-small-ten|data-cell|data-cross|data-shifted/);
  });
});

describe('shifting a ten: the bond, written over in place (owner decision, 2026-11-12, option A)', () => {
  it('the first step: 43 on top, 40 and a question mark below, nothing crossed out', () => {
    const svg = renderShiftBond(document, { total: 43, tens: bondNum(40), ones: BOND_UNKNOWN });
    expect(texts(svg)).toEqual(['43', '40', '?']);
    expect(svg.querySelector('[data-was]')).toBeNull();
    expect(svg.querySelector('[data-shift-arrow]')).toBeNull();
    expect(svg.getAttribute('aria-label')).toBe('number bond: total 43, parts 40 and what');
  });

  it('after the shift: 30 in the tens part, the 40 crossed out beside it, the 3 crossed out beside the question mark, and an arrow marked 10', () => {
    const svg = renderShiftBond(document, { total: 43, tens: bondNum(30), ones: BOND_UNKNOWN, was: { tens: 40, ones: 3 } });
    const was = [...svg.querySelectorAll('[data-was]')];
    expect(was.map((w) => w.querySelector('text')!.textContent)).toEqual(['40', '3']);
    for (const w of was) expect(w.querySelector('[data-cross]')).not.toBeNull();
    const arrow = svg.querySelector('[data-shift-arrow]')!;
    expect(arrow.querySelector('text')!.textContent).toBe('10');
    expect(arrow.querySelector('path')!.getAttribute('stroke')).toBe(SHIFT_ARROW_COLOUR);
    expect(texts(svg)).toEqual(['43', '30', '?', '40', '3', '10']);
    // The same size before and after the shift, so nothing moves between the steps.
    expect(viewBox(svg)).toBe(viewBox(renderShiftBond(document, { total: 43, tens: bondNum(40), ones: BOND_UNKNOWN })));
  });

  it('both parts asked (issue #49): two question marks, the part asked now ringed, said for a screen reader without a value', () => {
    const tens = renderShiftBond(document, { total: 43, tens: BOND_UNKNOWN, ones: BOND_UNKNOWN, was: { tens: 40, ones: 3 }, asking: 'tens' });
    expect(texts(tens)).toEqual(['43', '?', '?', '40', '3', '10']);
    expect(tens.getAttribute('aria-label')).toBe('number bond: total 43, parts what and what; the first part is asked now');
    expect(tens.querySelector('[data-asking]')!.getAttribute('stroke')).toBe(SHIFT_ARROW_COLOUR);
    const ones = renderShiftBond(document, { total: 43, tens: bondNum(30), ones: BOND_UNKNOWN, was: { tens: 40, ones: 3 }, asking: 'ones' });
    expect(ones.getAttribute('aria-label')).toBe('number bond: total 43, parts 30 and what; the second part is asked now');
    expect(renderShiftBond(document, { total: 43, tens: bondNum(40), ones: BOND_UNKNOWN }).querySelector('[data-asking]')).toBeNull();
    expect(viewBox(tens)).toBe(viewBox(ones));
  });

  /** Points along an SVG path made of M, L and Q commands (a quadratic curve sampled finely). */
  function pathPoints(d: string): [number, number][] {
    const nums = (s: string) => s.trim().split(/[\s,]+/).map(Number);
    const out: [number, number][] = [];
    let at: [number, number] = [0, 0];
    for (const m of d.matchAll(/([MLQZ])([^MLQZ]*)/g)) {
      const v = nums(m[2]!);
      if (m[1] === 'M' || m[1] === 'L') {
        at = [v[0]!, v[1]!];
        out.push(at);
      } else if (m[1] === 'Q') {
        const [cx, cy, ex, ey] = v as [number, number, number, number];
        const [sx, sy] = at;
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          out.push([(1 - t) ** 2 * sx + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) ** 2 * sy + 2 * (1 - t) * t * cy + t * t * ey]);
        }
        at = [ex, ey];
      }
    }
    return out;
  }

  it('the ring is clear of the shift arrow, its head, the 10 and the crossed-out numbers, round either part, for every number', () => {
    for (const n of [21, 27, 43, 49]) {
      const tens = n - (n % 10);
      for (const asking of ['tens', 'ones'] as const) {
        const svg = renderShiftBond(document, { total: n, tens: BOND_UNKNOWN, ones: BOND_UNKNOWN, was: { tens, ones: n % 10 }, asking });
        const ring = svg.querySelector('[data-asking]')!;
        const [cx, cy, r] = ['cx', 'cy', 'r'].map((a) => Number(ring.getAttribute(a))) as [number, number, number];
        expect(r).toBe(ASKING_R);
        // The ring's outer edge (half its 6 px line) and a 3 px gap.
        const reach = r + 3 + 3;
        const [curve, head] = [...svg.querySelectorAll('[data-shift-arrow] path')];
        // The curve's line is 6 px wide with round caps: 3 px more; the head is filled, its corners are its edge.
        for (const [x, y] of pathPoints(curve!.getAttribute('d')!)) expect(Math.hypot(x - cx, y - cy), `${n} ${asking} curve`).toBeGreaterThan(reach + 3);
        for (const [x, y] of pathPoints(head!.getAttribute('d')!)) expect(Math.hypot(x - cx, y - cy), `${n} ${asking} head`).toBeGreaterThan(reach);
        // The 10 and the crossed-out numbers, as boxes: about 26 px a digit at 44 px (22 at 36), and their cross lines.
        for (const t of svg.querySelectorAll('[data-shift-arrow] text, [data-was] text')) {
          const x = Number(t.getAttribute('x'));
          const y = Number(t.getAttribute('y'));
          const big = t.getAttribute('font-size') === '44';
          const w = (t.textContent!.length * (big ? 26 : 22) + 6) / 2;
          const [x0, x1, y0, y1] = [x - w, x + w, y - (big ? 36 : 28), y + 4];
          const nearest = Math.hypot(Math.max(x0, Math.min(cx, x1)) - cx, Math.max(y0, Math.min(cy, y1)) - cy);
          expect(nearest, `${n} ${asking} "${t.textContent}"`).toBeGreaterThan(reach);
        }
      }
    }
  });
});
