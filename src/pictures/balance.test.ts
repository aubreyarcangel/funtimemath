// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  BALANCE_GEOMETRY,
  TILT_DEGREES,
  balanceKeyBalanced,
  balanceKeyTipped,
  beamFor,
  fitBalance,
  layoutBalance,
  renderBalance,
  setBeam,
  type BalanceOptions,
  type BeamState,
  type PanFrames,
  type PanInput,
} from './balance';
import { HEAVY_MS, nextTask } from '../test-support';
import { capacity, type PictureKind } from './layout';
import { FRAME_LINE, HIGHLIGHT_FILL, ONES_COLOUR, TENS_COLOUR } from './render';
import { COVER_COLOUR } from './split';

const KINDS: readonly PictureKind[] = ['five-frame', 'ten-frame', 'two-ten-frames'];
const STATES: readonly BeamState[] = ['held', 'balanced', 'first', 'second'];
/** Every way a pan can be drawn: each frame kind, and within 20 both ways its two frames can sit. */
const SHAPES: readonly (readonly [PictureKind, PanFrames])[] = [
  ['five-frame', 'over'],
  ['ten-frame', 'over'],
  ['two-ten-frames', 'over'],
  ['two-ten-frames', 'beside'],
];

const pan = (count: number, more: Partial<PanInput> = {}): PanInput => ({ count, covered: false, total: null, ...more });
const draw = (kind: PictureKind, first: PanInput, second: PanInput, options: Partial<BalanceOptions> = {}, frames: PanFrames = 'over') =>
  renderBalance(document, layoutBalance(kind, first, second, frames), { beam: 'held', highlight: null, ...options });
const cells = (svg: Element, side: 'first' | 'second') => [...svg.querySelectorAll(`[data-pan="${side}"] [data-counters] [data-cell]`)];
const wells = (svg: Element, side: 'first' | 'second') => [...svg.querySelectorAll(`[data-pan="${side}"] [data-box]`)];
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));

/** The markup with every counter taken out and every total emptied. */
function bare(svg: SVGSVGElement): string {
  // On the markup text, not a copy of the page: a counters group holds only counters (no group inside it).
  return svg.outerHTML
    .replace(/(<g data-counters="">)[\s\S]*?(<\/g>)/g, '$1$2')
    .replace(/(<text data-total="\w+"[^>]*>)[^<]*(<\/text>)/g, '$1$2');
}

/** Every element as its tag and attributes, in order. */
function shape(svg: Element): string[] {
  return [svg, ...svg.querySelectorAll('*')].map((e) => `${e.tagName} ${[...e.attributes].map((a) => `${a.name}=${a.value}`).join(' ')}`);
}

/** Every element as its tag and its data- attributes only: what is there, wherever it stands. */
function parts(svg: Element): string[] {
  return [svg, ...svg.querySelectorAll('*')].map((e) => `${e.tagName} ${[...e.attributes].filter((a) => a.name.startsWith('data-') && a.name !== 'data-beam').map((a) => `${a.name}=${a.value}`).join(' ')}`);
}

