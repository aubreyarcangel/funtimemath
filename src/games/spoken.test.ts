/**
 * Every spoken line, held to the rule book (docs/teaching/rules.md, section 1).
 *
 * Each game is walked through every question its skills can ask, at every
 * stage: as asked, after a helped wrong first try, after a wrong fix, and in the
 * celebration. No line may use a phrasing he says to avoid (the table below,
 * with its rule numbers), and sample facts of every skill and stage say his forms.
 */
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill, type Fact, type QuestionSpec, type SkillId, type Stage } from '../engine';
import { LINES, allSampleUtterances, offScreenKinds, utteranceText } from '../voice';
import { BUILT_GAMES, gameModule } from './registry';
import { begin, offBy, walk } from '../test-support';

/** A teen named with "make" ("10 and 4 make 14", "A 10 and a 4 make 14"): it is "is called" (R5). */
export const TEEN_MAKE = /\b10 and (?:an? )?[1-9] make 1[1-9]\b/i;
/** R12: only taking the ones to reach 10 may be named, and then as "the make 10 strategy"; the other two ways of subtracting have no name, and nothing else is called a strategy. */
export const STRATEGY_NAME = /\btake from (?:the )?ten\b|\bmissing[- ]part\b|\btake to (?:the )?ten\b|(?<!make 10 )\bstrateg/i;

