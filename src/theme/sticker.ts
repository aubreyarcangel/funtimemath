/**
 * The bold-sticker style both worlds are drawn in (owner's choice, issue #19,
 * direction B): thick ink outlines, flat bright fills with a shine, a white
 * sticker edge and a soft drop. What every sticker drawing shares lives here.
 */
import { svg } from './sky';

/** The ink every outline is drawn in. Far from the tens and ones colours (tested). */
export const INK = '#2b2340';

/**
 * The sticker's soft drop, defined inside the drawing that uses it (ids are made
 * unique per copy by the app). Returns the defs and the url() to use.
 */
export function stickerDrop(themeId: string): { readonly defs: string; readonly url: string } {
  const id = `${themeId}-sticker`;
  return {
    defs: `<defs><filter id="${id}" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="4" stdDeviation="2" flood-color="${INK}" flood-opacity=".25"/></filter></defs>`,
    url: `url(#${id})`,
  };
}

/** A whole sticker drawing: the drop's defs, then the body, which uses the url. */
export function stickerSvg(themeId: string, viewBox: string, fit: string, body: (url: string) => string): string {
  const drop = stickerDrop(themeId);
  return svg(viewBox, fit, drop.defs + body(drop.url));
}

/** An outlined shape's attributes: a fill, and the ink line round it. */
export const inked = (fill: string, width = 5) => `fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round"`;

/** A puffy, flat-bottomed cloud outlined in ink, about 170 × 70, its foot centred on (x, y). */
export function stickerCloud(x: number, y: number, s: number, fill = '#ffffff'): string {
  return `<path transform="translate(${x} ${y}) scale(${s}) translate(-220 -170)" d="M136 168C122.7 164 136.3 153.3 140 148C143.7 142.7 152.7 141 158 136C163.3 131 165.7 123.3 172 118C178.3 112.7 187.3 106.7 196 104C204.7 101.3 215.3 100.3 224 102C232.7 103.7 242 109.3 248 114C254 118.7 254.3 127 260 130C265.7 133 275.3 129.3 282 132C288.7 134.7 296 140 300 146C304 152 319.3 163.7 306 168C292.7 172.3 248.3 172 220 172C191.7 172 149.3 172 136 168Z" ${inked(fill)}/>`;
}

/** A five-leaf fan of outlined leaves rising from (x, y). */
export function stickerBush(x: number, y: number, s: number, fill: string): string {
  const leaf = (dx: number, dy: number, ry: number, turn: number) =>
    `<ellipse cx="${dx}" cy="${dy}" rx="13.5" ry="${ry}" transform="rotate(${turn} ${dx} ${dy})" ${inked(fill)}/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${leaf(46, -16, 38, 70)}${leaf(34, -32, 38, 40)}${leaf(18, -48, 45.5, 10)}${leaf(-3, -39, 38, -20)}${leaf(-19, -27, 38, -50)}</g>`;
}

/** A small outlined dot: a flower head in the grass. */
export const stickerDot = (x: number, y: number, fill: string, r = 12) => `<circle cx="${x}" cy="${y}" r="${r}" ${inked(fill)}/>`;

/** A four-pointed twinkle outlined in ink. */
export function stickerTwinkle(x: number, y: number, r: number, fill: string): string {
  const k = r * 0.18;
  return `<path d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z" ${inked(fill, 3)}/>`;
}

/**
 * The same sticker drawing with its soft drop drawn as a shape instead of a filter:
 * a copy of the white edge in the ink, 4 down at a quarter strength (the filter's
 * offset and strength, without the blur). For drawings that move all the time,
 * such as the play break's floaters, so no filter is recomputed while they move.
 * The drawing has no ids left, so it can repeat on a page as it is.
 */
export function flatSticker(markup: string): string {
  const text = markup.replace(/<defs><filter id="[^"]+"[^>]*>.*?<\/filter><\/defs>/g, '');
  const open = /<g filter="url\(#[^)]+\)">/g;
  let out = '';
  let last = 0;
  for (let m = open.exec(text); m; m = open.exec(text)) {
    const from = m.index + m[0].length;
    // The group's own closing tag: count the groups opened inside it.
    const tags = /<g\b[^>]*>|<\/g>/g;
    tags.lastIndex = from;
    let depth = 1;
    let end = -1;
    for (let t = tags.exec(text); t; t = tags.exec(text)) {
      if (t[0] === '</g>') depth--;
      else if (!t[0].endsWith('/>')) depth++;
      if (depth === 0) {
        end = t.index;
        break;
      }
    }
    if (end < 0) throw new Error('flatSticker: a filtered group is not closed');
    const edge = text.slice(from, end);
    const drop = edge.replace(/(fill|stroke)="#fff"/g, `$1="${INK}"`);
    out += `${text.slice(last, m.index)}<g transform="translate(0 4)" opacity=".25">${drop}</g><g>${edge}</g>`;
    last = end + '</g>'.length;
    open.lastIndex = last;
  }
  return out + text.slice(last);
}
