// @vitest-environment happy-dom
// Within 100 on a phone held upright (owner decision 3 of issue #102; arrangement.ts): the small tens in two
// rows of five, the first five on top. `stacked`: the working frame under them and any second place under the
// working frame; `rows`: larger small tens, the second place beside the working frame.
// The tens and ones picture (the next ten), shifting a ten, and taking within 100 (25 − 6).
import { describe, expect, it } from 'vitest';
import { factsForSkill } from '../engine';
import { HEAVY_MS, nextTask } from '../test-support';
import { crowded, offCentre, region, regionsOf, shown, type Region } from './arrangement-test-support';
import { makeTenPlan } from './make-ten-render';
import { layoutShiftTen, renderShiftTen, type ShiftTenState } from './shift-ten';
import { layoutTakeWithin100, type TakeWithin100Layout } from './take-within-100';
import { renderTakeWithin100, type TakeWithin100State } from './take-within-100-render';
import { layoutTensAndOnes } from './tens-and-ones';
import { renderTensAndOnes } from './tens-and-ones-render';

type Arr = 'wide' | 'stacked' | 'rows';
const ARRANGED = ['stacked', 'rows'] as const;

/** The small tens in two rows of five: the first five on top, left to right, the rest under them in the same columns. */
function inRowsOfFive(svg: SVGSVGElement): void {
  const tens = regionsOf(svg).filter((r) => r.name.startsWith('ten:'));
  tens.forEach((t, i) => {
    if (i % 5 > 0) {
      expect(t.y, `ten ${i}`).toBe(tens[i - 1]!.y);
      expect(t.x, `ten ${i}`).toBeGreaterThan(tens[i - 1]!.x + tens[i - 1]!.width);
    }
    if (i >= 5) {
      expect(t.x, `ten ${i}`).toBe(tens[i - 5]!.x);
      expect(t.y, `ten ${i}`).toBeGreaterThan(tens[i - 5]!.y + tens[i - 5]!.height);
    }
  });
}

describe('the tens and ones picture, stacked', () => {
  const draw = (total: number, more: number, counters: 'shown' | 'hidden', arrangement: Arr) => renderTensAndOnes(document, layoutTensAndOnes(total, more), { counters, arrangement });

  it('every total from 21 to 100, with "how many more": what the wide picture shows, fives first', async () => {
    for (let total = 21; total <= 100; total++) {
      await nextTask();
      const more = total % 10 === 0 ? 0 : 10 - (total % 10);
      for (const m of [0, more]) for (const a of ARRANGED) expect(shown(draw(total, m, 'shown', a)), `${total} + ${m} ${a}`).toEqual(shown(draw(total, m, 'shown', 'wide')));
    }
  }, HEAVY_MS);

  it('ten small tens in two rows of five over the working frame; one size and one working frame for every total; nothing overlaps', () => {
    for (const a of ARRANGED) {
      const full = draw(100, 0, 'shown', a);
      inRowsOfFive(full);
      expect(region(full, 'working').y).toBeGreaterThan(region(full, 'ten:5').y + region(full, 'ten:5').height);
      expect(crowded(full)).toEqual([]);
      for (const total of [21, 47, 90, 99]) {
        const svg = draw(total, 0, 'shown', a);
        expect(svg.getAttribute('viewBox')).toBe(full.getAttribute('viewBox'));
        expect(region(svg, 'working')).toEqual(region(full, 'working'));
      }
    }
  });

  it('hidden, it is the empty working frame alone, the same markup for every total', () => {
    for (const a of ARRANGED) {
      const one = draw(21, 0, 'hidden', a).outerHTML;
      expect(one).not.toMatch(/data-small-ten|data-cell/);
      for (const [total, more] of [[29, 1], [65, 3], [87, 3], [100, 0]] as const) expect(draw(total, more, 'hidden', a).outerHTML, `${total} + ${more}`).toBe(one);
    }
  });
});

/** Points along an SVG path of M, L, C and Q commands, curves sampled finely. */
function pathPoints(d: string): [number, number][] {
  const out: [number, number][] = [];
  let at: [number, number] = [0, 0];
  for (const m of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const v = m[2]!.trim().split(/[\s,]+/).filter((x) => x !== '').map(Number);
    if (m[1] === 'M' || m[1] === 'L') {
      at = [v[0]!, v[1]!];
      out.push(at);
    } else if (m[1] === 'Q' || m[1] === 'C') {
      const pts: [number, number][] = [at];
      for (let i = 0; i < v.length; i += 2) pts.push([v[i]!, v[i + 1]!]);
      for (let k = 0; k <= 40; k++) {
        const t = k / 40;
        // de Casteljau
        let p = pts.map((q) => [...q] as [number, number]);
        while (p.length > 1) p = p.slice(1).map((q, i) => [p[i]![0] + t * (q[0] - p[i]![0]), p[i]![1] + t * (q[1] - p[i]![1])] as [number, number]);
        out.push(p[0]!);
      }
      at = pts[pts.length - 1]!;
    }
  }
  return out;
}

