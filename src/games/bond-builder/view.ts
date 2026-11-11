/**
 * The Bond builder view: draws a Presentation as DOM. It adds nothing of its
 * own before an answer, so what the child sees is decided by present() alone.
 * The only movement is the part moving out, while the question is presented.
 */
import { renderBond, renderSplit, type Bond } from '../../pictures';
import { h } from '../../ui/dom';
import { renderCelebration, renderPad, renderTokens, type Decor } from '../shared/view';
import type { Picture, Presentation } from './present';

function picture(doc: Document, p: Picture): HTMLElement {
  const svg = renderSplit(doc, p.layout, p.state);
  const drawn = h(doc, 'div', { class: `picture split ${p.layout.kind}` }, svg);
  // The whole is tapped to split it: one big target, the picture itself.
  return p.state.kind === 'whole' && p.state.tap ? h(doc, 'button', { class: 'split-tap', type: 'button', 'data-present': '', 'aria-label': 'Split the counters' }, drawn) : drawn;
}

/** The model's place, kept hidden and empty (it says nothing of the counts) while the model is not shown. */
function place(doc: Document, layout: Picture['layout']): HTMLElement {
  return h(doc, 'div', { class: `picture split ${layout.kind} room`, 'aria-hidden': 'true' }, renderSplit(doc, layout, { kind: 'empty' }));
}

/** The number bond, joined and labelled (pictures/bond.ts). */
function bondPicture(doc: Document, b: Bond): HTMLElement {
  return h(doc, 'div', { class: 'bond-numerals' }, renderBond(doc, b));
}

export function renderBondBuilder(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  return h(
    doc,
    'div',
    { class: 'bond-builder' },
    h(
      doc,
      'div',
      { class: `bb-stage${p.writtenAs ? ` written written-${p.writtenAs}` : ''}` },
      p.picture ? picture(doc, p.picture) : p.modelPlace ? place(doc, p.modelPlace) : null,
      p.bond ? bondPicture(doc, p.bond) : null,
      p.numerals ? renderTokens(doc, p.numerals, 'numerals') : null,
      p.celebration ? renderCelebration(doc, p.celebration, decor) : null,
    ),
    renderPad(doc, p.pad, p.room),
  );
}
