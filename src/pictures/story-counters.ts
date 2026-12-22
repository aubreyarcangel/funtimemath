/**
 * A number's counters in one of Story boxes' boxes: rows of five filled top row first, as every frame is, with no
 * frame drawn round them (the box is the frame). Past ten a second group of two rows stands beside the first, so a
 * ten is seen as one full group. The drawing's size comes from the most it can hold, never from the number, so a
 * box is the same whatever is in it. `outlined`: the first so many are drawn hollow, the part already known, which
 * leaves the counters of the other part solid.
 */
import { FRAME_LINE, ONES_COLOUR, counter, el } from './render';

export const STORY_COUNTERS_GEOMETRY = { cell: 40, radius: 16, groupGap: 24 } as const;

export function renderStoryCounters(doc: Document, value: number, holds: 5 | 10 | 20, outlined = 0): SVGSVGElement {
  if (!Number.isInteger(value) || value < 0 || value > holds) throw new RangeError(`${value} counters do not fit ${holds}`);
  if (outlined < 0 || outlined > value) throw new RangeError(`cannot outline ${outlined} of ${value}`);
  const { cell, radius, groupGap } = STORY_COUNTERS_GEOMETRY;
  const groups = holds === 20 ? 2 : 1;
  const width = groups * 5 * cell + (groups - 1) * groupGap;
  const height = (holds === 5 ? 1 : 2) * cell;
  const svg = el(doc, 'svg', { viewBox: `0 0 ${width} ${height}`, class: 'story-counters', 'aria-hidden': 'true' });
  for (let i = 0; i < value; i++) {
    const cx = Math.floor(i / 10) * (5 * cell + groupGap) + (i % 5) * cell + cell / 2;
    const cy = Math.floor((i % 10) / 5) * cell + cell / 2;
    if (i < outlined) svg.appendChild(el(doc, 'circle', { 'data-cell': 'outlined', cx, cy, r: radius, fill: '#ffffff', stroke: FRAME_LINE, 'stroke-width': 3 }));
    else counter(doc, svg, 'ones', cx, cy, radius, ONES_COLOUR);
  }
  return svg;
}
