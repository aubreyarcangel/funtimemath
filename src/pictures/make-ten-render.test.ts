// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R34, R44: a group moves as one: one lift, one timing.
import { describe, expect, it } from 'vitest';
import { factsForSkill, type Fact } from '../engine';
import { layoutMakeTen } from './make-ten';
import { MAKE_TEN_GEOMETRY, makeTenPositions, renderMakeTen, type MakeTenState } from './make-ten-render';
import { ONES_COLOUR, TENS_COLOUR } from './render';

const render = (a: number, b: number, state: MakeTenState) => renderMakeTen(document, layoutMakeTen(a, b), state);
const cells = (root: Element, cell: string) => [...root.querySelectorAll(`[data-cell="${cell}"]`)];
const group = (svg: SVGSVGElement, name: string) => svg.querySelector(`[data-group="${name}"]`)!;
/** "row col" of each counter in a group, from where it is drawn. */
const { cell: CELL, frameX, placeX, top } = MAKE_TEN_GEOMETRY;
const boxOf = (c: Element, x0: number) => `${(Number(c.getAttribute('cy')) - top - CELL / 2) / CELL}${(Number(c.getAttribute('cx')) - x0 - CELL / 2) / CELL}`;
const MOVE = 600;

describe('make-ten renderer', () => {
  it('before: a on the ten frame with its empty boxes in view, and b beside it in its own place, all ones', () => {
    const svg = render(8, 6, { kind: 'before', more: false });
    expect(svg.querySelectorAll('[data-frame] [data-box]')).toHaveLength(10);
    expect(svg.querySelector('[data-place]')!.getAttribute('visibility')).toBe('visible');
    expect(cells(group(svg, 'frame'), 'one').map((c) => boxOf(c, frameX))).toEqual(['00', '01', '02', '03', '04', '10', '11', '12']);
    expect(cells(group(svg, 'place'), 'one').map((c) => boxOf(c, placeX))).toEqual(['00', '01', '02', '03', '04', '10']);
    expect(cells(svg, 'ten')).toHaveLength(0);
    expect(cells(svg, 'more')).toHaveLength(0);
    expect(svg.querySelector('.moving')).toBeNull();
    for (const c of cells(svg, 'one')) expect(c.getAttribute('fill')).toBe(ONES_COLOUR);
  });

  it('the place is beside the frame, on its right, as a + b is read', () => {
    expect(placeX).toBeGreaterThan(frameX + 5 * CELL);
  });

  it('before, helped: the empty boxes the ten needs are outlined in the ones colour', () => {
    const svg = render(8, 6, { kind: 'before', more: true });
    const more = cells(svg, 'more');
    expect(more.map((c) => boxOf(c, frameX))).toEqual(['13', '14']);
    for (const c of more) {
      expect(c.getAttribute('fill')).toBe('none');
      expect(c.getAttribute('stroke')).toBe(ONES_COLOUR);
    }
    expect(cells(svg, 'one')).toHaveLength(14);
  });

  it('moving: the group is drawn where it lands and slides there from its place, all its counters together', () => {
    const svg = render(8, 6, { kind: 'moving', ms: MOVE });
    const moving = svg.querySelectorAll('.moving');
    expect(moving).toHaveLength(1);
    const g = moving[0]!;
    expect(g.getAttribute('data-group')).toBe('group');
    expect(g.getAttribute('style')).toContain(`--move-ms: ${MOVE}ms`);
    // Still ones while they move; the ten turns the tens colour once it is made.
    expect(cells(g, 'one').map((c) => boxOf(c, frameX))).toEqual(['14', '13']);
    expect(cells(svg, 'ten')).toHaveLength(0);
    // Each counter starts from its own box in the place: 0 4 goes to 1 4, 1 0 to 1 3 (layoutMakeTen's group).
    const offsets = [...g.children].map((c) => (c as SVGElement).getAttribute('style'));
    expect(offsets).toEqual([
      `--dx: ${placeX + 4 * CELL - (frameX + 4 * CELL)}px; --dy: ${-CELL}px`,
      `--dx: ${placeX - (frameX + 3 * CELL)}px; --dy: 0px`,
    ]);
    // What does not move is already where it ends: a in the frame, the rest in the place.
    expect(cells(group(svg, 'frame'), 'one')).toHaveLength(8);
    expect(cells(group(svg, 'place'), 'one').map((c) => boxOf(c, placeX))).toEqual(['00', '01', '02', '03']);
  });

  it('made: the full ten in the tens colour, and the rest beside it in the ones colour', () => {
    const svg = render(8, 6, { kind: 'made' });
    expect(cells(group(svg, 'frame'), 'ten')).toHaveLength(10);
    for (const c of cells(svg, 'ten')) expect(c.getAttribute('fill')).toBe(TENS_COLOUR);
    expect(cells(group(svg, 'place'), 'one')).toHaveLength(4);
    expect(svg.querySelector('.moving')).toBeNull();
  });

  it('empty: the frame and the place with no counter drawn, so nothing says a count', () => {
    const svg = render(8, 6, { kind: 'empty' });
    expect(svg.querySelectorAll('[data-cell]')).toHaveLength(0);
    expect(svg.querySelectorAll('[data-box]')).toHaveLength(10);
    expect(svg.querySelector('[data-place]')!.getAttribute('visibility')).toBe('visible');
    expect(svg.outerHTML).toBe(render(3, 9, { kind: 'empty' }).outerHTML);
  });

  it('one picture at one size in every state', () => {
    const boxes = (['before', 'moving', 'made', 'empty'] as const).map((kind) => {
      const state: MakeTenState = kind === 'before' ? { kind, more: false } : kind === 'moving' ? { kind, ms: MOVE } : { kind };
      return render(7, 5, state).getAttribute('viewBox');
    });
    expect(new Set(boxes).size).toBe(1);
  });

  it('moving together in straight lines, no two counters of the group ever touch, rims included, for every fact', () => {
    const r = MAKE_TEN_GEOMETRY.radius * (1 + MAKE_TEN_GEOMETRY.rim / 2);
    const facts = factsForSkill('g1-add-across-10') as readonly Extract<Fact, { kind: 'add' }>[];
    let tightest = Infinity;
    for (const f of facts) {
      const g = render(f.a, f.b, { kind: 'moving', ms: MOVE }).querySelector('.moving')!;
      // Where each counter is at time t: its landing place plus (1 − t) of its offset. Every counter shares t.
      const paths = [...g.children].map((c) => {
        const style = (c as SVGElement).getAttribute('style')!;
        const [dx, dy] = [/--dx: (-?[\d.]+)px/, /--dy: (-?[\d.]+)px/].map((re) => Number(re.exec(style)![1]));
        const circle = c.querySelector('[data-cell]')!;
        return { x: Number(circle.getAttribute('cx')), y: Number(circle.getAttribute('cy')), dx: dx!, dy: dy! };
      });
      for (let i = 0; i < paths.length; i++) {
        for (let j = i + 1; j < paths.length; j++) {
          const [p, q] = [paths[i]!, paths[j]!];
          for (let k = 0; k <= 200; k++) {
            const s = 1 - k / 200;
            tightest = Math.min(tightest, Math.hypot(p.x + s * p.dx - (q.x + s * q.dx), p.y + s * p.dy - (q.y + s * q.dy)));
          }
        }
      }
    }
    // The tightest pass (2 + 9 and five others) is 1/√2 of a box.
    expect(tightest).toBeCloseTo(CELL * Math.SQRT1_2, 0);
    expect(tightest - 2 * r).toBeGreaterThanOrEqual(2);
  });

  it('the group passes over counters that stay in 32 of the 36 facts (app.md, Interpretation 32)', () => {
    // "Passes over": some counter of the group, on its straight path, comes within a counter's width
    // (rims included) of a counter that stays, on the frame or in the place.
    const r = MAKE_TEN_GEOMETRY.radius * (1 + MAKE_TEN_GEOMETRY.rim / 2);
    const facts = factsForSkill('g1-add-across-10') as readonly Extract<Fact, { kind: 'add' }>[];
    const clear: string[] = [];
    for (const f of facts) {
      const svg = render(f.a, f.b, { kind: 'moving', ms: MOVE });
      const still = [...svg.querySelectorAll('[data-group="frame"] [data-cell], [data-group="place"] [data-cell]')].map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))] as const);
      let closest = Infinity;
      for (const c of svg.querySelector('.moving')!.children) {
        const style = (c as SVGElement).getAttribute('style')!;
        const [dx, dy] = [/--dx: (-?[\d.]+)px/, /--dy: (-?[\d.]+)px/].map((re) => Number(re.exec(style)![1]));
        const circle = c.querySelector('[data-cell]')!;
        const [x, y] = [Number(circle.getAttribute('cx')), Number(circle.getAttribute('cy'))];
        // From where it starts (its offset) to where it lands; the closest point of the line to each still counter.
        const [ax, ay] = [x + dx!, y + dy!];
        for (const [qx, qy] of still) {
          const len2 = dx! * dx! + dy! * dy!;
          const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((qx - ax) * -dx! + (qy - ay) * -dy!) / len2));
          closest = Math.min(closest, Math.hypot(ax - dx! * t - qx, ay - dy! * t - qy));
        }
      }
      if (closest >= 2 * r) clear.push(`${f.a} + ${f.b}`);
    }
    expect(facts).toHaveLength(36);
    expect(clear).toEqual(['6 + 9', '7 + 8', '8 + 7', '9 + 6']);
  });

  it('the group lifts, travels and settles as one: one lift for the whole group, one timing for every counter', () => {
    const g = render(2, 9, { kind: 'moving', ms: MOVE }).querySelector('.moving')!;
    expect(g.getAttribute('style')).toBe(`--move-ms: ${MOVE}ms; --lift: ${MAKE_TEN_GEOMETRY.lift}px`);
    // A slight rise: well under half a box, so the group stays clearly over its own row.
    expect(MAKE_TEN_GEOMETRY.lift).toBeGreaterThan(0);
    expect(MAKE_TEN_GEOMETRY.lift).toBeLessThan(CELL / 4);
    // Each counter carries only where it starts from; nothing of its own timing.
    for (const c of g.children) expect((c as SVGElement).getAttribute('style')).toMatch(/^--dx: -?[\d.]+px; --dy: -?[\d.]+px$/);
  });

  describe('within 100 (87 + 7): the same picture with the row of small tens above it', () => {
    const smallTens = (svg: SVGSVGElement) => svg.querySelectorAll('[data-group="tens"] [data-small-ten]');
    const frameBoard = (svg: SVGSVGElement) => svg.querySelector('[data-frame] rect')!;

    it('before: eight small tens in the tens colour, 7 on the working frame and 7 beside it', () => {
      const svg = render(87, 7, { kind: 'before', more: false });
      expect(smallTens(svg)).toHaveLength(8);
      expect(cells(group(svg, 'tens'), 'ten')).toHaveLength(80);
      for (const c of cells(group(svg, 'tens'), 'ten')) expect(c.getAttribute('fill')).toBe(TENS_COLOUR);
      expect(cells(group(svg, 'frame'), 'one')).toHaveLength(7);
      expect(cells(group(svg, 'place'), 'one')).toHaveLength(7);
    });

    it('the working frame and the place are 8 + 6’s, only lower, under the row: the same size and the same width', () => {
      const near = render(8, 6, { kind: 'before', more: false });
      const far = render(87, 7, { kind: 'before', more: false });
      const [, , w1, h1] = near.getAttribute('viewBox')!.split(' ').map(Number);
      const [, , w2, h2] = far.getAttribute('viewBox')!.split(' ').map(Number);
      expect(w2).toBe(w1);
      expect(h2! - h1!).toBe(MAKE_TEN_GEOMETRY.strip);
      expect(Number(frameBoard(far).getAttribute('y')) - Number(frameBoard(near).getAttribute('y'))).toBe(MAKE_TEN_GEOMETRY.strip);
      expect(frameBoard(far).getAttribute('width')).toBe(frameBoard(near).getAttribute('width'));
      // The row of small tens fits above them, inside the picture.
      for (const t of smallTens(far)) {
        const m = /translate\(([\d.]+) ([\d.]+)\)/.exec(t.getAttribute('transform')!)!;
        expect(Number(m[1]) + 90).toBeLessThanOrEqual(w2!);
        expect(Number(m[2]) + 36).toBeLessThanOrEqual(Number(frameBoard(far).getAttribute('y')));
      }
    });

    it('moving: 3 lift off the 7 as one group onto the working frame; the small tens stay as they are', () => {
      const svg = render(87, 7, { kind: 'moving', ms: MOVE });
      expect(smallTens(svg)).toHaveLength(8);
      expect(svg.querySelector('.moving')!.children).toHaveLength(3);
      expect(cells(group(svg, 'place'), 'one')).toHaveLength(4);
      // The group moves exactly as it does for 7 + 7.
      const offsets = (svg: SVGSVGElement) => [...svg.querySelector('.moving')!.children].map((c) => c.getAttribute('style'));
      expect(offsets(svg)).toEqual(offsets(render(7, 7, { kind: 'moving', ms: MOVE })));
    });

    it('made: the working frame has become one more small ten (90), empty, and the rest stays beside it (4)', () => {
      const svg = render(87, 7, { kind: 'made' });
      expect(smallTens(svg)).toHaveLength(9);
      expect(cells(group(svg, 'tens'), 'ten')).toHaveLength(90);
      expect(svg.querySelector('[data-group="frame"]')).toBeNull();
      expect(cells(group(svg, 'place'), 'one')).toHaveLength(4);
      expect(cells(svg, 'one')).toHaveLength(4);
    });

    it('one picture at one size in every state, and the empty picture draws no counter at all', () => {
      const boxes = (['before', 'moving', 'made', 'empty'] as const).map((kind) => {
        const state: MakeTenState = kind === 'before' ? { kind, more: true } : kind === 'moving' ? { kind, ms: MOVE } : { kind };
        return render(65, 8, state).getAttribute('viewBox');
      });
      expect(new Set(boxes).size).toBe(1);
      const empty = render(87, 7, { kind: 'empty' });
      expect(empty.querySelectorAll('[data-cell], [data-small-ten]')).toHaveLength(0);
      expect(empty.outerHTML).toBe(render(22, 9, { kind: 'empty' }).outerHTML);
    });

    it('helped: the empty boxes the ten needs are outlined on the working frame', () => {
      expect(cells(render(87, 7, { kind: 'before', more: true }), 'more')).toHaveLength(3);
    });
  });
});