describe('shifting a ten, stacked', () => {
  const NUMBERS = Array.from({ length: 79 }, (_, i) => i + 21).filter((n) => n % 10 !== 0);
  const STATES: readonly ShiftTenState[] = [{ kind: 'before' }, { kind: 'highlighted', ms: 600 }, { kind: 'moving', ms: 600 }, { kind: 'shifted' }];
  const draw = (n: number, state: ShiftTenState, arrangement: Arr, counters: 'shown' | 'hidden' = 'shown') => renderShiftTen(document, layoutShiftTen(n), { counters, state, arrangement });

  it('every number, every state: what the wide picture shows; the ten starts as the last small ten and lands on its new place', async () => {
    for (const n of NUMBERS) {
      await nextTask();
      for (const state of STATES) {
        const wide = shown(draw(n, state, 'wide'));
        expect(offCentre(wide), `${n} ${state.kind} wide`).toEqual([]);
        for (const a of ARRANGED) expect(shown(draw(n, state, a)), `${n} ${state.kind} ${a}`).toEqual(wide);
      }
    }
  }, HEAVY_MS);

  it('the ten’s new place: stacked, under the working frame; in rows, beside it; nothing overlaps, in every state', () => {
    for (const n of [21, 47, 55, 61, 99]) {
      for (const a of ARRANGED) {
        for (const state of STATES) expect(crowded(draw(n, state, a)), `${n} ${state.kind} ${a}`).toEqual([]);
        const svg = draw(n, { kind: 'shifted' }, a);
        inRowsOfFive(svg);
        const [w, s] = [region(svg, 'working'), region(svg, 'shifted')];
        if (a === 'stacked') expect([s.x, s.y > w.y + w.height]).toEqual([w.x, true]);
        else expect([s.y, s.x > w.x + w.width]).toEqual([w.y, true]);
      }
    }
  });

  it('the cross-out stands on the last small ten', () => {
    for (const n of [21, 47, 55, 61, 99]) {
      for (const a of ARRANGED) {
        const svg = draw(n, { kind: 'shifted' }, a);
        const last = region(svg, `ten:${Math.floor(n / 10) - 1}`);
        const line = svg.querySelector('[data-cross]')!;
        const v = (k: string) => Number(line.getAttribute(k));
        expect([v('x1'), v('y1'), v('x2'), v('y2')]).toEqual([last.x - 4, last.y + last.height + 4, last.x + last.width + 4, last.y - 4]);
      }
    }
  });

  it('the arrow runs from the crossed-out ten to the top of the ten’s new place, its head where wide’s is, crossing no frame and no other small ten', () => {
    for (const n of NUMBERS) {
      for (const a of ARRANGED) {
        const svg = draw(n, { kind: 'shifted' }, a);
        const [curve, head] = [svg.querySelector('[data-shift-path]')!, svg.querySelector('[data-shift-path] + path')!];
        const moved = region(svg, 'shifted');
        // The head's tip: 8 above the top of the new place, as wide's, over it (stacked: at the middle of its top).
        const tip = pathPoints(head.getAttribute('d')!).reduce((p, q) => (q[1] > p[1] ? q : p));
        expect(tip[1], `${n} ${a}`).toBe(moved.y - 8);
        expect(tip[0] > moved.x && tip[0] < moved.x + moved.width, `${n} ${a}`).toBe(true);
        if (a === 'stacked') expect(tip[0]).toBe(moved.x + moved.width / 2);
        // Clear of every board but the crossed-out ten's: half the line (3.5) and the board's own half line (4).
        const last = `ten:${Math.floor(n / 10) - 1}`;
        const boards = regionsOf(svg).filter((r) => r.name !== last);
        for (const [x, y] of [...pathPoints(curve.getAttribute('d')!), ...pathPoints(head.getAttribute('d')!)]) {
          for (const b of boards) {
            const pad = b.name.startsWith('ten:') ? 2 : 7.5;
            const hit = x > b.x - pad && x < b.x + b.width + pad && y > b.y - pad && y < b.y + b.height + pad;
            expect(hit, `${n} ${a}: the arrow at ${x.toFixed(1)}, ${y.toFixed(1)} on ${b.name}`).toBe(false);
          }
        }
      }
    }
  });

  it('hidden, in any state, it is the empty working frame alone: the same markup for every number', () => {
    for (const a of ARRANGED) {
      const one = draw(43, { kind: 'before' }, a, 'hidden');
      for (const n of [21, 27, 49, 99]) for (const k of ['before', 'shifted'] as const) expect(draw(n, { kind: k }, a, 'hidden').outerHTML).toBe(one.outerHTML);
      expect(one.outerHTML).not.toMatch(/data-small-ten|data-cell|data-cross|data-shifted/);
    }
  });
});

