import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ONES_COLOUR, TENS_COLOUR } from '../../pictures';
import { ONES_KEYS, TENS_KEYS } from './tens-ones-pad';
import { TENS_ONES_PAD_LAYOUT, tensOnesKeyWidth, tensOnesReadoutWidth } from './tens-ones-pad-view';
import { PAD_LAYOUT, padButtonWidth } from './view';

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');
const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');

/** iPad widths in CSS pixels, portrait and landscape (iPad mini is the narrowest at 744). */
const WIDTHS = [744, 768, 810, 820, 834, 1024, 1133, 1180, 1194, 1366];

/** The declarations of the rule whose selector is exactly `selector` (all of them, merged in order). */
function declarations(selector: string): Record<string, string> {
  const out: Record<string, string> = {};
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

const pad = { ...declarations('.pad'), ...declarations('.pad.tens-ones-pad') };
const teen = { ...declarations('.pad'), ...declarations('.pad[data-size="21"]') };
/** A pad's height, by the `.pad` rule's own formula. */
const heightOf = (v: Record<string, string>) => px(v['--pad-top']) + Number(v['--rows']) * px(v['--key-h']) + (Number(v['--rows']) - 1) * px(v['--row-gap']);

describe('the tens and ones pad’s layout', () => {
  it('the stylesheet uses the pad’s own numbers', () => {
    const n = TENS_ONES_PAD_LAYOUT.columns;
    expect(px(pad['--key-h'])).toBe(TENS_ONES_PAD_LAYOUT.keyHPx);
    expect(pad['--rows']).toBe('2');
    expect(pad['--key-w']).toBe(`calc((100% - ${n - 1} * ${PAD_LAYOUT.gapPx}px) / ${n})`);
    expect(declarations('.tens-ones-pad .num-btn').flex).toBe('0 0 var(--key-w)');
    const r = TENS_ONES_PAD_LAYOUT.readoutColumns;
    expect(declarations('.tens-ones-readout').flex).toBe(`0 0 calc(${r} * var(--key-w) + ${(r - 1) * PAD_LAYOUT.gapPx}px)`);
  });

  it('each row fills exactly the eleven keys’ width: nine keys and the readout, and ten keys and one key’s room', () => {
    const n = TENS_ONES_PAD_LAYOUT.columns;
    const r = TENS_ONES_PAD_LAYOUT.readoutColumns;
    expect(TENS_KEYS.length + r).toBe(n);
    expect(ONES_KEYS.length).toBeLessThanOrEqual(n);
    for (const width of WIDTHS) {
      const k = tensOnesKeyWidth(width);
      const full = n * k + (n - 1) * PAD_LAYOUT.gapPx;
      const tensRow = TENS_KEYS.length * k + TENS_KEYS.length * PAD_LAYOUT.gapPx + tensOnesReadoutWidth(width);
      expect(tensRow, `${width}px`).toBeCloseTo(full);
      expect(full, `${width}px`).toBeLessThanOrEqual(width - 2 * PAD_LAYOUT.gutterPx);
    }
  });

  it('is exactly as tall as the 0 to 20 pad, its height set only by the `.pad` rule’s formula', () => {
    expect(heightOf(pad)).toBe(heightOf(teen));
    expect(declarations('.pad.tens-ones-pad').height).toBeUndefined();
    expect(declarations('.pad.tens-ones-pad')['--pad-top']).toBeUndefined();
    expect(declarations('.tens-ones-pad .num-btn').height).toBeUndefined();
    // The hidden pad is the same element with `off`, which changes nothing but its visibility.
    expect(clean).not.toMatch(/\.tens-ones-pad\.off|\.off\.tens-ones-pad/);
  });

  it('the readout is never taller than a key, so it cannot make its row taller', () => {
    const r = declarations('.tens-ones-readout');
    expect(r['align-self']).toBe('stretch');
    expect(r.overflow).toBe('hidden');
    expect(r.height).toBeUndefined();
    expect(r['min-height']).toBeUndefined();
    expect(r.padding).toBeUndefined();
  });

  it('its keys are the 0 to 20 pad’s keys’ size at every iPad width, and comfortable to touch', () => {
    expect(px(pad['--key-h'])).toBeGreaterThanOrEqual(px(teen['--key-h']));
    for (const width of WIDTHS) {
      const w = tensOnesKeyWidth(width);
      expect(w, `${width}px`).toBeGreaterThanOrEqual(padButtonWidth(width, PAD_LAYOUT.maxPerRow));
      expect(w, `${width}px`).toBeGreaterThanOrEqual(PAD_LAYOUT.minTouchPx);
    }
    // The narrowest iPad: (744 − 2 × 16 − 10 × 8) / 11 ≈ 57.45 px, and the readout 2 × 57.45 + 8 ≈ 123 px.
    expect(tensOnesKeyWidth(744)).toBeCloseTo(57.45, 2);
    expect(tensOnesReadoutWidth(744)).toBeCloseTo(122.9, 1);
  });

  it('the rows and the readout are in the pictures’ own tens and ones colours', () => {
    expect(pad['--tens']).toBe(TENS_COLOUR);
    expect(pad['--ones']).toBe(ONES_COLOUR);
  });

  it('the tens pad (shifting a ten, 10 to 90) is one row in the same tens colour, its keys the default pad\'s, and fits in the 0 to 20 pad\'s place', () => {
    const tens = { ...declarations('.pad'), ...declarations('.pad.tens-pad') };
    expect(tens['--tens']).toBe(TENS_COLOUR);
    expect(declarations('.pad.tens-pad .num-btn')['color']).toBe('var(--tens)');
    // A smaller face for two digits on narrow screens, as the other pads have.
    expect(css).toMatch(/@media \(max-width: 860px\) \{ \.pad\.tens-pad \.num-btn \{ font-size: 40px; \} \}/);
    expect(tens['--rows']).toBe('1');
    // One row of 88 px keys stands within the 0 to 20 pad's two rows of 76 px.
    expect(px(tens['--key-h'])).toBeLessThanOrEqual(2 * px(teen['--key-h']) + 8);
    // Nine keys to a row are wider than the 0 to 20 pad's eleven at every iPad width.
    for (const width of WIDTHS) expect(padButtonWidth(width, 9), `${width}px`).toBeGreaterThan(padButtonWidth(width, PAD_LAYOUT.maxPerRow));
  });

  it('over this pad the character stands as it does over the 0 to 20 pad, above it', () => {
    const over = declarations('.session:has(.tens-ones-pad)');
    const overTeen = declarations('.session:has(.pad[data-size="21"])');
    expect(over['--char-bottom']).toBe(overTeen['--char-bottom']);
    expect(px(over['--char-bottom'])).toBeGreaterThanOrEqual(heightOf(pad) + 12); // .screen's bottom padding
  });

  it('the picture is drawn as wide as two ten frames', () => {
    expect(declarations('.picture.tens-and-ones svg').width).toBe(declarations('.picture.two-ten-frames svg').width);
  });

  it('nothing here moves: no animation or transition, and a picked key moves only by the shared press', () => {
    const ours = [...clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /tens-ones|tens-and-ones/.test(m[1]!));
    expect(ours.length).toBeGreaterThan(0);
    for (const m of ours) expect(m[2], m[1]).not.toMatch(/animation|transition|transform|translate|scale|rotate/);
  });
});
