/**
 * The Make-ten mover view: draws a Presentation as DOM. It adds nothing of its
 * own before an answer, so what the child sees is decided by present() alone.
 * The only movement is the group filling the ten, between the two parts.
 */
import { renderMakeTen, type MakeTenLayout } from '../../pictures';
import { h } from '../../ui/dom';
import { renderCelebration, renderPad, renderTokens, type Decor } from '../shared/view';
import type { Picture, Presentation } from './present';

function picture(doc: Document, p: Picture): HTMLElement {
  return h(doc, 'div', { class: 'picture make-ten' }, renderMakeTen(doc, p.layout, p.state));
}

/** The model's place, kept hidden and empty (it says nothing of the counts) while the model is not shown. */
function place(doc: Document, layout: MakeTenLayout): HTMLElement {
  return h(doc, 'div', { class: 'picture make-ten room', 'aria-hidden': 'true' }, renderMakeTen(doc, layout, { kind: 'empty' }));
}

export function renderMakeTenMover(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  return h(
    doc,
    'div',
    { class: 'make-ten-mover' },
    h(
      doc,
      'div',
      { class: `mtm-stage${p.written ? ' written' : ''}` },
      p.picture ? picture(doc, p.picture) : p.modelPlace ? place(doc, p.modelPlace) : null,
      p.numerals ? renderTokens(doc, p.numerals, 'numerals') : null,
      p.celebration ? renderCelebration(doc, p.celebration, decor) : null,
    ),
    renderPad(doc, p.pad, p.room),
  );
}
