// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { CUT_BIGGER, CUT_SMALLER, ONES_COLOUR, TENS_COLOUR, CUT_BOX, cutAt, cutLine, cutParts, farFrom, guideCuts, guideDots, judgeCuts, onWhole, renderCuts, settleCut, standardCuts, tidyCuts, type Cut, type CutBoard } from './index';

const BOARDS: CutBoard[] = (['bar', 'square', 'circle'] as const).flatMap((whole) => ([2, 3, 4] as const).flatMap((parts) => ([1, 2, 3] as const).map((size) => ({ whole, parts, size }))));
const board = (whole: CutBoard['whole'], parts: CutBoard['parts']): CutBoard => ({ whole, parts, size: 3 });
const x = (...at: number[]): Cut[] => at.map((v) => ({ on: 'x', at: v }));
const y = (...at: number[]): Cut[] => at.map((v) => ({ on: 'y', at: v }));
const turn = (...at: number[]): Cut[] => at.map((v) => ({ on: 'turn', at: v }));
const shares = (b: CutBoard, cuts: Cut[]) => cutParts(b, cuts).map((p) => Number(p.share.toFixed(4)));

describe('the parts cuts make', () => {
  it('always share out the whole shape', () => {
    for (const b of BOARDS) for (const cuts of [[], standardCuts(b), b.whole === 'circle' ? turn(10, 95, 200) : [...x(0.2, 0.7), ...y(0.4)]]) {
      expect(cutParts(b, cuts).reduce((s, p) => s + p.share, 0), JSON.stringify(b)).toBeCloseTo(1);
    }
  });
  it('one cut makes 2 parts of a bar; a cut across and one down make 4 of a square', () => {
    expect(shares(board('bar', 2), x(0.25))).toEqual([0.25, 0.75]);
    expect(shares(board('square', 4), [...x(0.5), ...y(0.5)])).toEqual([0.25, 0.25, 0.25, 0.25]);
  });
  it('a circle is cut right through for halves and fourths, and from its middle for thirds', () => {
    expect(shares(board('circle', 2), turn(90))).toEqual([0.5, 0.5]);
    expect(shares(board('circle', 3), turn(90))).toEqual([1]);
    expect(shares(board('circle', 3), turn(0, 120, 240))).toHaveLength(3);
  });
  it('two cuts in one place are one', () => expect(cutParts(board('bar', 3), x(0.5, 0.5))).toHaveLength(2));
});

describe('judging the cuts', () => {
  it('the game’s own cuts are equal for every shape, count and size', () => {
    for (const b of BOARDS) {
      expect(judgeCuts(b, standardCuts(b)), JSON.stringify(b)).toBe('equal');
      if (b.whole === 'square') expect(judgeCuts(b, standardCuts(b, true))).toBe('equal');
    }
  });
  it('close is equal, not close is not, and another number of parts is told apart', () => {
    expect(judgeCuts(board('bar', 2), x(0.45))).toBe('equal');
    expect(judgeCuts(board('bar', 2), x(0.4))).toBe('unequal');
    expect(judgeCuts(board('bar', 2), x(0.33, 0.66))).toBe('other-count');
    expect(judgeCuts(board('bar', 2), [])).toBe('other-count');
    expect(judgeCuts(board('circle', 3), turn(5, 121, 236))).toBe('equal');
    expect(judgeCuts(board('circle', 3), turn(0, 90, 180))).toBe('unequal');
    expect(judgeCuts(board('circle', 4), turn(20, 80))).toBe('unequal');
  });
  it('a square’s fourths may be a grid or four strips, either way', () => {
    for (const cuts of [[...x(0.5), ...y(0.5)], x(0.25, 0.5, 0.75), y(0.25, 0.5, 0.75)]) expect(judgeCuts(board('square', 4), cuts)).toBe('equal');
  });
  it('tidied cuts are exactly equal and keep the child’s way', () => {
    expect(tidyCuts(board('square', 3), y(0.7, 0.32))).toEqual(y(1 / 3, 2 / 3));
    expect(tidyCuts(board('circle', 2), turn(95))).toEqual(turn(95));
    for (const [b, cuts] of [[board('circle', 4), turn(12, 98)], [board('circle', 3), turn(250, 8, 130)]] as const) {
      const parts = cutParts(b, tidyCuts(b, cuts));
      for (const p of parts) expect(p.share).toBeCloseTo(1 / b.parts);
    }
  });
});

