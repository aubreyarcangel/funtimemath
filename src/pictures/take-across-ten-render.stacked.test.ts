// @vitest-environment happy-dom
// Subtracting across 10 stacked (owner decision 3 of issue #102; arrangement.ts): one column, one ten frame
// wide: the work's room on top, the taken counters' place under it, the ten under the place, the ones under the
// ten. The same picture as wide, for each of the three methods.
import { describe, expect, it } from 'vitest';
import { factsForSkill, type Fact, type SubtractMethod } from '../engine';
import { HEAVY_MS, nextTask } from '../test-support';
import { crowded, offCentre, placing, region, shown, sizeOf } from './arrangement-test-support';
import { bondNum, layoutBond, type PictureWork } from './bond';
import { RIM_WIDTH } from './render';
import { layoutTakeAcrossTen, type TakeAcrossTenLayout } from './take-across-ten';
import { TAKE_ACROSS_TEN_GEOMETRY as G, renderTakeAcrossTen, takeAcrossTenPlan, type TakeAcrossTenState } from './take-across-ten-render';

type Arr = 'wide' | 'stacked' | 'rows';
const ARRANGED = ['stacked', 'rows'] as const;
const METHODS: readonly SubtractMethod[] = ['take-to-ten', 'take-from-ten', 'missing-part'];
const FACTS = [
  ...new Map((factsForSkill('g1-subtract-across-10') as readonly Extract<Fact, { kind: 'subtract' }>[]).map((f) => [`${f.total}-${f.take}`, { total: f.total, take: f.take }])).values(),
];
const MOVE = 600;
/** A work drawn in the picture: a bond and two steps, the most a method writes. */
const WORK: PictureWork = {
  bond: { total: bondNum(6), parts: [bondNum(4), bondNum(2)], labels: 'none' },
  steps: [
    [14, '−', 4, '=', 10],
    [10, '−', 2, '=', 8],
  ],
};

function statesOf(l: TakeAcrossTenLayout): TakeAcrossTenState[] {
  return [
    { kind: 'before' },
    ...l.groups.flatMap((_, group): TakeAcrossTenState[] => [
      { kind: 'highlighted', group, ms: MOVE },
      { kind: 'moving', group, ms: MOVE },
      { kind: 'moving', group, ms: null },
    ]),
    { kind: 'covered' },
    { kind: 'uncovered' },
    { kind: 'empty' },
  ];
}
const draw = (l: TakeAcrossTenLayout, s: TakeAcrossTenState, a: Arr) => renderTakeAcrossTen(document, l, s, a);
const covers = (svg: SVGSVGElement) => [...svg.querySelectorAll('[data-cover], [data-revealed]')].map((c) => `${c.getAttribute('data-cover') ?? 'revealed'} ${c.querySelectorAll('rect').length}`).sort();

