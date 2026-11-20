// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { factsForSkill } from '../engine';
import { MAKE_TEN_GEOMETRY } from './make-ten-render';
import { ONES_COLOUR, TENS_COLOUR } from './render';
import { layoutTakeWithin100, type TakeWithin100Layout } from './take-within-100';
import { TAKE_WITHIN_100_GEOMETRY, renderTakeWithin100, type TakeWithin100State } from './take-within-100-render';
import { tenFrameRows } from './tens-and-ones';
import { renderMakeTen } from './make-ten-render';
import { layoutMakeTen } from './make-ten';

const draw = (l: TakeWithin100Layout, s: TakeWithin100State) => renderTakeWithin100(document, l, s);
const counters = (svg: SVGSVGElement, sel = '') => svg.querySelectorAll(`${sel} circle[data-cell]`.trim());
const smallTens = (svg: SVGSVGElement) => svg.querySelectorAll('[data-small-ten]').length;
const fill = (svg: SVGSVGElement, sel: string) => [...svg.querySelectorAll(`${sel} circle[data-cell]`)].map((c) => c.getAttribute('fill'));
const FACTS = factsForSkill('g1-subtract-within-100').map((f) => (f.kind === 'subtract-across' ? f : null)!);
const STATES: readonly TakeWithin100State[] = [
  { kind: 'before' },
  { kind: 'moving', group: 0, ms: 600 },
  { kind: 'moving', group: 1, ms: 600 },
  { kind: 'moving', group: 2, ms: 600 },
  { kind: 'moving', group: 2, ms: null },
  { kind: 'covered' },
  { kind: 'uncovered' },
  { kind: 'empty' },
];

