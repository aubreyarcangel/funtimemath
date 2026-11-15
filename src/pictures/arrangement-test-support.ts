/**
 * Test support for the arrangements (arrangement.ts): reads a drawn picture as what it shows, wherever its
 * pieces stand, so a stacked picture can be held to the wide one that the wide tests already hold. Not used by
 * the app.
 *
 * A picture's regions are read from the drawing itself: each frame's board, the working frame, a dashed place
 * or tray, the shifted ten, and each small ten (from its translate and scale). Every counter, "more" outline,
 * cover, revealed mark and gold tile is then written as the region it stands in and its box there (a cover or
 * tile by its offset from the region's corner, in boxes), and a moving piece also as where it starts (from its
 * --dx, --dy and, for a whole ten, --s about its transform-origin; Bond builder's part from --split-from and
 * --split-from-y): the box it starts on and, when it starts off that box's centre, by how much. Two
 * arrangements of one picture show the same thing when these lines are equal; `offCentre` gives the lines of a
 * piece that starts off its box's centre, which no arrangement may have.
 */

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Region extends Rect {
  readonly name: string;
  /** One box's side in this region: a fifth of its width (every region is five boxes wide). */
  readonly cell: number;
}

const num = (e: Element, a: string) => Number(e.getAttribute(a));
const round = (v: number) => Math.round(v * 1000) / 1000;

/** A small ten's (or any `translate(x y) scale(s)` group's) placing; null when the element has none. */
export function placing(e: Element): { x: number; y: number; scale: number } | null {
  const m = /translate\((-?[\d.]+)[ ,]+(-?[\d.]+)\)\s*scale\(([\d.]+)\)/.exec(e.getAttribute('transform') ?? '');
  return m ? { x: Number(m[1]), y: Number(m[2]), scale: Number(m[3]) } : null;
}

/** A point drawn inside `e` (its own coordinates), in the picture's coordinates: through every placing above it. */
function toPicture(e: Element, x: number, y: number): [number, number] {
  let [px, py] = [x, y];
  for (let a: Element | null = e; a && a.tagName.toLowerCase() !== 'svg'; a = a.parentElement) {
    const p = placing(a);
    if (p) [px, py] = [p.x + p.scale * px, p.y + p.scale * py];
  }
  return [px, py];
}

const rectOf = (r: Element): Rect => ({ x: num(r, 'x'), y: num(r, 'y'), width: num(r, 'width'), height: num(r, 'height') });
const inMoving = (e: Element) => e.closest('[style*="--dx"]') !== null;

/** Every region of a drawn picture, in document order. */
export function regionsOf(svg: SVGSVGElement): Region[] {
  const out: Region[] = [];
  const add = (name: string, r: Rect) => out.push({ name, ...r, cell: r.width / 5 });
  svg.querySelectorAll('[data-frame]').forEach((f) => {
    const board = f.querySelector(':scope > rect:not([data-box])');
    if (board && !inMoving(f)) add(`frame:${f.getAttribute('data-frame')}`, rectOf(board));
  });
  svg.querySelectorAll('[data-boxes] > rect:not([data-box])').forEach((b, i) => add(`frame:${i}`, rectOf(b)));
  svg.querySelectorAll('[data-working] > rect:not([data-box])').forEach((b) => add('working', rectOf(b)));
  svg.querySelectorAll('[data-place]').forEach((p) => add('place', rectOf(p)));
  svg.querySelectorAll('[data-tray]').forEach((p) => add(`tray:${p.getAttribute('data-tray')}`, rectOf(p)));
  svg.querySelectorAll('[data-shifted-ten] > g > rect:not([data-box]):not([data-highlight])').forEach((b) => add('shifted', rectOf(b)));
  svg.querySelectorAll('[data-small-ten]').forEach((t, i) => {
    const p = placing(t)!;
    add(`ten:${i}`, { x: p.x, y: p.y, width: 500 * p.scale, height: 200 * p.scale });
  });
  return out;
}

const inside = (r: Rect, x: number, y: number) => x > r.x && x < r.x + r.width && y > r.y && y < r.y + r.height;

/** Which region and box a point is in, as "frame:first 1 3"; the last region found wins (small tens are drawn last). */
function whereIs(regions: readonly Region[], x: number, y: number): string {
  const r = [...regions].reverse().find((g) => inside(g, x, y));
  if (!r) return `nowhere ${round(x)} ${round(y)}`;
  return `${r.name} ${Math.floor((y - r.y) / r.cell)} ${Math.floor((x - r.x) / r.cell)}`;
}

/** How far a start may stand from its box's centre and still be on it: rounding, well under one unit. */
export const ON_CENTRE = 0.01;

/**
 * Which region and box a moving piece starts from, as whereIs; and when it does not start on that box's
 * centre (within ON_CENTRE), how far off it is, as " off 0 40": the piece would jump or slide from beside it.
 */
function startIs(regions: readonly Region[], x: number, y: number): string {
  const at = whereIs(regions, x, y);
  const r = [...regions].reverse().find((g) => inside(g, x, y));
  if (!r) return at;
  const cx = r.x + (Math.floor((x - r.x) / r.cell) + 0.5) * r.cell;
  const cy = r.y + (Math.floor((y - r.y) / r.cell) + 0.5) * r.cell;
  const [ox, oy] = [x - cx, y - cy];
  return Math.abs(ox) > ON_CENTRE || Math.abs(oy) > ON_CENTRE ? `${at} off ${round(ox)} ${round(oy)}` : at;
}

