/**
 * A thin SVG renderer for frame layouts. The ten frame and counters look the
 * same in every game, so their colours are constants of this module, not part
 * of any theme (docs/adr/0009). They are chosen to stay clear of the profile
 * colours (red and blue).
 */
import type { FrameLayout } from './layout';

/** A full ten. The same everywhere. */
export const TENS_COLOUR = '#7a3fc2';
/** Ones. The same everywhere. "How many more" counters are outlined in this colour. */
export const ONES_COLOUR = '#0f8a7e';
export const FRAME_LINE = '#2b2b30';
export const FRAME_FILL = '#ffffff';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const GAP = 40; // between frames
const PAD = 6;

export interface RenderOptions {
  /** Counters are shown or hidden together, as one group, never one at a time. */
  readonly counters: 'shown' | 'hidden';
}

function el<K extends keyof SVGElementTagNameMap>(
  doc: Document,
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export function renderFrames(doc: Document, layout: FrameLayout, options: RenderOptions): SVGSVGElement {
  const rows = layout.frames[0]?.length ?? 1;
  const frameW = 5 * CELL;
  const width = layout.frames.length * frameW + (layout.frames.length - 1) * GAP + 2 * PAD;
  const height = rows * CELL + 2 * PAD;
  const svg = el(doc, 'svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'frames' });
  svg.setAttribute('aria-hidden', 'true');
  const boxes = el(doc, 'g', { 'data-boxes': '' });
  const group = el(doc, 'g', { 'data-counters': '', visibility: options.counters === 'shown' ? 'visible' : 'hidden' });
  layout.frames.forEach((frame, f) => {
    const x0 = PAD + f * (frameW + GAP);
    boxes.appendChild(
      el(doc, 'rect', { x: x0, y: PAD, width: frameW, height: rows * CELL, fill: FRAME_FILL, stroke: FRAME_LINE, 'stroke-width': 8, rx: 6 }),
    );
    frame.forEach((row, r) => {
      row.forEach((cell, c) => {
        const x = x0 + c * CELL;
        const y = PAD + r * CELL;
        boxes.appendChild(
          el(doc, 'rect', { 'data-box': '', x, y, width: CELL, height: CELL, fill: 'none', stroke: FRAME_LINE, 'stroke-width': 4 }),
        );
        if (cell === 'empty') return;
        const cx = x + CELL / 2;
        const cy = y + CELL / 2;
        if (cell === 'more') {
          group.appendChild(
            el(doc, 'circle', { 'data-cell': 'more', cx, cy, r: CELL * 0.33, fill: 'none', stroke: ONES_COLOUR, 'stroke-width': 10 }),
          );
        } else {
          const fill = cell === 'ten' ? TENS_COLOUR : ONES_COLOUR;
          group.appendChild(el(doc, 'circle', { 'data-cell': cell, cx, cy, r: CELL * 0.38, fill }));
        }
      });
    });
  });
  svg.appendChild(boxes);
  svg.appendChild(group);
  return svg;
}
