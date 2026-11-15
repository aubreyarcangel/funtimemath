// @vitest-environment happy-dom
// Bond builder's split stacked (owner decision 3 of issue #102; arrangement.ts): the part's place above the
// frame, the part moving up out of it.
import { describe, expect, it } from 'vitest';
import { crowded, offCentre, region, shown } from './arrangement-test-support';
import { layoutSplit, renderSplit, type SplitState } from './split';

const STATES: readonly SplitState[] = [
  { kind: 'whole', tap: false },
  { kind: 'whole', tap: true },
  { kind: 'uncovered' },
  { kind: 'covered', moveMs: null },
  { kind: 'covered', moveMs: 500 },
  { kind: 'hidden' },
  { kind: 'empty' },
];
const SPLITS = [
  ...Array.from({ length: 6 }, (_, total) => Array.from({ length: total + 1 }, (_, part) => ['five-frame', total, part] as const)).flat(),
  ...Array.from({ length: 11 }, (_, total) => Array.from({ length: total + 1 }, (_, part) => ['ten-frame', total, part] as const)).flat(),
];
const draw = (kind: 'five-frame' | 'ten-frame', total: number, part: number, state: SplitState, arrangement: 'wide' | 'stacked' | 'rows') =>
  renderSplit(document, layoutSplit(kind, total, part), state, arrangement);

describe('Bond builder’s split, stacked', () => {
  it('every split of 0 to 5 and 0 to 10, in every state: what the wide picture shows, in the same boxes, fives first', () => {
    for (const [kind, total, part] of SPLITS) {
      for (const state of STATES) {
        const wide = shown(draw(kind, total, part, state, 'wide'));
        expect(offCentre(wide), `${kind} ${total} = ${part} + ? ${JSON.stringify(state)} wide`).toEqual([]);
        for (const arrangement of ['stacked', 'rows'] as const) {
          expect(shown(draw(kind, total, part, state, arrangement)), `${kind} ${total} = ${part} + ? ${JSON.stringify(state)} ${arrangement}`).toEqual(wide);
        }
      }
    }
  });

  it('the part’s place stands above the frame, as wide as it, a gap between; nothing overlaps', () => {
    for (const kind of ['five-frame', 'ten-frame'] as const) {
      const svg = draw(kind, 5, 2, { kind: 'uncovered' }, 'stacked');
      const [tray, frame] = [region(svg, 'tray:part'), region(svg, 'frame:')];
      expect([tray.x, tray.width, tray.height]).toEqual([frame.x, frame.width, frame.height]);
      expect(frame.y).toBe(tray.y + tray.height + 40);
      expect(crowded(svg)).toEqual([]);
    }
  });

  it('the part moves up out of the frame as one group: it starts where the same counters sat in the frame', () => {
    const svg = draw('ten-frame', 8, 3, { kind: 'covered', moveMs: 500 }, 'stacked');
    const moving = svg.querySelectorAll('.moving');
    expect(moving).toHaveLength(1);
    expect(svg.lastElementChild).toBe(moving[0]);
    const up = region(svg, 'frame:').y - region(svg, 'tray:part').y;
    expect(moving[0]!.getAttribute('style')).toBe(`--split-from: 0px; --split-from-y: ${up}px; animation-duration: 500ms`);
    // Each counter, put back by that much, stands in the box of the frame it left.
    const frame = region(svg, 'frame:');
    for (const c of moving[0]!.querySelectorAll('[data-cell]')) {
      const y = Number(c.getAttribute('cy')) + up;
      expect(y > frame.y && y < frame.y + frame.height).toBe(true);
    }
    expect(draw('ten-frame', 8, 3, { kind: 'covered', moveMs: null }, 'stacked').querySelector('.moving')).toBeNull();
  });

  it('under the cover nothing is drawn, and a hidden or empty picture is the same for every split', () => {
    const covered = draw('ten-frame', 7, 2, { kind: 'covered', moveMs: null }, 'stacked').outerHTML;
    expect(draw('ten-frame', 9, 2, { kind: 'covered', moveMs: null }, 'stacked').outerHTML).toBe(covered);
    expect(draw('ten-frame', 2, 2, { kind: 'covered', moveMs: null }, 'stacked').outerHTML).toBe(covered);
    for (const kind of ['hidden', 'empty'] as const) {
      const one = draw('ten-frame', 8, 3, { kind }, 'stacked');
      expect(one.querySelectorAll('[data-cell]')).toHaveLength(0);
      expect(draw('ten-frame', 5, 3, { kind }, 'stacked').outerHTML).toBe(one.outerHTML);
    }
  });
});
