/**
 * The Many ways view: draws a Presentation as DOM. It adds nothing of its own before an answer, so what the
 * child sees is decided by present() alone. Nothing moves: the help model's rings and numbers are drawn into
 * the frame in room kept from the start (src/pictures/parts.ts), the three cards keep one size and place in
 * every state (only their look changes: the two not matched fade), and the pad's place is kept below.
 *
 * The match is answered by tapping a card: while the cards answer, each is a pad key (`.num-btn`) with its
 * place's fixed value (FORMS_PLACE), so the app's answer handling and pad guard serve it as they serve the pad.
 * Otherwise a card is kept in place but no longer answers. A card shows the app's one labelled bond
 * (src/pictures/bond.ts) or an equation in the app's written tokens.
 */
import { FORMS_PLACE, type FormsPlace } from '../../engine';
import { layoutParts, layoutTensAndOnes, renderBond, renderParts, renderTensAndOnesParts } from '../../pictures';
import { h } from '../../ui/dom';
import { NO_PICK } from '../shared/tens-ones-pad';
import { renderTensOnesPad } from '../shared/tens-ones-pad-view';
import { renderCelebration, renderPad, renderTokens, type Decor } from '../shared/view';
import { TENS_ONES, type Card, type Presentation } from './present';

const PLACE_NAME: Readonly<Record<FormsPlace, string>> = { [FORMS_PLACE.first]: 'first', [FORMS_PLACE.second]: 'second', [FORMS_PLACE.third]: 'third' };

/** One card: a pad key with its place's value while the cards answer, a still card otherwise. */
function card(doc: Document, c: Card): HTMLElement {
  const on = c.state === 'choice';
  const name = PLACE_NAME[c.place];
  const faceEl = c.bond ? h(doc, 'span', { class: 'mw-face mw-bond' }, renderBond(doc, c.bond)) : renderTokens(doc, c.equation ?? [], 'mw-face mw-eq');
  const b = h(
    doc,
    'button',
    {
      class: on ? `num-btn mw-card ${name}` : `mw-card ${name} ${c.state}`,
      type: 'button',
      'aria-label': `The ${name} card`,
      'data-value': on ? c.place : undefined,
    },
    faceEl,
  );
  (b as HTMLButtonElement).disabled = !on;
  return b;
}

export function renderManyWays(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  const { kind, parts, help } = p.picture;
  // Always side by side, a teen's two frames too, even on a phone held upright (where the other games stack
  // them): the frame shares the stage with the three cards, and stacked it leaves the cards too little height.
  const svg = kind === 'tens-and-ones' ? renderTensAndOnesParts(doc, layoutTensAndOnes(parts[0] + parts[1]), { help }) : renderParts(doc, layoutParts(kind, parts[0], parts[1], 'wide'), { help });
  const [, , width = 1, height = 1] = svg.getAttribute('viewBox')!.split(' ').map(Number);
  // --r, the drawing's width over its height, sizes the panel by its own proportions (styles.css, phone.css).
  const picture = h(doc, 'div', { class: `picture parts ${kind}`, style: `--r: ${(width / height).toFixed(4)}` }, svg);
  const writtenAs = p.cards[0].bond ? 'bond' : 'equation';
  return h(
    doc,
    'div',
    { class: 'many-ways' },
    h(
      doc,
      'div',
      { class: 'mw-stage', 'data-frame': kind },
      p.celebration ? renderCelebration(doc, p.celebration, decor) : null,
      picture,
      h(doc, 'div', { class: 'mw-cards', 'data-cards': writtenAs }, ...p.cards.map((c) => card(doc, c))),
    ),
    p.pad === TENS_ONES ? renderTensOnesPad(doc, NO_PICK) : renderPad(doc, p.pad, p.room),
  );
}
