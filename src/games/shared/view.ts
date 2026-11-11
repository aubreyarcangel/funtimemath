/**
 * What every game draws the same way: numerals as tokens, the number pad and
 * the between-question celebration. Pure DOM building, no theme, no timers.
 */
import { h } from '../../ui/dom';

/** One piece of written maths. */
export type Token =
  | { readonly kind: 'num'; readonly value: number }
  | { readonly kind: 'op'; readonly text: '+' | '−' | '=' }
  | { readonly kind: 'box' }
  /** "and how many more make": an arrow to the target. */
  | { readonly kind: 'to' };

export const num = (value: number): Token => ({ kind: 'num', value });
export const plus: Token = { kind: 'op', text: '+' };
/** The minus sign (U+2212), as written in 14 − 6. */
export const minus: Token = { kind: 'op', text: '−' };
export const eq: Token = { kind: 'op', text: '=' };
export const box: Token = { kind: 'box' };

/** The number pad: every whole number from `min` to `max`. */
export interface Pad {
  readonly min: number;
  readonly max: number;
}

export interface Decor {
  /** The theme's character, cheering, drawn small on the celebration (the app supplies it). */
  readonly cheer: (doc: Document) => Element;
}

export function renderToken(doc: Document, t: Token): HTMLElement {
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
}

export function renderTokens(doc: Document, list: readonly Token[], cls: string): HTMLElement {
  return h(doc, 'div', { class: cls }, ...list.map((t) => renderToken(doc, t)));
}

/**
 * The pad's layout numbers; app/styles.css uses the same ones (tested). Buttons
 * share a row equally and may shrink, so a full row fits at the narrowest iPad.
 */
export const PAD_LAYOUT = {
  /** The screen's side padding (each side). */
  gutterPx: 16,
  gapPx: 8,
  maxPerRow: 11,
  maxButtonPx: 140,
  /** The smallest comfortable touch target. */
  minTouchPx: 44,
} as const;

/** The width of one button in a full row at this viewport width. */
export function padButtonWidth(viewportPx: number, perRow: number): number {
  const free = viewportPx - 2 * PAD_LAYOUT.gutterPx - (perRow - 1) * PAD_LAYOUT.gapPx;
  return Math.min(PAD_LAYOUT.maxButtonPx, free / perRow);
}

/** Rows of at most PAD_LAYOUT.maxPerRow: 0–10 on one row, 11–20 on the next. */
export function padRows(values: readonly number[]): number[][] {
  const rows: number[][] = [];
  for (let i = 0; i < values.length; i += PAD_LAYOUT.maxPerRow) rows.push(values.slice(i, i + PAD_LAYOUT.maxPerRow));
  return rows;
}

const padSize = (p: Pad) => p.max - p.min + 1;

/**
 * The pad, or its empty place while nothing is asked. The place carries the
 * size of the pad the question answers on (`room`), and the stylesheet gives a
 * pad its height from its size alone, so the place is exactly as tall as the
 * pad and nothing above it moves when the pad comes or goes.
 *
 * When a question answers on pads of two sizes (Make-ten mover: 0 to 10, then
 * 0 to 20), `room` is the larger: a smaller pad stands at the foot of the larger
 * one's kept place (`.pad-slot`), so nothing moves between the parts either.
 */
export function renderPad(doc: Document, p: Pad | null, room: Pad | null = null): HTMLElement {
  const place = (r: Pad | null) => h(doc, 'div', { class: 'pad off', 'aria-hidden': 'true', 'data-size': r ? padSize(r) : undefined });
  if (!p) return place(room);
  const pad = keys(doc, p);
  return room && padSize(room) > padSize(p) ? h(doc, 'div', { class: 'pad-slot' }, place(room), pad) : pad;
}

function keys(doc: Document, p: Pad): HTMLElement {
  const values: number[] = [];
  for (let v = p.min; v <= p.max; v++) values.push(v);
  const rows = padRows(values);
  return h(
    doc,
    'div',
    { class: 'pad', 'data-size': values.length },
    ...rows.map((row) =>
      h(doc, 'div', { class: 'pad-row' }, ...row.map((v) => h(doc, 'button', { class: 'num-btn', type: 'button', 'data-value': v }, String(v)))),
    ),
  );
}

/**
 * The celebration after a right answer: the maths restated, on a card with a
 * rainbow over it and the theme's character cheering beside it. Each piece of
 * the maths bounces in, one after another (--i), after the answer, never on a question.
 */
export function renderCelebration(doc: Document, maths: readonly Token[], decor: Decor): HTMLElement {
  const line = renderTokens(doc, maths, 'maths');
  [...line.children].forEach((t, i) => (t as HTMLElement).style.setProperty('--i', String(i)));
  return h(
    doc,
    'div',
    { class: 'celebrate' },
    h(doc, 'span', { class: 'critter', 'aria-hidden': 'true' }, h(doc, 'span', { class: 'rainbow' }), decor.cheer(doc)),
    line,
  );
}
