/**
 * The Make-ten mover view: draws a Presentation as DOM. It adds nothing of its
 * own before an answer, so what the child sees is decided by present() alone.
 * The only movement is the group filling the ten, between the two parts.
 *
 * A total above 20 is answered on the tens and ones pad, drawn here with
 * nothing picked; the app listens to it (attachTensOnesPad) and starts it
 * afresh for a fix and for the next question.
 */
import { renderMakeTen, renderTensAndOnes } from '../../pictures';
import { h } from '../../ui/dom';
import { NO_PICK } from '../shared/tens-ones-pad';
import { renderTensOnesPad } from '../shared/tens-ones-pad-view';
import { renderCelebration, renderPad, renderTokens, type Decor } from '../shared/view';
import { TENS_ONES, type Picture, type Presentation } from './present';

function svgOf(doc: Document, p: Picture): SVGSVGElement {
  return p.kind === 'make-ten' ? renderMakeTen(doc, p.layout, p.state) : renderTensAndOnes(doc, p.layout, { counters: p.counters });
}

function picture(doc: Document, p: Picture): HTMLElement {
  return h(doc, 'div', { class: `picture ${p.kind}` }, svgOf(doc, p));
}

/** The model's place, kept hidden and empty while the model is not shown. */
function place(doc: Document, p: Picture): HTMLElement {
  return h(doc, 'div', { class: `picture ${p.kind} room`, 'aria-hidden': 'true' }, svgOf(doc, p));
}

/** Within 100 the picture has a row of small tens on top, so it is taller than two ten frames. */
const tall = (p: Picture | null) => p !== null && (p.kind === 'tens-and-ones' || p.layout.tens > 0);

export function renderMakeTenMover(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  const cls = `mtm-stage${p.written ? ' written' : ''}${tall(p.picture ?? p.modelPlace) ? ' tall' : ''}`;
  return h(
    doc,
    'div',
    { class: 'make-ten-mover' },
    h(
      doc,
      'div',
      { class: cls },
      p.picture ? picture(doc, p.picture) : p.modelPlace ? place(doc, p.modelPlace) : null,
      p.numerals ? renderTokens(doc, p.numerals, 'numerals') : null,
      p.celebration ? renderCelebration(doc, p.celebration, decor) : null,
    ),
    // The tens and ones pad takes the 0 to 20 pad's place exactly, so it needs no slot.
    p.pad === TENS_ONES ? renderTensOnesPad(doc, NO_PICK) : renderPad(doc, p.pad, p.room),
  );
}
