/**
 * Two parts on the shared ten frames (src/pictures, renderFrames): both parts are laid out in order, top row
 * first, in the colours the shared layout gives them; the second part's counters carry a white centre dot,
 * so where the first part ends can be seen. The tens colour never marks a part.
 *
 * Positions are in renderFrames' own units, frames one above the other (arrangement `stacked`; one frame
 * is the same either way).
 */
const CELL = 100;
const PAD = 6;
const GAP = 40;

/** The top corner of box `i` (0 is the first frame's top row, first box), in renderFrames' units. */
export function frameBoxAt(i: number): { readonly x: number; readonly y: number; readonly size: number } {
  const f = Math.floor(i / 10);
  const r = Math.floor((i % 10) / 5);
  const c = i % 5;
  return { x: PAD + c * CELL, y: PAD + f * (2 * CELL + GAP) + r * CELL, size: CELL };
}

/**
 * Mark the second part on a picture from renderFrames (counters shown, arrangement `stacked`): a white dot at
 * the centre of every counter from `first` up to `count`.
 */
export function markSecondPart(picture: SVGSVGElement, first: number, count: number): void {
  const doc = picture.ownerDocument;
  for (let i = first; i < count; i++) {
    const { x, y, size } = frameBoxAt(i);
    const dot = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
    for (const [k, v] of Object.entries({ 'data-second': '', cx: x + size / 2, cy: y + size / 2, r: size * 0.11, fill: '#ffffff' })) dot.setAttribute(k, String(v));
    picture.append(dot);
  }
}