describe('taking within 100 (25 − 6), stacked', () => {
  const FACTS = factsForSkill('g1-subtract-within-100').flatMap((f) => (f.kind === 'subtract-across' ? [layoutTakeWithin100(f.a, f.b)] : []));
  /**
   * A fact for every ones-and-b pair and every number of small tens: two facts that share both draw the same
   * counters in the same boxes (only the count of small tens differs). All 288 in three arrangements run past
   * a minute.
   */
  const REPRESENTATIVE = FACTS.filter(
    (
      (seen) => (l: TakeWithin100Layout) => {
        const keys = [`ones ${l.a % 10} ${l.b}`, `tens ${Math.floor(l.a / 10)}`];
        if (keys.every((k) => seen.has(k))) return false;
        for (const k of keys) seen.add(k);
        return true;
      }
    )(new Set<string>()),
  );
  const statesOf = (l: TakeWithin100Layout): TakeWithin100State[] => [
    { kind: 'before' },
    ...l.groups.flatMap((_, group): TakeWithin100State[] => [
      { kind: 'highlighted', group, ms: 600 },
      { kind: 'moving', group, ms: 600 },
      { kind: 'moving', group, ms: null },
    ]),
    { kind: 'covered' },
    { kind: 'uncovered' },
    { kind: 'empty' },
  ];
  /** Where each small ten stands in an arrangement, even after it has come down: a moving ten starts from one of these. */
  const slots = (a: Arr): Region[] => {
    const { tens } = makeTenPlan('second', true, a);
    return Array.from({ length: 10 }, (_, i) => ({ name: `slot:${i}`, x: tens.x + tens.block.at(i).x, y: tens.y + tens.block.at(i).y, width: 500 * tens.block.scale, height: 200 * tens.block.scale, cell: 100 * tens.block.scale }));
  };
  const draw = (l: TakeWithin100Layout, s: TakeWithin100State, a: Arr) => renderTakeWithin100(document, l, s, a);

  it('every fact and state: what the wide picture shows; each moving counter, and the ten coming down, from where it stood to where it lands', async () => {
    expect(REPRESENTATIVE.length).toBeGreaterThan(30);
    for (const l of REPRESENTATIVE) {
      await nextTask();
      for (const s of statesOf(l)) {
        const wide = shown(draw(l, s, 'wide'), slots('wide'));
        expect(offCentre(wide), `${l.a} − ${l.b} ${JSON.stringify(s)} wide`).toEqual([]);
        for (const a of ARRANGED) expect(shown(draw(l, s, a), slots(a)), `${l.a} − ${l.b} ${JSON.stringify(s)} ${a}`).toEqual(wide);
      }
    }
  }, HEAVY_MS);

  it('the ten coming down starts as the small ten, where and as small as it stood', () => {
    const l = layoutTakeWithin100(25, 6);
    const g = l.groups.findIndex((x) => x.kind === 'ten');
    for (const a of ARRANGED) {
      const piece = draw(l, { kind: 'moving', group: g, ms: 600 }, a).querySelector('[data-ten]')!;
      const style = piece.getAttribute('style')!;
      const v = (k: string) => Number(new RegExp(`${k}:\\s*(-?[\\d.]+)`).exec(style)![1]);
      const slot = slots(a)[1]!;
      const p = makeTenPlan('second', true, a);
      expect([p.frame.x + v('--dx'), p.frame.y + v('--dy'), v('--s')]).toEqual([slot.x, slot.y, p.tens.block.scale]);
    }
  });

  it('nothing overlaps in any state; one size in every state; the working frame and the place where 87 + 7’s stand', () => {
    for (const l of [layoutTakeWithin100(25, 6), FACTS[FACTS.length - 1]!]) {
      for (const a of ARRANGED) {
        const sizes = new Set<string>();
        for (const s of statesOf(l)) {
          const svg = draw(l, s, a);
          sizes.add(svg.getAttribute('viewBox')!);
          expect(crowded(svg), `${l.a} − ${l.b} ${s.kind} ${a}`).toEqual([]);
        }
        expect(sizes.size).toBe(1);
        const svg = draw(l, { kind: 'before' }, a);
        const p = makeTenPlan('second', true, a);
        expect([region(svg, 'frame:').x, region(svg, 'frame:').y, region(svg, 'place').x, region(svg, 'place').y]).toEqual([p.frame.x, p.frame.y, p.place.x, p.place.y]);
      }
    }
  });

  it('under the cover nothing is drawn; the empty picture is the same for every fact', () => {
    for (const a of ARRANGED) {
      const empty = draw(FACTS[0]!, { kind: 'empty' }, a).outerHTML;
      for (const l of FACTS) expect(draw(l, { kind: 'empty' }, a).outerHTML).toBe(empty);
      const covered = draw(layoutTakeWithin100(25, 6), { kind: 'covered' }, a);
      expect(covered.querySelectorAll('[data-group="working"] [data-cell]')).toHaveLength(0);
    }
  });
});
