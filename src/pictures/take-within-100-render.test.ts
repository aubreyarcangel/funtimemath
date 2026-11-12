// @vitest-environment happy-dom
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