/** Phrasings to avoid, each with the rule that says so. */
export const AVOID: readonly (readonly [rule: string, pattern: RegExp])[] = [
  ['R2: not "8 needs how many"', /\bneeds how many\b/i],
  ['R2, R8: not "8 and what make 10"', /\b\d+ and what make\b/i],
  ['R8, R140: not "5 plus what equals 6"', /\bplus what\b|\bwhat equals\b/i],
  ['R8: not "How many and 8 make 14"', /\bhow many and \d+ make\b/i],
  ['R8, R13: not "6 and how many make 14"', /\b\d+ and how many make\b/i],
  ['R8: not "5 is 2 and how many"', /\b\d+ is \d+ and how many\b/i],
  ['R5: a teen is not "10 and 4 make 14" (nor "A 10 and a 4 make 14")', TEEN_MAKE],
  ['R5: a teen is not "10 and 4 more" (nor "10 and a 4 more")', /\b10 and (?:an? )?\d+ more\b/i],
  ['R5: a teen is not "what 10 and 4 make" (nor "what a 10 and a 4 make")', /\bwhat (?:a )?10 and (?:an? )?\d+ make\b/i],
  ['R12: the other two ways of subtracting are never named; taking the ones to reach 10 is only ever "the make 10 strategy"', STRATEGY_NAME],
  ['R5, R113: no counting up by ones', /\b10, 11, 12\b/],
  ['R6: not "fact family"', /\bfact famil/i],
  ['R7: "total", never "whole"', /\bwhole\b/i],
  ['R11: not "14 take away 6 is how many"', /\btake away \d+ is how many\b/i],
  ['R14: not "times"; equal groups are not "make"', /\btimes\b|\bgroups of \d+ make\b/i],
  ['R15: "fewer", not "less"', /\bless\b/i],
  ['R142: "more" and "fewer" are never tied to adding or taking away in one sentence', /\b(more|fewer)\b[^.?!]*\b(add|adding|plus|minus|take away)\b|\b(add|adding|plus|minus|take away)\b[^.?!]*\b(more|fewer)\b/i],
  ['R16, R139: no "left" or "right" for rows or frames ("How many are left?" is R11)', /(?<!are )\b(left|right)\b/i],
  ['R21: no rushing', /\b(hurry|race|beat the clock|too slow)\b/i],
  ['R22: no "wrong"', /\b(wrong|incorrect|oops)\b/i],
  ['R124, R177: "false" names a statement, never the child', /\b(?:you|you're|you are|you were|your)\b[^.?!]*\bfalse\b|\bfalse\b[^.?!]*\byou\b/i],
];

/** Walks one question: every state's prompt, answering with `answers` in turn. */
function spoken(q: QuestionSpec, answers: number[]): string[] {
  const mod = gameModule(SKILLS.find((s) => s.id === q.skill)!.game)!;
  return walk(begin(q, { game: mod.id, presentSteps: mod.presentSteps, partSteps: mod.partSteps }), answers).flatMap((s) => {
    const p = mod.prompt(s);
    return p ? [utteranceText(p)] : [];
  });
}

/** Right first time on every part; wrong then right; wrong then wrong (the answer is shown, and the walk stops there). */
function walks(q: QuestionSpec): string[] {
  const right = q.expected;
  return [
    ...spoken(q, [...right]),
    ...spoken(q, right.flatMap((v) => [offBy(v), v])),
    ...spoken(q, [offBy(right[0]!), offBy(right[0]!)]),
  ];
}

const question = (skill: SkillId, stage: Stage, fact: Fact) => buildQuestion({ skill, stage, fact, flashMs: 1000 });
const getSkillStages = (skill: SkillId) => SKILLS.find((d) => d.id === skill)!.stages;

describe('the avoided-phrasing patterns catch what they are for', () => {
  it('R124, R177: "false" said of the child is caught; of a statement it is not', () => {
    const rule = AVOID.find(([r]) => r.startsWith('R124, R177'))![1];
    for (const bad of ["You're false.", 'You are false.', 'Your answer is false.', 'False, you missed it.']) expect(bad).toMatch(rule);
    for (const ok of ['False. 3 plus 1 is 4. 4 is not the same as 5.', "It's false.", 'True, or false? 3 plus 2 is the same as 5.']) expect(ok).not.toMatch(rule);
  });
  it('R5: a teen named with "make", with or without the article', () => {
    for (const bad of ['10 and 4 make 14.', 'A 10 and a 4 make 14.', 'A 10 and an 8 make 18.']) expect(bad).toMatch(TEEN_MAKE);
    for (const ok of ['A 10 and a 4 is called 14.', '8 and 2 make 10.', '5 and 5 make 10.', '30 and 7 make 37.']) expect(ok).not.toMatch(TEEN_MAKE);
  });
  it('R12: the other two ways are never named, and the make 10 strategy is the one name allowed', () => {
    for (const bad of ['Now take from the ten.', 'Try take from ten.', 'The missing part way.', 'Use take to ten.', 'A new strategy.', 'The second strategy.']) expect(bad).toMatch(STRATEGY_NAME);
    for (const ok of ['Use the make 10 strategy.', '14 take away 6. How many are left?', '8 plus 2 is 10. Then 10 plus 4 is 14.', 'What goes with 8 to make 10?', 'That makes a 10.', 'Shift a ten.']) expect(ok).not.toMatch(STRATEGY_NAME);
  });
});

/** The skills of the built games: a game still being built (IN_PROGRESS_GAMES) says nothing yet, and joins these sweeps when it is built. */
const SWEPT = SKILLS.filter((s) => BUILT_GAMES.includes(s.game));

describe('every spoken line keeps to the rule book', () => {
  for (const skill of SWEPT) {
    it(`${skill.id}: no avoided phrasing at any stage, asked, helped, fixed or celebrated`, () => {
      const facts = factsForSkill(skill.id);
      // Every fact for the small skills; an even spread for the large ones.
      const every = Math.max(1, Math.floor(facts.length / 40));
      const lines = new Set<string>();
      for (const stage of skill.stages) facts.filter((_, i) => i % every === 0).forEach((f) => walks(question(skill.id, stage, f)).forEach((l) => lines.add(l)));
      expect(lines.size).toBeGreaterThan(0);
      for (const l of lines) for (const [rule, pattern] of AVOID) expect(l, rule).not.toMatch(pattern);
    });
  }

  it('the catalogue’s sample of every line shape avoids them too', () => {
    for (const u of allSampleUtterances()) {
      const t = utteranceText(u);
      // Matched first: an `expect` for each of so many lines and rules took most of a test's 5 s on CI.
      for (const [rule, pattern] of AVOID) if (t.search(pattern) >= 0) expect(t, rule).not.toMatch(pattern);
    }
  });
});

/** A number whose spoken English starts with a vowel sound: 8, 11, 18, 80 to 89 ("an 8", "an 11"). */
export function saidWithVowel(value: number): boolean {
  if (value === 11 || value === 18) return true;
  return value === 8 || (value >= 80 && value <= 89) || (value >= 800 && value <= 899);
}

/** Every "a" or "an" before a number, with the article that number needs. */
function articleSlips(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\b(a|an)\s+(\d+)\b/gi)) {
    const wants = saidWithVowel(Number(m[2])) ? 'an' : 'a';
    if (m[1]!.toLowerCase() !== wants) out.push(`"${m[0]}" in "${text}"`);
  }
  return out;
}

