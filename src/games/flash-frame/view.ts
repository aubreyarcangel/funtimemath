/**
 * The Flash frame view: draws a Presentation as DOM. It adds nothing of its
 * own before an answer, so what the child sees is decided by present() alone.
 * No animation plays on a question; the celebration comes after it.
 */
import { renderFrames } from '../../pictures';
import { h } from '../../ui/dom';
import { renderCelebration, renderPad, renderTokens, type Decor } from '../shared/view';
import type { Presentation } from './present';

export function renderFlashFrame(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  // On a written question the model's place is kept, hidden and empty, while the model is not shown.
  const picture = p.picture
    ? h(doc, 'div', { class: `picture ${p.picture.layout.kind}` }, renderFrames(doc, p.picture.layout, { counters: p.picture.counters }))
    : p.modelPlace
      ? h(doc, 'div', { class: `picture ${p.modelPlace.kind} room`, 'aria-hidden': 'true' }, renderFrames(doc, p.modelPlace, { counters: 'hidden' }))
      : null;
  const celebration = p.celebration ? renderCelebration(doc, p.celebration, decor) : null;
  return h(
    doc,
    'div',
    { class: 'flash-frame' },
    h(doc, 'div', { class: `ff-stage${p.written ? ' written' : ''}` }, picture, p.numerals ? renderTokens(doc, p.numerals, 'numerals') : null, celebration),
    renderPad(doc, p.pad, p.room),
  );
}
