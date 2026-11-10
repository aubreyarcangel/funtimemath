/**
 * The Flash frame view: draws a Presentation as DOM. It adds nothing of its
 * own before an answer, so what the child sees is decided by present() alone.
 * No animation plays on a question; the celebration comes after it.
 */
import { renderFrames } from '../../pictures';
import { h } from '../../ui/dom';
import type { Presentation, Token } from './present';

export interface Decor {
  /** The theme's creature shown with a celebration. */
  readonly critter: string;
}

function tokens(doc: Document, list: readonly Token[], cls: string): HTMLElement {
  return h(
    doc,
    'div',
    { class: cls },
    ...list.map((t) => {
      switch (t.kind) {
        case 'num':
          return h(doc, 'span', { class: 'tok num' }, String(t.value));
        case 'op':
          return h(doc, 'span', { class: 'tok op' }, t.text);
        case 'box':
          return h(doc, 'span', { class: 'tok box', 'aria-label': 'missing number' });
        case 'to':
          return h(doc, 'span', { class: 'tok to', 'aria-hidden': 'true' }, '→');
      }
    }),
  );
}

function pad(doc: Document, p: Presentation): HTMLElement {
  if (!p.pad) return h(doc, 'div', { class: 'pad off', 'aria-hidden': 'true' });
  const values: number[] = [];
  for (let v = p.pad.min; v <= p.pad.max; v++) values.push(v);
  const rows = values.length > 11 ? [values.slice(0, 11), values.slice(11)] : [values];
  return h(
    doc,
    'div',
    { class: 'pad', 'data-size': values.length },
    ...rows.map((row) =>
      h(doc, 'div', { class: 'pad-row' }, ...row.map((v) => h(doc, 'button', { class: 'num-btn', type: 'button', 'data-value': v }, String(v)))),
    ),
  );
}

export function renderFlashFrame(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  const picture = p.picture
    ? h(doc, 'div', { class: `picture ${p.picture.layout.kind}` }, renderFrames(doc, p.picture.layout, { counters: p.picture.counters }))
    : null;
  const celebration = p.celebration
    ? h(doc, 'div', { class: 'celebrate' }, h(doc, 'span', { class: 'critter', 'aria-hidden': 'true' }, decor.critter), tokens(doc, p.celebration, 'maths'))
    : null;
  return h(
    doc,
    'div',
    { class: 'flash-frame' },
    h(doc, 'div', { class: 'ff-stage' }, picture, p.numerals ? tokens(doc, p.numerals, 'numerals') : null, celebration),
    pad(doc, p),
  );
}
