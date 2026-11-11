/**
 * The SVG helpers every drawing is built with: a complete <svg>, and gradients
 * for the places that use them. Everything is inline SVG markup: nothing is
 * fetched and nothing animates by itself.
 */

type Attrs = Record<string, string | number>;
const attrs = (a: Attrs) =>
  Object.entries(a)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join('');

/** A complete <svg> with a viewBox and how it fits its box. */
export function svg(viewBox: string, fit: string, body: string, extra: Attrs = {}): string {
  // No whitespace between tags: the markup is written across lines, but carries no text.
  const tight = body.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
  return `<svg viewBox="${viewBox}" preserveAspectRatio="${fit}" aria-hidden="true" focusable="false"${attrs(extra)}>${tight}</svg>`;
}

/** Gradient stops: [offset, colour] or [offset, colour, opacity]. */
type Stop = readonly [number, string] | readonly [number, string, number];
const stops = (list: readonly Stop[]) =>
  list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');

/** A radial gradient lit from the upper left (the style's soft modelling). */
export function radial(id: string, list: readonly Stop[], at: Attrs = { cx: 0.45, cy: 0.32, r: 0.72, fx: 0.4, fy: 0.22 }): string {
  return `<radialGradient id="${id}"${attrs(at)}>${stops(list)}</radialGradient>`;
}

export function linear(id: string, list: readonly Stop[], at: Attrs = { x1: 0, y1: 0, x2: 0, y2: 1 }): string {
  return `<linearGradient id="${id}"${attrs(at)}>${stops(list)}</linearGradient>`;
}
