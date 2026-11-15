// @vitest-environment happy-dom
// Five and five stacked (owner decision 3 of issue #102; arrangement.ts): a’s frame above b’s.
import { describe, expect, it } from 'vitest';
import { factsForSkill } from '../engine';
import { crowded, region, shown } from './arrangement-test-support';
import { layoutFiveAndFive, renderFiveAndFive, type FiveAndFiveState } from './five-and-five';
import { layoutMakeTen } from './make-ten';
import { renderMakeTen } from './make-ten-render';

const STATES: readonly FiveAndFiveState[] = [{ kind: 'before', bottom: false }, { kind: 'before', bottom: true }, { kind: 'made' }, { kind: 'empty' }];
const FACTS = factsForSkill('g1-add-across-10-five-and-five').flatMap((f) => (f.kind === 'add' ? [[f.a, f.b] as const] : []));
const draw = (a: number, b: number, state: FiveAndFiveState, arrangement: 'wide' | 'stacked' | 'rows') => renderFiveAndFive(document, layoutFiveAndFive(a, b), state, arrangement);

describe('five and five, stacked', () => {
  it('every fact and state: what the wide picture shows, in the same boxes of the same frames, fives first', () => {
    expect(FACTS.length).toBeGreaterThan(0);
    for (const [a, b] of FACTS) {
      for (const state of STATES) {
        for (const arrangement of ['stacked', 'rows'] as const) expect(shown(draw(a, b, state, arrangement)), `${a} + ${b} ${state.kind}`).toEqual(shown(draw(a, b, state, 'wide')));
      }
    }
  });

  it('a’s frame above b’s, as wide, a gap between; nothing overlaps; the make-ten picture’s size stacked, in every state', () => {
    const svg = draw(9, 6, { kind: 'made' }, 'stacked');
    const [a, b] = [region(svg, 'frame:a'), region(svg, 'frame:b')];
    expect([b.x, b.width]).toEqual([a.x, a.width]);
    expect(b.y).toBe(a.y + a.height + 40);
    expect(crowded(svg)).toEqual([]);
    const box = renderMakeTen(document, layoutMakeTen(8, 6), { kind: 'made' }, 'stacked').getAttribute('viewBox');
    for (const state of STATES) expect(draw(9, 6, state, 'stacked').getAttribute('viewBox')).toBe(box);
  });

  it('empty: no counter, the same markup for every fact', () => {
    const empty = draw(9, 6, { kind: 'empty' }, 'stacked').outerHTML;
    expect(empty).not.toMatch(/data-cell/);
    for (const [a, b] of FACTS) expect(draw(a, b, { kind: 'empty' }, 'stacked').outerHTML).toBe(empty);
  });
});
