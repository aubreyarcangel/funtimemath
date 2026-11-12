// @vitest-environment happy-dom
// The five-and-five picture (issue #18, rules R73): 9 + 6 on two ten frames side by side, fives
// first. Nothing moves: the ten is the two top rows, drawn in the tens colour once it is seen.
import { describe, expect, it } from 'vitest';
import { factsForSkill } from '../engine';
import { layoutFiveAndFive, renderFiveAndFive, FIVE_AND_FIVE_GEOMETRY, type FiveAndFiveState } from './five-and-five';
import { MAKE_TEN_GEOMETRY, renderMakeTen } from './make-ten-render';
import { layoutMakeTen } from './make-ten';
import { ONES_COLOUR, TENS_COLOUR } from './render';

const render = (a: number, b: number, state: FiveAndFiveState) => renderFiveAndFive(document, layoutFiveAndFive(a, b), state);
const cells = (root: Element, cell: string) => [...root.querySelectorAll(`[data-cell="${cell}"]`)];
const frame = (svg: SVGSVGElement, i: number) => svg.querySelectorAll('[data-frame]')[i]!;
const { cell: CELL, top } = FIVE_AND_FIVE_GEOMETRY;
const rowOf = (c: Element) => (Number(c.getAttribute('cy')) - top - CELL / 2) / CELL;

describe('the five-and-five layout', () => {
  it('9 + 6: each number on its own frame, fives first; 4 and 1 in the bottom rows, 5 left after the ten', () => {
    const l = layoutFiveAndFive(9, 6);
    expect(l).toMatchObject({ a: 9, b: 6, left: 5 });
    expect(l.frames.map((rows) => rows.map((r) => r.map((c) => (c === 'one' ? 'o' : '.')).join('')).join('/'))).toEqual(['ooooo/oooo.', 'ooooo/o....']);
  });

  it('takes only both numbers 6 to 9, the facts of the skill', () => {
    for (const f of factsForSkill('g1-add-across-10-five-and-five')) if (f.kind === 'add') expect(() => layoutFiveAndFive(f.a, f.b)).not.toThrow();
    for (const [a, b] of [[5, 7], [7, 5], [10, 6], [4, 9], [6.5, 7]] as const) expect(() => layoutFiveAndFive(a, b), `${a} + ${b}`).toThrow(RangeError);
  });
});

describe('the five-and-five renderer', () => {
  it('before: 9 on the left frame and 6 on the right, all ones, nothing outlined, nothing moving', () => {
    const svg = render(9, 6, { kind: 'before', bottom: false });
    expect(svg.querySelectorAll('[data-frame]')).toHaveLength(2);
    expect(svg.querySelectorAll('[data-box]')).toHaveLength(20);
    expect(cells(frame(svg, 0), 'one')).toHaveLength(9);
    expect(cells(frame(svg, 1), 'one')).toHaveLength(6);
    expect(cells(svg, 'ten')).toHaveLength(0);
    for (const c of cells(svg, 'one')) expect(c.getAttribute('fill')).toBe(ONES_COLOUR);
    expect(svg.querySelector('[data-outline]')).toBeNull();
    expect(svg.querySelector('.moving')).toBeNull();
  });

  it('before, helped: the counters in the two bottom rows are outlined, and only those', () => {
    const svg = render(9, 6, { kind: 'before', bottom: true });
    const rings = [...svg.querySelectorAll('[data-outline]')];
    expect(rings).toHaveLength(5);
    for (const r of rings) {
      expect(rowOf(r)).toBe(1);
      expect(r.getAttribute('fill')).toBe('none');
      expect(r.getAttribute('stroke')).toBe(ONES_COLOUR);
    }
  });

  it('made: the two top rows are the tens colour, the bottom rows stay ones; the counters stay where they were', () => {
    const before = render(9, 6, { kind: 'before', bottom: false });
    const made = render(9, 6, { kind: 'made' });
    const tens = cells(made, 'ten');
    expect(tens).toHaveLength(10);
    for (const c of tens) {
      expect(rowOf(c)).toBe(0);
      expect(c.getAttribute('fill')).toBe(TENS_COLOUR);
    }
    expect(cells(made, 'one').map(rowOf)).toEqual([1, 1, 1, 1, 1]);
    const at = (svg: SVGSVGElement) => [...svg.querySelectorAll('[data-cell]')].map((c) => `${c.getAttribute('cx')},${c.getAttribute('cy')}`).sort();
    expect(at(made)).toEqual(at(before));
  });

  it('empty: two empty ten frames, no counter; the same markup for every fact (a hidden picture holds no answer)', () => {
    const empty = render(9, 6, { kind: 'empty' });
    expect(empty.querySelectorAll('[data-cell]')).toHaveLength(0);
    expect(empty.querySelectorAll('[data-box]')).toHaveLength(20);
    for (const f of factsForSkill('g1-add-across-10-five-and-five')) if (f.kind === 'add') expect(render(f.a, f.b, { kind: 'empty' }).outerHTML).toBe(empty.outerHTML);
  });

  it('is the make-ten picture\'s size, at every state, so the screen around it is the same', () => {
    const box = renderMakeTen(document, layoutMakeTen(8, 6), { kind: 'made' }).getAttribute('viewBox');
    for (const state of [{ kind: 'before', bottom: false }, { kind: 'before', bottom: true }, { kind: 'made' }, { kind: 'empty' }] as const) {
      expect(render(9, 6, state).getAttribute('viewBox')).toBe(box);
    }
    expect(FIVE_AND_FIVE_GEOMETRY.cell).toBe(MAKE_TEN_GEOMETRY.cell);
  });
});
