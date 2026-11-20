// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { BOND_BLANK, bondNum } from './bond';
import { capacity, type PictureKind } from './layout';
import { PARTS_GEOMETRY, PARTS_RING, PART_TINT, PART_TINT_RIM, layoutParts, partsBond, renderParts, ringOutline, type PartsLayout, type Point, type Rect } from './parts';
import { FRAME_LINE, HIGHLIGHT_FILL, ONES_COLOUR, RIM_WIDTH, TENS_COLOUR, WELL_FILL } from './render';

type Split = { kind: PictureKind; first: number; second: number; arrangement: 'wide' | 'stacked' };

/** Every split of every total the game asks, in each range: 2 to 5 on a five frame, 6 to 10 on a ten frame, 11 to 19 as ten and ones on two frames, both ways. */
function splits(): Split[] {
  const out: Split[] = [];
  for (let t = 2; t <= 5; t++) for (let a = 1; a < t; a++) out.push({ kind: 'five-frame', first: a, second: t - a, arrangement: 'wide' });
  for (let t = 6; t <= 10; t++) for (let a = 1; a < t; a++) out.push({ kind: 'ten-frame', first: a, second: t - a, arrangement: 'wide' });
  for (const arrangement of ['wide', 'stacked'] as const) for (let b = 1; b <= 9; b++) out.push({ kind: 'two-ten-frames', first: 10, second: b, arrangement });
  return out;
}
const SPLITS = splits();
const name = (s: Split) => `${s.kind} ${s.arrangement} ${s.first}+${s.second}`;
const lay = (s: Split) => layoutParts(s.kind, s.first, s.second, s.arrangement);

// Colour arithmetic (WCAG relative luminance, and hue).
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};
const hue = (hex: string) => {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};
const hueGap = (a: string, b: string) => {
  const d = Math.abs(hue(a) - hue(b)) % 360;
  return Math.min(d, 360 - d);
};

// Geometry for the rings.
function inside(p: Point, poly: readonly Point[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}
function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function distanceToOutline(p: Point, poly: readonly Point[]): number {
  return Math.min(...poly.map((a, i) => distanceToSegment(p, a, poly[(i + 1) % poly.length]!)));
}

/** The largest distance, in the picture's units (a box is 100), from a number's text to its own ring's line. */
const NUMBER_TO_RING = 30;
/** A number's text as a box: its estimated width, and from its baseline up the height of a digit. */
function numberBox(n: PartsLayout['numbers'][number]): Rect {
  const width = n.text.length * 0.62 * PARTS_GEOMETRY.numberFont;
  const height = 0.72 * PARTS_GEOMETRY.numberFont;
  return { x: n.anchor === 'start' ? n.x : n.x - width, y: n.y - height, width, height };
}
function distancePointToRect(p: Point, r: Rect): number {
  const dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.width));
  const dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.height));
  return Math.hypot(dx, dy);
}
/** From a box to a closed outline's line, walked in steps of a unit or less. */
function distanceRectToOutline(r: Rect, poly: readonly Point[]): number {
  let least = Infinity;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!;
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)));
    for (let k = 0; k <= steps; k++) least = Math.min(least, distancePointToRect({ x: a.x + ((b.x - a.x) * k) / steps, y: a.y + ((b.y - a.y) * k) / steps }, r));
  });
  return least;
}

/** The markup with every counter taken out: the counters group emptied. */
function withoutCounters(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.querySelector('[data-counters]')!.replaceChildren();
  return copy.outerHTML;
}
/** And apart from the rings' own shapes and the numbers' own place and text. */
function withoutCountersRingsAndNumbers(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.querySelector('[data-counters]')!.replaceChildren();
  for (const r of copy.querySelectorAll('[data-ring]')) r.setAttribute('d', '');
  for (const n of copy.querySelectorAll('[data-number]')) {
    n.setAttribute('x', '');
    n.setAttribute('y', '');
    n.setAttribute('text-anchor', '');
    n.textContent = '';
  }
  return copy.outerHTML;
}