describe('the scale: layout', () => {
  it('lays each pan out on its skill’s frame, top row first, the full frame first', () => {
    const l = layoutBalance('ten-frame', pan(7), pan(3));
    expect(l.first.frames).toEqual([[['one', 'one', 'one', 'one', 'one'], ['one', 'one', 'empty', 'empty', 'empty']]]);
    expect(l.second.frames[0]![0]).toEqual(['one', 'one', 'one', 'empty', 'empty']);
    expect(layoutBalance('five-frame', pan(4), pan(2)).first.frames).toEqual([[['one', 'one', 'one', 'one', 'empty']]]);
    const twenty = layoutBalance('two-ten-frames', pan(14), pan(10));
    expect(twenty.first.frames).toHaveLength(2);
    expect(twenty.first.frames[0]!.flat().every((c) => c === 'ten')).toBe(true);
    expect(twenty.first.frames[1]!.flat().filter((c) => c === 'one')).toHaveLength(4);
    // A ten alone is ones: the tens colour only beside more ones.
    expect(twenty.second.frames.flat(2).filter((c) => c === 'one')).toHaveLength(10);
    expect(twenty.second.frames.flat(2)).not.toContain('ten');
  });

  it('keeps each pan’s count, cover and total, and the way the frames sit (one frame sits one way only)', () => {
    const l = layoutBalance('two-ten-frames', pan(12, { covered: true, total: 12 }), pan(0), 'beside');
    expect(l.first).toMatchObject({ count: 12, covered: true, total: 12 });
    expect(l.second).toMatchObject({ count: 0, covered: false, total: null });
    expect(l.frames).toBe('beside');
    expect(layoutBalance('ten-frame', pan(1), pan(1), 'beside').frames).toBe('over');
  });

  it('refuses a pan its frames cannot hold, so a pan never outgrows its frames', () => {
    expect(() => layoutBalance('five-frame', pan(6), pan(1))).toThrow(RangeError);
    expect(() => layoutBalance('ten-frame', pan(1), pan(11))).toThrow(RangeError);
    expect(() => layoutBalance('two-ten-frames', pan(21), pan(1))).toThrow(RangeError);
    expect(() => layoutBalance('ten-frame', pan(-1), pan(1))).toThrow(RangeError);
    expect(() => layoutBalance('ten-frame', pan(2.5), pan(1))).toThrow(RangeError);
    expect(() => layoutBalance('ten-frame', pan(2, { total: 1.5 }), pan(1))).toThrow(RangeError);
  });

  it('tips toward the side with more, or stays balanced', () => {
    expect(beamFor(5, 4)).toBe('first');
    expect(beamFor(3, 9)).toBe('second');
    expect(beamFor(7, 7)).toBe('balanced');
  });
});

describe('the scale: geometry', () => {
  it('is exported for each frame kind and each way two frames sit; one frame sits one way', () => {
    for (const kind of KINDS) for (const f of ['over', 'beside'] as const) expect(BALANCE_GEOMETRY[kind][f].width).toBeGreaterThan(0);
    expect(BALANCE_GEOMETRY['ten-frame'].beside).toEqual(BALANCE_GEOMETRY['ten-frame'].over);
    expect(BALANCE_GEOMETRY['two-ten-frames'].beside.width).toBeGreaterThan(BALANCE_GEOMETRY['two-ten-frames'].over.width);
    expect(BALANCE_GEOMETRY['two-ten-frames'].over.height).toBeGreaterThan(BALANCE_GEOMETRY['two-ten-frames'].beside.height);
  });

  it('keeps a band for the statement, clear above the beam however it turns: each side over its pan, the equal sign over the stand', () => {
    for (const [kind, f] of SHAPES) {
      const g = BALANCE_GEOMETRY[kind][f];
      expect(g.band.y).toBeGreaterThanOrEqual(0);
      expect(g.band.width).toBe(g.width);
      expect(g.band.firstX).toBe(g.pans[0].x);
      expect(g.band.secondX).toBe(g.pans[1].x);
      expect(g.band.equalsX).toBe(g.pivot.x);
      expect(g.band.equalsX).toBe(g.width / 2);
      // The beam's end, risen by the tilt, with its half thickness, stays under the band.
      const t = (TILT_DEGREES * Math.PI) / 180;
      expect(g.pivot.y - (g.beamReach * Math.sin(t) + g.beamHalf * Math.cos(t)), `${kind} ${f}`).toBeGreaterThan(g.band.y + g.band.height);
    }
  });

  it('a pan let down by the tilt stays clear of the ground, and the totals sit under the ground, inside the picture', () => {
    for (const [kind, f] of SHAPES) {
      const g = BALANCE_GEOMETRY[kind][f];
      expect(g.pans[0].highlight.y + g.pans[0].highlight.height + g.drop, `${kind} ${f}`).toBeLessThan(g.floorY);
      for (const t of g.totals) {
        expect(t.y).toBeGreaterThan(g.floorY);
        expect(t.y + t.height).toBeLessThanOrEqual(g.height);
      }
      expect(g.totals[0].x).toBe(g.pans[0].x);
      expect(g.totals[1].x).toBe(g.pans[1].x);
    }
  });

  it('the plate with the balanced mark stays clear of both pans’ highlights however the beam turns, and above the foot', () => {
    for (const [kind, f] of SHAPES) {
      const g = BALANCE_GEOMETRY[kind][f];
      const firstEdge = g.pans[0].highlight.x + g.pans[0].highlight.width + g.inward;
      const secondEdge = g.pans[1].highlight.x - g.inward;
      expect(g.plate.x, `${kind} ${f}`).toBeGreaterThan(firstEdge + 8);
      expect(g.plate.x + g.plate.width, `${kind} ${f}`).toBeLessThan(secondEdge - 8);
      expect(g.plate.y + g.plate.height).toBeLessThan(g.floorY - 30);
      expect(g.mark.x).toBeGreaterThan(g.plate.x);
      expect(g.mark.y + g.mark.height).toBeLessThan(g.plate.y + g.plate.height);
    }
  });

  it('turns the beam by the same angle for every frame kind', () => {
    for (const [kind, f] of SHAPES) {
      const g = BALANCE_GEOMETRY[kind][f];
      expect(g.drop / g.arm).toBeCloseTo(Math.sin((TILT_DEGREES * Math.PI) / 180), 9);
    }
  });

  it('fits the larger scale for a box: within 20 the frames beside each other on a wide box, one over the other on a tall one', () => {
    expect(fitBalance('two-ten-frames', 1100, 360).frames).toBe('beside');
    expect(fitBalance('two-ten-frames', 345, 300).frames).toBe('over');
    expect(fitBalance('ten-frame', 2000, 300).frames).toBe('over');
    const fit = fitBalance('ten-frame', 690, 600);
    const g = BALANCE_GEOMETRY['ten-frame'].over;
    expect(fit.scale).toBeCloseTo(Math.min(690 / g.width, 600 / g.height), 9);
    expect(fit.counter).toBeCloseTo(g.counter * fit.scale, 9);
  });
});