describe('"a" or "an" before a number, as the number is said', () => {
  it('knows which numbers start with a vowel sound', () => {
    expect([...Array(100).keys()].filter(saidWithVowel)).toEqual([8, 11, 18, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89]);
    expect(articleSlips('A 10 and a 8 is called 18.')).toHaveLength(1);
    expect(articleSlips('A 10 and an 8 is called 18.')).toEqual([]);
    expect(articleSlips('A 10 and an 4 is called 14.')).toHaveLength(1);
  });

  for (const skill of SWEPT) {
    it(`${skill.id}: every fact, every stage, asked, helped, fixed or celebrated`, () => {
      const lines = new Set<string>();
      for (const stage of skill.stages) for (const f of factsForSkill(skill.id)) walks(question(skill.id, stage, f)).forEach((l) => lines.add(l));
      expect(lines.size).toBeGreaterThan(0);
      expect([...lines].flatMap(articleSlips)).toEqual([]);
    });
  }

  it('every line shape in the catalogue, the off-screen prompts included', () => {
    expect(allSampleUtterances().map(utteranceText).flatMap(articleSlips)).toEqual([]);
  });
});

describe('his forms, for sample facts of every skill and stage', () => {
  const said = (skill: SkillId, stage: Stage, fact: Fact, answers?: number[]) => {
    const q = question(skill, stage, fact);
    return spoken(q, answers ?? [...q.expected]).join(' ');
  };
  const BOND = (total: number, part: number) => `The total is ${total}. One part is ${part}. What's the other part?`;

  it('Flash frame: how many, then how many more; "What goes with 7 to make 10?"; "Picture 7 counters" (R1, R2, R23)', () => {
    expect(said('k-see-to-5', 'counters', { kind: 'see', count: 3, target: 5 })).toContain('How many? How many more make 5?');
    expect(said('k-more-to-10', 'blank', { kind: 'see', count: 7, target: 10 })).toContain('Picture 7 counters. How many more make 10?');
    expect(said('k-see-6-to-10', 'numerals', { kind: 'see', count: 7, target: 10 })).toContain('You have 7. How many more make 10?');
    expect(said('k-more-to-10', 'missing', { kind: 'see', count: 7, target: 10 })).toContain('What goes with 7 to make 10?');
    expect(said('g1-see-to-20', 'missing', { kind: 'see', count: 13, target: 20 })).toContain('What goes with 13 to make 20?');
    expect(said('k-see-to-5', 'fast', { kind: 'see', count: 3, target: 5 })).toContain('3 and 2 make 5.');
  });

  it('Flash frame, a full frame (an answer of 0): the question is kept, in natural words; no "goes with 10 to make 10", "and 0 make" or empty boxes (judgement)', () => {
    for (const [skill, n] of [['k-see-to-5', 5], ['k-see-6-to-10', 10]] as const) {
      const f = { kind: 'see', count: n, target: n } as const;
      const lines: string[] = [];
      for (const stage of getSkillStages(skill)) {
        const q = question(skill, stage, f);
        lines.push(...walks(q));
        const right = said(skill, stage, f);
        expect(right, `${skill} ${stage}`).toContain(`How many more do you need to make ${n}?`);
        expect(right, `${skill} ${stage}`).toContain(`You have ${n} already. You need 0 more.`);
      }
      const all = lines.join(' ');
      expect(all).toContain(`It's 0. You have ${n} already.`);
      expect(all).toContain(`Let's look together. How many more do you need to make ${n}?`);
      expect(all).not.toMatch(new RegExp(`goes with ${n} to make ${n}|${n} and 0 make|How many more make ${n}\\?|empty boxes`));
      for (const kind of ['fingers', 'cubes', 'grown-up'] as const) {
        const t = utteranceText(LINES.offScreen(kind, f));
        expect(t, kind).toContain(`How many more do you need to make ${n}?`);
        expect(t, kind).not.toMatch(/goes with/);
      }
    }
    // A frame that is not full keeps his words (R1, R2).
    expect(said('k-see-6-to-10', 'missing', { kind: 'see', count: 9, target: 10 })).toContain('What goes with 9 to make 10?');
  });

  it('Flash frame teens: "A 10 and a 4 is called 14." (R5); the missing part as a bond (R8)', () => {
    const teen = { kind: 'teen', ones: 4 } as const;
    expect(said('k-teens', 'counters', teen)).toContain('A 10 and a 4 is called 14.');
    expect(said('k-teens', 'blank', teen)).toContain('Picture a 10 and a 4. What number is that?');
    expect(said('k-teens', 'numerals', teen)).toContain('A 10 and a 4. What number is that?');
    expect(said('k-teens', 'missing', teen)).toContain(BOND(14, 10));
    expect(said('k-teens', 'missing', teen, [3, 3])).toContain("It's 4. A 10 and a 4 is called 14.");
  });

  it('Flash frame quantities to 100: "How many?" after the flash, "Picture 30 and 7. What number is that?", the missing part as a bond, "30 and 7 make 37." (expanded form; "is called" is for teens only, R5)', () => {
    const f = { kind: 'quantity', n: 37 } as const;
    expect(said('k-see-21-to-50', 'counters', f)).toBe('Look! How many? 30 and 7 make 37.');
    expect(said('k-see-21-to-50', 'counters', f, [36, 36])).toBe("Look! How many? Let's look together. What number is that? It's 37. 30 and 7 make 37.");
    expect(said('k-see-21-to-50', 'blank', f)).toBe('Picture 30 and 7. What number is that? 30 and 7 make 37.');
    expect(said('k-see-21-to-50', 'numerals', f)).toBe('30 and 7. What number is that? 30 and 7 make 37.');
    expect(said('k-see-21-to-50', 'missing', f)).toBe(`${BOND(37, 30)} 30 and 7 make 37.`);
    expect(said('k-see-21-to-50', 'missing', f, [6, 6])).toContain(`Let's look together. ${BOND(37, 30)}`);
    expect(said('k-see-51-to-100', 'blank', { kind: 'quantity', n: 84 })).toBe('Picture 80 and 4. What number is that? 80 and 4 make 84.');
    const all = factsForSkill('k-see-51-to-100').flatMap((x) => getSkillStages('k-see-51-to-100').flatMap((st) => walks(question('k-see-51-to-100', st, x)))).join(' ');
    expect(all).not.toMatch(/is called|How many more/);
    expect(utteranceText(LINES.offScreen('cubes', f))).toBe('Build 30 and 7 with real cubes! What number is that?');
    // No fingers prompt: 37 does not fit on a child's ten fingers (his "show me with your fingers" for 63 was to adults).
    expect(offScreenKinds(f)).toEqual(['cubes', 'grown-up']);
    expect(() => LINES.offScreen('fingers', f)).toThrow();
    expect(offScreenKinds({ kind: 'teen', ones: 4 })).toEqual(['fingers', 'cubes', 'grown-up']);
    expect(utteranceText(LINES.offScreen('grown-up', f))).toBe('Tell a grown-up. 30 and 7. What number is that?');
  });

  it('Bond builder: every stage asks "The total is 5. One part is 2. What\'s the other part?" (R6, R8); equal parts as groups (R14, R89)', () => {
    for (const skill of ['k-split-to-5', 'g1-pairs-to-10'] as const) {
      for (const stage of ['counters', 'blank', 'numerals', 'missing', 'fast'] as const) {
        expect(said(skill, stage, { kind: 'bond', total: 5, part: 2 }), `${skill} ${stage}`).toContain(BOND(5, 2));
      }
    }
    expect(said('k-split-to-10', 'blank', { kind: 'bond', total: 7, part: 3 })).toContain(`Picture 7 counters. ${BOND(7, 3)}`);
    expect(said('k-split-to-10', 'counters', { kind: 'bond', total: 8, part: 4 })).toContain('4 and 4 make 8. Two groups of 4 is 8.');
    // The wrong fix says the parts, as the card and the bond show them; the groups come only in the celebration.
    expect(said('k-split-to-10', 'counters', { kind: 'bond', total: 8, part: 4 }, [3, 3])).toContain("It's 4. 4 and 4 make 8.");
  });

  it('Make-ten mover adding: "What goes with 8 to make 10?", "What\'s a 10 and a 4 called?", "What\'s 8 plus 6?", and the two steps said in order (R2, R5, R9, R10)', () => {
    const f = { kind: 'add', a: 8, b: 6 } as const;
    const counters = said('g1-add-across-10', 'counters', f);
    expect(counters).toContain('Here are 8 and 6. What goes with 8 to make 10?');
    expect(counters).toContain("What's a 10 and a 4 called?");
    expect(counters).toContain('8 plus 2 is 10. Then 10 plus 4 is 14. 8 plus 6 is 14.');
    // His make-ten moves in the help after a wrong total (R9): "break apart", "That makes a 10".
    expect(said('g1-add-across-10', 'counters', f, [2, 13, 14])).toContain("Let's look together. Break apart the 6 into 2 and 4. 2 goes with 8. That makes a 10. What's a 10 and a 4 called?");
    expect(said('g1-add-across-10', 'blank', f)).toContain("Picture 8 and 6. What's 8 plus 6?");
    expect(said('g1-add-across-10', 'numerals', f)).toContain("What's 8 plus 6?");
    expect(said('g1-add-across-10', 'missing', f)).toContain(BOND(14, 8));
    expect(said('g1-add-across-10', 'numerals', f, [13, 13])).toContain("It's 14. A 10 and a 4 is called 14.");
  });

  it('Make-ten mover adding the other way (R72): the same forms, with the second number\'s ten filled and the first number broken', () => {
    const f = { kind: 'add', a: 9, b: 6, split: 'first' } as const;
    const counters = said('g1-add-across-10-other-way', 'counters', f);
    expect(counters).toContain('Here are 9 and 6. What goes with 6 to make 10?');
    expect(counters).toContain("What's a 10 and a 5 called?");
    expect(counters).toContain('6 plus 4 is 10. Then 10 plus 5 is 15. 9 plus 6 is 15.');
    expect(said('g1-add-across-10-other-way', 'counters', f, [4, 14, 15])).toContain("Let's look together. Break apart the 9 into 4 and 5. 4 goes with 6. That makes a 10. What's a 10 and a 5 called?");
    expect(said('g1-add-across-10-other-way', 'blank', f)).toContain("Picture 9 and 6. What's 9 plus 6?");
    expect(said('g1-add-across-10-other-way', 'missing', f)).toContain(BOND(15, 6));
    expect(said('g1-add-across-10-other-way', 'missing', f, [8, 8])).toContain("It's 9. 9 and 6 make 15.");
  });

  it('Make-ten mover with five and five (R73): "top rows" and "bottom rows" (R16), the teen named (R5), the three steps in order (R10)', () => {
    const f = { kind: 'add', a: 9, b: 6, split: 'fives' } as const;
    const counters = said('g1-add-across-10-five-and-five', 'counters', f);
    expect(counters).toContain('Here are 9 and 6. The top rows make 10. How many are in the bottom rows?');
    expect(counters).toContain("What's a 10 and a 5 called?");
    expect(counters).toContain('5 plus 5 is 10. 4 plus 1 is 5. Then 10 plus 5 is 15. 9 plus 6 is 15.');
    expect(said('g1-add-across-10-five-and-five', 'counters', f, [4, 4])).toContain("Look at the bottom rows. How many are in the bottom rows? It's 5. 4 and 1 make 5.");
    expect(said('g1-add-across-10-five-and-five', 'counters', f, [5, 14, 15])).toContain("Let's look together. 9 is 5 and 4. 6 is 5 and 1. 5 and 5 make 10. 4 and 1 make 5. What's a 10 and a 5 called?");
    expect(said('g1-add-across-10-five-and-five', 'blank', f)).toContain("Picture 9 and 6. What's 9 plus 6?");
    expect(said('g1-add-across-10-five-and-five', 'numerals', f, [14, 14])).toContain("It's 15. A 10 and a 5 is called 15.");
    expect(said('g1-add-across-10-five-and-five', 'missing', f)).toContain(BOND(15, 9));
    expect(said('g1-add-across-10-five-and-five', 'missing', f, [5, 5])).toContain("It's 6. 9 and 6 make 15.");
  });

  it('Make-ten mover within 100: "What goes with 87 to make 90?", "What\'s 90 plus 4?", "What goes with 65 to make 70?" (R2, R3, R75)', () => {
    const f = { kind: 'add-across', a: 87, b: 7 } as const;
    expect(said('g1-add-across-next-ten', 'counters', f)).toContain('Here are 87 and 7. What goes with 87 to make 90?');
    expect(said('g1-add-across-next-ten', 'counters', f)).toContain("What's 90 plus 4?");
    expect(said('g1-add-across-next-ten', 'counters', f)).toContain('87 plus 3 is 90. Then 90 plus 4 is 94. 87 plus 7 is 94.');
    expect(said('g1-add-across-next-ten', 'missing', f)).toContain(BOND(94, 87));
    expect(said('g1-next-ten', 'counters', { kind: 'next-ten', n: 65 })).toContain('Here are 65. How many more make 70?');
    expect(said('g1-next-ten', 'missing', { kind: 'next-ten', n: 65 })).toContain('What goes with 65 to make 70?');
  });

  it('Make-ten mover subtracting: "14 take away 6. How many are left?" (R11), the missing part as a bond (R8, R13)', () => {
    const take = { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' } as const;
    expect(said('g1-subtract-across-10', 'counters', take)).toContain('14 take away 6. How many are left?');
    expect(said('g1-subtract-across-10', 'blank', take)).toContain('Picture 14. 14 take away 6. How many are left?');
    expect(said('g1-subtract-across-10', 'numerals', take)).toContain('14 take away 6. How many are left?');
    expect(said('g1-subtract-across-10', 'missing', take)).toContain(BOND(14, 8));
    expect(said('g1-subtract-across-10', 'counters', take)).toContain('14 take away 6 is 8.');
  });
});
