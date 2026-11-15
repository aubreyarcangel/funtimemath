// @vitest-environment happy-dom
// Make-ten stacked (owner decision 3 of issue #102; arrangement.ts): within 20 the frame and the place one
// above the other, both ways; within 100 the small tens in two rows of five over them (`stacked`: the place
// under the frame; `rows`: the frame and the place side by side under the larger small tens).
import { describe, expect, it } from 'vitest';
import { factsForSkill, type Fact } from '../engine';
import { HEAVY_MS, nextTask } from '../test-support';
import { crowded, offCentre, region, shown } from './arrangement-test-support';
import { layoutMakeTen } from './make-ten';
import { MAKE_TEN_GEOMETRY, renderMakeTen, type MakeTenState } from './make-ten-render';

type Arr = 'wide' | 'stacked' | 'rows';
const MOVE = 600;
const STATES: readonly MakeTenState[] = [{ kind: 'before', more: false }, { kind: 'before', more: true }, { kind: 'highlighted', ms: MOVE }, { kind: 'moving', ms: MOVE }, { kind: 'made' }, { kind: 'empty' }];
const pairs = (skill: 'g1-add-across-10' | 'g1-add-across-10-other-way' | 'g1-add-across-next-ten') =>
  factsForSkill(skill).map((f: Fact) => (f.kind === 'add' || f.kind === 'add-across' ? [f.a, f.b] as const : null)!);
/**
 * Within 100, a fact for every ones-and-b pair and every number of small tens: two facts that share both draw
 * the same counters in the same boxes (only the count of small tens differs), so the rest add nothing.
 */
function representative(facts: readonly (readonly [number, number])[]): (readonly [number, number])[] {
  const seen = new Set<string>();
  return facts.filter(([a, b]) => {
    const keys = [`ones ${a % 10} ${b}`, `tens ${Math.floor(a / 10)}`];
    if (keys.every((k) => seen.has(k))) return false;
    for (const k of keys) seen.add(k);
    return true;
  });
}
const WAYS = [
  { name: 'the first way (8 + 6)', split: 'second', facts: pairs('g1-add-across-10') },
  { name: 'the other way (9 + 6)', split: 'first', facts: pairs('g1-add-across-10-other-way') },
  { name: 'within 100 (87 + 7)', split: 'second', facts: representative(pairs('g1-add-across-next-ten')) },
] as const;
const draw = (a: number, b: number, split: 'first' | 'second', state: MakeTenState, arrangement: Arr) => renderMakeTen(document, layoutMakeTen(a, b, split), state, arrangement);

/** Each moving counter's path: where it lands and its offset back to where it starts. */
function paths(svg: SVGSVGElement) {
  return [...svg.querySelector('.moving')!.children].map((c) => {
    const style = c.getAttribute('style')!;
    const [dx, dy] = [/--dx: (-?[\d.]+)px/, /--dy: (-?[\d.]+)px/].map((re) => Number(re.exec(style)![1]));
    const circle = c.querySelector('[data-cell]')!;
    return { x: Number(circle.getAttribute('cx')), y: Number(circle.getAttribute('cy')), dx: dx!, dy: dy! };
  });
}

