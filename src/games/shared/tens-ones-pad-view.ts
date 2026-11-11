/**
 * The tens and ones pad's DOM (the picking rule is tens-ones-pad.ts): a tens
 * row with a readout, and a ones row. Pure DOM building and one click
 * listener; no theme, no timers. Make-ten mover answers a total above 20 on
 * it; the app attaches it (app.ts).
 *
 * Its keys are the number pad's keys (`num-btn`: the same look and the same
 * press), with `data-row` and `data-key` instead of `data-value`, so the 0 to 20
 * pad's handler, which reads `data-value`, never takes one of them as a total.
 * A picked key stays picked by colour alone; nothing moves but the press.
 *
 * It takes the 0 to 20 pad's place exactly: two rows of keys of that pad's
 * size, sharing a row as its eleven keys do, so it is as tall, its keys are as
 * big, and the character stands as it does over that pad. The tens row is nine
 * keys and the readout, two keys wide; the ones row is ten keys. Its height
 * comes from its class alone, so the hidden pad, the same element with `off`, is
 * exactly as tall as the shown one and nothing above it moves (checked by
 * tens-ones-pad-layout.test.ts).
 */
import { h } from '../../ui/dom';
import { NO_PICK, ONES_KEYS, TENS_KEYS, pickKey, pickTotal, type PadRow, type TensOnesPick } from './tens-ones-pad';
import { PAD_LAYOUT, padButtonWidth } from './view';

/** The pad's layout numbers; app/styles.css uses the same ones (tested). */
export const TENS_ONES_PAD_LAYOUT = {
  /** Keys share a row as the 0 to 20 pad's eleven do. */
  columns: PAD_LAYOUT.maxPerRow,
  /** The readout's width, in keys (with the gap between them). */
  readoutColumns: 2,
  /** The same key height as the 0 to 20 pad's. */
  keyHPx: 76,
} as const;

/** The width of one key at this viewport width: the 0 to 20 pad's key width. */
export function tensOnesKeyWidth(viewportPx: number): number {
  return padButtonWidth(viewportPx, TENS_ONES_PAD_LAYOUT.columns);
}

/** The readout's width at this viewport width. */
export function tensOnesReadoutWidth(viewportPx: number): number {
  const n = TENS_ONES_PAD_LAYOUT.readoutColumns;
  return n * tensOnesKeyWidth(viewportPx) + (n - 1) * PAD_LAYOUT.gapPx;
}

function keyRow(doc: Document, row: PadRow, values: readonly number[], ...after: Node[]): HTMLElement {
  return h(
    doc,
    'div',
    { class: `pad-row ${row}-row` },
    ...values.map((v) => h(doc, 'button', { class: 'num-btn', type: 'button', 'data-row': row, 'data-key': v, 'aria-pressed': 'false' }, String(v))),
    ...after,
  );
}

/**
 * The pad showing this pick, or (null) its empty place while nothing is asked.
 * The pad is always the same two complete rows; only the picks and the readout change.
 */
export function renderTensOnesPad(doc: Document, pick: TensOnesPick | null): HTMLElement {
  if (!pick) return h(doc, 'div', { class: 'pad tens-ones-pad off', 'aria-hidden': 'true' });
  const slot = (name: string) => h(doc, 'span', { class: `slot ${name}-slot`, 'data-slot': name });
  // "90 and 4", then, once both are picked, "make 94" under it (its place kept until then).
  const readout = h(
    doc,
    'div',
    { class: 'tens-ones-readout', 'aria-live': 'polite' },
    h(doc, 'span', { class: 'line' }, slot('tens'), h(doc, 'span', { class: 'word' }, 'and'), slot('ones')),
    h(doc, 'span', { class: 'line sum' }, h(doc, 'span', { class: 'word' }, 'make'), slot('total')),
  );
  const pad = h(doc, 'div', { class: 'pad tens-ones-pad' }, keyRow(doc, 'tens', TENS_KEYS, readout), keyRow(doc, 'ones', ONES_KEYS));
  paintTensOnesPad(pad, pick);
  return pad;
}

/** Shows a pick on a drawn pad, in place: the same keys, nothing redrawn. */
export function paintTensOnesPad(pad: HTMLElement, pick: TensOnesPick): void {
  for (const b of pad.querySelectorAll<HTMLElement>('button[data-row]')) {
    const picked = pick[b.dataset.row as PadRow] === Number(b.dataset.key);
    b.setAttribute('aria-pressed', String(picked));
  }
  const total = pickTotal(pick);
  const fill = (name: string, value: number | null) => {
    const s = pad.querySelector<HTMLElement>(`.tens-ones-readout [data-slot="${name}"]`);
    if (!s) return;
    s.textContent = value === null ? '' : String(value);
    s.toggleAttribute('data-empty', value === null);
  };
  fill('tens', pick.tens);
  fill('ones', pick.ones);
  fill('total', total);
  pad.querySelector('.tens-ones-readout')?.toggleAttribute('data-answered', total !== null);
}

/** The key a tap landed on, or null for anywhere else. */
export function tensOnesKeyOf(target: Element | null): { row: PadRow; value: number } | null {
  const b = target?.closest<HTMLElement>('button[data-row][data-key]');
  if (!b) return null;
  const row = b.dataset.row;
  if (row !== 'tens' && row !== 'ones') return null;
  return { row, value: Number(b.dataset.key) };
}

export interface TensOnesPadControl {
  /** The pick so far. */
  readonly pick: TensOnesPick;
  /** A fresh pick, for the next question or a fix: nothing picked, the readout empty. */
  reset(): void;
  /** Stops listening. */
  detach(): void;
}

/**
 * Listens for taps on a drawn pad and calls `onAnswer(tens + ones)` once, on
 * the tap that completes the pair. Starts from nothing picked, or from `start`
 * when the same question's pad is drawn again (the app redraws its screen
 * whenever the runner's state changes, for example when a prompt is heard,
 * and a half-made pick must not be lost then).
 */
export function attachTensOnesPad(pad: HTMLElement, onAnswer: (total: number) => void, start: TensOnesPick = NO_PICK): TensOnesPadControl {
  let pick = start;
  paintTensOnesPad(pad, pick);
  const onClick = (e: Event) => {
    const k = tensOnesKeyOf(e.target as Element | null);
    if (!k) return;
    const out = pickKey(pick, k.row, k.value);
    if (out.pick === pick) return;
    pick = out.pick;
    paintTensOnesPad(pad, pick);
    if (out.answer !== null) onAnswer(out.answer);
  };
  pad.addEventListener('click', onClick);
  return {
    get pick() {
      return pick;
    },
    reset() {
      pick = NO_PICK;
      paintTensOnesPad(pad, pick);
    },
    detach() {
      pad.removeEventListener('click', onClick);
    },
  };
}
