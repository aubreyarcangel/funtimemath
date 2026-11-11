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
