import { describe, expect, it } from 'vitest';
import { LINES, allSampleUtterances, themed } from './catalogue';
import { utteranceText, type Piece } from './line';

describe('spoken line catalogue', () => {
  it('builds lines from pieces and reads them as plain sentences', () => {
    expect(utteranceText([LINES.howManyMore(10)])).toBe('How many more make 10?');
    expect(utteranceText([LINES.makes(7, 3, 10)])).toBe('7 and 3 make 10.');
    expect(utteranceText(LINES.blankSee(7, 10))).toBe('Picture 7 counters. How many more make 10?');
    expect(utteranceText(LINES.blankSee(1, 10))).toBe('Picture 1 counter. How many more make 10?');
    expect(utteranceText(LINES.missingTeen(4))).toBe('10 and what make 14?');
  });

  it('says a number bond as "total is part and how many?"', () => {
    expect(utteranceText([LINES.gameName('bond-builder')])).toBe('Bond builder!');
    expect(utteranceText([LINES.hereAre(5)])).toBe('Here are 5.');
    expect(utteranceText([LINES.hereAre(1)])).toBe('Here is 1.');
    expect(utteranceText(LINES.bondAsk(5, 2))).toBe('5 is 2 and how many?');
    expect(utteranceText(LINES.blankBond(5, 2))).toBe('Picture 5 counters. 5 is 2 and how many?');
    expect(utteranceText(LINES.blankBond(1, 0))).toBe('Picture 1 counter. 1 is 0 and how many?');
    expect(utteranceText([LINES.groupsOf(3, 6)])).toBe('Two groups of 3 make 6.');
    expect(utteranceText(LINES.offScreen('fingers', { kind: 'bond', total: 5, part: 2 }))).toBe('Show 5 on your fingers! 5 is 2 and how many?');
    expect(utteranceText(LINES.offScreen('cubes', { kind: 'bond', total: 5, part: 2 }))).toBe('Build 5 with real cubes! 5 is 2 and how many?');
    expect(utteranceText(LINES.offScreen('grown-up', { kind: 'bond', total: 5, part: 2 }))).toBe('Tell a grown-up. 5 is 2 and how many?');
  });

  it('Make-ten mover’s facts get the general off-screen prompt, every kind (app.md, Interpretations 34, 36 and 38)', () => {
    const facts = [
      { kind: 'add', a: 8, b: 6 },
      { kind: 'next-ten', n: 65 },
      { kind: 'add-across', a: 87, b: 7 },
      { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' },
    ] as const;
    for (const fact of facts) {
      for (const kind of ['fingers', 'cubes', 'grown-up'] as const) {
        expect(utteranceText(LINES.offScreen(kind, fact)), `${fact.kind} ${kind}`).toBe('Tell a grown-up about your game!');
      }
    }
  });

  it('restates a take as the card shows it: "14 take away 6 is 8."', () => {
    expect(utteranceText([LINES.takeAwayIs(14, 6, 8)])).toBe('14 take away 6 is 8.');
  });

  it('says adding across 10 by making ten', () => {
    expect(utteranceText([LINES.gameName('make-ten-mover')])).toBe('Make-ten mover!');
    expect(utteranceText([LINES.hereAreTwo(8, 6)])).toBe('Here are 8 and 6.');
    expect(utteranceText([LINES.needsToMake(8, 10)])).toBe('8 needs how many to make 10?');
    expect(utteranceText([LINES.makeHowMany(10, 4)])).toBe('10 and 4 make how many?');
    expect(utteranceText([LINES.pictureTwo(8, 6), LINES.makeHowMany(8, 6)])).toBe('Picture 8 and 6. 8 and 6 make how many?');
  });

  it('says subtracting across 10 in the teaching page’s words, and in no other "take away" phrasing than the question and its celebration', () => {
    expect(utteranceText(LINES.takeAwayHowMany(14, 6))).toBe('14 take away 6 is how many?');
    expect(utteranceText(LINES.andHowManyMake(6, 14))).toBe('6 and how many make 14?');
    expect(utteranceText(LINES.howManyAndMake(8, 14))).toBe('How many and 8 make 14?');
    const takeAway = allSampleUtterances()
      .map(utteranceText)
      .filter((t) => /take away/i.test(t));
    expect(takeAway.length).toBeGreaterThan(0);
    for (const t of takeAway) expect(t).toMatch(/^(?:(?:Let's look together\. |Picture \d+\. )?\d+ take away \d+ is how many\?|\d+ take away \d+ is \d+\.)$/);
    // The celebration's line is the card's equation completed, and right.
    const said = takeAway.map((t) => /^(\d+) take away (\d+) is (\d+)\.$/.exec(t)).filter((m) => m !== null);
    expect(said.length).toBeGreaterThan(0);
    for (const m of said) expect(Number(m[1]) - Number(m[2])).toBe(Number(m[3]));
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
