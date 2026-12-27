/**
 * Three numbers, two of which make ten (grade 2; docs/teaching/make-ten-mover.md, "Three numbers"): 6 + 5 + 4 on three
 * ten frames, in the order written. Once the child has said which two make ten, the smaller of them is highlighted and
 * moves, as one group, onto the other's frame: that frame is a full ten (the tens colour) and the third number is
 * the ones. A pure layout and a thin renderer; one size in every state.
 */
import type { Arrangement } from './arrangement';
import { STACK_GAP } from './arrangement';
import { ONES_COLOUR, TENS_COLOUR, board, counter, highlightTile, well } from './render';

export interface TenPairLayout {
  readonly numbers: readonly [number, number, number];
  /** Places, from 0: the frame that fills, the one whose counters move onto it, and the one that stays as it is. */
  readonly filled: number;
  readonly moved: number;
  readonly third: number;
}

export function layoutTenPair(numbers: readonly [number, number, number]): TenPairLayout {
  if (numbers.some((x) => !Number.isInteger(x) || x < 1 || x > 9)) throw new RangeError(`cannot lay out ${numbers.join(', ')} on three ten frames`);
  const pairs = ([[0, 1], [0, 2], [1, 2]] as const).filter(([i, j]) => numbers[i] + numbers[j] === 10);
  if (pairs.length !== 1) throw new RangeError(`${numbers.join(', ')} does not have exactly one pair that makes ten`);
  const [i, j] = pairs[0]!;
  const [filled, moved] = numbers[i] >= numbers[j] ? [i, j] : [j, i];
  return { numbers, filled, moved, third: 3 - i - j };
}

export type TenPairState =
  /** The three frames with nothing on them (a written question's model place). */
  | { readonly kind: 'empty' }
  | { readonly kind: 'asked' }
  /** The group about to move on gold tiles, still, for `ms`. */
  | { readonly kind: 'highlighted'; readonly ms: number }
  | { readonly kind: 'moving'; readonly ms: number }
  /** The pair on one frame, a full ten; the third number beside it. */
  | { readonly kind: 'made' };

const CELL = 100;
const FRAME_W = 5 * CELL;
const FRAME_H = 2 * CELL;
const GAP = 60;
const PAD = 6;
const LIFT = 14;
const SVG_NS = 'http://www.w3.org/2000/svg';

function el<K extends keyof SVGElementTagNameMap>(doc: Document, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** `wide`: the frames in a row. Stacked (a phone held upright): one above the other. */
export function renderTenPair(doc: Document, layout: TenPairLayout, state: TenPairState, arrangement: Arrangement = 'wide'): SVGSVGElement {
  const wide = arrangement === 'wide';
  const width = wide ? 3 * FRAME_W + 2 * GAP + 2 * PAD : FRAME_W + 2 * PAD;
  const height = wide ? FRAME_H + 2 * PAD : 3 * FRAME_H + 2 * STACK_GAP + 2 * PAD;
  const origin = (place: number) => ({ x: PAD + (wide ? place * (FRAME_W + GAP) : 0), y: PAD + (wide ? 0 : place * (FRAME_H + STACK_GAP)) });
  const at = (place: number, i: number) => {
    const { x, y } = origin(place);
    return { x: x + (i % 5) * CELL + CELL / 2, y: y + Math.floor(i / 5) * CELL + CELL / 2 };
  };
  const svg = el(doc, 'svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'ten-pair' });
  svg.setAttribute('aria-hidden', 'true');
  for (let place = 0; place < 3; place++) {
    const { x, y } = origin(place);
    svg.appendChild(board(doc, x, y, FRAME_W, FRAME_H));
    for (let i = 0; i < 10; i++) svg.appendChild(well(doc, x + (i % 5) * CELL, y + Math.floor(i / 5) * CELL, CELL));
  }
  const group = el(doc, 'g', { 'data-counters': '' });
  svg.appendChild(group);
  if (state.kind === 'empty') return svg;
  const draw = (parent: Element, place: number, i: number, ten = false) => {
    const { x, y } = at(place, i);
    counter(doc, parent, ten ? 'ten' : 'one', x, y, CELL * 0.36, ten ? TENS_COLOUR : ONES_COLOUR);
  };
  const { numbers, filled, moved, third } = layout;
  for (let i = 0; i < numbers[third]!; i++) draw(group, third, i);
  for (let i = 0; i < numbers[filled]!; i++) draw(group, filled, i, state.kind === 'made');
  const count = numbers[moved]!;
  if (state.kind === 'made') {
    for (let i = 0; i < count; i++) draw(group, filled, numbers[filled]! + i, true);
    return svg;
  }
  if (state.kind === 'asked') {
    for (let i = 0; i < count; i++) draw(group, moved, i);
    return svg;
  }
  const held = state.kind === 'highlighted';
  const travelling = el(doc, 'g', { 'data-group': 'group', class: held ? 'held' : 'moving', style: `--move-ms: ${state.ms}ms; --lift: ${LIFT}px` });
  for (let i = 0; i < count; i++) {
    const one = el(doc, 'g', {});
    const from = at(moved, i);
    // On the move each counter is drawn where it lands, and the stylesheet brings it from where it stood.
    const [place, box] = held ? [moved, i] : [filled, numbers[filled]! + i];
    const to = at(place, box);
    one.appendChild(highlightTile(doc, to.x, to.y, CELL));
    draw(one, place, box);
    if (!held) one.setAttribute('style', `--dx: ${from.x - to.x}px; --dy: ${from.y - to.y}px`);
    travelling.appendChild(one);
  }
  group.appendChild(travelling);
  return svg;
}
