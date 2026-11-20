// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R147: a part is never drawn larger than the total.
import { describe, expect, it } from 'vitest';
import { BOND_BLANK, BOND_UNKNOWN, bondNum, drawStep, layoutBond, renderBond, stepWidth } from './bond';

describe('the number bond (rules R52 to R55)', () => {
  for (const labels of ['none', 'total-and-parts', 'parts'] as const) {
    it(`total on top, two smaller parts below, each joined to the total by a line (labels ${labels})`, () => {
      const g = layoutBond(labels);
      for (const p of g.parts) {
        expect(p.r, 'R53: a part is drawn smaller than the total').toBeLessThan(g.total.r);
        expect(p.cy - p.r, 'the parts sit below the total').toBeGreaterThan(g.total.cy + g.total.r);
      }
      expect(g.parts[0].cx).toBeLessThan(g.total.cx);
      expect(g.parts[1].cx).toBeGreaterThan(g.total.cx);
      g.lines.forEach((l, i) => {
        const p = g.parts[i]!;
        // Joined edge to edge: the line starts on the total's circle and ends on the part's.
        expect(Math.hypot(l.x1 - g.total.cx, l.y1 - g.total.cy)).toBeCloseTo(g.total.r, 6);
        expect(Math.hypot(l.x2 - p.cx, l.y2 - p.cy)).toBeCloseTo(p.r, 6);
      });
      // Everything inside the drawing, the circles' strokes and the labels included.
      for (const c of [g.total, ...g.parts]) {
        expect(c.cx - c.r - 3).toBeGreaterThanOrEqual(0);
        expect(c.cx + c.r + 3).toBeLessThanOrEqual(g.width);
        expect(c.cy - c.r - 3).toBeGreaterThanOrEqual(0);
        expect(c.cy + c.r + 3).toBeLessThanOrEqual(g.height);
      }
      for (const l of g.labels) {
        const w = l.text.length * g.labelFont * 0.6;
        const left = l.anchor === 'start' ? l.x : l.x - w / 2;
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left + w).toBeLessThanOrEqual(g.width);
        expect(l.y).toBeLessThanOrEqual(g.height);
      }
    });
  }

  it('R55: labelled "total", "part", "part" only when asked to be', () => {
    expect(layoutBond('none').labels).toEqual([]);
    expect(layoutBond('total-and-parts').labels.map((l) => l.text)).toEqual(['total', 'part', 'part']);
  });

  it('R55: the parts alone labelled "part", "part", where an equation beside the bond already says "total"', () => {
    const g = layoutBond('parts');
    expect(g.labels.map((l) => l.text)).toEqual(['part', 'part']);
    // No room is made on the right for a "total" label that is not drawn; the parts' labels are where they always are.
    expect(g.width).toBe(layoutBond('none').width);
    expect(g.height).toBe(layoutBond('total-and-parts').height);
    expect(g.labels).toEqual(layoutBond('total-and-parts').labels.slice(1));
  });

  it('writes numbers, a question mark for the unknown, and nothing in a blank circle', () => {
    const svg = renderBond(document, { total: bondNum(14), parts: [bondNum(6), BOND_UNKNOWN], labels: 'total-and-parts' });
    expect(svg.querySelectorAll('[data-line]').length).toBe(2);
    expect(svg.querySelector('[data-value="total"]')?.textContent).toBe('14');
    expect(svg.querySelector('[data-value="part-0"]')?.textContent).toBe('6');
    expect(svg.querySelector('[data-value="part-1"]')?.textContent).toBe('?');
    expect([...svg.querySelectorAll('[data-label]')].map((t) => t.textContent)).toEqual(['total', 'part', 'part']);
    expect(svg.getAttribute('aria-label')).toBe('number bond: total 14, parts 6 and what');
    const blank = renderBond(document, { total: BOND_BLANK, parts: [BOND_BLANK, BOND_UNKNOWN], labels: 'total-and-parts' });
    expect(blank.querySelector('[data-value="total"]')).toBeNull();
    expect(blank.querySelector('[data-value="part-0"]')).toBeNull();
    expect(blank.querySelectorAll('[data-circle]').length).toBe(3);
    expect(blank.textContent).not.toMatch(/\d/);
  });

  it('draws a written step left to right, with a box for the number asked', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const w = drawStep(document, svg, [10, '+', 4, '=', 'box'], 0, 50, 40);
    expect(svg.textContent).toBe('10+4=');
    expect(svg.querySelectorAll('[data-box]').length).toBe(1);
    expect(w).toBeCloseTo(stepWidth([10, '+', 4, '=', 'box']) * 40, 6);
  });
});