describe('subtracting across 10, stacked', () => {
  it('every fact, method and state: what the wide picture shows, covers on the same boxes, each moving counter from the box it leaves to the box it fills', async () => {
    expect(FACTS).toHaveLength(36);
    for (const f of FACTS) {
      await nextTask();
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(f.total, f.take, m);
        for (const s of statesOf(l)) {
          const wide = draw(l, s, 'wide');
          expect(offCentre(shown(wide)), `${f.total} − ${f.take} ${m} ${JSON.stringify(s)} wide`).toEqual([]);
          for (const a of ARRANGED) {
            const svg = draw(l, s, a);
            expect(shown(svg), `${f.total} − ${f.take} ${m} ${JSON.stringify(s)} ${a}`).toEqual(shown(wide));
            expect(covers(svg)).toEqual(covers(wide));
          }
        }
      }
    }
  }, HEAVY_MS);

  it('one column, one frame wide: the work’s room on top, then the place, the ten and the ones, each a frame gap under the last; nothing overlaps', () => {
    for (const a of ARRANGED) {
      const svg = draw(layoutTakeAcrossTen(14, 6, 'take-to-ten'), { kind: 'before' }, a);
      const [place, first, second] = [region(svg, 'place'), region(svg, 'frame:first'), region(svg, 'frame:second')];
      const { room } = takeAcrossTenPlan(a);
      for (const r of [place, first, second, room]) expect([r.x, r.width], JSON.stringify(r)).toEqual([G.place.x, G.place.width]);
      expect(place.y).toBeGreaterThan(room.y + room.height);
      expect(first.y).toBe(place.y + place.height + 40);
      expect(second.y).toBe(first.y + first.height + 40);
      expect(sizeOf(svg)).toEqual({ width: first.width + 2 * first.x, height: second.y + second.height + first.x });
      expect(crowded(svg, [{ name: 'room', ...room }])).toEqual([]);
    }
  });

  it('the work is drawn inside its room, its steps at the size they are drawn wide, and only where a state carries it', () => {
    const l = layoutTakeAcrossTen(14, 6, 'take-to-ten');
    for (const kind of ['covered', 'uncovered', 'empty'] as const) {
      const wide = draw(l, { kind, work: WORK } as TakeAcrossTenState, 'wide');
      for (const a of ARRANGED) {
        const svg = draw(l, { kind, work: WORK } as TakeAcrossTenState, a);
        const work = svg.querySelector('[data-work]')!;
        expect(work).not.toBeNull();
        // The same writing as wide, moved: every text the same, its steps at the same size.
        const texts = (s: SVGSVGElement) => [...s.querySelectorAll('[data-work] text')].map((t) => `${t.textContent} ${t.closest('[data-step]') ? t.getAttribute('font-size') : ''}`);
        expect(texts(svg)).toEqual(texts(wide));
        const { room } = takeAcrossTenPlan(a);
        // The bond's box (its own size, placed and scaled) and each step's text, its baseline and a font's height above it.
        const bond = placing(work.querySelector('[data-bond]')!)!;
        const geo = layoutBond(WORK.bond.labels);
        const boxes = [{ name: 'bond', x: bond.x, y: bond.y, width: geo.width * bond.scale, height: geo.height * bond.scale }];
        for (const t of work.querySelectorAll('[data-step] text')) {
          const [x, y, size] = ['x', 'y', 'font-size'].map((k) => Number(t.getAttribute(k)));
          boxes.push({ name: `step ${t.textContent}`, x: x! - size! * 0.3, y: y! - size! * 0.72, width: size! * 0.6, height: size! * 0.72 });
        }
        for (const b of boxes) {
          const inRoom = b.x >= room.x && b.x + b.width <= room.x + room.width && b.y >= room.y && b.y + b.height <= room.y + room.height;
          expect(inRoom, `${kind} ${a} ${b.name} ${JSON.stringify(b)}`).toBe(true);
        }
      }
      for (const a of ARRANGED) expect(draw(l, { kind } as TakeAcrossTenState, a).querySelector('[data-work]')).toBeNull();
    }
  });

  it('the work’s lines, each a full line of its font tall, sit inside its room and clear of one another', () => {
    const l = layoutTakeAcrossTen(14, 6, 'take-to-ten');
    for (const steps of [WORK.steps, WORK.steps.slice(0, 1)]) {
      for (const a of ['wide', ...ARRANGED] as const) {
        const svg = draw(l, { kind: 'uncovered', work: { ...WORK, steps } }, a);
        const { room } = takeAcrossTenPlan(a);
        // A line: from an ascender's height above its baseline to a descender's depth under it (0.8 and 0.2 of
        // its font), across its first number to its last.
        const lines = [...svg.querySelectorAll('[data-work] [data-step]')].map((step, i) => {
          const texts = [...step.querySelectorAll('text')].map((t) => ({ x: Number(t.getAttribute('x')), y: Number(t.getAttribute('y')), size: Number(t.getAttribute('font-size')) }));
          const size = Math.max(...texts.map((t) => t.size));
          const y = texts[0]!.y;
          const x0 = Math.min(...texts.map((t) => t.x)) - 0.35 * size;
          const x1 = Math.max(...texts.map((t) => t.x)) + 0.35 * size;
          return { name: `line ${i + 1}`, x: x0, y: y - 0.8 * size, width: x1 - x0, height: size };
        });
        expect(lines).toHaveLength(steps.length);
        for (const r of lines) {
          const inRoom = r.x >= room.x && r.x + r.width <= room.x + room.width && r.y >= room.y && r.y + r.height <= room.y + room.height;
          expect(inRoom, `${a} ${steps.length} steps: ${r.name} ${JSON.stringify(r)} in ${JSON.stringify(room)}`).toBe(true);
        }
        for (let i = 0; i < lines.length; i++) {
          for (let j = i + 1; j < lines.length; j++) {
            const [u, v] = [lines[i]!, lines[j]!];
            const apart = Math.max(v.x - (u.x + u.width), u.x - (v.x + v.width), v.y - (u.y + u.height), u.y - (v.y + v.height));
            expect(apart, `${a}: ${u.name} and ${v.name}`).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });

  it('one picture at one size in every state; empty, the same markup for every fact and method; no counter under a cover', () => {
    for (const a of ARRANGED) {
      const empty = draw(layoutTakeAcrossTen(14, 6, 'take-from-ten'), { kind: 'empty' }, a).outerHTML;
      expect(empty).not.toMatch(/data-cell|data-cover/);
      for (const m of METHODS) {
        const l = layoutTakeAcrossTen(13, 5, m);
        expect(new Set(statesOf(l).map((s) => draw(l, s, a).getAttribute('viewBox')))).toEqual(new Set([`0 0 ${takeAcrossTenPlan(a).width} ${takeAcrossTenPlan(a).height}`]));
        expect(draw(layoutTakeAcrossTen(11, 9, m), { kind: 'empty' }, a).outerHTML).toBe(empty);
      }
    }
  });

  it('on the way, for every fact and method: no moving counter touches a counter in view, rims included, with or without the lift', async () => {
    const reach = 2 * G.radius * (1 + RIM_WIDTH / 2);
    for (const a of ARRANGED) {
      let tightest = Infinity;
      for (const f of FACTS) {
        await nextTask();
        for (const m of METHODS) {
          const l = layoutTakeAcrossTen(f.total, f.take, m);
          l.groups.forEach((_, i) => {
            const svg = draw(l, { kind: 'moving', group: i, ms: MOVE }, a);
            const num = (e: Element, k: string) => Number(e.getAttribute(k));
            const still = [...svg.querySelectorAll('[data-cell]')].filter((c) => !c.closest('.moving')).map((c) => ({ x: num(c, 'cx'), y: num(c, 'cy') }));
            const pieces = [...svg.querySelectorAll('.moving .piece')].map((p) => {
              const c = p.querySelector('[data-cell]')!;
              const style = p.getAttribute('style')!;
              const [dx, dy] = [/--dx: (-?[\d.]+)px/, /--dy: (-?[\d.]+)px/].map((re) => Number(re.exec(style)![1]));
              return { x: num(c, 'cx'), y: num(c, 'cy'), dx: dx!, dy: dy! };
            });
            expect(pieces.length).toBeGreaterThan(0);
            for (let k = 0; k <= 200; k++) {
              const t = k / 200;
              const s = t < 0.2 ? 1 : t > 0.8 ? 0 : 1 - (t - 0.2) / 0.6;
              const lift = t < 0.2 ? (t / 0.2) * G.lift : t > 0.8 ? ((1 - t) / 0.2) * G.lift : G.lift;
              for (const p of pieces) for (const q of still) tightest = Math.min(tightest, Math.hypot(p.x + s * p.dx - q.x, p.y + s * p.dy - q.y), Math.hypot(p.x + s * p.dx - q.x, p.y + s * p.dy - lift - q.y));
            }
          });
        }
      }
      expect(tightest - reach, a).toBeGreaterThanOrEqual(10);
    }
  }, HEAVY_MS);

  it('the default is the wide picture exactly', () => {
    for (const m of METHODS) {
      const l = layoutTakeAcrossTen(14, 6, m);
      for (const s of statesOf(l)) expect(renderTakeAcrossTen(document, l, s).outerHTML).toBe(draw(l, s, 'wide').outerHTML);
    }
    expect(takeAcrossTenPlan('wide')).toMatchObject({ width: G.width, height: G.height, origins: { first: G.first, second: G.second, taken: G.place } });
  });
});
