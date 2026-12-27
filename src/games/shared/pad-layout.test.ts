import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { cssLength, cssRules, declarationsOf, selectorsOf } from '../../test-support';
import { ONES_KEYS, TENS_KEYS } from './tens-ones-pad';
import { PAD_LAYOUT, padButtonWidth, padRows } from './view';

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');

/** iPad widths in CSS pixels, portrait and landscape (iPad mini is the narrowest at 744). */
const WIDTHS = [744, 768, 810, 820, 834, 1024, 1133, 1180, 1194, 1366];

describe('number pad layout', () => {
  it('splits the pad into rows of at most PAD_LAYOUT.maxPerRow, 0–10 then 11–20', () => {
    const values = Array.from({ length: 21 }, (_, i) => i);
    expect(padRows(values).map((r) => [r[0], r.at(-1)])).toEqual([
      [0, 10],
      [11, 20],
    ]);
    expect(padRows(values.slice(0, 6))).toHaveLength(1);
  });

  it('every button fits and is a comfortable touch target at every iPad width, portrait or landscape', () => {
    for (const width of WIDTHS) {
      const w = padButtonWidth(width, PAD_LAYOUT.maxPerRow);
      expect(w, `${width}px`).toBeGreaterThanOrEqual(PAD_LAYOUT.minTouchPx);
      const row = PAD_LAYOUT.maxPerRow * w + (PAD_LAYOUT.maxPerRow - 1) * PAD_LAYOUT.gapPx;
      expect(row, `${width}px`).toBeLessThanOrEqual(width - 2 * PAD_LAYOUT.gutterPx);
    }
  });

  it('the stylesheet uses the same numbers, and lets buttons shrink instead of clipping', () => {
    expect(css).toMatch(new RegExp(`\\.screen \\{[^}]*padding: calc\\(12px \\+ var\\(--pad-t\\)\\) calc\\(${PAD_LAYOUT.gutterPx}px`));
    expect(css).toMatch(new RegExp(`\\.pad-row \\{[^}]*gap: ${PAD_LAYOUT.gapPx}px`));
    expect(css).toMatch(/\.num-btn \{[^}]*min-width: 0;/);
    expect(css).toMatch(new RegExp(`\\.num-btn \\{[^}]*max-width: ${PAD_LAYOUT.maxButtonPx}px`));
  });
});

/** The declarations of the rule whose selector is exactly `selector` (all of them, merged in order). */
function declarations(selector: string): Record<string, string> {
  const out: Record<string, string> = {};
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!m[1]!.split(',').map((s) => s.trim()).includes(selector)) continue;
    for (const d of m[2]!.split(';')) {
      const i = d.indexOf(':');
      if (i > 0) out[d.slice(0, i).trim()] = d.slice(i + 1).trim();
    }
  }
  return out;
}
const px = (v: string | undefined) => {
  if (!v || !/^\d+(\.\d+)?px$/.test(v)) throw new Error(`not a px value: ${v}`);
  return Number.parseFloat(v);
};