describe('a line put on top of another', () => {
  it('goes when let go, as the two look like one; a line further off stays', () => {
    const b = board('bar', 2);
    expect(settleCut(b, x(0.5, 0.51), 1)).toEqual(x(0.5));
    expect(settleCut(b, x(0.51, 0.5), 0)).toEqual(x(0.5));
    const apart = x(0.5, 0.56);
    expect(settleCut(b, apart, 1)).toBe(apart);
    const crossed = [...x(0.5), ...y(0.5)];
    expect(settleCut(board('square', 4), crossed, 1)).toBe(crossed);
  });
  it('on a circle, also past the top and, cut right through, at the other end', () => {
    expect(settleCut(board('circle', 3), turn(359, 2), 1)).toEqual(turn(359));
    expect(settleCut(board('circle', 4), turn(10, 192), 1)).toEqual(turn(10));
    expect(settleCut(board('circle', 3), turn(10, 192), 1)).toHaveLength(2);
  });
});

describe('where the points are', () => {
  it('a line is near its own points, round past the top of a circle too', () => {
    expect(farFrom(board('circle', 3), turn(358)[0]!, CUT_BOX.width / 2 + 2, 40)).toBeLessThan(8);
    expect(farFrom(board('circle', 3), turn(180)[0]!, CUT_BOX.width / 2, 40)).toBeGreaterThan(100);
  });
  it('a press in the very middle of a circle is no cut, and no cut lies on the edge of a bar', () => {
    expect(onWhole(board('circle', 3), CUT_BOX.width / 2 + 5, CUT_BOX.height / 2)).toBe(false);
    expect([cutAt(board('bar', 2), 'x', 0, 100).at, cutAt(board('bar', 2), 'x', 360, 100).at]).toEqual([0.04, 0.96]);
  });
  it('a line and its handle stay inside the drawing at every size', () => {
    for (const b of BOARDS) for (const c of b.whole === 'circle' ? turn(0, 90, 180, 270) : [...x(0.5), ...y(0.5)]) {
      const [hx, hy] = cutLine(b, c)[0];
      // The handle is a square of 18 on its corner, with its outline.
      const reach = 9 * Math.SQRT2 + 2;
      expect(Math.min(hx, hy, CUT_BOX.width - hx, CUT_BOX.height - hy), JSON.stringify([b, c])).toBeGreaterThanOrEqual(reach - 1.3);
    }
  });
});

describe('the guides', () => {
  it('run the way of the child’s cuts, or of the next one when there are none', () => {
    const b = board('square', 3);
    expect(guideCuts(b, [])).toEqual(x(1 / 3, 2 / 3));
    expect(guideCuts(b, [], true)).toEqual(y(1 / 3, 2 / 3));
    expect(guideCuts(b, y(0.4))).toEqual(y(1 / 3, 2 / 3));
    expect(guideCuts(b, x(0.4), true)).toEqual(x(1 / 3, 2 / 3));
  });
});

describe('the drawing', () => {
  it('draws every part, its cuts only while cutting, and the guide dots on the shape', () => {
    for (const b of BOARDS) {
      const cuts = standardCuts(b);
      const during = renderCuts(document, { board: b, cuts, cutting: true, guides: true });
      expect(during.querySelectorAll('[data-part]')).toHaveLength(b.parts);
      expect(during.querySelectorAll('[data-cut]')).toHaveLength(cuts.length);
      for (const [px, py] of guideDots(b, [])) expect(onWhole(b, px, py)).toBe(true);
      expect(renderCuts(document, { board: b, cuts, cutting: false }).querySelectorAll('[data-cut], [data-guide]')).toHaveLength(0);
    }
  });
  it('picks out every biggest and every smallest part, or numbers the parts', () => {
    const b = board('bar', 4);
    const svg = renderCuts(document, { board: b, cuts: x(0.1, 0.45, 0.8), cutting: true, mark: 'sizes' });
    const fills = [...svg.querySelectorAll('[data-part] > path:first-child')].map((p) => p.getAttribute('fill'));
    expect(fills[0]).toBe(CUT_SMALLER);
    expect(fills.slice(1, 3)).toEqual([CUT_BIGGER, CUT_BIGGER]);
    const counted = renderCuts(document, { board: b, cuts: x(0.5), cutting: true, mark: 'count' });
    expect([...counted.querySelectorAll('text')].map((t) => t.textContent)).toEqual(['1', '2']);
  });
  it('has no id, no link and no colour near the tens or ones colour', () => {
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const apart = (a: string, c: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(c)[i]!));
    for (const b of BOARDS) {
      const svg = renderCuts(document, { board: b, cuts: b.whole === 'circle' ? turn(0, 50, 100) : x(0.2, 0.7), cutting: true, guides: true, mark: b.size === 1 ? 'sizes' : null }).outerHTML;
      expect(svg).not.toMatch(/\bid="|url\(/);
      for (const [c] of svg.matchAll(/#[0-9a-f]{6}/gi)) for (const t of [TENS_COLOUR, ONES_COLOUR]) expect(apart(c, t), `${c} / ${t}`).toBeGreaterThanOrEqual(70);
    }
  });
});
