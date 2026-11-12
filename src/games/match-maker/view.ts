/**
 * The Match maker view: draws a Presentation as DOM. It adds nothing of its
 * own before an answer, so what the child sees is decided by present() alone.
 * Nothing moves: the help model's lines and rings are drawn into the picture
 * in place, and the picture, the same key and the pad's place keep one size.
 *
 * The first part is answered by tapping the top half of the picture, the bottom
 * half, or the same key: each is a pad key (`.num-btn`) with a fixed value, so
 * the app's answer handling and pad guard serve them as they serve the pad. In
 * the second part they are kept in place but no longer answer.
 */
import { COMPARE_CHOICE } from '../../engine';
import { renderCompare } from '../../pictures';
import { h } from '../../ui/dom';
import { renderPad, renderToken, type Decor } from '../shared/view';
import type { Presentation } from './present';

/** A tap target: a pad key with a fixed value while the choices answer, a still place otherwise. */
function target(doc: Document, cls: string, label: string, value: number, on: boolean, ...children: (Node | string)[]): HTMLElement {
  const b = h(doc, 'button', { class: on ? `num-btn ${cls}` : `${cls} off`, type: 'button', 'aria-label': label, 'data-value': on ? value : undefined }, ...children);
  (b as HTMLButtonElement).disabled = !on;
  return b;
}

/** The two numbers restated, top over bottom, with the extras' count ringed beside them; the same pair as 6 = 6. */
function celebration(doc: Document, c: NonNullable<Presentation['celebration']>, decor: Decor): HTMLElement {
  const tokens =
    c.extra === 0
      ? [renderToken(doc, { kind: 'num', value: c.top }), renderToken(doc, { kind: 'op', text: '=' }), renderToken(doc, { kind: 'num', value: c.bottom })]
      : [renderToken(doc, { kind: 'num', value: c.top }), renderToken(doc, { kind: 'num', value: c.bottom }), h(doc, 'span', { class: 'tok num extra', 'data-row': c.top > c.bottom ? 'top' : 'bottom' }, String(c.extra))];
  tokens.forEach((t, i) => t.style.setProperty('--i', String(i)));
  return h(
    doc,
    'div',
    { class: 'celebrate' },
    h(doc, 'span', { class: 'critter', 'aria-hidden': 'true' }, h(doc, 'span', { class: 'rainbow' }), decor.cheer(doc)),
    h(doc, 'div', { class: `maths compare${c.extra === 0 ? ' same' : ''}` }, ...tokens),
  );
}

export function renderMatchMaker(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  const { layout, matched } = p.picture;
  const picture = h(
    doc,
    'div',
    { class: `picture compare strip-${layout.boxes}` },
    renderCompare(doc, layout, { matched }),
    target(doc, 'choice top', 'Top', COMPARE_CHOICE.top, p.choices),
    target(doc, 'choice bottom', 'Bottom', COMPARE_CHOICE.bottom, p.choices),
  );
  return h(
    doc,
    'div',
    { class: 'match-maker' },
    h(
      doc,
      'div',
      { class: 'mm-stage' },
      p.celebration ? celebration(doc, p.celebration, decor) : null,
      h(doc, 'div', { class: 'mm-row' }, picture, target(doc, 'same-key', 'The same', COMPARE_CHOICE.same, p.choices, '=')),
    ),
    renderPad(doc, p.pad, p.room),
  );
}
