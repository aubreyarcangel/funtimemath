/**
 * The child's cuts: a tap on the shape makes one, a press near a line picks it up and moves it, Undo takes the last
 * one away and Turn changes the way the next one runs. Check carries what the cuts make (CUT_RESULT) as its key's
 * value, so the app answers with it as with any pad key.
 *
 * The app draws the question again whenever the runner's state changes and hands back what was kept, so the lines
 * stay through the prompt, the help and the naming.
 */
import { CUT_RESULT, type CutResult } from '../../engine';
import { CUT_BOX, MOST_CUTS, angleAt, cutAt, drawCuts, farFrom, guideCuts, judgeCuts, onWhole, settleCut, standardCuts, tidyCuts, type Cut, type CutBoard, type CutVerdict } from '../../pictures';
import type { GameControl } from '../registry';
import type { Presentation } from './present';

/** What the child has made of a question so far. */
export interface Cutting {
  /** In the order they were made, so Undo takes the last. */
  readonly cuts: readonly Cut[];
  /** The next cut of a square runs across. */
  readonly across: boolean;
  /** The cuts as they were checked and missed: what helps is drawn on these, and goes for good once a line moves. */
  readonly missed?: readonly Cut[];
}

const NOTHING: Cutting = { cuts: [], across: false };
const RESULT: Readonly<Record<CutVerdict, CutResult>> = { equal: CUT_RESULT.equal, unequal: CUT_RESULT.unequal, 'other-count': CUT_RESULT.otherCount };
/** How near a press must be to a line to pick it up, and to a guide dot to land on it, in the drawing's units. */
const REACH = 20;
const TO_DOT = 14;

/** Where a pointer is on the drawing, whose box is fitted into the element's. Null with no layout. */
function pointIn(svg: Element, e: { readonly clientX: number; readonly clientY: number }): [number, number] | null {
  const r = svg.getBoundingClientRect();
  const scale = Math.min(r.width / CUT_BOX.width, r.height / CUT_BOX.height);
  if (!(scale > 0)) return null;
  return [(e.clientX - r.left - (r.width - scale * CUT_BOX.width) / 2) / scale, (e.clientY - r.top - (r.height - scale * CUT_BOX.height) / 2) / scale];
}

export function attachCutting(root: HTMLElement, before: unknown): GameControl | null {
  const place = root.querySelector<HTMLElement>('.ec-board');
  const svg = place?.querySelector<SVGSVGElement>('svg.cuts');
  if (!place || !svg) return null;
  const doc = root.ownerDocument;
  const board = { whole: place.dataset.whole, parts: Number(place.dataset.parts), size: Number(place.dataset.size) } as CutBoard;
  const mode = place.dataset.mode as Presentation['mode'];
  let made = (before as Cutting | undefined) ?? NOTHING;
  let held: { readonly pointer: number; readonly at: number } | null = null;
  /** The cuts with the held line let go. */
  const letGo = (): Cutting => (held ? { ...made, cuts: settleCut(board, made.cuts, held.at) } : made);
  const kept = letGo;

  if (mode === 'shown') return { kept, detach: () => undefined };
  if (mode === 'parts') {
    const cuts = judgeCuts(board, made.cuts) === 'equal' ? tidyCuts(board, made.cuts) : standardCuts(board);
    svg.replaceChildren(...drawCuts(doc, { board, cuts, cutting: false }));
    return { kept, detach: () => undefined };
  }

  const helped = mode === 'help';
  const undo = root.querySelector<HTMLButtonElement>('[data-tool="undo"]');
  const turn = root.querySelector<HTMLButtonElement>('[data-tool="turn"]');
  const check = root.querySelector<HTMLButtonElement>('.ec-check');
  if (helped && !made.missed) made = { ...made, missed: made.cuts };
  const paint = () => {
    const { cuts, across, missed } = made;
    // As if the held line were let go here, so Check says what is seen.
    const verdict = judgeCuts(board, letGo().cuts);
    const mark = !helped || cuts !== missed ? null : verdict === 'unequal' ? 'sizes' : 'count';
    svg.replaceChildren(...drawCuts(doc, { board, cuts, cutting: true, guides: helped, across, mark }));
    if (undo) undo.disabled = cuts.length === 0;
    turn?.setAttribute('aria-label', across ? 'Next cut goes across. Turn it.' : 'Next cut goes down. Turn it.');
    turn?.toggleAttribute('data-across', across);
    if (!check) return;
    check.disabled = cuts.length === 0;
    if (cuts.length > 0) check.dataset.value = String(RESULT[verdict]);
    else delete check.dataset.value;
  };
  paint();
  if (mode === 'still') return { kept, detach: () => undefined };

  const alongOf = (): 'x' | 'y' => (made.across ? 'y' : 'x');
  /** The cut meant by a point, for the line at `i`: on a guide dot, when one is near and has no other line on it. */
  const meant = (on: 'x' | 'y', x: number, y: number, i: number): Cut => {
    const c = cutAt(board, on, x, y);
    if (!helped) return c;
    // On a circle, the dot on the finger's own side, so the handle stays under it.
    const beside = (g: Cut) => g.on === c.on && (g.on !== 'turn' || Math.cos(((g.at - angleAt(x, y)) * Math.PI) / 180) > 0);
    const free = (g: Cut) => {
      const there = made.cuts.map((o, j) => (j === i ? g : o));
      const all = i < there.length ? there : [...there, g];
      return settleCut(board, all, i) === all;
    };
    return guideCuts(board, made.cuts, made.across).find((g) => beside(g) && farFrom(board, g, x, y) < TO_DOT && free(g)) ?? c;
  };
  const down = (e: PointerEvent) => {
    const p = held ? null : pointIn(svg, e);
    if (!p || !onWhole(board, ...p)) return;
    e.preventDefault();
    const near = made.cuts.map((c, i) => ({ i, d: farFrom(board, c, ...p) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < REACH) held = { pointer: e.pointerId, at: near.i };
    else {
      if (made.cuts.length >= MOST_CUTS) return;
      held = { pointer: e.pointerId, at: made.cuts.length };
      made = { ...made, cuts: [...made.cuts, meant(alongOf(), ...p, made.cuts.length)] };
      paint();
    }
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      // A pointer that has already gone: its line stays where it was put.
    }
  };
  const move = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.pointer) return;
    const p = pointIn(svg, e);
    if (!p) return;
    const { at } = held;
    made = { ...made, cuts: made.cuts.map((c, i) => (i === at ? meant(c.on === 'y' ? 'y' : 'x', ...p, i) : c)) };
    paint();
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== held?.pointer) return;
    made = letGo();
    held = null;
    paint();
  };
  const onUndo = () => {
    // A line held on top of another goes first: that is the undoing.
    const settled = letGo();
    held = null;
    made = settled.cuts.length < made.cuts.length ? settled : { ...made, cuts: made.cuts.slice(0, -1) };
    paint();
  };
  const onTurn = () => {
    made = { ...made, across: !made.across };
    paint();
  };
  svg.addEventListener('pointerdown', down);
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  undo?.addEventListener('click', onUndo);
  turn?.addEventListener('click', onTurn);
  return {
    kept,
    detach() {
      svg.removeEventListener('pointerdown', down);
      svg.removeEventListener('pointermove', move);
      svg.removeEventListener('pointerup', up);
      svg.removeEventListener('pointercancel', up);
      undo?.removeEventListener('click', onUndo);
      turn?.removeEventListener('click', onTurn);
    },
  };
}