describe('the scale: drawing', () => {
  it('draws every box of each pan, the empty ones too, whatever the count or cover', () => {
    for (const [kind, f] of SHAPES) {
      for (const covered of [false, true]) {
        const svg = draw(kind, pan(1, { covered }), pan(0), {}, f);
        expect(wells(svg, 'first'), `${kind} ${f}`).toHaveLength(capacity(kind));
        expect(wells(svg, 'second')).toHaveLength(capacity(kind));
      }
    }
  });

  it('counts each pan’s counters and colours them as the shared frames do: a full ten in the tens colour only beside more ones', () => {
    const fill = (svg: Element, side: 'first' | 'second') => cells(svg, side).map((c) => c.getAttribute('fill'));
    let svg = draw('ten-frame', pan(7), pan(10));
    expect(cells(svg, 'first')).toHaveLength(7);
    expect(fill(svg, 'second')).toEqual(Array(10).fill(ONES_COLOUR));
    svg = draw('two-ten-frames', pan(14), pan(10));
    expect(fill(svg, 'first')).toEqual([...Array(10).fill(TENS_COLOUR), ...Array(4).fill(ONES_COLOUR)]);
    expect(fill(svg, 'second')).toEqual(Array(10).fill(ONES_COLOUR));
    svg = draw('five-frame', pan(0), pan(5));
    expect(cells(svg, 'first')).toHaveLength(0);
    expect(cells(svg, 'second')).toHaveLength(5);
  });

  it('fills the top row first, and the full frame first: on top when over, first in reading order when beside', () => {
    for (const f of ['over', 'beside'] as const) {
      const svg = draw('two-ten-frames', pan(17), pan(1), {}, f);
      const c = cells(svg, 'first');
      const ys = c.map((e) => num(e, 'cy'));
      const xs = c.map((e) => num(e, 'cx'));
      expect(ys[4]).toBe(ys[0]);
      expect(ys[5]).toBeGreaterThan(ys[0]!);
      expect(xs[1]).toBeGreaterThan(xs[0]!);
      if (f === 'over') expect(ys[10]).toBeGreaterThan(ys[9]!);
      else expect(xs[10]).toBeGreaterThan(xs[9]!);
    }
  });

  it('puts each counter on a box of its pan', () => {
    for (const [kind, f] of SHAPES) {
      const svg = draw(kind, pan(capacity(kind)), pan(2), {}, f);
      const boxes = wells(svg, 'first').map((b) => `${num(b, 'x') + num(b, 'width') / 2},${num(b, 'y') + num(b, 'height') / 2}`);
      for (const c of cells(svg, 'first')) expect(boxes, `${kind} ${f}`).toContain(`${num(c, 'cx')},${num(c, 'cy')}`);
    }
  });

  it('a cover shows nothing of what is beneath it, not even how many: the page is the same for every count', async () => {
    for (const [kind, f] of SHAPES) {
      for (const beam of STATES) {
        // Kept as text: no page is held while the next is drawn.
        const page = (n: number) => draw(kind, pan(n, { covered: true }), pan(3), { beam }, f).outerHTML;
        const first = page(0);
        for (let n = 1; n <= capacity(kind); n++) {
          await nextTask();
          const other = page(n);
          if (other !== first) expect(other, `${kind} ${f} ${beam} ${n}`).toBe(first);
        }
      }
      const svg = draw(kind, pan(4, { covered: true }), pan(3), {}, f);
      expect(cells(svg, 'first')).toHaveLength(0);
      const cover = svg.querySelector('[data-pan="first"] [data-cover]')!;
      expect(cover.getAttribute('visibility')).toBe('visible');
      expect(cover.getAttribute('fill')).toBe(COVER_COLOUR);
      // The cover is over every box of the pan.
      for (const b of wells(svg, 'first')) {
        expect(num(b, 'x')).toBeGreaterThanOrEqual(num(cover, 'x'));
        expect(num(b, 'x') + num(b, 'width')).toBeLessThanOrEqual(num(cover, 'x') + num(cover, 'width'));
        expect(num(b, 'y')).toBeGreaterThanOrEqual(num(cover, 'y'));
        expect(num(b, 'y') + num(b, 'height')).toBeLessThanOrEqual(num(cover, 'y') + num(cover, 'height'));
      }
      // Uncovered, the cover is there but hidden, drawn behind nothing new.
      expect(draw(kind, pan(4), pan(3), {}, f).querySelector('[data-pan="first"] [data-cover]')!.getAttribute('visibility')).toBe('hidden');
    }
  }, HEAVY_MS);

  it('with the counters taken out, the page is the same for every pair of values, for each frame kind and beam state', async () => {
    for (const [kind, f] of SHAPES) {
      const cap = capacity(kind);
      const some = [0, 1, Math.floor(cap / 2), cap - 1, cap];
      for (const beam of STATES) {
        const first = bare(draw(kind, pan(0), pan(0), { beam }, f));
        // Every value on the first pan while held; the values at the edges and the middle in every state, on both pans.
        for (const a of beam === 'held' ? Array.from({ length: cap + 1 }, (_, i) => i) : some) {
          await nextTask();
          for (const b of some) {
            const other = bare(draw(kind, pan(a, { total: a }), pan(b, { total: b }), { beam }, f));
            if (other !== first) expect(other, `${kind} ${f} ${beam} ${a} ${b}`).toBe(first);
          }
        }
      }
    }
  }, HEAVY_MS);

  it('holds the same elements in every beam state, so a change of state adds and removes nothing', () => {
    for (const [kind, f] of SHAPES) {
      const held = parts(draw(kind, pan(3), pan(2), {}, f));
      for (const beam of STATES) expect(parts(draw(kind, pan(3), pan(2), { beam }, f)), `${kind} ${f} ${beam}`).toEqual(held);
    }
  });

  it('setBeam turns a drawn scale into the page drawn in that state, changing only attributes', () => {
    for (const [kind, f] of SHAPES) {
      for (const from of STATES) {
        for (const to of STATES) {
          const svg = draw(kind, pan(4), pan(1, { covered: true }), { beam: from, highlight: 'first' }, f);
          setBeam(svg, to);
          expect(svg.outerHTML, `${kind} ${f} ${from} to ${to}`).toBe(draw(kind, pan(4), pan(1, { covered: true }), { beam: to, highlight: 'first' }, f).outerHTML);
        }
      }
    }
  });

  it('names the state on the picture and on each group that moves, for the stylesheet', () => {
    for (const beam of STATES) {
      const svg = draw('ten-frame', pan(3), pan(2), { beam });
      expect(svg.getAttribute('data-beam')).toBe(beam);
      for (const sel of ['.balance-beam', '.balance-pan', '.balance-stand', '.balance-pointer']) {
        const moving = [...svg.querySelectorAll(sel)];
        expect(moving.length, sel).toBeGreaterThan(0);
        for (const m of moving) expect(m.getAttribute('data-beam'), sel).toBe(beam);
      }
    }
  });

  it('held: the stands prop both pans, the beam flat and its pointer out of sight; let go, the stands fold away', () => {
    const g = BALANCE_GEOMETRY['ten-frame'].over;
    const held = draw('ten-frame', pan(3), pan(2), { beam: 'held' });
    for (const s of held.querySelectorAll('.balance-stand')) {
      expect(s.getAttribute('style')).toContain('opacity: 1');
      const rect = s.querySelector('rect')!;
      expect(num(rect, 'y')).toBe(g.trayBottom);
      expect(num(rect, 'y') + num(rect, 'height')).toBe(g.floorY);
    }
    expect(held.querySelector('.balance-beam')!.getAttribute('style')).toContain('rotate(0deg)');
    expect(held.querySelector('.balance-pointer')!.getAttribute('style')).toContain('opacity: 0');
    for (const beam of ['balanced', 'first', 'second'] as const) {
      const svg = draw('ten-frame', pan(3), pan(2), { beam });
      for (const s of svg.querySelectorAll('.balance-stand')) expect(s.getAttribute('style'), beam).toContain('opacity: 0');
      expect(svg.querySelector('.balance-pointer')!.getAttribute('style')).toContain('opacity: 1');
    }
  });

  it('balanced, the pointer stands in its mark and the mark is filled in the ink; held or tipped, the mark is plain', () => {
    const mark = (beam: BeamState) => draw('ten-frame', pan(3), pan(3), { beam }).querySelector('[data-mark]')!;
    expect(mark('balanced').getAttribute('fill')).toBe(FRAME_LINE);
    for (const beam of ['held', 'first', 'second'] as const) expect(mark(beam).getAttribute('fill'), beam).not.toBe(FRAME_LINE);
    // A large mark: at least a third of a box wide and most of a box tall.
    const m = mark('balanced');
    expect(num(m, 'width')).toBeGreaterThanOrEqual(30);
    expect(num(m, 'height')).toBeGreaterThanOrEqual(50);
  });

  it('tips by the same angle whatever the difference, and the side with more goes down', () => {
    const style = (a: number, b: number) => {
      const svg = draw('two-ten-frames', pan(a), pan(b), { beam: beamFor(a, b) });
      return { beam: svg.querySelector('.balance-beam')!.getAttribute('style'), first: svg.querySelector('[data-pan="first"]')!.getAttribute('style') };
    };
    const one = style(5, 4);
    for (const [a, b] of [[20, 1], [11, 10], [9, 2]] as const) expect(style(a, b)).toEqual(one);
    const two = style(4, 5);
    for (const [a, b] of [[1, 20], [10, 11], [0, 3]] as const) expect(style(a, b)).toEqual(two);
    expect(one.beam).toContain(`rotate(${-TILT_DEGREES}deg)`);
    expect(two.beam).toContain(`rotate(${TILT_DEGREES}deg)`);
    // The first pan goes down (a positive shift on the page) when it has more.
    const dy = (s: string | null) => Number(/translate\([^,]+,\s*(-?[\d.]+)px\)/.exec(s ?? '')![1]);
    expect(dy(one.first)).toBeGreaterThan(0);
    expect(dy(two.first)).toBeLessThan(0);
    expect(dy(one.first)).toBeCloseTo(BALANCE_GEOMETRY['two-ten-frames'].over.drop, 1);
  });

  it('a highlight on one side moves nothing: only its own visibility changes', () => {
    for (const [kind, f] of SHAPES) {
      const none = draw(kind, pan(3), pan(2), {}, f);
      for (const side of ['first', 'second'] as const) {
        const lit = draw(kind, pan(3), pan(2), { highlight: side }, f);
        const h = lit.querySelector(`[data-pan="${side}"] [data-highlight]`)!;
        expect(h.getAttribute('visibility')).toBe('visible');
        expect(h.getAttribute('fill')).toBe(HIGHLIGHT_FILL);
        expect(lit.querySelectorAll('[data-highlight][visibility="visible"]')).toHaveLength(1);
        h.setAttribute('visibility', 'hidden');
        expect(shape(lit), `${kind} ${f} ${side}`).toEqual(shape(none));
      }
    }
  });

  it('the highlight is behind the pan’s frames and around all of them, and moves with its pan', () => {
    for (const [kind, f] of SHAPES) {
      const svg = draw(kind, pan(3), pan(2), { highlight: 'second' }, f);
      const p = svg.querySelector('[data-pan="second"]')!;
      const h = p.querySelector('[data-highlight]')!;
      expect(p.firstElementChild).toBe(h);
      for (const b of wells(svg, 'second')) {
        expect(num(b, 'x')).toBeGreaterThan(num(h, 'x'));
        expect(num(b, 'x') + num(b, 'width')).toBeLessThan(num(h, 'x') + num(h, 'width'));
        expect(num(b, 'y')).toBeGreaterThan(num(h, 'y'));
      }
    }
  });

  it('writes the total under its pan once known; the slot is there, in the same place, without one', () => {
    for (const [kind, f] of SHAPES) {
      const empty = draw(kind, pan(3), pan(2), {}, f);
      const known = draw(kind, pan(3, { total: 3 }), pan(2, { total: 12 }), {}, f);
      expect(known.querySelector('[data-total="first"]')!.textContent).toBe('3');
      expect(known.querySelector('[data-total="second"]')!.textContent).toBe('12');
      expect(empty.querySelector('[data-total="first"]')!.textContent).toBe('');
      expect(shape(known)).toEqual(shape(empty));
      const g = BALANCE_GEOMETRY[kind][f];
      expect(num(known.querySelector('[data-total="first"]')!, 'x')).toBe(g.pans[0].x);
      expect(num(known.querySelector('[data-total="second"]')!, 'x')).toBe(g.pans[1].x);
    }
  });

  it('a pan can hold a number other than its side’s (the help for a missing number): only the counters differ', () => {
    const svg = draw('ten-frame', pan(5, { total: 5 }), pan(1, { total: null }));
    expect(cells(svg, 'first')).toHaveLength(5);
    expect(cells(svg, 'second')).toHaveLength(1);
  });

  it('is sized by its geometry and hidden from the reader of the page (the view says what it shows)', () => {
    for (const [kind, f] of SHAPES) {
      const g = BALANCE_GEOMETRY[kind][f];
      const svg = draw(kind, pan(1), pan(1), {}, f);
      expect(svg.getAttribute('viewBox')).toBe(`0 0 ${g.width} ${g.height}`);
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('data-kind')).toBe(kind);
      expect(svg.getAttribute('data-frames')).toBe(f);
    }
  });
});

