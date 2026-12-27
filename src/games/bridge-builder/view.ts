/**
 * The Bridge builder view: draws a Presentation as DOM. What is asked stands over the picture, in a place the
 * celebration card takes at the end. The planks to choose from, Undo and Check stand in the pad's place.
 *
 * The child's planks are not in a Presentation: the gap is drawn empty and building.ts draws them over it when the app
 * attaches it.
 */
import { BRIDGE_BOX, bridgePlaces, longestPlank, renderBridge } from '../../pictures';
import { h } from '../../ui/dom';
import { renderCelebration, renderTokens, type Decor } from '../shared/view';
import type { Presentation } from './present';

const svgIcon = (doc: Document, d: string) => {
  const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'ec-icon');
  s.setAttribute('aria-hidden', 'true');
  const p = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', d);
  s.append(p);
  return s;
};
const UNDO = 'M9 5L4 10L9 15M4 10H14A5 5 0 0 1 14 20H9';
const TICK = 'M4 13L10 19L20 6';

/** Planks 1 to 5 with Undo, 6 to 10 with Check: always the same keys, so they say nothing of the answer. */
function keys(doc: Document, longest: number, on: boolean): HTMLElement {
  const key = (n: number) => (n > longest ? h(doc, 'span', { class: 'br-key none' }) : h(doc, 'button', { class: 'br-key', type: 'button', 'data-lay': n, 'aria-label': `plank ${n}` }, String(n)));
  const undo = h(doc, 'button', { class: 'br-key br-undo', type: 'button', 'data-tool': 'undo', 'aria-label': 'Undo', disabled: true }, svgIcon(doc, UNDO));
  const check = h(doc, 'button', { class: 'num-btn br-check', type: 'button', 'aria-label': 'Check', disabled: true }, svgIcon(doc, TICK));
  return h(
    doc,
    'div',
    { class: on ? 'pad br-pad' : 'pad br-pad off', 'data-size': 12, 'aria-hidden': on ? undefined : 'true' },
    h(doc, 'div', { class: 'pad-row' }, ...[1, 2, 3, 4, 5].map(key), undo),
    h(doc, 'div', { class: 'pad-row' }, ...[6, 7, 8, 9, 10].map(key), check),
  );
}

export function renderBridgeBuilder(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  const { board, mode } = p;
  const answering = mode === 'build' || mode === 'help';
  const across = mode === 'cross' || mode === 'done';
  const share = (x: number) => `${((x / BRIDGE_BOX.width) * 100).toFixed(2)}%`;
  const [whole] = bridgePlaces(board, [board.gap]);
  const who = decor[mode === 'cross' ? 'cheer' : 'wait'] ?? decor.cheer;
  const picture = h(
    doc,
    'div',
    { class: 'picture br-board', 'data-mode': mode, 'data-gap': board.gap, 'data-most': board.most, 'data-ways': p.ways, 'data-laid': String(p.laid || across) },
    h(
      doc,
      'div',
      { class: 'br-scene' },
      renderBridge(doc, { board, planks: [], laid: p.laid || across, ways: [] }),
      h(doc, 'span', { class: 'br-walker', 'aria-hidden': 'true', style: `--far: ${share(whole!.x + whole!.width + 2)}` }, who(doc)),
    ),
  );
  return h(
    doc,
    'div',
    { class: 'bridge-builder' },
    h(doc, 'div', { class: 'ec-stage br-stage' }, h(doc, 'div', { class: 'ec-top' }, p.ask ? renderTokens(doc, p.ask, 'numerals ec-ask') : null, p.celebration ? renderCelebration(doc, p.celebration, decor) : null), picture),
    keys(doc, longestPlank(board), answering),
  );
}
