// @vitest-environment happy-dom
/** The maths and the drawing of a bridge (docs/teaching/bridge-builder.md). */
import { describe, expect, it } from 'vitest';
import { ONES_COLOUR, TENS_COLOUR } from './render';
import { BRIDGE_BOX, bridgePlaces, bridgeWays, judgeBridge, lengthOf, longestPlank, shownWay, unitOf, type BridgeBoard } from './bridge';
import { renderBridge } from './bridge-render';

const K = (gap: number): BridgeBoard => ({ gap, most: 2 });
const G1 = (gap: number): BridgeBoard => ({ gap, most: 3 });
const BOARDS = [...[5, 6, 7, 8, 9, 10].map(K), ...[11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(G1)];

describe('the maths of a bridge', () => {
  it('adds the planks up, in any order', () => {
    expect(judgeBridge(K(8), [5, 3], null)).toBe('fits');
    expect(judgeBridge(K(8), [5, 2], null)).toBe('short');
    expect(judgeBridge(K(8), [5, 4], null)).toBe('long');
  });
  it('the same planks in another order are the same bridge', () => {
    expect(judgeBridge(K(5), [1, 4], [4, 1])).toBe('same');
    expect(judgeBridge(K(5), [3, 2], [4, 1])).toBe('fits');
    expect(judgeBridge(G1(14), [2, 5, 7], [7, 5, 2])).toBe('same');
    expect(judgeBridge(G1(14), [7, 7], [7, 5, 2])).toBe('fits');
  });
  it('every gap can be crossed in two ways or more, each listed once and true', () => {
    for (const b of BOARDS) {
      const ways = bridgeWays(b);
      expect(ways.length, `${b.gap}`).toBeGreaterThanOrEqual(2);
      expect(new Set(ways.map((w) => w.join())).size).toBe(ways.length);
      for (const w of ways) expect([lengthOf(w), w.length >= 2 && w.length <= b.most]).toEqual([b.gap, true]);
    }
    expect(bridgeWays(K(5))).toEqual([[4, 1], [3, 2]]);
  });
  it('shows the way from 5 or from 10 first, always 2 planks, then one that is different', () => {
    expect([shownWay(K(8), null), shownWay(G1(14), null), shownWay(G1(20), null)]).toEqual([[5, 3], [10, 4], [10, 10]]);
    for (const b of BOARDS) {
      expect(shownWay(b, null)).toHaveLength(2);
      for (const w of bridgeWays(b)) expect(judgeBridge(b, shownWay(b, [...w].reverse()), w)).toBe('fits');
    }
  });
});

describe('the drawing', () => {
  const draw = (board: BridgeBoard, planks: number[], more = {}) => renderBridge(document, { board, planks, laid: true, ways: [], ...more });
  it('draws each plank as long as its number, and the longest pile inside the picture', () => {
    const [a, b] = bridgePlaces(K(8), [5, 3]);
    expect(a!.width / b!.width).toBeCloseTo(5 / 3);
    expect(b!.x).toBeCloseTo(a!.x + a!.width);
    for (const board of BOARDS) {
      const last = bridgePlaces(board, Array.from({ length: board.most }, () => longestPlank(board))).at(-1)!;
      expect(last.x + last.width).toBeLessThanOrEqual(BRIDGE_BOX.width);
      // Room on the far bank for the character.
      expect(BRIDGE_BOX.bank + board.gap * unitOf(board) + 44).toBeLessThanOrEqual(BRIDGE_BOX.width);
    }
  });
  it('picks out a miss only when asked to', () => {
    const marks = (el: Element) => [...el.querySelectorAll('[data-mark]')].map((m) => m.getAttribute('data-mark'));
    expect(marks(draw(K(8), [5, 2]))).toEqual([]);
    expect(marks(draw(K(8), [5, 2], { mark: true }))).toEqual(['short']);
    expect(marks(draw(K(8), [5, 4], { mark: true }))).toEqual(['long']);
    // It lies over the planks, and a tap goes through it to them.
    expect(draw(K(8), [5, 4], { mark: true }).querySelector('[data-mark]')!.getAttribute('pointer-events')).toBe('none');
  });
  it('with numbers only, every plank is one size and there are no marks to count', () => {
    const el = draw(G1(14), [9, 1], { laid: false });
    expect(new Set([...el.querySelectorAll('[data-plank] > rect')].map((r) => r.getAttribute('width'))).size).toBe(1);
    expect(el.querySelector('[data-marks]')).toBeNull();
  });
  it('has no id, no link and no colour near the tens or ones colour', () => {
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const svg = [draw(K(8), [5, 2], { mark: true, ways: [[4, 4]] }), draw(G1(14), [9, 9], { mark: true })].map((s) => s.outerHTML).join('');
    expect(svg).not.toMatch(/\bid="|url\(/);
    for (const [c] of svg.matchAll(/#[0-9a-f]{6}/gi)) for (const t of [TENS_COLOUR, ONES_COLOUR]) expect(Math.hypot(...rgb(c).map((v, i) => v - rgb(t)[i]!)), c).toBeGreaterThanOrEqual(70);
  });
});
