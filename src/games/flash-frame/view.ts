/**
 * The Flash frame view: draws a Presentation as DOM. It adds nothing of its
 * own before an answer, so what the child sees is decided by present() alone.
 * No animation plays on a question; the celebration comes after it.
 */
import { renderFrames, renderFramesTo100 } from '../../pictures';
import { h } from '../../ui/dom';
import { NO_PICK } from '../shared/tens-ones-pad';
import { renderTensOnesPad } from '../shared/tens-ones-pad-view';
import { renderCelebration, renderPad, renderTokens, type Decor } from '../shared/view';
import { TENS_ONES, type FlashLayout, type Presentation } from './present';

function svgOf(doc: Document, layout: FlashLayout, counters: 'shown' | 'hidden'): SVGSVGElement {
  return layout.kind === 'frames-to-100' ? renderFramesTo100(doc, layout, { counters }) : renderFrames(doc, layout, { counters });
}

export function renderFlashFrame(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  // On a written question the model's place is kept, hidden and empty, while the model is not shown.
  const picture = p.picture
    ? h(doc, 'div', { class: `picture ${p.picture.layout.kind}` }, svgOf(doc, p.picture.layout, p.picture.counters))
    : p.modelPlace
      ? h(doc, 'div', { class: `picture ${p.modelPlace.kind} room`, 'aria-hidden': 'true' }, svgOf(doc, p.modelPlace, 'hidden'))
      : null;
  const celebration = p.celebration ? renderCelebration(doc, p.celebration, decor) : null;
  return h(
    doc,
    'div',
    { class: 'flash-frame' },
    h(doc, 'div', { class: `ff-stage${p.written ? ' written' : ''}` }, picture, p.numerals ? renderTokens(doc, p.numerals, 'numerals') : null, celebration),
    // The tens and ones pad takes the 0 to 20 pad's place exactly, so it needs no slot; the app listens to it.
    p.pad === TENS_ONES ? renderTensOnesPad(doc, NO_PICK) : renderPad(doc, p.pad, p.room),
  );
}
