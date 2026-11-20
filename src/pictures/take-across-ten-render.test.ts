// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { factsForSkill, type Fact, type SubtractMethod } from '../engine';
import type { Box } from './make-ten';
import { ONES_COLOUR, RIM_WIDTH, TENS_COLOUR } from './render';
import { COVER_COLOUR } from './split';
import { layoutTakeAcrossTen, type TakeAcrossTenLayout, type TakeFrame, type TakeScene } from './take-across-ten';
import { TAKE_ACROSS_TEN_GEOMETRY as G, renderTakeAcrossTen, type TakeAcrossTenState } from './take-across-ten-render';
import { tenFrameRows, type FrameRows } from './tens-and-ones';

const METHODS: readonly SubtractMethod[] = ['take-to-ten', 'take-from-ten', 'missing-part'];
/** The skill's 36 subtractions (each comes once for each method), each drawn here by every method. */
const FACTS = [
  ...new Map((factsForSkill('g1-subtract-across-10') as readonly Extract<Fact, { kind: 'subtract' }>[]).map((f) => [`${f.total}-${f.take}`, { total: f.total, take: f.take }])).values(),
];
const MOVE = 600;
const { cell: CELL } = G;

type Region = 'first' | 'second' | 'place';
const RECTS: Readonly<Record<Region, { x: number; y: number; width: number; height: number }>> = { first: G.first, second: G.second, place: G.place };

const num = (e: Element, a: string) => Number(e.getAttribute(a));
const cellsIn = (root: Element) => [...root.querySelectorAll('[data-cell]')];
const index = (b: Box) => b.row * 5 + b.col;
const isCounter = (c: string) => c === 'one' || c === 'ten';
const frameOf = (s: TakeScene, f: TakeFrame | 'taken'): FrameRows => (f === 'first' ? s.first : f === 'second' ? s.second : s.taken);
const regionOf = (f: TakeFrame | 'taken'): Region => (f === 'taken' ? 'place' : f);

/** Which region and box a point is in, as "place 1 3". */
function whereIs(x: number, y: number): string {
  for (const [name, r] of Object.entries(RECTS)) {
    if (x > r.x && x < r.x + r.width && y > r.y && y < r.y + r.height) {
      return `${name} ${Math.floor((y - r.y) / CELL)} ${Math.floor((x - r.x) / CELL)}`;
    }
  }
  return `nowhere ${x} ${y}`;
}
const at = (c: Element) => whereIs(num(c, 'cx'), num(c, 'cy'));
const colourName = (c: Element) => (c.getAttribute('fill') === TENS_COLOUR ? 'ten' : c.getAttribute('fill') === ONES_COLOUR ? 'one' : `?${c.getAttribute('fill')}`);

/** What should be drawn of a scene, as sorted "region row col colour" lines: only counters not under a cover. */
function expected(s: TakeScene, withCovers: boolean, leaveOutOfPlace: readonly Box[] = []): string[] {
  const out: string[] = [];
  for (const f of ['first', 'second', 'taken'] as const) {
    const hidden = new Set(withCovers ? s.covers.filter((c) => c.frame === f).flatMap((c) => c.boxes.map(index)) : []);
    if (f === 'taken') for (const b of leaveOutOfPlace) hidden.add(index(b));
    frameOf(s, f).forEach((row, r) =>
      row.forEach((cell, c) => {
        if (isCounter(cell) && !hidden.has(r * 5 + c)) out.push(`${regionOf(f)} ${r} ${c} ${cell}`);
      }),
    );
  }
  return out.sort();
}
/** What is drawn outside the moving group, as the same lines. */
function drawnStill(svg: SVGSVGElement): string[] {
  return cellsIn(svg)
    .filter((c) => !c.closest('.moving'))
    .map((c) => `${at(c)} ${colourName(c)}`)
    .sort();
}
const covers = (svg: SVGSVGElement) => [...svg.querySelectorAll('[data-cover]')].map((c) => c.getAttribute('data-cover')).sort();
const render = (l: TakeAcrossTenLayout, state: TakeAcrossTenState) => renderTakeAcrossTen(document, l, state);
/** Every state a layout can be drawn in. */
function statesOf(l: TakeAcrossTenLayout): TakeAcrossTenState[] {
  return [
    { kind: 'before' },
    ...l.groups.flatMap((_, group): TakeAcrossTenState[] => [
      { kind: 'moving', group, ms: MOVE },
      { kind: 'moving', group, ms: null },
    ]),
    { kind: 'covered' },
    { kind: 'uncovered' },
    { kind: 'empty' },
  ];
}
/** A piece's offset: where it starts, from where it lands. */
function offsetOf(piece: Element): { dx: number; dy: number } {
  const style = piece.getAttribute('style') ?? '';
  const [dx, dy] = [/--dx: (-?[\d.]+)px/, /--dy: (-?[\d.]+)px/].map((re) => Number(re.exec(style)?.[1]));
  return { dx: dx!, dy: dy! };
}

