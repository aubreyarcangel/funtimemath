/**
 * Which arrangement each picture is drawn in (src/pictures/arrangement.ts), chosen here and nowhere else, from
 * the screen alone (owner decisions 3 and 4 of issue #102, 2026-11-14; docs/app/62).
 *
 * - On a phone held upright (phone.css's upright query), the wide pictures are `stacked`: two ten frames, Bond
 *   builder's split, make-ten and five and five, subtracting across 10, ten frames to 100, the tens and ones
 *   picture. A within-100 picture with a second place (87 + 7, 25 − 6, a shift) is `stacked` on a screen at
 *   least 700 px tall and `rows` on a shorter one.
 * - Everywhere else, and wherever `matchMedia` is missing, `wide`: the pictures as the iPad draws them.
 * - A picture of one frame (five or ten), and Match maker's strips (decision 5), are never rearranged.
 *
 * A game view asks at render time. The app redraws the question on screen when the answer changes (a phone
 * turned), through `watchArrangement`, but never during a move or a flash (app.ts).
 */
import type { Arrangement } from '../../pictures';

/** The phone upright layout's own query (src/app/phone.css). */
export const PHONE_UPRIGHT = '(orientation: portrait) and (max-width: 600px)';
/**
 * Upright screens at least this tall stack the within-100 pictures with a second place; shorter ones draw them
 * in `rows`, whose counters are larger there (docs/app/62 has the measurements and the reason for 700).
 */
export const TALL_ENOUGH = '(min-height: 700px)';

/** The pictures a game view draws, by how they may be rearranged. */
export type ArrangedPicture =
  | 'one-frame'
  | 'two-ten-frames'
  | 'frames-to-100'
  | 'split'
  | 'make-ten'
  | 'five-and-five'
  | 'take-across-ten'
  | 'tens-and-ones'
  /** Grade 2: three numbers on three ten frames; numbers in rows, tens and ones. */
  | 'ten-pair'
  | 'places'
  /** Within 100 with a second place beside the working frame: 87 + 7, 25 − 6, a shift. */
  | 'within-100-placed';

/** How each picture is drawn upright on a phone: never rearranged, stacked, or stacked only when tall enough. */
export const UPRIGHT_RULE: Readonly<Record<ArrangedPicture, 'wide' | 'stacked' | 'stacked-if-tall'>> = {
  'one-frame': 'wide',
  'two-ten-frames': 'stacked',
  'frames-to-100': 'stacked',
  split: 'stacked',
  'make-ten': 'stacked',
  'five-and-five': 'stacked',
  'take-across-ten': 'stacked',
  'tens-and-ones': 'stacked',
  'ten-pair': 'stacked',
  places: 'stacked',
  'within-100-placed': 'stacked-if-tall',
};

/** Both queries the choice reads, for a watcher. */
const QUERIES = [PHONE_UPRIGHT, TALL_ENOUGH] as const;

function matches(doc: Document, query: string): boolean {
  const view = doc.defaultView;
  return typeof view?.matchMedia === 'function' && view.matchMedia(query)?.matches === true;
}

/** The arrangement `picture` is drawn in on this screen now. */
export function arrangementFor(doc: Document, picture: ArrangedPicture): Arrangement {
  const rule = UPRIGHT_RULE[picture];
  if (rule === 'wide' || !matches(doc, PHONE_UPRIGHT)) return 'wide';
  if (rule === 'stacked') return 'stacked';
  return matches(doc, TALL_ENOUGH) ? 'stacked' : 'rows';
}

/**
 * Calls `changed` whenever the screen crosses a line the choice reads (upright on a phone, 700 px tall). Returns
 * the call that stops watching. Watches nothing where `matchMedia`, or a query's change event, is missing.
 */
export function watchArrangement(doc: Document, changed: () => void): () => void {
  const view = doc.defaultView;
  if (typeof view?.matchMedia !== 'function') return () => {};
  const lists = QUERIES.map((q) => view.matchMedia(q)).filter((l): l is MediaQueryList => typeof l?.addEventListener === 'function');
  const onChange = () => changed();
  for (const l of lists) l.addEventListener('change', onChange);
  return () => {
    for (const l of lists) l.removeEventListener('change', onChange);
  };
}

/**
 * The picture panel's attributes for an arrangement: the class alone when `wide`, as before arrangements
 * existed; otherwise the class `stacked` (and `rows`) and the drawing's proportions (`--r`, its viewBox width
 * over height), which phone.css sizes the panel by.
 */
export function panelAttrs(cls: string, svg: SVGSVGElement, arrangement: Arrangement): Record<string, string> {
  if (arrangement === 'wide') return { class: cls };
  const [, , w = 1, h = 1] = (svg.getAttribute('viewBox') ?? '0 0 1 1').split(/\s+/).map(Number);
  return { class: arrangement === 'rows' ? `${cls} stacked rows` : `${cls} stacked`, style: `--r: ${(w / h).toFixed(4)}` };
}
