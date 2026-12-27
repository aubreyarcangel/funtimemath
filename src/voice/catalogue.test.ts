import { describe, expect, it } from 'vitest';
import { LINES, allSampleUtterances, constellationName, steadyScaleSamples, themed } from './catalogue';
import { utteranceText, type Piece } from './line';

describe('spoken line catalogue', () => {
  it('builds lines from pieces and reads them as plain sentences', () => {
    expect(utteranceText([LINES.howManyMore(10)])).toBe('How many more make 10?');
    expect(utteranceText([LINES.makes(7, 3, 10)])).toBe('7 and 3 make 10.');
    expect(utteranceText(LINES.blankSee(7, 10))).toBe('Picture 7 counters. How many more make 10?');
    expect(utteranceText(LINES.blankSee(1, 10))).toBe('Picture 1 counter. How many more make 10?');
    expect(utteranceText(LINES.missingTeen(4))).toBe(`The total is 14. One part is 10. What's the other part?`);
  });

  it('says a number bond in his words: "The total is 5. One part is 2. What\'s the other part?" (rules R6 to R8; was "5 is 2 and how many?")', () => {
    expect(utteranceText([LINES.gameName('bond-builder')])).toBe('Bond builder!');
    expect(utteranceText([LINES.hereAre(5)])).toBe('Here are 5.');
    expect(utteranceText([LINES.hereAre(1)])).toBe('Here is 1.');
    expect(utteranceText(LINES.bondAsk(5, 2))).toBe(`The total is 5. One part is 2. What's the other part?`);
    expect(utteranceText(LINES.blankBond(5, 2))).toBe(`Picture 5 counters. The total is 5. One part is 2. What's the other part?`);
    expect(utteranceText(LINES.blankBond(1, 0))).toBe(`Picture 1 counter. The total is 1. One part is 0. What's the other part?`);
    expect(utteranceText([LINES.groupsOf(3, 6)])).toBe('Two groups of 3 is 6.');
    expect(utteranceText(LINES.offScreen('fingers', { kind: 'bond', total: 5, part: 2 }))).toBe(`Show 5 on your fingers! The total is 5. One part is 2. What's the other part?`);
    expect(utteranceText(LINES.offScreen('cubes', { kind: 'bond', total: 5, part: 2 }))).toBe(`Build 5 with real cubes! The total is 5. One part is 2. What's the other part?`);
    expect(utteranceText(LINES.offScreen('grown-up', { kind: 'bond', total: 5, part: 2 }))).toBe(`Tell a grown-up. The total is 5. One part is 2. What's the other part?`);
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

  it('says "a" or "an" with a constellation', () => {
    expect(utteranceText([LINES.starsMade(constellationName('owl', 'owl'))])).toBe('Your stars made an owl!');
    expect(utteranceText([LINES.starsMade(constellationName('crown', 'crown'))])).toBe('Your stars made a crown!');
  });

  it('restates a take as the card shows it: "14 take away 6 is 8."', () => {
    expect(utteranceText([LINES.takeAwayIs(14, 6, 8)])).toBe('14 take away 6 is 8.');
  });

  it('says adding across 10 by making ten', () => {
    expect(utteranceText([LINES.gameName('make-ten-mover')])).toBe('Make-ten mover!');
    expect(utteranceText([LINES.hereAreTwo(8, 6)])).toBe('Here are 8 and 6.');
    // Was "8 needs how many to make 10?", "10 and 4 make how many?" and "8 and 6 make how many?" (R2, R5, R9).
    expect(utteranceText([LINES.goesWith(8, 10)])).toBe('What goes with 8 to make 10?');
    expect(utteranceText([LINES.goesWith(65, 70)])).toBe('What goes with 65 to make 70?');
    expect(utteranceText([LINES.whatIsTenCalled(4)])).toBe(`What's a 10 and a 4 called?`);
    expect(utteranceText([LINES.pictureTwo(8, 6), LINES.whatsPlus(8, 6)])).toBe(`Picture 8 and 6. What's 8 plus 6?`);
    expect(utteranceText([LINES.tenIsCalled(4)])).toBe('A 10 and a 4 is called 14.');
    // The two steps, in order, with no name for them (R10).
    expect(utteranceText([LINES.plusIs(8, 2, 10), LINES.plusIs(10, 4, 14, true)])).toBe('8 plus 2 is 10. Then 10 plus 4 is 14.');
  });

  it('says comparing in fresh words, in his order (same first), with "more" and "fewer" and never "less", "add" or "plus" (rules R15, R90, R142)', () => {
    expect(utteranceText([LINES.gameName('match-maker')])).toBe('Match maker!');
    expect(utteranceText(LINES.compareAsk('more'))).toBe('Are they the same? Or does one have more?');
    expect(utteranceText(LINES.compareAsk('fewer'))).toBe('Are they the same? Or does one have fewer?');
    expect(utteranceText([LINES.howManyOn('more', 'top')])).toBe('How many more on the top?');
    expect(utteranceText([LINES.howManyOn('fewer', 'bottom')])).toBe('How many fewer on the bottom?');
    expect(utteranceText([LINES.matchThemUp()])).toBe('Match them up.');
    expect(utteranceText([LINES.rowHas('more', 'top')])).toBe('The top has more.');
    expect(utteranceText([LINES.rowHas('fewer', 'bottom')])).toBe('The bottom has fewer.');
    expect(utteranceText([LINES.theyAreTheSame()])).toBe(`They're the same.`);
    expect(utteranceText([LINES.bothTheSame(6)])).toBe('6 and 6 are the same.');
    expect(utteranceText([LINES.moreThan(7, 3, 4), LINES.fewerThan(4, 3, 7)])).toBe('7 is 3 more than 4. 4 is 3 fewer than 7.');
    // Steady scale's statements read with "is the same as" are not comparing (R20; its lines add, as the statement does).
    // Only its own samples are left out, copy for copy: the same words from any other game are still checked.
    const statement = /\bis (?:not )?the same as\b/;
    const scale = new Map<string, number>();
    for (const t of steadyScaleSamples().map(utteranceText)) if (statement.test(t)) scale.set(t, (scale.get(t) ?? 0) + 1);
    const comparing = allSampleUtterances()
      .map(utteranceText)
      .filter((t) => /\b(more than|fewer than|same|more on the|fewer on the|has more|has fewer)\b/i.test(t))
      .filter((t) => {
        const left = scale.get(t) ?? 0;
        if (left === 0) return true;
        scale.set(t, left - 1);
        return false;
      });
    expect([...scale.values()].every((n) => n === 0), "every one of Steady scale's statements is in the catalogue's sample").toBe(true);
    expect(comparing.length).toBeGreaterThan(20);
    for (const t of comparing) expect(t).not.toMatch(/\b(less|add|adding|adds|plus|minus|take away)\b/i);
    // Each "more than" and "fewer than" line is right: 7 is 3 more than 4, 4 is 3 fewer than 7.
    for (const t of comparing) {
      for (const m of t.matchAll(/(\d+) is (\d+) more than (\d+)/g)) expect(Number(m[1]) - Number(m[3])).toBe(Number(m[2]));
      for (const m of t.matchAll(/(\d+) is (\d+) fewer than (\d+)/g)) expect(Number(m[3]) - Number(m[1])).toBe(Number(m[2]));
    }
  });

  it('says subtracting across 10 in the teaching page’s words, and in no other "take away" phrasing than the question and its celebration', () => {
    // Was "14 take away 6 is how many?" (R11); the missing part's "6 and how many make 14?" and "How many and 8 make 14?" are now bonds (R8, R13).
    expect(utteranceText(LINES.takeAwayHowMany(14, 6))).toBe('14 take away 6. How many are left?');
    expect(utteranceText(LINES.bondAsk(14, 6))).toBe(`The total is 14. One part is 6. What's the other part?`);
    const takeAway = allSampleUtterances()
      .map(utteranceText)
      .filter((t) => /take away/i.test(t));
    expect(takeAway.length).toBeGreaterThan(0);
    // Within 100 the celebration says the two steps first (R10): "25 take away 5 is 20. Then 20 take away 1 is 19. 25 take away 6 is 19."
    const IS = String.raw`\d+ take away \d+ is \d+\.`;
    const shape = new RegExp(String.raw`^(?:(?:Let's look together\. |Picture \d+\. )?\d+ take away \d+\. How many are left\?|${IS}|${IS} Then ${IS} ${IS})$`);
    for (const t of takeAway) expect(t).toMatch(shape);
    // The celebration's lines are the card's equations completed, and right.
    const said = takeAway.flatMap((t) => [...t.matchAll(/(\d+) take away (\d+) is (\d+)\./g)]);
    expect(said.length).toBeGreaterThan(0);
    for (const m of said) expect(Number(m[1]) - Number(m[2])).toBe(Number(m[3]));
    expect(utteranceText([LINES.takeAwayIs(25, 5, 20), LINES.takeAwayIs(20, 1, 19, true), LINES.takeAwayIs(25, 6, 19)])).toBe('25 take away 5 is 20. Then 20 take away 1 is 19. 25 take away 6 is 19.');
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

  it('no line uses a piece retired with the old wording, so a clip recorded for the old words can never play (ADR 0007)', () => {
    // Each of these keys was spoken with the old wording; new wording has new keys.
    const RETIRED = [
      'w:and-how-many', 'w:and-what-make', 'w:ten-and-what-make', 'w:needs-how-many-to-make', 'w:make-how-many', 'w:is-how-many',
      'w:and-how-many-make', 'w:how-many-and', 'w:picture-ten-and', 'w:ten-and', 'w:more', 'w:build-with-cubes',
      'w:tell-a-grown-up-what', 'w:and-how-many-more-make',
      // "a" was part of these pieces, so "a 8" was said; the article is its own piece now.
      'w:a-ten-and-a', 'w:picture-a-ten-and-a', 'w:whats-a-ten-and-a', 'w:build-a-ten-and-a', 'w:tell-a-grown-up-what-a-ten-and-a',
    ];
    const keys = new Set(allSampleUtterances().flatMap((u) => u.flatMap((l) => l.pieces.map((p) => p.key))));
    for (const k of RETIRED) expect(keys.has(k), k).toBe(false);
    // And a kept key keeps its text: "Two groups of 3 is 6." reuses "is", never "make".
    expect(LINES.groupsOf(3, 6).pieces.map((p) => p.key)).toEqual(['w:two-groups-of', 'n:3', 'w:is', 'n:6']);
  });

  it('keys words that come from a theme under that theme', () => {
    expect(themed('dinosaurs', 'pip', 'Pip the Leafback')).toEqual({ key: 'theme:dinosaurs:pip', text: 'Pip the Leafback' });
  });

  it('never says "wrong" or "no"', () => {
    for (const u of allSampleUtterances()) expect(utteranceText(u)).not.toMatch(/\b(wrong|no|oops|incorrect)\b/i);
  });
});
