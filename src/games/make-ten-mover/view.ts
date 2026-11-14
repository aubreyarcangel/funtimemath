/**
 * The Make-ten mover view: draws a Presentation as DOM. It adds nothing of its
 * own before an answer, so what the child sees is decided by present() alone.
 * The only movements are the group filling the ten, between the two parts,
 * and, when subtracting, the groups leaving, after the tap and before the question.
 *
 * A total above 20 is answered on the tens and ones pad, drawn here with
 * nothing picked; the app listens to it (attachTensOnesPad) and starts it
 * afresh for a fix and for the next question.
 */
import { renderFiveAndFive, renderMakeTen, renderShiftBond, renderShiftTen, renderTakeAcrossTen, renderTakeWithin100, renderTensAndOnes, type Arrangement } from '../../pictures';
import { h } from '../../ui/dom';
import { panelAttrs, pictureArrangement, within100Arrangement } from '../shared/arrangement';
import { NO_PICK } from '../shared/tens-ones-pad';
import { renderTensOnesPad } from '../shared/tens-ones-pad-view';
import { renderCelebration, renderPad, renderToken, renderWork, type Decor } from '../shared/view';
import { TENS_ONES, type Picture, type Presentation } from './present';

function svgOf(doc: Document, p: Picture, arrangement: Arrangement): SVGSVGElement {
  if (arrangement !== 'wide') {
    if (p.kind === 'make-ten') return renderMakeTen(doc, p.layout, p.state, arrangement);
    if (p.kind === 'shift-ten') return renderShiftTen(doc, p.layout, { counters: p.counters, state: p.state, arrangement });
    if (p.kind === 'take-within-100') return renderTakeWithin100(doc, p.layout, p.state, arrangement);
    if (p.kind === 'five-and-five') return renderFiveAndFive(doc, p.layout, p.state, arrangement);
    if (p.kind === 'tens-and-ones') return renderTensAndOnes(doc, p.layout, { counters: p.counters, arrangement });
    if (p.kind === 'take-across-ten') return renderTakeAcrossTen(doc, p.layout, p.state, arrangement);
  }
  if (p.kind === 'make-ten') return renderMakeTen(doc, p.layout, p.state);
  if (p.kind === 'take-across-ten') return renderTakeAcrossTen(doc, p.layout, p.state);
  if (p.kind === 'shift-ten') return renderShiftTen(doc, p.layout, { counters: p.counters, state: p.state });
  if (p.kind === 'take-within-100') return renderTakeWithin100(doc, p.layout, p.state);
  if (p.kind === 'five-and-five') return renderFiveAndFive(doc, p.layout, p.state);
  return renderTensAndOnes(doc, p.layout, { counters: p.counters });
}

/**
 * PROTOTYPE: the arrangement a picture is drawn in (src/games/shared/arrangement.ts). Within 100 a picture
 * with a second place (87 + 7, 25 − 6, a shift) is stacked only on a tall enough phone; the tens and ones
 * picture alone (the next ten) always stacks upright.
 */
function arrangementOf(doc: Document, p: Picture): Arrangement {
  const placed = p.kind === 'shift-ten' || p.kind === 'take-within-100' || (p.kind === 'make-ten' && p.layout.tens > 0);
  return placed ? within100Arrangement(doc) : pictureArrangement(doc);
}

function panel(doc: Document, p: Picture, cls: string): HTMLElement {
  const arrangement = arrangementOf(doc, p);
  const svg = svgOf(doc, p, arrangement);
  return h(doc, 'div', panelAttrs(cls, svg, arrangement), svg);
}

function picture(doc: Document, p: Picture): HTMLElement {
  const drawn = panel(doc, p, `picture ${p.kind}`);
  // Subtracting: the whole is tapped to start, as in Bond builder; one big target, the picture itself.
  return (p.kind === 'take-across-ten' || p.kind === 'take-within-100') && p.tap
    ? h(doc, 'button', { class: 'split-tap', type: 'button', 'data-present': '', 'aria-label': 'Start' }, drawn)
    : drawn;
}

