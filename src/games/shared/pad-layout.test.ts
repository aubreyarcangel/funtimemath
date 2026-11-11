import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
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
