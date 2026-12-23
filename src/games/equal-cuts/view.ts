/**
 * The Equal cuts view: draws a Presentation as DOM. What is asked is written over the picture, in one kept place the
 * celebration card takes at the end; the keys stand in the pad's place, so nothing moves between the two answer parts.
 *
 * The child's cuts are not in a Presentation: the picture is drawn uncut, or with the game's cuts, and cutting.ts
 * draws the child's over it when the app attaches it.
 */
import { renderCuts, renderNamePicture, standardCuts } from '../../pictures';
import { h } from '../../ui/dom';
import { PART_NAMES } from '../../voice';
import { renderCelebration, renderPad, renderTokens, type Decor } from '../shared/view';
import type { Presentation } from './present';

const PLACE = { min: 1, max: 3 } as const;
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
const TURN = 'M12 3V21M12 3L8.500 6.500M12 3L15.500 6.500M12 21L8.500 17.500M12 21L15.500 17.500';

/** Undo, the way the next cut runs (a square only), and Check, which answers. cutting.ts keeps them right. */
function cuttingKeys(doc: Document, square: boolean): HTMLElement {
  const tool = (name: string, d: string, label: string) => h(doc, 'button', { class: 'ec-tool', type: 'button', 'data-tool': name, disabled: name === 'undo' }, svgIcon(doc, d), h(doc, 'span', {}, label));
  return h(
    doc,
    'div',
    { class: 'pad ec-pad', 'data-size': 3 },
    h(doc, 'div', { class: 'pad-row' }, tool('undo', UNDO, 'Undo'), square ? tool('turn', TURN, 'Turn') : null, h(doc, 'button', { class: 'num-btn ec-check', type: 'button', disabled: true }, svgIcon(doc, TICK), h(doc, 'span', {}, 'Check'))),
  );
}

/** The three names, always these and in this order, each with its picture. */
function nameKeys(doc: Document): HTMLElement {
  return h(
    doc,
    'div',
    { class: 'pad ec-pad', 'data-size': 3 },
    h(doc, 'div', { class: 'pad-row' }, ...([2, 3, 4] as const).map((n) => h(doc, 'button', { class: 'num-btn ec-name', type: 'button', 'data-value': n }, renderNamePicture(doc, n), h(doc, 'span', {}, `1 ${PART_NAMES[n]}`)))),
  );
}

export function renderEqualCuts(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  const { board, mode } = p;
  const uncut = mode === 'cut' || mode === 'help' || mode === 'still';
  const picture = h(
    doc,
    'div',
    { class: 'picture ec-board', 'data-mode': mode, 'data-whole': board.whole, 'data-parts': board.parts, 'data-size': board.size },
    renderCuts(doc, { board, cuts: uncut ? [] : standardCuts(board), cutting: uncut, guides: mode === 'help' }),
  );
  return h(
    doc,
    'div',
    { class: 'equal-cuts' },
    h(doc, 'div', { class: 'ec-stage' }, h(doc, 'div', { class: 'ec-top' }, p.ask ? renderTokens(doc, p.ask, 'numerals ec-ask') : null, p.celebration ? renderCelebration(doc, p.celebration, decor) : null), picture),
    p.keys === 'cutting' ? cuttingKeys(doc, board.whole === 'square') : p.keys === 'names' ? nameKeys(doc) : renderPad(doc, null, PLACE),
  );
}