/** The model's place, kept hidden and empty while the model is not shown. */
function place(doc: Document, p: Picture): HTMLElement {
  const drawn = panel(doc, p, `picture ${p.kind} room`);
  drawn.setAttribute('aria-hidden', 'true');
  return drawn;
}

/**
 * Empties the work's kept place: every digit becomes a figure space (a digit's
 * width), and nothing in it is labelled, so it keeps the work's size but holds
 * no number, and the answer is not in the page before the work is shown.
 */
function blank(el: HTMLElement): HTMLElement {
  el.setAttribute('aria-hidden', 'true');
  for (const e of [el, ...el.querySelectorAll('*')]) {
    e.removeAttribute('aria-label');
    for (const n of e.childNodes) if (n.nodeType === 3) n.textContent = (n.textContent ?? '').replace(/\d/g, '\u2007');
  }
  return el;
}

/**
 * Taller than two ten frames (five and five is two ten frames, as tall as 8 + 6): within 100 the picture has a row of small tens on
 * top, and the subtracting picture has the taken counters' place above its frames.
 */
const tall = (p: Picture | null) => p !== null && p.kind !== 'five-and-five' && (p.kind !== 'make-ten' || p.layout.tens > 0);

/**
 * The equation, and beside it, once there is any, the work (the bond and the two
 * steps), in the one panel: where there is no equation (the counters and blank
 * stages) the work has the panel to itself, in the equation's place.
 */
function written(doc: Document, p: Presentation): HTMLElement {
  const toks = (p.numerals ?? []).map((t) => renderToken(doc, t));
  const labels = (p.numerals ?? []).some((t) => (t.kind === 'num' || t.kind === 'box') && t.label !== undefined);
  const cls = ['numerals', labels ? 'labelled' : '', p.work || p.workPlace ? 'with-work' : ''].filter(Boolean).join(' ');
  const work = (w: NonNullable<Presentation['work']>, place = false) => {
    const el = renderWork(doc, w, `work${w.bond.labels !== 'none' ? ' labels' : ''}${place ? ' place' : ''}`);
    if (place) blank(el);
    return el;
  };
  // A written adding question keeps the work's place, hidden, from the start; the work, once shown,
  // stands in the same place over it, so the panel never changes size and the equation never moves.
  const slot = p.workPlace ? h(doc, 'div', { class: 'work-slot' }, work(p.workPlace, true), p.work ? work(p.work) : null) : p.work ? work(p.work) : null;
  // Shifting a ten, the numerals stage: the bond in the equation's place, in the same panel.
  const bond = p.shiftBond ? renderShiftBond(doc, p.shiftBond) : null;
  return h(doc, 'div', { class: bond ? `${cls} shift-bond-panel` : cls }, ...toks, bond, slot);
}

export function renderMakeTenMover(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  const cls = `mtm-stage${p.written ? ' written' : ''}${tall(p.picture ?? p.modelPlace) ? ' tall' : ''}`;
  return h(
    doc,
    'div',
    { class: 'make-ten-mover' },
    h(
      doc,
      'div',
      // The stage it is at, which a phone layout reads to give the picture its room (src/app/phone.css).
      p.stage ? { class: cls, 'data-stage': p.stage } : { class: cls },
      p.picture ? picture(doc, p.picture) : p.modelPlace ? place(doc, p.modelPlace) : null,
      p.numerals || p.shiftBond || p.work || p.workPlace ? written(doc, p) : null,
      p.celebration ? renderCelebration(doc, p.celebration, decor) : null,
    ),
    // The tens and ones pad takes the 0 to 20 pad's place exactly, so it needs no slot.
    p.pad === TENS_ONES ? renderTensOnesPad(doc, NO_PICK) : renderPad(doc, p.pad, p.room),
  );
}
