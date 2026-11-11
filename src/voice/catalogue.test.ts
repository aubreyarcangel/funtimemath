import { describe, expect, it } from 'vitest';
import { LINES, allSampleUtterances, themed } from './catalogue';
import { utteranceText, type Piece } from './line';

describe('spoken line catalogue', () => {
  it('builds lines from pieces and reads them as plain sentences', () => {
    expect(utteranceText([LINES.howManyMore(10)])).toBe('How many more make 10?');
    expect(utteranceText([LINES.makes(7, 3, 10)])).toBe('7 and 3 make 10.');
    expect(utteranceText(LINES.blankSee(7, 10))).toBe('Picture 7 counters. How many more make 10?');
    expect(utteranceText(LINES.missingTeen(4))).toBe('10 and what make 14?');
  });

  it('uses the same text for the same piece key everywhere, so one clip per piece can stand in', () => {
    const seen = new Map<string, string>();
    const pieces: Piece[] = allSampleUtterances().flatMap((u) => u.flatMap((l) => [...l.pieces]));
    expect(pieces.length).toBeGreaterThan(50);
    for (const p of pieces) {
      expect(p.text.trim()).not.toBe('');
      const before = seen.get(p.key);
      if (before !== undefined) expect(p.text, p.key).toBe(before);
      seen.set(p.key, p.text);
    }
  });

  it('keys words that come from a theme under that theme', () => {
    expect(themed('dinosaurs', 'pip', 'Pip the Leafback')).toEqual({ key: 'theme:dinosaurs:pip', text: 'Pip the Leafback' });
  });

  it('never says "wrong" or "no"', () => {
    for (const u of allSampleUtterances()) expect(utteranceText(u)).not.toMatch(/\b(wrong|no|oops|incorrect)\b/i);
  });
});