describe('the frame with two parts (Many ways)', () => {
  it('lays out every split in the usual order, top row first, the first part and then the second straight after it', () => {
    for (const s of SPLITS) {
      const l = lay(s);
      expect(l.boxes, name(s)).toHaveLength(capacity(s.kind));
      expect(l.counters, name(s)).toHaveLength(s.first + s.second);
      expect(l.counters.filter((c) => c.part === 0), name(s)).toHaveLength(s.first);
      expect(l.counters.filter((c) => c.part === 1), name(s)).toHaveLength(s.second);
      l.counters.forEach((c, i) => {
        expect(c.part, `${name(s)} counter ${i}`).toBe(i < s.first ? 0 : 1);
        // The i-th counter sits in the i-th box: frame by frame, row by row, left to right.
        expect([c.frame, c.row, c.col], `${name(s)} counter ${i}`).toEqual([Math.floor(i / 10), Math.floor((i % 10) / 5), i % 5]);
        const b = l.boxes[i]!;
        expect([c.cx, c.cy], `${name(s)} counter ${i} in its box`).toEqual([b.x + b.size / 2, b.y + b.size / 2]);
      });
      expect(l.total).toBe(s.first + s.second);
      expect(l.parts).toEqual([s.first, s.second]);
    }
  });

  it('refuses what the game does not ask: an empty part, too many for the frame, and on two frames anything but a ten and some ones', () => {
    expect(() => layoutParts('five-frame', 0, 3)).toThrow(RangeError);
    expect(() => layoutParts('five-frame', 3, 3)).toThrow(RangeError);
    expect(() => layoutParts('ten-frame', 6, 5)).toThrow(RangeError);
    expect(() => layoutParts('ten-frame', 2.5, 3)).toThrow(RangeError);
    expect(() => layoutParts('two-ten-frames', 7, 6)).toThrow(RangeError);
    expect(() => layoutParts('two-ten-frames', 10, 0)).toThrow(RangeError);
    expect(() => layoutParts('two-ten-frames', 10, 10)).toThrow(RangeError);
  });

  it('tints the second part only, and never in a teen: there the ten is in the tens colour and the ones in the ones colour', () => {
    for (const s of SPLITS) {
      const l = lay(s);
      const teen = s.kind === 'two-ten-frames';
      expect(l.teen, name(s)).toBe(teen);
      for (const c of l.counters) expect(c.fill, `${name(s)} part ${c.part}`).toBe(teen ? (c.part === 0 ? 'tens' : 'ones') : c.part === 0 ? 'ones' : 'tint');
      const svg = renderParts(document, l, { help: false });
      const drawn = [...svg.querySelectorAll('[data-counters] circle[data-cell]')];
      expect(drawn, name(s)).toHaveLength(l.total);
      drawn.forEach((c, i) => {
        const part = i < s.first ? 0 : 1;
        expect(c.getAttribute('data-part')).toBe(String(part));
        const fill = teen ? (part === 0 ? TENS_COLOUR : ONES_COLOUR) : part === 0 ? ONES_COLOUR : PART_TINT;
        expect(c.getAttribute('fill'), `${name(s)} counter ${i}`).toBe(fill);
        if (fill === PART_TINT) expect(c.getAttribute('stroke'), 'the tint has the dark rim').toBe(PART_TINT_RIM);
      });
    }
  });

  it('the tint is the ones colour made clearly lighter: at least 3:1 against it, the same hue, a dark rim that holds on the well, far from the tens colour and the highlight gold', () => {
    expect(contrast(ONES_COLOUR, PART_TINT)).toBeGreaterThanOrEqual(3);
    expect(hueGap(ONES_COLOUR, PART_TINT)).toBeLessThanOrEqual(10);
    expect(contrast(PART_TINT_RIM, WELL_FILL)).toBeGreaterThanOrEqual(3);
    expect(hueGap(PART_TINT_RIM, ONES_COLOUR)).toBeLessThanOrEqual(10);
    expect(hueGap(PART_TINT, TENS_COLOUR)).toBeGreaterThanOrEqual(60);
    expect(hueGap(PART_TINT, HIGHLIGHT_FILL)).toBeGreaterThanOrEqual(60);
  });

  it('every counter is the same round counter at the same size, in its box; every box is drawn, the empty ones too', () => {
    for (const s of SPLITS) {
      const svg = renderParts(document, lay(s), { help: false });
      expect(svg.querySelectorAll('[data-boxes] [data-box]'), name(s)).toHaveLength(capacity(s.kind));
      const radii = new Set([...svg.querySelectorAll('[data-counters] circle[data-cell]')].map((c) => c.getAttribute('r')));
      expect([...radii], name(s)).toEqual([String(PARTS_GEOMETRY.counterRadius)]);
    }
  });

  it('the markup with the counters taken out is the same for every pair of parts of the same frame kind', () => {
    for (const kind of ['five-frame', 'ten-frame', 'two-ten-frames'] as const) {
      for (const arrangement of ['wide', 'stacked'] as const) {
        const same = SPLITS.filter((s) => s.kind === kind && s.arrangement === (kind === 'two-ten-frames' ? arrangement : 'wide'));
        const first = withoutCounters(renderParts(document, lay({ ...same[0]!, arrangement }), { help: false }));
        for (const s of same) expect(withoutCounters(renderParts(document, lay({ ...s, arrangement }), { help: false })), name(s)).toBe(first);
      }
    }
  });

  it('with the help drawn, the same again apart from the rings\' own shapes and the numbers', () => {
    for (const kind of ['five-frame', 'ten-frame', 'two-ten-frames'] as const) {
      for (const arrangement of ['wide', 'stacked'] as const) {
        const same = SPLITS.filter((s) => s.kind === kind && s.arrangement === (kind === 'two-ten-frames' ? arrangement : 'wide'));
        const first = withoutCountersRingsAndNumbers(renderParts(document, lay({ ...same[0]!, arrangement }), { help: true }));
        for (const s of same) expect(withoutCountersRingsAndNumbers(renderParts(document, lay({ ...s, arrangement }), { help: true })), name(s)).toBe(first);
      }
    }
  });

  it('as asked, holds no ring and no number; nothing moves or changes size when the help appears', () => {
    for (const s of SPLITS) {
      const l = lay(s);
      const plain = renderParts(document, l, { help: false });
      const help = renderParts(document, l, { help: true });
      expect(plain.querySelectorAll('[data-ring], [data-number]'), name(s)).toHaveLength(0);
      expect(help.querySelectorAll('[data-ring]'), name(s)).toHaveLength(2);
      expect(help.querySelectorAll('[data-number]'), name(s)).toHaveLength(2);
      expect(help.getAttribute('viewBox')).toBe(plain.getAttribute('viewBox'));
      expect(help.querySelector('[data-boxes]')!.outerHTML).toBe(plain.querySelector('[data-boxes]')!.outerHTML);
      expect(help.querySelector('[data-counters]')!.outerHTML).toBe(plain.querySelector('[data-counters]')!.outerHTML);
      // The help adds only its own two groups' contents, at the same place in the drawing.
      const strip = (svg: SVGSVGElement) => {
        const copy = svg.cloneNode(true) as SVGSVGElement;
        for (const g of copy.querySelectorAll('[data-rings], [data-numbers]')) g.replaceChildren();
        return copy.outerHTML;
      };
      expect(strip(help)).toBe(strip(plain));
    }
  });

  it('each ring holds every counter of its part, whole, and no counter of the other part and no empty box', () => {
    const counterOuter = PARTS_GEOMETRY.counterRadius * (1 + Math.max(RIM_WIDTH, PARTS_GEOMETRY.tintRimWidth) / 2);
    const clear = counterOuter + PARTS_GEOMETRY.ringWidth / 2 + 2;
    for (const s of SPLITS) {
      const l = lay(s);
      const outlines = l.rings.map((r) => ringOutline(r.points));
      for (const c of l.counters) {
        for (const part of [0, 1] as const) {
          const p = { x: c.cx, y: c.cy };
          const what = `${name(s)}: counter ${c.frame}/${c.row}/${c.col} of part ${c.part}, ring ${part}`;
          expect(inside(p, outlines[part]!), what).toBe(c.part === part);
          expect(distanceToOutline(p, outlines[part]!), `${what}: clear of the ring's ink`).toBeGreaterThanOrEqual(clear);
        }
      }
      for (const b of l.boxes.slice(l.total)) {
        for (const o of outlines) expect(inside({ x: b.x + b.size / 2, y: b.y + b.size / 2 }, o), `${name(s)}: an empty box`).toBe(false);
      }
    }
  });

  it('a part that wraps from the top row to the bottom row is one ring: one closed shape, even where its two rows do not touch', () => {
    // 4 and 2: the second part is the last box of the top row and the first of the bottom row.
    const l = layoutParts('ten-frame', 4, 2);
    const svg = renderParts(document, l, { help: true });
    const d = svg.querySelector('[data-ring="1"]')!.getAttribute('d')!;
    expect(d.match(/M/g), 'one shape').toHaveLength(1);
    expect(d.trim().endsWith('Z')).toBe(true);
    // Its ink keeps clear of the first part's ring, which runs just above the joining band.
    const [a, b] = l.rings.map((r) => ringOutline(r.points)) as [Point[], Point[]];
    expect(Math.min(...a.map((p) => distanceToOutline(p, b)))).toBeGreaterThanOrEqual(PARTS_GEOMETRY.ringWidth + 4);
  });

  it('the two rings never touch each other or the board\'s outline', () => {
    const g = PARTS_GEOMETRY;
    for (const s of SPLITS) {
      const l = lay(s);
      const [a, b] = l.rings.map((r) => ringOutline(r.points)) as [Point[], Point[]];
      expect(Math.min(...a.map((p) => distanceToOutline(p, b))), name(s)).toBeGreaterThanOrEqual(g.ringWidth + 4);
      for (const o of [a, b]) {
        for (const p of o) {
          // Its depth inside the board it is in (the deepest of the boards).
          const gap = Math.max(...l.boards.map((bd) => Math.min(p.x - bd.x, bd.x + bd.width - p.x, p.y - bd.y, bd.y + bd.height - p.y)));
          expect(gap, `${name(s)}: ring inside a board, clear of its outline`).toBeGreaterThanOrEqual(g.ringWidth / 2 + g.boardStroke / 2 + 4);
        }
      }
    }
  });

  it('the ring is the frame\'s ink, never the ones colour\'s "how many more" outline', () => {
    expect(PARTS_RING).toBe(FRAME_LINE);
    const svg = renderParts(document, layoutParts('ten-frame', 3, 6), { help: true });
    for (const r of svg.querySelectorAll('[data-ring]')) {
      expect(r.getAttribute('stroke')).toBe(FRAME_LINE);
      expect(r.getAttribute('fill')).toBe('none');
    }
  });

  it('writes each part\'s number with its own ring, for every split: beside it, within a stated distance, nearer its own ring than the other\'s, clear of counters and the board\'s outline, inside the picture', () => {
    const g = PARTS_GEOMETRY;
    const counterOuter = g.counterRadius * (1 + Math.max(RIM_WIDTH, g.tintRimWidth) / 2);
    for (const s of SPLITS) {
      const l = lay(s);
      const [one, two] = l.numbers;
      expect(one.text, name(s)).toBe(String(s.first));
      expect(two.text, name(s)).toBe(String(s.second));
      // The first part's number stands on the left of the frame, by the top row, in the order a bond is read.
      expect(one.anchor).toBe('end');
      expect(one.x, name(s)).toBeLessThan(Math.min(...l.boards.map((b) => b.x)) - g.boardStroke / 2);
      const outlines = l.rings.map((r) => ringOutline(r.points)) as [Point[], Point[]];
      for (const n of l.numbers) {
        const what = `${name(s)}: the number ${n.text} of part ${n.part}`;
        const box = numberBox(n);
        const own = distanceRectToOutline(box, outlines[n.part]);
        const other = distanceRectToOutline(box, outlines[1 - n.part]!);
        // With its ring: at most NUMBER_TO_RING from its ring's line, clear of its ink, and nearer it than the other ring.
        expect(own, `${what}: by its own ring`).toBeLessThanOrEqual(NUMBER_TO_RING);
        expect(own, `${what}: clear of its ring's ink`).toBeGreaterThanOrEqual(g.ringWidth / 2 + 8);
        expect(own, `${what}: nearer its own ring than the other`).toBeLessThan(other);
        for (const c of l.counters) expect(distancePointToRect({ x: c.cx, y: c.cy }, box), `${what}: clear of a counter`).toBeGreaterThanOrEqual(counterOuter + 4);
        for (const bd of l.boards) {
          const edge = [{ x: bd.x, y: bd.y }, { x: bd.x + bd.width, y: bd.y }, { x: bd.x + bd.width, y: bd.y + bd.height }, { x: bd.x, y: bd.y + bd.height }];
          expect(distanceRectToOutline(box, edge), `${what}: clear of the board's outline`).toBeGreaterThanOrEqual(g.boardStroke / 2 + 4);
        }
        expect(box.x, what).toBeGreaterThanOrEqual(0);
        expect(box.y, what).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, what).toBeLessThanOrEqual(l.width);
        expect(box.y + box.height, what).toBeLessThanOrEqual(l.height);
      }
    }
  });

  it('exports its size for each frame kind and arrangement; one frame is the same either way, two frames stand side by side or one above the other', () => {
    for (const s of SPLITS) {
      const l = lay(s);
      expect([l.width, l.height], name(s)).toEqual([PARTS_GEOMETRY[s.kind][s.arrangement].width, PARTS_GEOMETRY[s.kind][s.arrangement].height]);
      expect(renderParts(document, l, { help: false }).getAttribute('viewBox')).toBe(`0 0 ${l.width} ${l.height}`);
    }
    for (const kind of ['five-frame', 'ten-frame'] as const) expect(PARTS_GEOMETRY[kind].stacked).toEqual(PARTS_GEOMETRY[kind].wide);
    expect(layoutParts('ten-frame', 3, 4, 'stacked').counters).toEqual(layoutParts('ten-frame', 3, 4).counters);
    const wide = layoutParts('two-ten-frames', 10, 4, 'wide');
    const stacked = layoutParts('two-ten-frames', 10, 4, 'stacked');
    expect(new Set(wide.boards.map((b) => b.y)).size).toBe(1);
    expect(new Set(stacked.boards.map((b) => b.x)).size).toBe(1);
    expect(PARTS_GEOMETRY['two-ten-frames'].stacked.width).toBeLessThan(PARTS_GEOMETRY['two-ten-frames'].wide.width);
    // `rows` is drawn as `stacked`, as for every picture but the within-100 ones.
    expect(layoutParts('two-ten-frames', 10, 4, 'rows')).toEqual(stacked);
  });

  it('is hidden from a screen reader, so no count is read out of it', () => {
    const svg = renderParts(document, layoutParts('ten-frame', 3, 6), { help: true });
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('a card\'s bond', () => {
  it('is the app\'s one bond, labelled, with the total or one part left blank, or complete', () => {
    expect(partsBond(9, 3, 6, 'total')).toEqual({ total: BOND_BLANK, parts: [bondNum(3), bondNum(6)], labels: 'total-and-parts' });
    expect(partsBond(14, 10, 4, 'second')).toEqual({ total: bondNum(14), parts: [bondNum(10), BOND_BLANK], labels: 'total-and-parts' });
    expect(partsBond(8, 5, 3, 'first')).toEqual({ total: bondNum(8), parts: [BOND_BLANK, bondNum(3)], labels: 'total-and-parts' });
    expect(partsBond(9, 3, 6, 'none')).toEqual({ total: bondNum(9), parts: [bondNum(3), bondNum(6)], labels: 'total-and-parts' });
    // A trap card need not add up: the teen's digits read as its parts (14 as 1 and a blank).
    expect(partsBond(14, 1, 4, 'second')).toEqual({ total: bondNum(14), parts: [bondNum(1), BOND_BLANK], labels: 'total-and-parts' });
  });
});
