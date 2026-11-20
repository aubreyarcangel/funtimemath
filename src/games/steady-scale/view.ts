/**
 * The Steady scale view: draws a Presentation as DOM. It adds nothing of its own before an answer, so what
 * the child sees is decided by present() alone.
 *
 * The panel holds the scale (src/pictures/balance.ts) with the statement written along its beam, over the
 * picture's band: each side centred over its pan, the equal sign over the stand. Each known total is written
 * by the picture, under its pan. The panel keeps one size and place in every state of a question; below it,
 * the pad's place is kept at the pad's size, and the verdict keys stand in it when they answer.
 *
 * The scale moves only after the verdict, after the missing number, or as help. When the state on the page
 * is the same question with the beam in another state, the new drawing starts in the state on the page and
 * is put in its own state with `setBeam` once it is on the page, so the stylesheet's transitions run (none
 * with reduced motion). Drawn anywhere else (a test, the walk), it is drawn in its own state at once.
 *
 * Answers reach the app only as taps on `.num-btn[data-value]`: the pad's keys, and the two verdict keys,
 * each with one fixed value (BALANCE_CHOICE) whatever the statement.
 */
import { BALANCE_CHOICE } from '../../engine';
import { BALANCE_GEOMETRY, balanceKeyBalanced, balanceKeyTipped, layoutBalance, renderBalance, setBeam, type BeamState, type PanFrames, type PictureKind } from '../../pictures';
import { h } from '../../ui/dom';
import { arrangementFor } from '../shared/arrangement';
import { renderPad, renderToken, renderTokens, type Decor } from '../shared/view';
import type { Presentation } from './present';

/** A number for a style: two decimals at most. */
const pc = (v: number) => `${Math.round(v * 10000) / 100}%`;

/** A screen taller than it is wide, an iPad's too. */
export const UPRIGHT = '(orientation: portrait)';

/**
 * How a pan's two ten frames sit: one over the other on a screen taller than wide (a phone upright, where the
 * other pictures within 20 are stacked too, games/shared/arrangement.ts, and an iPad upright, where the scale
 * is otherwise narrow and its counters small), side by side everywhere else and wherever `matchMedia` is
 * missing. A phone turned is redrawn by the app (its arrangement changes); an iPad turned keeps its drawing,
 * which the stylesheet still fits to the screen.
 */
export function panFrames(doc: Document, kind: PictureKind): PanFrames {
  if (kind !== 'two-ten-frames') return 'over';
  if (arrangementFor(doc, 'two-ten-frames') === 'stacked') return 'over';
  const view = doc.defaultView;
  return typeof view?.matchMedia === 'function' && view.matchMedia(UPRIGHT)?.matches === true ? 'over' : 'beside';
}

/** One verdict key: its word and its small scale, sending one fixed value. */
function verdictKey(doc: Document, holds: boolean): HTMLElement {
  const word = holds ? 'True' : 'False';
  const b = h(
    doc,
    'button',
    { class: `num-btn verdict-key ${holds ? 'is-true' : 'is-false'}`, type: 'button', 'aria-label': word, 'data-value': holds ? BALANCE_CHOICE.true : BALANCE_CHOICE.false },
    h(doc, 'span', { class: 'verdict-word' }, word),
  );
  const pic = h(doc, 'span', { class: 'verdict-pic', 'aria-hidden': 'true' });
  pic.innerHTML = holds ? balanceKeyBalanced() : balanceKeyTipped();
  b.insertBefore(pic, b.firstChild);
  return b;
}

/** The pad's kept place, with the pad or the two verdict keys standing in it when they answer. */
function answerPlace(doc: Document, p: Presentation): HTMLElement {
  const place = renderPad(doc, null, p.room);
  const inside = p.pad ? renderPad(doc, p.pad) : p.verdict ? h(doc, 'div', { class: 'ss-verdict' }, verdictKey(doc, true), verdictKey(doc, false)) : null;
  return h(doc, 'div', { class: 'pad-slot ss-answer' }, place, inside);
}

/** The celebration: the maths restated (one or two true equations), on the card with the character cheering. */
function celebration(doc: Document, lines: NonNullable<Presentation['celebration']>, decor: Decor): HTMLElement {
  const maths = h(doc, 'div', { class: 'maths ss-maths' }, ...lines.map((l) => renderTokens(doc, l, 'ss-eqn')));
  [...maths.querySelectorAll('.tok')].forEach((t, i) => (t as HTMLElement).style.setProperty('--i', String(i)));
  return h(doc, 'div', { class: 'celebrate' }, h(doc, 'span', { class: 'critter', 'aria-hidden': 'true' }, h(doc, 'span', { class: 'rainbow' }), decor.cheer(doc)), maths);
}

/** The scale on the page now, if it belongs to this question: the beam state it shows, or is moving to. */
function onPage(doc: Document, step: number): BeamState | null {
  const svg = doc.querySelector(`.steady-scale .ss-scale svg.balance[data-step="${step}"]`);
  return svg?.isConnected ? ((svg.getAttribute('data-beam-to') ?? svg.getAttribute('data-beam')) as BeamState) : null;
}

/** Puts the drawing in `to` once it has been on the page for a painted frame, so the move is seen. */
function moveWhenShown(doc: Document, svg: SVGSVGElement, to: BeamState): void {
  const view = doc.defaultView;
  svg.setAttribute('data-beam-to', to);
  const go = () => {
    if (svg.getAttribute('data-beam-to') !== to) return;
    svg.removeAttribute('data-beam-to');
    setBeam(svg, to);
  };
  if (typeof view?.requestAnimationFrame !== 'function') return void setTimeout(go, 32);
  view.requestAnimationFrame(() => view.requestAnimationFrame(go));
}

export function renderSteadyScale(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  const frames = panFrames(doc, p.kind);
  const g = BALANCE_GEOMETRY[p.kind][frames];
  const layout = layoutBalance(p.kind, p.first, p.second, frames);
  const from = onPage(doc, p.step);
  const moves = from !== null && from !== p.beam;
  const svg = renderBalance(doc, layout, { beam: moves ? from : p.beam, highlight: p.highlight });
  svg.setAttribute('data-step', String(p.step));
  if (moves) moveWhenShown(doc, svg, p.beam);

  // The statement over the picture's band: each side centred over its pan, the equal sign over the stand.
  const at = (x: number, ...children: Node[]) => h(doc, 'div', { class: 'ss-at', style: `left: ${pc(x / g.width)}` }, ...children);
  const statement = h(
    doc,
    'div',
    { class: 'ss-statement', style: `height: ${pc(g.band.height / g.height)}` },
    at(g.band.firstX, renderTokens(doc, p.statement.first, 'ss-side')),
    at(g.band.equalsX, renderToken(doc, { kind: 'op', text: '=' })),
    at(g.band.secondX, renderTokens(doc, p.statement.second, 'ss-side')),
  );
  const scale = h(doc, 'div', { class: 'ss-scale' }, svg, statement);
  return h(
    doc,
    'div',
    { class: 'steady-scale' },
    h(doc, 'div', { class: 'ss-stage' }, p.celebration ? celebration(doc, p.celebration, decor) : null, h(doc, 'div', { class: 'picture ss-panel', 'data-kind': p.kind, 'data-frames': frames }, scale)),
    answerPlace(doc, p),
  );
}