describe('the picture of 25 − 6', () => {
  const l = layoutTakeWithin100(25, 6);
  it('is the size of 87 + 7\'s picture in every state, so its working frame is the same size and nothing moves between them', () => {
    const within100 = renderMakeTen(document, layoutMakeTen(87, 7), { kind: 'empty' }).getAttribute('viewBox');
    for (const s of STATES) expect(draw(l, s).getAttribute('viewBox'), s.kind).toBe(within100);
    expect(TAKE_WITHIN_100_GEOMETRY.working).toEqual({ x: MAKE_TEN_GEOMETRY.frameX, y: MAKE_TEN_GEOMETRY.top + MAKE_TEN_GEOMETRY.strip, width: 500, height: 200 });
    expect(TAKE_WITHIN_100_GEOMETRY.place.x).toBe(MAKE_TEN_GEOMETRY.placeX);
  });
  it('before: two small tens and 5 ones on the working frame, the place empty', () => {
    const svg = draw(l, { kind: 'before' });
    expect(smallTens(svg)).toBe(2);
    expect(counters(svg, '[data-group="working"]')).toHaveLength(5);
    expect(counters(svg, '[data-group="taken"]')).toHaveLength(0);
    expect(fill(svg, '[data-group="working"]').every((c) => c === ONES_COLOUR)).toBe(true);
    expect(svg.querySelector('[data-cover]')).toBeNull();
  });
  it('the ones move as one group, each counter with its offset, on the group\'s one timing', () => {
    const svg = draw(l, { kind: 'moving', group: 0, ms: 600 });
    const g = svg.querySelector('.moving')!;
    expect(g.getAttribute('style')).toContain('--move-ms: 600ms');
    expect(g.querySelectorAll('circle[data-cell]')).toHaveLength(5);
    expect(counters(svg, '[data-group="working"]')).toHaveLength(0);
  });
  it('the ten comes down as one: a whole ten frame of ones, starting the size and place of the last small ten', () => {
    const svg = draw(l, { kind: 'moving', group: 1, ms: 600 });
    expect(smallTens(svg)).toBe(1);
    const g = svg.querySelector('.moving > g')!;
    expect(g.getAttribute('style')).toMatch(/--s: 0\.18/);
    expect(g.querySelectorAll('circle[data-cell]')).toHaveLength(10);
    expect(fill(svg, '.moving').every((c) => c === ONES_COLOUR)).toBe(true);
    expect(svg.querySelector('[data-cover]')).toBeNull();
  });
  it('the last move: the cover on the working frame and the 1 coming out from under it, drawn in front of it', () => {
    const svg = draw(l, { kind: 'moving', group: 2, ms: 600 });
    const cover = svg.querySelector('[data-cover]')!;
    const moving = svg.querySelector('.moving')!;
    expect(cover.compareDocumentPosition(moving) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(moving.querySelectorAll('circle[data-cell]')).toHaveLength(1);
    expect(counters(svg, '[data-group="working"]')).toHaveLength(0);
  });
  it('asked: one small ten, the working frame covered, the 6 taken in the place as 5 and 1', () => {
    const svg = draw(l, { kind: 'covered' });
    expect(smallTens(svg)).toBe(1);
    expect(svg.querySelector('[data-cover]')).not.toBeNull();
    expect(counters(svg, '[data-group="working"]')).toHaveLength(0);
    expect(counters(svg, '[data-group="taken"]')).toHaveLength(6);
    expect(svg.querySelector('.moving')).toBeNull();
  });
  it('uncovered: the 9 in view, where the cover was marked under them; small tens in the tens colour', () => {
    const svg = draw(l, { kind: 'uncovered' });
    expect(counters(svg, '[data-group="working"]')).toHaveLength(9);
    expect(svg.querySelector('[data-revealed]')).not.toBeNull();
    expect(svg.querySelector('[data-cover]')).toBeNull();
    expect(fill(svg, '[data-small-ten]').every((c) => c === TENS_COLOUR)).toBe(true);
  });
  it('reduced motion: a move drawn with no time is its landed scene, nothing moving', () => {
    const svg = draw(l, { kind: 'moving', group: 2, ms: null });
    expect(svg.querySelector('.moving')).toBeNull();
    expect(svg.outerHTML).toBe(draw(l, { kind: 'covered' }).outerHTML);
  });
});

describe('where the ten that comes down starts and lands', () => {
  /** A piece's custom properties and transform origin, from its style. */
  const styleOf = (el: Element) => {
    const s = el.getAttribute('style') ?? '';
    const num = (name: string) => Number(new RegExp(`${name}:\\s*(-?[\\d.]+)`).exec(s)?.[1]);
    const origin = /transform-origin:\s*(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(s);
    return { dx: num('--dx'), dy: num('--dy'), s: num('--s'), origin: origin ? [Number(origin[1]), Number(origin[2])] : null };
  };
  /** Where a small ten is drawn: its translate, from the picture before anything moves. */
  const smallTenAt = (svg: SVGSVGElement, i: number) => {
    const t = svg.querySelectorAll('[data-small-ten]')[i]!.getAttribute('transform')!;
    const m = /translate\((-?[\d.]+) (-?[\d.]+)\) scale\((-?[\d.]+)\)/.exec(t)!;
    return { x: Number(m[1]), y: Number(m[2]), scale: Number(m[3]) };
  };

  it('84 − 9: it starts exactly where the last small ten (the eighth) stood, at its size, and lands on the working frame', () => {
    const l = layoutTakeWithin100(84, 9);
    const before = draw(l, { kind: 'before' });
    const piece = draw(l, { kind: 'moving', group: 1, ms: 600 }).querySelector('.moving > [data-ten]')!;
    const st = styleOf(piece);
    const { x, y } = TAKE_WITHIN_100_GEOMETRY.working;
    // Scaled about the working frame's top-left corner, then moved by (dx, dy): that corner lands on the small ten's.
    expect(st.origin).toEqual([x, y]);
    const last = smallTenAt(before, 7);
    expect([x + st.dx, y + st.dy, st.s]).toEqual([last.x, last.y, last.scale]);
    // Not the first small ten's place: the row has eight, and the eighth comes down.
    expect(x + st.dx).not.toBe(smallTenAt(before, 0).x);
    // Where it lands (no offset, no scale): the working frame's board, at full size.
    const board = piece.querySelector('rect:not([data-highlight])')!;
    expect([Number(board.getAttribute('x')), Number(board.getAttribute('y')), Number(board.getAttribute('width')), Number(board.getAttribute('height'))]).toEqual([x, y, 500, 200]);
  });

  it('for every number of tens (2 to 9), the piece starts on that start\'s last small ten', () => {
    for (let tens = 2; tens <= 9; tens++) {
      const [a, b] = [tens * 10 + 3, 7];
      const l = layoutTakeWithin100(a, b);
      const st = styleOf(draw(l, { kind: 'moving', group: 1, ms: 600 }).querySelector('.moving > [data-ten]')!);
      const last = smallTenAt(draw(l, { kind: 'before' }), l.tens - 1);
      expect([G0.working.x + st.dx, G0.working.y + st.dy], `${a} − ${b}`).toEqual([last.x, last.y]);
    }
  });

  it('the stylesheet\'s move scales only a piece that sets --s: its default is 1, so every other move (adding\'s, the counters\') is unchanged', () => {
    const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../app/styles.css'), 'utf8');
    const kf = /@keyframes make-ten-move\s*\{([\s\S]*?)\n\}/.exec(css)![1]!;
    const scales = [...kf.matchAll(/scale\(([^()]*(?:\([^()]*\))?[^()]*)\)/g)].map((m) => m[1]!.replace(/\s+/g, ''));
    expect(scales.length).toBeGreaterThan(0);
    for (const s of scales) expect(s).toBe('var(--s,1)');
    // The slide pieces set no --s.
    const l = layoutTakeWithin100(25, 6);
    for (const g of [0, 2]) {
      for (const p of draw(l, { kind: 'moving', group: g, ms: 600 }).querySelectorAll('.moving > g')) expect(p.getAttribute('style')).not.toContain('--s');
    }
  });
});

const G0 = TAKE_WITHIN_100_GEOMETRY;

describe('a hidden picture holds no answer', () => {
  it('empty (the blank stage and the written stages\' kept place) is the same markup for every fact: no counter, no small ten, no cover', () => {
    const one = draw(layoutTakeWithin100(25, 6), { kind: 'empty' }).outerHTML;
    for (const { a, b } of FACTS) expect(draw(layoutTakeWithin100(a, b), { kind: 'empty' }).outerHTML, `${a} − ${b}`).toBe(one);
    const svg = draw(layoutTakeWithin100(25, 6), { kind: 'empty' });
    expect(counters(svg)).toHaveLength(0);
    expect(smallTens(svg)).toBe(0);
  });
  it('under the cover nothing is drawn: change what is under it and every covered state is the same', () => {
    for (const { a, b } of FACTS) {
      const l = layoutTakeWithin100(a, b);
      const other = { ...l, asked: { ...l.asked, working: tenFrameRows(l.asked.working.flat().filter((c) => c !== 'empty').length === 1 ? 2 : 1) } };
      const g2 = l.groups[2];
      const otherGroups = [l.groups[0], l.groups[1], { ...g2, after: other.asked }] as const;
      const changed: TakeWithin100Layout = { ...other, groups: otherGroups };
      for (const s of [{ kind: 'covered' }, { kind: 'moving', group: 2, ms: 600 }, { kind: 'moving', group: 2, ms: null }] as const) {
        expect(draw(changed, s).outerHTML, `${a} − ${b} ${s.kind}`).toBe(draw(l, s).outerHTML);
      }
    }
  }, 60_000);
});
