/**
 * The child's planks: a plank key lays one, a tap on a laid plank or Undo takes one away. Check carries what the planks
 * make (BRIDGE_RESULT) as its key's value, so the app answers with it as with any pad key.
 *
 * The app draws the question again whenever the runner's state changes and hands back what was kept, so the planks stay
 * through the help, and the first bridge through the second.
 */
import { BRIDGE_RESULT } from '../../engine';
import { drawBridge, judgeBridge, shownWay, type BridgeBoard, type Planks } from '../../pictures';
import type { GameControl } from '../registry';
import type { Presentation } from './present';

/** What the child has made of a question so far. */
export interface Building {
  /** The bridges finished, the child's own or, after two misses, the game's. */
  readonly ways: readonly Planks[];
  /** The planks of the bridge being built. */
  readonly planks: Planks;
  /** The planks as they were checked and missed: the miss is picked out on these, and goes for good once they change. */
  readonly missed?: Planks;
}

const NOTHING: Building = { ways: [], planks: [] };

export function attachBuilding(root: HTMLElement, before: unknown): GameControl | null {
  const place = root.querySelector<HTMLElement>('.br-board');
  const svg = place?.querySelector<SVGSVGElement>('svg.bridge');
  if (!place || !svg) return null;
  const doc = root.ownerDocument;
  const board = { gap: Number(place.dataset.gap), most: Number(place.dataset.most) } as BridgeBoard;
  const mode = place.dataset.mode as Presentation['mode'];
  const laid = place.dataset.laid === 'true';
  let made = (before as Building | undefined) ?? NOTHING;
  // A bridge the runner has gone past is finished: the child's planks if they fit, else the game's.
  while (made.ways.length < Number(place.dataset.ways)) {
    const last = made.ways.at(-1) ?? null;
    made = { ways: [...made.ways, judgeBridge(board, made.planks, last) === 'fits' ? made.planks : shownWay(board, last)], planks: [] };
  }
  const kept = () => made;
  const building = mode === 'build' || mode === 'help';
  if (!building) {
    const planks = mode === 'still' ? made.planks : made.ways.at(-1)!;
    svg.replaceChildren(...drawBridge(doc, { board, planks, laid, ways: made.ways }));
    return { kept, detach: () => undefined };
  }

  const helped = mode === 'help';
  if (helped && !made.missed) made = { ...made, missed: made.planks };
  const lay = [...root.querySelectorAll<HTMLButtonElement>('[data-lay]')];
  const undo = root.querySelector<HTMLButtonElement>('[data-tool="undo"]')!;
  const check = root.querySelector<HTMLButtonElement>('.br-check')!;
  const change = (planks: Planks) => {
    made = { ...made, planks };
    paint();
  };
  const paint = () => {
    const { planks, ways, missed } = made;
    svg.replaceChildren(...drawBridge(doc, { board, planks, laid, ways, mark: helped && planks === missed }));
    for (const b of lay) b.disabled = planks.length >= board.most;
    undo.disabled = planks.length === 0;
    check.disabled = planks.length < 2;
    if (check.disabled) delete check.dataset.value;
    else check.dataset.value = String(BRIDGE_RESULT[judgeBridge(board, planks, ways.at(-1) ?? null)]);
  };
  paint();

  const onClick = (e: Event) => {
    const target = e.target as Element;
    const key = target.closest<HTMLButtonElement>('[data-lay]');
    const on = target.closest<SVGElement>('[data-plank]');
    if (key && !key.disabled) change([...made.planks, Number(key.dataset.lay)]);
    else if (on) change(made.planks.filter((_, i) => i !== Number(on.getAttribute('data-plank'))));
    else if (target.closest('[data-tool="undo"]') && !undo.disabled) change(made.planks.slice(0, -1));
  };
  const game = place.closest<HTMLElement>('.bridge-builder')!;
  game.addEventListener('click', onClick);
  return { kept, detach: () => game.removeEventListener('click', onClick) };
}
