/**
 * PROTOTYPE: which arrangement a game view draws its wide pictures in (src/pictures/arrangement.ts), read
 * from the screen at render time. Upright on a phone (the phone.css upright query), `stacked`; within 100,
 * a screen too short for the stacked picture draws `rows` instead. Everywhere else, and wherever
 * `matchMedia` is missing (the tests' happy-dom), `wide`: today's pictures, byte for byte.
 *
 * Read once per render: a phone turned mid-question keeps its arrangement until the next render.
 */
import type { Arrangement } from '../../pictures';

/** The phone upright layout's own query (src/app/phone.css). */
export const PHONE_UPRIGHT = '(orientation: portrait) and (max-width: 600px)';
/** Upright screens at least this tall stack the within-100 pictures; shorter ones draw them in `rows`. */
export const TALL_ENOUGH = '(min-height: 700px)';

function matches(doc: Document, query: string): boolean {
  const view = doc.defaultView;
  return typeof view?.matchMedia === 'function' && view.matchMedia(query).matches === true;
}

/** `stacked` upright on a phone, else `wide`. */
export function pictureArrangement(doc: Document): Arrangement {
  return matches(doc, PHONE_UPRIGHT) ? 'stacked' : 'wide';
}

/** For a within-100 picture with a second place: `stacked` upright on a tall enough phone, `rows` on a shorter one, else `wide`. */
export function within100Arrangement(doc: Document): Arrangement {
  if (!matches(doc, PHONE_UPRIGHT)) return 'wide';
  return matches(doc, TALL_ENOUGH) ? 'stacked' : 'rows';
}

/**
 * The picture panel's attributes for an arrangement: today's class alone when `wide`; otherwise the class
 * `stacked` and the drawing's proportions (`--r`, its viewBox width over height), which phone.css sizes it by.
 */
export function panelAttrs(cls: string, svg: SVGSVGElement, arrangement: Arrangement): Record<string, string> {
  if (arrangement === 'wide') return { class: cls };
  const [, , w = 1, h = 1] = (svg.getAttribute('viewBox') ?? '0 0 1 1').split(/\s+/).map(Number);
  return { class: arrangement === 'rows' ? `${cls} stacked rows` : `${cls} stacked`, style: `--r: ${(w / h).toFixed(4)}` };
}