/**
 * Where a point inside a moving piece starts: its --dx and --dy, and for a growing ten --s about its
 * transform-origin; or, for Bond builder's split, the part's --split-from (and, stacked, --split-from-y).
 */
function startOf(e: Element, x: number, y: number): [number, number] | null {
  const piece = e.closest('[style*="--dx"], [style*="--split-from"]');
  if (!piece) return null;
  const style = piece.getAttribute('style') ?? '';
  const v = (name: string) => {
    const m = new RegExp(`${name}:\\s*(-?[\\d.]+)`).exec(style);
    return m ? Number(m[1]) : null;
  };
  if (v('--dx') === null) return [x + v('--split-from')!, y + (v('--split-from-y') ?? 0)];
  const dx = v('--dx')!;
  const dy = v('--dy')!;
  const s = v('--s');
  if (s === null) return [x + dx, y + dy];
  const o = /transform-origin:\s*(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(style)!;
  const [ox, oy] = [Number(o[1]), Number(o[2])];
  return [ox + dx + s * (x - ox), oy + dy + s * (y - oy)];
}

/**
 * What a picture shows, as sorted lines, wherever its pieces stand. `slots`: places a moving piece may start
 * from that no region marks any more (where a small ten stood before it came down), named as given.
 */
export function shown(svg: SVGSVGElement, slots: readonly Region[] = []): string[] {
  const regions = regionsOf(svg);
  const lines: string[] = [];
  const motion = (e: Element) => (e.closest('.moving') ? ' moving' : e.closest('.held') ? ' held' : '');
  const from = (e: Element, x: number, y: number) => {
    const s = startOf(e, x, y);
    return s ? ` from ${startIs([...slots, ...regions], s[0], s[1])}` : '';
  };
  for (const c of svg.querySelectorAll('circle[data-cell]')) {
    const [x, y] = toPicture(c, num(c, 'cx'), num(c, 'cy'));
    lines.push(`${c.getAttribute('data-cell')} ${c.getAttribute('fill')} at ${whereIs(regions, x, y)}${from(c, x, y)}${motion(c)}`);
  }
  // A ring round a counter ("look at the bottom rows"): where it is, as a counter is.
  for (const c of svg.querySelectorAll('circle[data-outline]')) {
    const [x, y] = toPicture(c, num(c, 'cx'), num(c, 'cy'));
    lines.push(`outline at ${whereIs(regions, x, y)}${motion(c)}`);
  }
  const marks = svg.querySelectorAll('[data-cover] rect, rect[data-cover], [data-revealed] rect, rect[data-highlight]');
  for (const m of marks) {
    const r = rectOf(m);
    const [x, y] = toPicture(m, r.x + r.width / 2, r.y + r.height / 2);
    const kind = m.closest('[data-cover]') ? 'cover' : m.closest('[data-revealed]') ? 'revealed' : 'tile';
    const home = [...regions].reverse().find((g) => inside(g, x, y));
    // Round a small ten, or under a whole ten growing as it moves, a tile is as wide as the block's gap allows
    // (TensBlock's tile), which differs between arrangements: only where it is is compared.
    const growing = /--s:/.test(m.closest('[style*="--dx"]')?.getAttribute('style') ?? '');
    if (!home || home.name.startsWith('ten:') || growing) {
      lines.push(`${kind} ${growing ? 'under the growing ten on' : 'around'} ${home?.name ?? 'nothing'}${motion(m)}`);
      continue;
    }
    const [x0, y0] = toPicture(m, r.x, r.y);
    const at = [(x0 - home.x) / home.cell, (y0 - home.y) / home.cell, r.width / home.cell, r.height / home.cell].map(round).join(' ');
    lines.push(`${kind} on ${home.name} ${at}${from(m, x, y)}${motion(m)}`);
  }
  return lines.sort();
}

/** The lines of `shown` whose moving piece starts off the centre of its box, or in no box: empty when every move starts true. */
export const offCentre = (lines: readonly string[]): string[] => lines.filter((l) => / from (nowhere|.* off )/.test(l));

/** The picture's size, from its viewBox. */
export function sizeOf(svg: SVGSVGElement): { width: number; height: number } {
  const [, , width, height] = svg.getAttribute('viewBox')!.split(/\s+/).map(Number);
  return { width: width!, height: height! };
}

/**
 * Every pair of the picture's regions (and `extra` rects) that overlap or stand closer than `gap`, and every
 * one that does not lie inside the picture with room for a board's line (4 units) on each side. Empty when
 * nothing overlaps.
 */
export function crowded(svg: SVGSVGElement, extra: readonly (Rect & { name: string })[] = [], gap = 8): string[] {
  const all = [...regionsOf(svg), ...extra];
  const { width, height } = sizeOf(svg);
  const out: string[] = [];
  for (const r of all) if (r.x < 4 || r.y < 4 || r.x + r.width > width - 4 || r.y + r.height > height - 4) out.push(`${r.name} outside the picture`);
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i]!, all[j]!];
      const apart = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width), b.y - (a.y + a.height), a.y - (b.y + b.height));
      if (apart < gap) out.push(`${a.name} and ${b.name} ${round(apart)} apart`);
    }
  }
  return out;
}

/** The region of that name; throws when there is none. */
export function region(svg: SVGSVGElement, name: string): Region {
  const r = regionsOf(svg).find((g) => g.name === name);
  if (!r) throw new Error(`no region ${name}: ${regionsOf(svg).map((g) => g.name).join(', ')}`);
  return r;
}