describe('the pad’s place is exactly as tall as the pad, shown or hidden', () => {
  const pad = declarations('.pad');
  /** The custom properties for a pad of this many keys. */
  const vars = (size: number) => ({ ...pad, ...declarations(`.pad[data-size="${size}"]`) });
  const rowsOf = (size: number) => padRows(Array.from({ length: size }, (_, i) => i)).length;

  it('a pad’s height is set from its key height and rows alone', () => {
    expect(pad.height).toBe('calc(var(--pad-top) + var(--rows) * var(--key-h) + (var(--rows) - 1) * var(--row-gap))');
    expect(pad['padding-top']).toBe('var(--pad-top)');
    expect(pad.gap).toBe('var(--row-gap)');
    expect(declarations('.num-btn').height).toBe('var(--key-h)');
  });

  it('hiding the pad changes nothing but its visibility, so the place keeps the height', () => {
    expect(Object.keys(declarations('.pad.off'))).toEqual(['visibility']);
  });

  for (const size of [6, 11, 21]) {
    it(`a pad of ${size} keys: its rows match the layout, and its height is its content`, () => {
      const v = vars(size);
      const rows = Number(v['--rows']);
      expect(rows).toBe(rowsOf(size));
      const height = px(v['--pad-top']) + rows * px(v['--key-h']) + (rows - 1) * px(v['--row-gap']);
      // The keys and the gaps between rows fill the pad exactly: nothing above it moves when it comes or goes.
      expect(height).toBeGreaterThanOrEqual(PAD_LAYOUT.minTouchPx + px(v['--pad-top']));
      expect(height).toBe(px(v['--pad-top']) + rows * px(v['--key-h']) + (rows - 1) * PAD_LAYOUT.gapPx);
    });
  }

  it('no other rule sizes a key or a pad', () => {
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const bad = [...clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter((m) => /\.(num-btn|pad)\b/.test(m[1]!) && /(^|;)\s*(min-|max-)?height\s*:/.test(m[2]!))
      .map((m) => m[1]!.trim())
      .filter((s) => s !== '.pad' && s !== '.num-btn');
    expect(bad).toEqual([]);
  });
});

/*
 * On a phone (src/app/phone.css; app.md Interpretation 61): upright, the pads stand in rows of five lined up
 * like a ten frame (0 1 2 3 4 5 over 6 7 8 9 10, 6 under 1); sideways, one row of up to eleven beside the
 * character. Read from the stylesheet itself, at the phone's sizes.
 */
describe('the pad on a phone', () => {
  const phone = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/phone.css'), 'utf8');
  const UPRIGHT = { query: '(orientation: portrait) and (max-width: 600px)', sizes: [{ w: 393, h: 659 }, { w: 393, h: 852 }] };
  const SIDEWAYS = { query: '(orientation: landscape) and (max-height: 500px)', sizes: [{ w: 852, h: 393 }, { w: 852, h: 283 }] };
  type Way = typeof UPRIGHT;

  /** The declarations of the rules in this orientation's queries whose selector list holds `selector`, merged in order. */
  // The two tens pads (to 90 and to 100) share their rules in an :is(), which the reader below doesn't open.
  const TENS_PADS = '.pad:is([data-size="9"], [data-size="10"])';
  const decl = (way: Way, selector: string): Record<string, string> =>
    Object.assign({}, ...cssRules(phone).filter((r) => r.media.includes(way.query) && selectorsOf(r.selector).includes(selector)).map((r) => declarationsOf(r.body)));
  /** The custom properties a pad of this kind reads: the session's, the pad's and its own, as the cascade gives them. */
  const PADS = [
    { name: '0 to 5', sel: '.pad[data-size="6"]', values: [0, 1, 2, 3, 4, 5] },
    { name: '0 to 10', sel: '.pad[data-size="11"]', values: Array.from({ length: 11 }, (_, i) => i) },
    { name: '0 to 20', sel: '.pad[data-size="21"]', values: Array.from({ length: 21 }, (_, i) => i) },
    { name: 'tens', sel: TENS_PADS, values: [10, 20, 30, 40, 50, 60, 70, 80, 90] },
    { name: 'tens to 100', sel: TENS_PADS, values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] },
    { name: 'tens and ones', sel: '.pad.tens-ones-pad', values: [] as number[] },
  ];
  const varsOf = (way: Way, sel: string) => ({ ...decl(way, '.session'), ...decl(way, '.session .pad'), ...decl(way, `.session ${sel}`) });
  /** The height the session keeps for a pad (--ph, which the character and the calm band stand on). */
  const keptOf = (way: Way, sel: string) => ({ ...decl(way, '.session'), ...decl(way, `.screen.session:has(${sel === '.pad.tens-ones-pad' ? '.tens-ones-pad' : sel})`) });
  /** A pad's height by the `.pad` rule's own formula (styles.css), with its custom properties. */
  const height = (v: Record<string, string>, at: { w: number; h: number }) =>
    cssLength('calc(var(--pad-top) + var(--rows) * var(--key-h) + (var(--rows) - 1) * var(--row-gap))', v, at);

  it('every pad reads its top, gap, key height and rows from the session’s numbers, in both ways', () => {
    for (const way of [UPRIGHT, SIDEWAYS]) {
      const p = decl(way, '.session .pad');
      expect(p['--pad-top']).toBe('var(--pt)');
      expect(p['--row-gap']).toBe('var(--rg)');
      for (const pad of PADS) {
        const v = varsOf(way, pad.sel);
        expect(v['--rows'], `${pad.name}`).toMatch(/^\d+$/);
        expect(v['--key-h'], `${pad.name}`).toMatch(/^var\(--kh(6|11|21|9|to)\)$/);
      }
    }
  });

  /** Upright: how many rows a grid of `columns` makes of these keys, 6, 11 and 16 starting their row under 1. */
  const gridRows = (values: readonly number[], columns: number, underOne: readonly number[]) => {
    let row = 0;
    let col = columns;
    for (const v of values) {
      if (underOne.includes(v)) {
        row++;
        col = 2;
      } else if (col >= columns) {
        row++;
        col = 1;
      } else col++;
    }
    return row;
  };

  it('upright, each pad’s rows are its keys in rows of five beside 0 (six columns), or of five (the tens)', () => {
    const v = (sel: string) => decl(UPRIGHT, `.session ${sel}`);
    expect(v('.pad[data-size="11"]')['grid-template-columns']).toBe('repeat(6, minmax(0, 1fr))');
    expect(v('.pad[data-size="21"]')['grid-template-columns']).toBe('repeat(6, minmax(0, 1fr))');
    expect(v(TENS_PADS)['grid-template-columns']).toBe('repeat(5, minmax(0, 1fr))');
    expect(v('.pad.tens-ones-pad')['grid-template-columns']).toBe('repeat(5, minmax(0, 1fr))');
    for (const n of [6, 11, 16]) expect(decl(UPRIGHT, `.session .pad[data-size="21"] .num-btn[data-value="${n}"]`)['grid-column-start'], `${n}`).toBe('2');
    expect(decl(UPRIGHT, '.session .pad[data-size="11"] .num-btn[data-value="6"]')['grid-column-start']).toBe('2');
    const rows = (sel: string) => Number(varsOf(UPRIGHT, sel)['--rows']);
    expect(rows('.pad[data-size="6"]')).toBe(1);
    expect(rows('.pad[data-size="11"]')).toBe(gridRows(PADS[1]!.values, 6, [6]));
    expect(rows('.pad[data-size="21"]')).toBe(gridRows(PADS[2]!.values, 6, [6, 11, 16]));
    expect(rows(TENS_PADS)).toBe(gridRows(PADS[3]!.values, 5, []));
    expect(rows(TENS_PADS)).toBe(gridRows(PADS[4]!.values, 5, []));
    // The readout's strip, then the tens (10–50, 60–90) and the ones (0–4, 5–9), each in rows of five.
    expect(rows('.pad.tens-ones-pad')).toBe(1 + gridRows(TENS_KEYS, 5, []) + gridRows(ONES_KEYS, 5, []));
    // The grid's rows are the key's height and its gap the pad's row gap, so the grid is the formula's height.
    expect(v('.pad[data-size="11"]')['grid-auto-rows']).toBe('var(--key-h)');
    expect(v('.pad[data-size="11"]').gap).toBe('var(--row-gap) 8px');
    expect(decl(UPRIGHT, '.session .pad .num-btn').height).toBe('var(--key-h)');
  });

  it('the place the session keeps for each pad (--ph) is the pad’s own height, shown or hidden, at every phone size', () => {
    for (const way of [UPRIGHT, SIDEWAYS]) {
      for (const at of way.sizes) {
        for (const pad of PADS) {
          expect(cssLength('var(--ph)', keptOf(way, pad.sel), at), `${pad.name} at ${at.w}×${at.h}`).toBeCloseTo(height(varsOf(way, pad.sel), at), 6);
        }
      }
    }
  });

  it('the tens and ones pad takes the 0 to 20 pad’s place exactly, as on the iPad', () => {
    for (const way of [UPRIGHT, SIDEWAYS]) {
      for (const at of way.sizes) {
        expect(height(varsOf(way, '.pad.tens-ones-pad'), at), `${at.w}×${at.h}`).toBeCloseTo(height(varsOf(way, '.pad[data-size="21"]'), at), 6);
      }
    }
  });

  it('upright at 393 px, every key is at least 44 px on its smaller side: 55.5 px wide in six columns', () => {
    // padding: top right bottom left, each calc(Npx + the safe-area inset).
    const screen = decl(UPRIGHT, '.screen.session').padding!.match(/calc\([^()]*\([^()]*\)\)/g)!;
    expect(screen).toHaveLength(4);
    // The right and left gutters, each without its inset (0 upright on an iPhone).
    const right = cssLength(screen[1]!.replace(/var\(--pad-r\)/, '0px'), {}, UPRIGHT.sizes[0]!);
    const left = cssLength(screen[3]!.replace(/var\(--pad-l\)/, '0px'), {}, UPRIGHT.sizes[0]!);
    expect([left, right]).toEqual([10, 10]);
    const width = (columns: number) => (393 - left - right - (columns - 1) * 8) / columns;
    expect(width(6)).toBeCloseTo(55.5, 6);
    expect(width(6)).toBeGreaterThanOrEqual(PAD_LAYOUT.minTouchPx);
    expect(width(5)).toBeGreaterThanOrEqual(PAD_LAYOUT.minTouchPx);
    for (const at of UPRIGHT.sizes) {
      for (const pad of PADS) expect(cssLength('var(--key-h)', varsOf(UPRIGHT, pad.sel), at), `${pad.name} at ${at.w}×${at.h}`).toBeGreaterThanOrEqual(PAD_LAYOUT.minTouchPx);
    }
  });

  it('sideways at 852 px, eleven keys in a row beside the character are at least 44 px on their smaller side', () => {
    const s = decl(SIDEWAYS, '.session');
    const room = cssLength(s['--char-room']!, s, SIDEWAYS.sizes[0]!);
    expect(decl(SIDEWAYS, '.session .pad-row').gap).toBe('6px');
    const width = (852 - 2 * 12 - room - 10 * 6) / 11;
    expect(width).toBeGreaterThanOrEqual(PAD_LAYOUT.minTouchPx);
    for (const at of SIDEWAYS.sizes) {
      for (const pad of PADS) expect(cssLength('var(--key-h)', varsOf(SIDEWAYS, pad.sel), at), `${pad.name} at ${at.w}×${at.h}`).toBeGreaterThanOrEqual(PAD_LAYOUT.minTouchPx);
    }
  });
});