describe('make-ten renderer, the other way (9 + 6: the 9 broken to fill the 6\'s ten)', () => {
  const other = (a: number, b: number, state: MakeTenState) => renderMakeTen(document, layoutMakeTen(a, b, 'first'), state);
  // As a + b is read: the 9 first, in its place on the left; the 6 on its ten frame on the right.
  const { frameX: R, placeX: L } = makeTenPositions('first');
  const otherFacts = factsForSkill('g1-add-across-10-other-way') as readonly Extract<Fact, { kind: 'add' }>[];

  it('the place stands where the first way\'s frame does, and the frame where its place does: the same two spots, swapped', () => {
    expect(makeTenPositions('second')).toEqual({ frameX, placeX });
    expect(L).toBe(frameX);
    expect(R).toBe(placeX);
  });

  it('before: 9 in its place on the left, 6 on the ten frame on the right with its empty boxes in view, all ones', () => {
    const svg = other(9, 6, { kind: 'before', more: false });
    expect(Number(svg.querySelector('[data-place]')!.getAttribute('x'))).toBe(L);
    expect(svg.querySelectorAll('[data-frame] [data-box]')).toHaveLength(10);
    // The first well, inset 8% of a box from the frame's edge.
    expect(Number(svg.querySelector('[data-frame] [data-box]')!.getAttribute('x'))).toBe(R + CELL * 0.08);
    expect(cells(group(svg, 'frame'), 'one').map((c) => boxOf(c, R))).toEqual(['00', '01', '02', '03', '04', '10']);
    expect(cells(group(svg, 'place'), 'one').map((c) => boxOf(c, L))).toEqual(['00', '01', '02', '03', '04', '10', '11', '12', '13']);
    expect(cells(svg, 'ten')).toHaveLength(0);
  });

  it('helped: the 6\'s empty boxes are outlined, on its frame', () => {
    expect(cells(other(9, 6, { kind: 'before', more: true }), 'more').map((c) => boxOf(c, R))).toEqual(['11', '12', '13', '14']);
  });

  it('moving: the 9\'s four lift and travel to the 6\'s frame as one group; the 5 stay in the place', () => {
    const svg = other(9, 6, { kind: 'moving', ms: MOVE });
    const g = svg.querySelector('.moving')!;
    expect(cells(g, 'one').map((c) => boxOf(c, R))).toEqual(['11', '12', '13', '14']);
    // Each starts one box to the left of where it lands, in the place: the same offset for all four.
    const offsets = new Set([...g.children].map((c) => (c as SVGElement).getAttribute('style')));
    expect([...offsets]).toEqual([`--dx: ${L - R - CELL}px; --dy: 0px`]);
    expect(cells(group(svg, 'frame'), 'one')).toHaveLength(6);
    expect(cells(group(svg, 'place'), 'one').map((c) => boxOf(c, L))).toEqual(['00', '01', '02', '03', '04']);
  });

  it('made: the 6\'s frame is a full ten in the tens colour, beside the 5 left of the 9 in the ones colour', () => {
    const svg = other(9, 6, { kind: 'made' });
    expect(cells(group(svg, 'frame'), 'ten').map((c) => boxOf(c, R))).toHaveLength(10);
    for (const c of cells(svg, 'ten')) expect(c.getAttribute('fill')).toBe(TENS_COLOUR);
    expect(cells(group(svg, 'place'), 'one').map((c) => boxOf(c, L))).toEqual(['00', '01', '02', '03', '04']);
  });

  it('empty (a hidden picture): no counter, and the same markup for every fact, so the page holds no answer', () => {
    const empty = other(9, 6, { kind: 'empty' }).outerHTML;
    expect(empty).not.toMatch(/data-cell/);
    for (const f of otherFacts) expect(other(f.a, f.b, { kind: 'empty' }).outerHTML, `${f.a} + ${f.b}`).toBe(empty);
  });

  it('one picture at one size in every state, the first way\'s size', () => {
    const size = render(8, 6, { kind: 'empty' }).getAttribute('viewBox');
    for (const state of [{ kind: 'before', more: false }, { kind: 'before', more: true }, { kind: 'moving', ms: MOVE }, { kind: 'made' }, { kind: 'empty' }] as MakeTenState[]) {
      expect(other(4, 9, state).getAttribute('viewBox')).toBe(size);
    }
  });

  it('moving together in straight lines, no two counters of the group ever touch, for every fact', () => {
    const r = MAKE_TEN_GEOMETRY.radius * (1 + MAKE_TEN_GEOMETRY.rim / 2);
    for (const f of otherFacts) {
      const g = other(f.a, f.b, { kind: 'moving', ms: MOVE }).querySelector('.moving')!;
      const paths = [...g.children].map((c) => {
        const style = (c as SVGElement).getAttribute('style')!;
        const [dx, dy] = [/--dx: (-?[\d.]+)px/, /--dy: (-?[\d.]+)px/].map((re) => Number(re.exec(style)![1]));
        const circle = c.querySelector('[data-cell]')!;
        return { x: Number(circle.getAttribute('cx')), y: Number(circle.getAttribute('cy')), dx: dx!, dy: dy! };
      });
      for (let i = 0; i < paths.length; i++) {
        for (let j = i + 1; j < paths.length; j++) {
          const [p, q] = [paths[i]!, paths[j]!];
          for (let k = 0; k <= 200; k++) {
            const s = 1 - k / 200;
            expect(Math.hypot(p.x + s * p.dx - (q.x + s * q.dx), p.y + s * p.dy - (q.y + s * q.dy)) - 2 * r, `${f.a} + ${f.b}`).toBeGreaterThanOrEqual(2);
          }
        }
      }
    }
  });
});
