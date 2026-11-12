// Rule book (docs/teaching/rules.md), held in this file: R38, R39, R40, R41, R43, R63, R133: frames of rows of five filled top row first, left to right, never scattered; R46, R47, R138: a full ten beside more counters is one colour; the ones apart.
import { describe, expect, it } from 'vitest';
import { layoutFrame } from './layout';

/** Compact view of a layout: one string per row, frames separated by " | ". o = one, T = ten, m = more, . = empty. */
function draw(kind: Parameters<typeof layoutFrame>[0], count: number, more = 0): string {
  const sym = { one: 'o', ten: 'T', more: 'm', empty: '.' } as const;
  return layoutFrame(kind, count, more)
    .frames.map((rows) => rows.map((row) => row.map((c) => sym[c]).join('')).join('/'))
    .join(' | ');
}

describe('frame layout', () => {
  it('a five frame is one row of five, filled from the left', () => {
    expect(draw('five-frame', 0)).toBe('.....');
    expect(draw('five-frame', 3)).toBe('ooo..');
    expect(draw('five-frame', 5)).toBe('ooooo');
  });

  it('a ten frame fills the top row of five first, then the bottom row', () => {
    expect(draw('ten-frame', 4)).toBe('oooo./.....');
    expect(draw('ten-frame', 7)).toBe('ooooo/oo...');
    expect(draw('ten-frame', 10)).toBe('ooooo/ooooo');
  });

  it('two ten frames fill the first frame first; a full ten beside more ones is a ten', () => {
    expect(draw('two-ten-frames', 14)).toBe('TTTTT/TTTTT | oooo./.....');
    expect(draw('two-ten-frames', 19)).toBe('TTTTT/TTTTT | ooooo/oooo.');
  });

  it('ten or fewer on two ten frames are ones', () => {
    expect(draw('two-ten-frames', 10)).toBe('ooooo/ooooo | ...../.....');
    expect(draw('two-ten-frames', 6)).toBe('ooooo/o.... | ...../.....');
  });

  it('marks how many more fill the frame, after the counters', () => {
    expect(draw('ten-frame', 7, 3)).toBe('ooooo/oommm');
    expect(draw('five-frame', 2, 3)).toBe('oommm');
    expect(draw('two-ten-frames', 14, 6)).toBe('TTTTT/TTTTT | oooom/mmmmm');
  });

  it('refuses more counters than the frame holds', () => {
    expect(() => layoutFrame('five-frame', 6)).toThrow();
    expect(() => layoutFrame('ten-frame', 8, 3)).toThrow();
    expect(() => layoutFrame('ten-frame', -1)).toThrow();
  });

  it('reports the counts it laid out', () => {
    expect(layoutFrame('two-ten-frames', 14, 6)).toMatchObject({ kind: 'two-ten-frames', count: 14, more: 6 });
  });
});
