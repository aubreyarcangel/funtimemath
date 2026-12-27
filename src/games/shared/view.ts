/**
 * What every game draws the same way: numerals as tokens, the number pad and
 * the between-question celebration. Pure DOM building, no theme, no timers.
 */
import { renderBond, type Bond } from '../../pictures';
import { h } from '../../ui/dom';

/** What a number in a written bond-equation is, labelled under it while the words are said (rules R55). */
export type TokenLabel = 'part' | 'total';

/** One piece of written maths. */
export type Token =
  /**
   * `was`: the number this one was written over, shown small and crossed out above it (shifting a ten);
   * null keeps that room, empty, so the panel is the same size before anything is written over.
   */
  | { readonly kind: 'num'; readonly value: number; readonly label?: TokenLabel; readonly was?: number | null }
  | { readonly kind: 'op'; readonly text: '+' | '−' | '=' }
  /** `asking`: of two boxes, the one being asked now, edged in the pop colour (shifting a ten, issue #49). */
  | { readonly kind: 'box'; readonly label?: TokenLabel; readonly was?: number | null; readonly asking?: boolean }
  /** A word that counts with a number before it: "1 third" (Equal cuts). */
  | { readonly kind: 'word'; readonly text: string }
  /** "and how many more make": an arrow to the target. */
  | { readonly kind: 'to' };

export const num = (value: number): Token => ({ kind: 'num', value });
export const plus: Token = { kind: 'op', text: '+' };
/** The minus sign (U+2212), as written in 14 − 6. */
export const minus: Token = { kind: 'op', text: '−' };
export const eq: Token = { kind: 'op', text: '=' };
export const box: Token = { kind: 'box' };
export const word = (text: string): Token => ({ kind: 'word', text });

/** The same number or box, labelled "part" or "total" under it (R55). */
export function labelled(t: Token, label: TokenLabel): Token {
  if (t.kind !== 'num' && t.kind !== 'box') throw new Error('only a number or a box is labelled');
  return { ...t, label };
}

/**
 * The work of a make-ten method, shown with its model and in its celebration:
 * the bond of the number broken apart (6 as 2 and 4) and the two written steps
 * in order (8 + 2 = 10, then 10 + 4 = 14), horizontal (rules R56 to R58).
 */
export interface Work {
  /** Null where the steps stand alone (three numbers, and grade 2's tens and ones of three). */
  readonly bond: Bond | null;
  /**
   * Five and five (rules R73) breaks both numbers: the second number's bond, beside the first's
   * (9 as 5 and 4, 6 as 5 and 1), and three steps (5 + 5 = 10, 4 + 1 = 5, 10 + 5 = 15).
   */
  readonly secondBond?: Bond;
  readonly steps: readonly (readonly Token[])[];
  /** How many steps are written so far: each later one keeps its room, empty, and nothing on the page tells it. All, if omitted. */
  readonly upTo?: number;
}

/**
 * How two bonds stand in the work, beside its steps (issue #18, picture options A to C): 'side-by-side'
 * (option B, the owner's choice, 2026-11-12) puts them in a row, then the steps; 'stacked' (option C) puts one over the
 * other. Only the stylesheet reads it (`.work[data-bonds]`), so trying the other option is this one word.
 */
export const TWO_BONDS: 'side-by-side' | 'stacked' = 'side-by-side';

/**
 * Empties a kept place: every digit becomes a figure space (a digit's width), and nothing in it is labelled, so it
 * keeps its size but holds no number, and an answer is not in the page before it is shown.
 */
export function emptied(el: HTMLElement): HTMLElement {
  el.setAttribute('aria-hidden', 'true');
  for (const e of [el, ...el.querySelectorAll('*')]) {
    e.removeAttribute('aria-label');
    for (const n of e.childNodes) if (n.nodeType === 3) n.textContent = (n.textContent ?? '').replace(/\d/g, '\u2007');
  }
  return el;
}