describe('the verdict keys’ small scales', () => {
  it('are the same markup every time, and differ from each other', () => {
    expect(balanceKeyBalanced()).toBe(balanceKeyBalanced());
    expect(balanceKeyTipped()).toBe(balanceKeyTipped());
    expect(balanceKeyBalanced()).not.toBe(balanceKeyTipped());
  });

  it('the balanced one is flat with its mark filled; the tipped one turns by the scale’s own angle', () => {
    const parse = (s: string) => {
      const host = document.createElement('div');
      host.innerHTML = s;
      return host.querySelector('svg')!;
    };
    const flat = parse(balanceKeyBalanced());
    const tipped = parse(balanceKeyTipped());
    expect(flat.querySelector('[data-key-beam]')!.getAttribute('transform')).toMatch(/^rotate\(0 /);
    expect(tipped.querySelector('[data-key-beam]')!.getAttribute('transform')).toMatch(new RegExp(`^rotate\\(${-TILT_DEGREES} `));
    expect(flat.querySelector('[data-mark]')!.getAttribute('fill')).toBe(FRAME_LINE);
    expect(tipped.querySelector('[data-mark]')!.getAttribute('fill')).not.toBe(FRAME_LINE);
    for (const svg of [flat, tipped]) {
      expect(svg.getAttribute('viewBox')).toMatch(/^0 0 \d+ \d+$/);
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      // No counter and no number: a key's picture says nothing about any question.
      expect(svg.querySelectorAll('[data-cell], text')).toHaveLength(0);
    }
  });
});
