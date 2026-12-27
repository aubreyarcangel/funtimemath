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
import { renderFiveAndFive, renderMakeTen, renderPlaces, renderTenPair, renderShiftBond, renderShiftTen, renderTakeAcrossTen, renderTakeWithin100, renderTensAndOnes, type Arrangement } from '../../pictures';
import { h } from '../../ui/dom';
import { arrangementFor, panelAttrs, type ArrangedPicture } from '../shared/arrangement';
import { NO_PICK } from '../shared/tens-ones-pad';
import { renderTensOnesPad } from '../shared/tens-ones-pad-view';
import { emptied, renderCelebration, renderPad, renderToken, renderWork, type Decor } from '../shared/view';
import { TENS_ONES, isPairPad, type PairPad, type Picture, type Presentation } from './common';

function svgOf(doc: Document, p: Picture, arrangement: Arrangement): SVGSVGElement {
  if (p.kind === 'make-ten') return renderMakeTen(doc, p.layout, p.state, arrangement);
  if (p.kind === 'take-across-ten') return renderTakeAcrossTen(doc, p.layout, p.state, arrangement);
  if (p.kind === 'shift-ten') return renderShiftTen(doc, p.layout, { counters: p.counters, state: p.state, arrangement, ...(p.taken ? { taken: p.taken } : {}) });
  if (p.kind === 'ten-pair') return renderTenPair(doc, p.layout, p.state, arrangement);
  if (p.kind === 'places') return renderPlaces(doc, p.layout, p.state, arrangement);
  if (p.kind === 'take-within-100') return renderTakeWithin100(doc, p.layout, p.state, arrangement);
  if (p.kind === 'five-and-five') return renderFiveAndFive(doc, p.layout, p.state, arrangement);
  return renderTensAndOnes(doc, p.layout, { counters: p.counters, arrangement });
}

/** Which of the pictures the arrangement is chosen for (src/games/shared/arrangement.ts): within 100, a second place or not. */
function arrangedAs(p: Picture): ArrangedPicture {
  if (p.kind === 'shift-ten' || p.kind === 'take-within-100' || (p.kind === 'make-ten' && p.layout.tens > 0)) return 'within-100-placed';
  return p.kind;
}

function panel(doc: Document, p: Picture, cls: string): HTMLElement {
  const arrangement = arrangementFor(doc, arrangedAs(p));
  const svg = svgOf(doc, p, arrangement);
  const attrs = panelAttrs(cls, svg, arrangement);
  // Two rows of numbers or three: the stylesheet sizes the panel by the drawing's own proportions in every arrangement.
  if (p.kind === 'places') {
    const [, , w = 1, ht = 1] = svg.getAttribute('viewBox')!.split(' ').map(Number);
    attrs.style = `--r: ${(w / ht).toFixed(4)}`;
  }
  return h(doc, 'div', attrs, svg);
}

function picture(doc: Document, p: Picture): HTMLElement {
  const drawn = panel(doc, p, `picture ${p.kind}`);
  // Subtracting: the whole is tapped to start, as in Bond builder; one big target, the picture itself.
  return (p.kind === 'take-across-ten' || p.kind === 'take-within-100' || p.kind === 'shift-ten') && p.tap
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
 * Taller than two ten frames (five and five is two ten frames, as tall as 8 + 6): within 100 the picture has a row of small tens on
 * top, and the subtracting picture has the taken counters' place above its frames.
 */
const tall = (p: Picture | null) => p !== null && p.kind !== 'five-and-five' && p.kind !== 'ten-pair' && (p.kind !== 'make-ten' || p.layout.tens > 0);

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
    const el = renderWork(doc, w, `work${w.bond && w.bond.labels !== 'none' ? ' labels' : ''}${place ? ' place' : ''}`);
    if (place) emptied(el);
    return el;
  };
  // A written adding question keeps the work's place, hidden, from the start; the work, once shown,
  // stands in the same place over it, so the panel never changes size and the equation never moves.
  const slot = p.workPlace ? h(doc, 'div', { class: 'work-slot' }, work(p.workPlace, true), p.work ? work(p.work) : null) : p.work ? work(p.work) : null;
  // Shifting a ten, the numerals stage: the bond in the equation's place, in the same panel.
  const bond = p.shiftBond ? renderShiftBond(doc, p.shiftBond) : null;
  return h(doc, 'div', { class: bond ? `${cls} shift-bond-panel` : cls }, ...toks, bond, slot);
}

/** Three numbers: a key for each pair, in the 0 to 20 pad's kept place. A key sends its pair's place, 1 to 3, never its sum. */
function renderPairs(doc: Document, { pairs }: PairPad, room: Presentation['room']): HTMLElement {
  const keys = pairs.map(([a, b], i) => h(doc, 'button', { class: 'num-btn pair-key', type: 'button', 'data-value': i + 1, 'aria-label': `${a} and ${b}` }, `${a} + ${b}`));
  return h(doc, 'div', { class: 'pad-slot' }, renderPad(doc, null, room), h(doc, 'div', { class: 'pad pairs-pad', 'data-size': pairs.length }, h(doc, 'div', { class: 'pad-row' }, ...keys)));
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
    p.pad === TENS_ONES ? renderTensOnesPad(doc, NO_PICK) : p.pad && isPairPad(p.pad) ? renderPairs(doc, p.pad, p.room) : renderPad(doc, p.pad, p.room),
  );
}