describe('the take-across-ten renderer', () => {
  it('has all 36 facts to draw', () => {
    expect(FACTS).toHaveLength(36);
  });

  it('the place sits above the first frame, the second frame in line to the right of the first; all three a ten frame in size', () => {
    for (const r of Object.values(RECTS)) expect([r.width, r.height]).toEqual([5 * CELL, 2 * CELL]);
    expect(G.place.x).toBe(G.first.x);
    expect(G.place.y + G.place.height).toBeLessThan(G.first.y);
    expect(G.second.y).toBe(G.first.y);
    expect(G.second.x).toBeGreaterThan(G.first.x + G.first.width);
    expect(G.width).toBe(G.second.x + G.second.width + G.first.x);
    expect(G.height).toBe(G.first.y + G.first.height + G.place.y);
  });

  it('before, for every fact and method: the full ten in the tens colour on the first frame, the ones beside it, the place empty, nothing covered or moving', () => {
    for (const f of FACTS) {
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(f.total, f.take, m);
        const svg = render(l, { kind: 'before' });
        expect(drawnStill(svg)).toEqual(expected(l.before, false));
        expect(cellsIn(svg).filter((c) => colourName(c) === 'ten').map(at).every((w) => w.startsWith('first'))).toBe(true);
        expect(cellsIn(svg).filter((c) => colourName(c) === 'ten')).toHaveLength(10);
        expect(cellsIn(svg)).toHaveLength(f.total);
        expect(covers(svg)).toEqual([]);
        expect(svg.querySelector('.moving')).toBeNull();
      }
    }
  });

  it('each group moves as one group, in turn, from its frame to its boxes in the place, in front of the covers, for every fact and method', () => {
    let moved = 0;
    for (const f of FACTS) {
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(f.total, f.take, m);
        expect(l.groups).toHaveLength(m === 'take-to-ten' ? 2 : m === 'take-from-ten' ? 1 : 0);
        l.groups.forEach((g, i) => {
          const svg = render(l, { kind: 'moving', group: i, ms: MOVE });
          const moving = svg.querySelectorAll('.moving');
          expect(moving).toHaveLength(1);
          const group = moving[0]!;
          expect(group.getAttribute('data-group')).toBe('group');
          expect(group.getAttribute('data-from')).toBe(g.from);
          // One timing for the whole group: set once on the group, never on a counter.
          expect(group.getAttribute('style')).toContain(`--move-ms: ${MOVE}ms`);
          for (const e of group.querySelectorAll('*')) expect(e.getAttribute('style') ?? '').not.toMatch(/move-ms|duration|delay/);
          // Drawn last: in front of the covers and of everything still.
          expect(svg.lastElementChild).toBe(group);
          // Each counter lands in its place box, in the colour the layout gives it there (ones), and starts from its frame box.
          const pieces = [...group.querySelectorAll('.piece')];
          expect(pieces).toHaveLength(g.moves.length);
          pieces.forEach((p, k) => {
            const mv = g.moves[k]!;
            const c = p.querySelector('[data-cell]')!;
            expect(at(c)).toBe(`place ${mv.to.row} ${mv.to.col}`);
            expect(colourName(c)).toBe(g.after.taken[mv.to.row]![mv.to.col]);
            expect(colourName(c)).toBe('one');
            const { dx, dy } = offsetOf(p);
            expect(whereIs(num(c, 'cx') + dx, num(c, 'cy') + dy)).toBe(`${g.from} ${mv.from.row} ${mv.from.col}`);
          });
          // Each counter has its shadow, moving with it, and no shadow is a counter.
          const shadows = [...group.querySelectorAll('.shadow')];
          expect(shadows).toHaveLength(g.moves.length);
          shadows.forEach((s, k) => expect(offsetOf(s)).toEqual(offsetOf(pieces[k]!)));
          for (const s of shadows) expect(s.querySelector('[data-cell]')).toBeNull();
          // Every shadow is behind every counter of the group.
          expect(group.querySelector('[data-shadows]')!.nextElementSibling).toBe(group.querySelector('[data-pieces]'));
          // Everything else is already where this group's move leaves it, with the covers on.
          expect(drawnStill(svg)).toEqual(expected(g.after, true, g.moves.map((mv) => mv.to)));
          expect(covers(svg)).toEqual(g.after.covers.map((c) => c.frame).sort());
          moved++;
        });
      }
    }
    expect(moved).toBe(36 * 3);
  });

  it('with reduced motion nothing slides: the scene after the group simply appears, with no animation, offset or shadow', () => {
    for (const f of FACTS) {
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(f.total, f.take, m);
        l.groups.forEach((g, i) => {
          const svg = render(l, { kind: 'moving', group: i, ms: null });
          expect(svg.querySelector('.moving, .piece, .shadow, [style]')).toBeNull();
          expect(drawnStill(svg)).toEqual(expected(g.after, true));
          expect(covers(svg)).toEqual(g.after.covers.map((c) => c.frame).sort());
        });
      }
    }
  });

  it('covered (as asked): what is in view, with every cover on, for every fact and method; covered: what the model shows with the covers lifted', () => {
    for (const f of FACTS) {
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(f.total, f.take, m);
        const asked = render(l, { kind: 'covered' });
        expect(drawnStill(asked)).toEqual(expected(l.asked, true));
        expect(covers(asked)).toEqual(l.asked.covers.map((c) => c.frame).sort());
        expect(asked.querySelector('.moving')).toBeNull();
        const shown = render(l, { kind: 'uncovered' });
        expect(drawnStill(shown)).toEqual(expected(l.asked, false));
        expect(cellsIn(shown)).toHaveLength(f.total);
        expect(covers(shown)).toEqual([]);
        expect(shown.querySelector('.moving')).toBeNull();
      }
    }
  });

  it('14 − 6, each way, as the plan describes it', () => {
    const count = (svg: SVGSVGElement, region: Region, colour: string) => cellsIn(svg).filter((c) => at(c).startsWith(region) && colourName(c) === colour).length;
    const toTen = layoutTakeAcrossTen(14, 6, 'take-to-ten');
    const first = render(toTen, { kind: 'moving', group: 0, ms: MOVE });
    expect(first.querySelectorAll('.moving .piece')).toHaveLength(4);
    // The 4 ones are drawn where they land and slide there from the second frame, which is already empty.
    expect([count(first, 'second', 'one'), count(first, 'place', 'one')]).toEqual([0, 4]);
    const second = render(toTen, { kind: 'moving', group: 1, ms: MOVE });
    expect(second.querySelectorAll('.moving .piece')).toHaveLength(2);
    expect(drawnStill(second)).toEqual(['place 0 0 one', 'place 0 1 one', 'place 0 2 one', 'place 0 3 one']);
    const toTenShown = render(toTen, { kind: 'uncovered' });
    expect([count(toTenShown, 'first', 'one'), count(toTenShown, 'second', 'one'), count(toTenShown, 'place', 'one')]).toEqual([8, 0, 6]);

    const fromTen = layoutTakeAcrossTen(14, 6, 'take-from-ten');
    const asked = render(fromTen, { kind: 'covered' });
    expect([count(asked, 'first', 'one'), count(asked, 'second', 'one'), count(asked, 'place', 'one')]).toEqual([0, 4, 6]);
    const shown = render(fromTen, { kind: 'uncovered' });
    expect([count(shown, 'first', 'one'), count(shown, 'second', 'one'), count(shown, 'place', 'one')]).toEqual([4, 4, 6]);

    const missing = layoutTakeAcrossTen(14, 6, 'missing-part');
    const ask = render(missing, { kind: 'covered' });
    // The 6 stay in view in the tens colour they had; the rest of the 14 is under two covers.
    expect(drawnStill(ask)).toEqual(['first 0 0 ten', 'first 0 1 ten', 'first 0 2 ten', 'first 0 3 ten', 'first 0 4 ten', 'first 1 0 ten']);
    expect(covers(ask)).toEqual(['first', 'second']);
    expect(count(render(missing, { kind: 'uncovered' }), 'first', 'ten')).toBe(10);
  });

  it('under a cover nothing is drawn: change what is under it and the picture is the same, in every covered state', () => {
    /** The same layout with something else under every cover. */
    const swapUnder = (s: TakeScene): TakeScene => {
      const other = (f: TakeFrame) => {
        const c = s.covers.find((cv) => cv.frame === f);
        if (!c) return frameOf(s, f);
        const rows = frameOf(s, f).map((row) => [...row]);
        const n = rows.flat().filter(isCounter).length;
        // Fill or empty every covered box: a different count, the same in view.
        const flip = tenFrameRows(n === 10 ? 0 : 10, 'one');
        for (const b of c.boxes) rows[b.row]![b.col] = flip[b.row]![b.col]!;
        return rows;
      };
      return { ...s, first: other('first'), second: other('second'), covers: s.covers.map((c) => ({ ...c, count: c.count === 0 ? 7 : 0 })) };
    };
    let checked = 0;
    for (const f of FACTS) {
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(f.total, f.take, m);
        const swapped: TakeAcrossTenLayout = {
          ...l,
          asked: swapUnder(l.asked),
          groups: l.groups.map((g) => ({ ...g, after: swapUnder(g.after) })),
        };
        const covered: TakeAcrossTenState[] = [{ kind: 'covered' }, ...l.groups.flatMap((_, group): TakeAcrossTenState[] => [{ kind: 'moving', group, ms: MOVE }, { kind: 'moving', group, ms: null }])];
        for (const state of covered) {
          expect(render(swapped, state).outerHTML).toBe(render(l, state).outerHTML);
          checked++;
        }
        // And the swap is real: lifted, the two differ (unless nothing was under the cover to change).
        expect(render(swapped, { kind: 'uncovered' }).outerHTML).not.toBe(render(l, { kind: 'uncovered' }).outerHTML);
      }
    }
    expect(checked).toBe(36 * (3 + 2 * 3));
    // Every fact in every covered state: about a second alone, and past the 5 s default when other work shares the machine.
  }, 60_000);

  it('a cover is the cover colour over exactly its frame, or the boxes the layout gives it, and no counter is drawn under one', () => {
    for (const f of FACTS) {
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(f.total, f.take, m);
        const svg = render(l, { kind: 'covered' });
        for (const cover of l.asked.covers) {
          const el = svg.querySelector(`[data-cover="${cover.frame}"]`)!;
          const rects = [...el.querySelectorAll('rect')];
          expect(rects.length).toBeGreaterThan(0);
          for (const r of rects) expect(r.getAttribute('fill')).toBe(COVER_COLOUR);
          const inside = (x: number, y: number) => rects.some((r) => x >= num(r, 'x') && x <= num(r, 'x') + num(r, 'width') && y >= num(r, 'y') && y <= num(r, 'y') + num(r, 'height'));
          const frame = RECTS[cover.frame];
          // Every covered box is under it, and every box in view is clear of it (by a counter's radius).
          for (let i = 0; i < 10; i++) {
            const [row, col] = [Math.floor(i / 5), i % 5];
            const cx = frame.x + col * CELL + CELL / 2;
            const cy = frame.y + row * CELL + CELL / 2;
            const isCovered = cover.boxes.some((b) => index(b) === i);
            const corners = [-1, 1].flatMap((sx) => [-1, 1].map((sy) => inside(cx + sx * G.radius, cy + sy * G.radius)));
            expect(corners.every(Boolean), `${f.total} − ${f.take} ${m} box ${i}`).toBe(isCovered);
            if (!isCovered) expect(inside(cx, cy) || corners.some(Boolean), `${f.total} − ${f.take} ${m} box ${i} clear`).toBe(false);
          }
        }
        // The cover says nothing of its count.
        for (const e of svg.querySelectorAll('[data-cover], [data-cover] *')) {
          for (const a of e.getAttributeNames()) expect(a).not.toMatch(/count/);
        }
      }
    }
  });

  describe('uncovered: the part that was covered is marked, so it is told from the rest by more than where it sits', () => {
    /** Whether a point is on the mark's shape (any of its pieces). */
    const onMark = (mark: Element, x: number, y: number) =>
      [...mark.querySelectorAll('rect')].some((r) => x >= num(r, 'x') && x <= num(r, 'x') + num(r, 'width') && y >= num(r, 'y') && y <= num(r, 'y') + num(r, 'height'));
    const marks = (svg: SVGSVGElement) => [...svg.querySelectorAll('[data-revealed]')];

    it('for every fact and method, the cover’s own shape and colour, see-through, lies under exactly the boxes each cover was over, and nothing else changes', () => {
      for (const f of FACTS) {
        for (const m of METHODS) {
          const l = layoutTakeAcrossTen(f.total, f.take, m);
          const svg = render(l, { kind: 'uncovered' });
          const lifted = render(l, { kind: 'covered' });
          expect(marks(svg).map((e) => e.getAttribute('data-revealed')).sort(), `${f.total} − ${f.take} ${m}`).toEqual(l.asked.covers.map((c) => c.frame).sort());
          for (const cover of l.asked.covers) {
            const mark = svg.querySelector(`[data-revealed="${cover.frame}"]`)!;
            // The cover's own colour, no other: nothing like the tens or ones colour.
            const rects = [...mark.querySelectorAll('rect')];
            expect(rects.length).toBeGreaterThan(0);
            for (const r of rects) expect(r.getAttribute('fill')).toBe(COVER_COLOUR);
            expect([TENS_COLOUR, ONES_COLOUR]).not.toContain(COVER_COLOUR);
            // Exactly the cover's shape, see-through as one (where pieces join it is no darker).
            const shape = (e: Element) => [...e.querySelectorAll('rect')].map((r) => r.outerHTML);
            expect(shape(mark)).toEqual(shape(lifted.querySelector(`[data-cover="${cover.frame}"]`)!));
            const opacity = num(mark, 'opacity');
            expect(opacity).toBeGreaterThan(0.2);
            expect(opacity).toBeLessThan(1);
            for (const r of rects) expect(r.getAttribute('opacity')).toBeNull();
            const frame = RECTS[cover.frame];
            for (let i = 0; i < 10; i++) {
              const [row, col] = [Math.floor(i / 5), i % 5];
              const cx = frame.x + col * CELL + CELL / 2;
              const cy = frame.y + row * CELL + CELL / 2;
              const wasCovered = cover.boxes.some((b) => index(b) === i);
              // The whole of a counter in a box it was over is on it; every other box is clear of it.
              const points = [[cx, cy], ...[-1, 1].flatMap((sx) => [-1, 1].map((sy) => [cx + sx * G.radius, cy + sy * G.radius]))];
              for (const [x, y] of points) expect(onMark(mark, x!, y!), `${f.total} − ${f.take} ${m} ${cover.frame} box ${i}`).toBe(wasCovered);
            }
            // Under the counters: drawn before every one of them.
            for (const c of cellsIn(svg)) expect(mark.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
          }
          // The counters are exactly the model's, as before.
          expect(drawnStill(svg)).toEqual(expected(l.asked, false));
        }
      }
    });

    it('14 − 6 by the missing part: the 8 revealed are marked (the rest of the first frame and the whole second), the 6 are not', () => {
      const svg = render(layoutTakeAcrossTen(14, 6, 'missing-part'), { kind: 'uncovered' });
      expect(marks(svg).map((e) => e.getAttribute('data-revealed')).sort()).toEqual(['first', 'second']);
      const first = svg.querySelector('[data-revealed="first"]')!;
      const centreOf = (row: number, col: number) => [G.first.x + col * CELL + CELL / 2, G.first.y + row * CELL + CELL / 2] as const;
      expect([...Array(10).keys()].filter((i) => onMark(first, ...centreOf(Math.floor(i / 5), i % 5)))).toEqual([6, 7, 8, 9]);
    });

    it('the mark is only in the uncovered state, and nothing animates', () => {
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(14, 6, m);
        for (const state of statesOf(l)) {
          const svg = render(l, state);
          expect(marks(svg).length > 0, `${m} ${state.kind}`).toBe(state.kind === 'uncovered');
          for (const e of marks(svg)) {
            expect(e.closest('.moving')).toBeNull();
            expect(e.querySelector('[style], [class]')).toBeNull();
          }
        }
      }
    });
  });

  it('one picture at one size in every state, with no animation outside the moving group', () => {
    for (const m of METHODS) {
      const l = layoutTakeAcrossTen(14, 6, m);
      const boxes = new Set<string>();
      for (const state of statesOf(l)) {
        const svg = render(l, state);
        boxes.add(svg.getAttribute('viewBox')!);
        expect(svg.getAttribute('class')).toBe('take-across-ten');
        for (const e of svg.querySelectorAll('[style]')) expect(e.closest('.moving'), state.kind).not.toBeNull();
      }
      expect([...boxes]).toEqual([`0 0 ${G.width} ${G.height}`]);
    }
  });

  it('empty: the frames and the place with no counter and no cover', () => {
    const svg = render(layoutTakeAcrossTen(14, 6, 'take-from-ten'), { kind: 'empty' });
    expect(cellsIn(svg)).toHaveLength(0);
    expect(covers(svg)).toEqual([]);
    expect(svg.querySelectorAll('[data-frame] [data-box]')).toHaveLength(20);
    expect(svg.querySelector('[data-place]')).not.toBeNull();
    expect(svg.outerHTML).toBe(render(layoutTakeAcrossTen(11, 9, 'missing-part'), { kind: 'empty' }).outerHTML);
  });

  it('two pictures on one page share no id (the picture uses none)', () => {
    document.body.innerHTML = '';
    const l = layoutTakeAcrossTen(14, 6, 'take-to-ten');
    document.body.append(render(l, { kind: 'moving', group: 1, ms: MOVE }), render(l, { kind: 'covered' }));
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    expect(document.body.innerHTML).not.toMatch(/url\(#/);
    document.body.innerHTML = '';
  });

  it('only the groups a layout has can move', () => {
    const l = layoutTakeAcrossTen(14, 6, 'take-from-ten');
    expect(() => render(l, { kind: 'moving', group: 1, ms: MOVE })).toThrow(RangeError);
    expect(() => render(layoutTakeAcrossTen(14, 6, 'missing-part'), { kind: 'moving', group: 0, ms: MOVE })).toThrow(RangeError);
    expect(() => render(l, { kind: 'moving', group: -1, ms: MOVE })).toThrow(RangeError);
  });

  it('measured on the way, for every fact and method: no moving counter comes within a whole box of a counter in view, and with the lift none touches', () => {
    const reach = 2 * G.radius * (1 + RIM_WIDTH / 2);
    let tightest = Infinity;
    let tightestLifted = Infinity;
    for (const f of FACTS) {
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(f.total, f.take, m);
        l.groups.forEach((_, i) => {
          const svg = render(l, { kind: 'moving', group: i, ms: MOVE });
          const still = cellsIn(svg).filter((c) => !c.closest('.moving')).map((c) => ({ x: num(c, 'cx'), y: num(c, 'cy') }));
          const pieces = [...svg.querySelectorAll('.moving .piece')].map((p) => {
            const c = p.querySelector('[data-cell]')!;
            return { x: num(c, 'cx'), y: num(c, 'cy'), ...offsetOf(p) };
          });
          for (let k = 0; k <= 200; k++) {
            // Where the group is: lifting (the first fifth), travelling, settling (the last fifth); all its counters share it.
            const t = k / 200;
            const s = t < 0.2 ? 1 : t > 0.8 ? 0 : 1 - (t - 0.2) / 0.6;
            const lift = t < 0.2 ? (t / 0.2) * G.lift : t > 0.8 ? ((1 - t) / 0.2) * G.lift : G.lift;
            for (const p of pieces) {
              for (const q of still) {
                const flat = Math.hypot(p.x + s * p.dx - q.x, p.y + s * p.dy - q.y);
                tightest = Math.min(tightest, flat);
                tightestLifted = Math.min(tightestLifted, Math.hypot(p.x + s * p.dx - q.x, p.y + s * p.dy - lift - q.y));
              }
            }
          }
        });
      }
    }
    // A whole box exactly: a counter leaving the ten rises past a taken counter a box above its landing.
    expect(tightest).toBeGreaterThanOrEqual(CELL - 1e-9);
    expect(tightest).toBeCloseTo(CELL, 6);
    // Lifted, that pass comes a lift closer (88 of 100), still clear of touching, rims included.
    expect(tightestLifted).toBeCloseTo(CELL - G.lift, 6);
    expect(tightestLifted - reach).toBeGreaterThanOrEqual(10);
  });
});