export function renderWork(doc: Document, work: Work, cls = 'work'): HTMLElement {
  return h(
    doc,
    'div',
    { class: cls, 'data-bonds': work.secondBond ? TWO_BONDS : undefined, 'data-steps': work.steps.length },
    work.bond ? h(doc, 'div', { class: 'work-bond' }, renderBond(doc, work.bond), work.secondBond ? renderBond(doc, work.secondBond) : null) : null,
    h(doc, 'div', { class: 'work-steps' }, ...work.steps.map((s, i) => (i < (work.upTo ?? work.steps.length) ? renderTokens(doc, s, 'step') : emptied(renderTokens(doc, s, 'step later'))))),
  );
}

/** The number pad: every whole number from `min` to `max`, or every `step`-th (the tens pad: 10, 20 … 90). */
export interface Pad {
  readonly min: number;
  readonly max: number;
  readonly step?: number;
}

/** The keys of a pad, in order. */
export function padValues(p: Pad): number[] {
  const step = p.step ?? 1;
  if (!(step > 0) || !Number.isFinite(step)) throw new RangeError(`a pad's step must be a positive number, not ${p.step}`);
  const values: number[] = [];
  for (let v = p.min; v <= p.max; v += step) values.push(v);
  return values;
}

export interface Decor {
  /** The theme's character, cheering, drawn small on the celebration (the app supplies it). */
  readonly cheer: (doc: Document) => Element;
  /** The same character, calm: who waits to cross in Bridge builder. */
  readonly wait?: (doc: Document) => Element;
}

/** A number written over: small and crossed out above the token, for the eye only. */
function wasOf(doc: Document, was: number | null | undefined): HTMLElement | null {
  if (was === undefined) return null;
  return was === null ? h(doc, 'span', { class: 'was room', 'aria-hidden': 'true' }) : h(doc, 'span', { class: 'was', 'aria-hidden': 'true' }, String(was));
}

export function renderToken(doc: Document, t: Token): HTMLElement {
  switch (t.kind) {
    case 'num':
      return h(doc, 'span', { class: t.was === undefined ? 'tok num' : 'tok num has-was', 'data-label': t.label }, String(t.value), wasOf(doc, t.was));
    case 'op':
      return h(doc, 'span', { class: 'tok op' }, t.text);
    case 'box':
      return h(doc, 'span', { class: `tok box${t.was === undefined ? '' : ' has-was'}${t.asking ? ' asking' : ''}`, 'aria-label': t.asking ? 'missing number, asked now' : 'missing number', 'data-label': t.label }, wasOf(doc, t.was));
    case 'word':
      return h(doc, 'span', { class: 'tok word' }, t.text);
    case 'to':
      return h(doc, 'span', { class: 'tok to', 'aria-hidden': 'true' }, '→');
  }
}

export function renderTokens(doc: Document, list: readonly Token[], cls: string): HTMLElement {
  const labels = list.some((t) => (t.kind === 'num' || t.kind === 'box') && t.label !== undefined);
  return h(doc, 'div', { class: labels ? `${cls} labelled` : cls }, ...list.map((t) => renderToken(doc, t)));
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

/** How many keys a pad has. */
export const padSize = (p: Pad) => padValues(p).length;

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
  const values = padValues(p);
  const rows = padRows(values);
  return h(
    doc,
    'div',
    // The tens pad's keys are written in the tens colour, as the tens and ones pad's tens row is.
    { class: p.step === 10 ? 'pad tens-pad' : 'pad', 'data-size': values.length },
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
export function renderCelebration(doc: Document, maths: readonly Token[] | Work, decor: Decor): HTMLElement {
  const isWork = !Array.isArray(maths);
  const line = isWork ? renderWork(doc, maths as Work, 'maths work') : renderTokens(doc, maths as readonly Token[], 'maths');
  [...line.querySelectorAll('.tok')].forEach((t, i) => (t as HTMLElement).style.setProperty('--i', String(i)));
  return h(
    doc,
    'div',
    { class: isWork ? 'celebrate with-work' : 'celebrate' },
    h(doc, 'span', { class: 'critter', 'aria-hidden': 'true' }, h(doc, 'span', { class: 'rainbow' }), decor.cheer(doc)),
    line,
  );
}