describe('make-ten, stacked', () => {
  for (const way of WAYS) {
    it(`${way.name}, every fact and state: what the wide picture shows, each moving counter landing on the box it fills and starting from the box it leaves`, async () => {
      expect(way.facts.length).toBeGreaterThan(0);
      for (const [a, b] of way.facts) {
        await nextTask();
        for (const state of STATES) {
          const wide = shown(draw(a, b, way.split, state, 'wide'));
          expect(offCentre(wide), `${a} + ${b} ${state.kind} wide`).toEqual([]);
          for (const arrangement of ['stacked', 'rows'] as const) expect(shown(draw(a, b, way.split, state, arrangement)), `${a} + ${b} ${state.kind} ${arrangement}`).toEqual(wide);
        }
      }
    }, HEAVY_MS);

    it(`${way.name}: nothing overlaps, everything inside the picture, one size in every state, and the empty picture the same for every fact`, async () => {
      for (const arrangement of ['stacked', 'rows'] as const) {
        const [a, b] = way.facts[0]!;
        const sizes = new Set(STATES.map((s) => draw(a, b, way.split, s, arrangement).getAttribute('viewBox')));
        expect(sizes.size).toBe(1);
        for (const state of STATES) expect(crowded(draw(a, b, way.split, state, arrangement)), `${state.kind} ${arrangement}`).toEqual([]);
        // Within 100 with nine small tens (the most there are), after the ten is made.
        const most = way.facts.find(([x]) => x >= 80);
        if (most) expect(crowded(draw(most[0], most[1], way.split, { kind: 'made' }, arrangement))).toEqual([]);
        const empty = draw(a, b, way.split, { kind: 'empty' }, arrangement).outerHTML;
        expect(empty).not.toMatch(/data-cell|data-small-ten/);
        for (const [x, y] of way.facts) {
          await nextTask();
          expect(draw(x, y, way.split, { kind: 'empty' }, arrangement).outerHTML, `${x} + ${y}`).toBe(empty);
        }
      }
    }, HEAVY_MS);

    it(`${way.name}: moving in straight lines, no two counters of the group ever touch, rims included`, async () => {
      const r = MAKE_TEN_GEOMETRY.radius * (1 + MAKE_TEN_GEOMETRY.rim / 2);
      for (const arrangement of ['stacked', 'rows'] as const) {
        for (const [a, b] of way.facts) {
          await nextTask();
          const p = paths(draw(a, b, way.split, { kind: 'moving', ms: MOVE }, arrangement));
          for (let i = 0; i < p.length; i++) {
            for (let j = i + 1; j < p.length; j++) {
              for (let k = 0; k <= 200; k++) {
                const s = 1 - k / 200;
                const [u, v] = [p[i]!, p[j]!];
                expect(Math.hypot(u.x + s * u.dx - (v.x + s * v.dx), u.y + s * u.dy - (v.y + s * v.dy)) - 2 * r, `${a} + ${b} ${arrangement}`).toBeGreaterThanOrEqual(2);
              }
            }
          }
        }
      }
    }, HEAVY_MS);
  }

  it('within 20, as a + b is read from the top: the first way the frame above b’s place, the other way a’s place above b’s frame', () => {
    const first = draw(8, 6, 'second', { kind: 'empty' }, 'stacked');
    const other = draw(9, 6, 'first', { kind: 'empty' }, 'stacked');
    for (const [svg, top, bottom] of [[first, 'frame:', 'place'], [other, 'place', 'frame:']] as const) {
      const [t, u] = [region(svg, top), region(svg, bottom)];
      expect(u.x).toBe(t.x);
      expect(u.y).toBe(t.y + t.height + 40);
    }
  });

  it('within 100: the small tens in two rows of five over the frame, the first five on top; stacked, the place under the frame; in rows, beside it', () => {
    for (const arrangement of ['stacked', 'rows'] as const) {
      const svg = draw(87, 7, 'second', { kind: 'made' }, arrangement);
      const tens = Array.from({ length: 9 }, (_, i) => region(svg, `ten:${i}`));
      const frame = region(svg, 'frame:');
      const place = region(svg, 'place');
      for (let i = 0; i < 9; i++) {
        expect(tens[i]!.y, `ten ${i}`).toBe(tens[i < 5 ? 0 : 5]!.y);
        if (i % 5 > 0) expect(tens[i]!.x, `ten ${i}`).toBeGreaterThan(tens[i - 1]!.x + tens[i - 1]!.width);
        if (i >= 5) expect(tens[i]!.x).toBe(tens[i - 5]!.x);
      }
      expect(tens[5]!.y).toBeGreaterThan(tens[0]!.y + tens[0]!.height);
      expect(frame.y).toBeGreaterThan(tens[5]!.y + tens[5]!.height);
      if (arrangement === 'stacked') expect([place.x, place.y]).toEqual([frame.x, frame.y + frame.height + 40]);
      else expect([place.y, place.x > frame.x + frame.width]).toEqual([frame.y, true]);
    }
  });

  it('the default is the wide picture exactly', () => {
    for (const state of STATES) expect(renderMakeTen(document, layoutMakeTen(87, 7), state).outerHTML).toBe(draw(87, 7, 'second', state, 'wide').outerHTML);
  });
});
