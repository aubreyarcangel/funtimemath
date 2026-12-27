// Rule book (docs/teaching/rules.md), held in this file: R26: counters show quantities, blank a frame, numerals no frame; R69: make-ten items split the second addend first.
import { describe, expect, it } from 'vitest';
import { factsForSkill, generateQuestion, type QuestionSpec } from './items';
import { seededRng } from './rng';
import { getSkill, SKILLS, skillsForGrade, type Grade } from './skills';

/** Every number a question puts in front of the child or expects back. */
function numbersIn(q: QuestionSpec): number[] {
  const out: number[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === 'number') out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(q.fact);
  walk(q.expected);
  return out;
}

/**
 * The grade caps from docs/design.md §2, written out independently of the engine.
 * K: within 10; teens only as 10 + n up to 19; quantities from 21 to 99 seen as
 * tens and ones (1 to 9 ones, never a multiple of ten; the ADR 0001 amendment).
 * Grade 1: within 20; plus next-ten and single-digit-across-the-next-ten within 100; plus a single
 * digit taken across a ten from 21 to 99 (the ADR 0001 amendment of 2026-11-12 for subtracting within
 * 100); plus shifting a ten within 50 (21 to 49, never a multiple of ten; the ADR 0001 amendment of
 * 2026-11-12 for shifting a ten, its own).
 */
function violatesGrade2(q: QuestionSpec): string | null {
  const nums = numbersIn(q);
  if (nums.some((n) => !Number.isInteger(n) || n < 0)) return 'non-whole or negative number';
  // Within 100 (the ADR 0001 amendment for grade 2), but for a wrong card's: 50 and 3 shown wrong as 30 and 5.
  if (Math.max(...nums) > 100) return 'over 100';
  const f = q.fact;
  const twoDigit = (n: number) => n >= 11 && n <= 99 && n % 10 !== 0;
  switch (f.kind) {
    case 'forms':
      return f.a % 10 === 0 && f.a >= 20 && f.b >= 1 && f.b <= 9 && f.a + f.b <= 99 ? null : 'forms not tens and ones from 21 to 99';
    case 'shift-ten':
      return f.n >= 51 && f.n <= 99 && f.n % 10 !== 0 ? null : 'shift a ten outside 51-99';
    case 'add-three': {
      const [a, b, c] = f.numbers;
      if (f.numbers.some((n) => n < 1 || n > 9)) return 'not single digits';
      return [a + b, a + c, b + c].filter((s) => s === 10).length === 1 ? null : 'not exactly one pair that makes ten';
    }
    case 'join-tens':
      return f.a % 10 === 0 && f.b % 10 === 0 && f.a >= 10 && f.b >= 10 && f.a + f.b <= 100 ? null : 'not tens within 100';
    case 'take-tens':
      return f.total % 10 === 0 && f.take % 10 === 0 && f.take >= 10 && f.total - f.take >= 10 && f.total <= 100 ? null : 'not tens within 100';
    case 'add-places':
      return f.numbers.every(twoDigit) && f.numbers.reduce((t, n) => t + n, 0) <= 99 ? null : 'not two-digit numbers to 99';
    case 'take-places':
      return twoDigit(f.a) && twoDigit(f.b) && Math.floor((f.a - f.b) / 10) >= 1 ? null : 'not a two-digit take away with a ten left';
    default:
      return `no grade 2 skill asks ${f.kind}`;
  }
}

function violatesCap(q: QuestionSpec, grade: Grade): string | null {
  const nums = numbersIn(q);
  if (nums.some((n) => !Number.isInteger(n) || n < 0)) return 'non-whole or negative number';
  const max = Math.max(...nums);
  const f = q.fact;
  if (getSkill(q.skill).grade === '2') return violatesGrade2(q);
  // The scale (docs/teaching/steady-scale.md): every number of the statement, true and as written, from 1,
  // and each side's total, true and as written, within the grade's range.
  if (f.kind === 'balance') {
    const cap = grade === 'K' ? 10 : 20;
    const truth = [...f.left, ...f.right];
    const written = truth.map((n, i) => (i === f.place && f.instead !== null ? f.instead : n));
    for (const statement of [truth, written]) {
      if (statement.some((n) => n < 1 || n > cap)) return `scale number outside 1-${cap}`;
      for (const side of [statement.slice(0, f.left.length), statement.slice(f.left.length)]) {
        if (side.reduce((a, b) => a + b, 0) > cap) return `scale side over ${cap}`;
      }
    }
    return max <= cap ? null : `scale item over ${cap}`;
  }
  // Many ways (docs/teaching/many-ways.md), kindergarten: the counters' parts and every card's parts and total
  // within 10, or for a teen (a ten and 1 to 9 ones) within 19, as a teen is 10 and n.
  if (f.kind === 'forms') {
    const teen = f.a + f.b > 10;
    if (teen && (f.a !== 10 || f.b < 1 || f.b > 9)) return 'forms over 10 and not a teen as 10 and n';
    const cap = grade === '1' ? 20 : teen ? 19 : 10;
    for (const [p, q] of [[f.a, f.b], ...f.cards]) {
      if (p! < 1 || q! < 1) return 'a part under 1';
      if (p! + q! > cap) return `a card over ${cap}`;
    }
    return max <= cap ? null : `forms item over ${cap}`;
  }
  // A kindergarten skill, in either grade (grade 1 places them).
  if (f.kind === 'quantity') {
    if (f.n < 21 || f.n > 99 || f.n % 10 === 0) return 'quantity outside 21-99 or a multiple of ten';
    return max <= f.n ? null : 'quantity item over its own number';
  }
  if (grade === 'K') {
    if (f.kind === 'teen') {
      if (f.ones < 1 || f.ones > 9) return 'teen outside 11-19';
      return max <= 19 ? null : 'teen item over 19';
    }
    return max <= 10 ? null : `K item over 10 (${max})`;
  }
  if (f.kind === 'next-ten') {
    const target = Math.ceil(f.n / 10) * 10;
    if (target > 100) return 'next ten past 100';
    return max <= 100 ? null : 'next-ten item over 100';
  }
  if (f.kind === 'add-across') {
    if (f.b > 9) return 'second addend not a single digit';
    if ((f.a % 10) + f.b <= 10) return 'does not cross the next ten';
    if (f.a + f.b > 100) return 'sum past 100';
    return max <= 100 ? null : 'over 100';
  }
  if (f.kind === 'shift-ten') {
    if (f.n < 21 || f.n > 49 || f.n % 10 === 0) return 'shift a ten outside 21-49 or a multiple of ten';
    return max <= f.n ? null : 'shift a ten item over its own number';
  }
  // Subtracting a single digit across a ten within 100 (the ADR 0001 amendment of 2026-11-12):
  // 21 to 99, not a multiple of ten, take 2 to 9, more than its ones.
  if (f.kind === 'subtract-across') {
    if (f.a < 21 || f.a > 99 || f.a % 10 === 0) return 'start outside 21-99 or a multiple of ten';
    if (f.b < 2 || f.b > 9) return 'take not 2 to 9';
    if (f.b <= f.a % 10) return 'does not cross a ten';
    return max <= 100 ? null : 'over 100';
  }
  return max <= 20 ? null : `grade 1 item over 20 (${max})`;
}

describe('grade caps', () => {
  for (const grade of ['K', '1', '2'] as const) {
    it(`no generated item for grade ${grade} exceeds the cap, over many seeds`, () => {
      let checked = 0;
      for (const def of skillsForGrade(grade)) {
        for (const stage of def.stages) {
          for (let seed = 1; seed <= 300; seed++) {
            const rng = seededRng(seed * 7919 + def.stages.indexOf(stage));
            const q = generateQuestion(def.id, stage, rng, 3000);
            expect(violatesCap(q, grade), `${def.id}/${stage} ${q.itemKey}`).toBeNull();
            checked++;
          }
        }
      }
      expect(checked).toBeGreaterThan(1000);
    });
  }

  it('every enumerable fact of every skill is within its own grade cap', () => {
    for (const def of SKILLS) {
      for (const fact of factsForSkill(def.id)) {
        for (const stage of def.stages) {
          const q = generateQuestion(def.id, stage, () => 0, 3000, fact);
          expect(violatesCap(q, def.grade), `${def.id} ${q.itemKey}`).toBeNull();
        }
      }
    }
  });

  it('kindergarten skills never show a number over 10 except a teen as 10 and n, or a quantity seen as tens and ones', () => {
    for (const def of skillsForGrade('K')) {
      for (const fact of factsForSkill(def.id)) {
        if (fact.kind === 'teen' || fact.kind === 'quantity' || (fact.kind === 'forms' && fact.a === 10)) continue;
        const q = generateQuestion(def.id, 'counters', () => 0, 3000, fact);
        expect(Math.max(...numbersIn(q))).toBeLessThanOrEqual(10);
      }
    }
  });
});

describe('item generators', () => {
  it('make-ten items split the second addend first: the first part asked is how many of the second fill the first\'s ten, and some of the second is left', () => {
    // The split itself (toTen and rest) is the picture's: src/pictures/make-ten.test.ts lays out every fact.
    for (const skill of ['g1-add-across-10', 'g1-add-across-next-ten'] as const) {
      for (const fact of factsForSkill(skill)) {
        const q = generateQuestion(skill, 'counters', () => 0, 3000, fact);
        if (fact.kind !== 'add' && fact.kind !== 'add-across') throw new Error('wrong fact kind');
        expect(fact).not.toHaveProperty('split');
        const toTen = 10 - (fact.a % 10);
        expect(q.expected[0]).toBe(toTen);
        expect(fact.b - toTen).toBeGreaterThan(0);
      }
    }
  });

  it('only the blank stage needs the prompt heard', () => {
    const rng = seededRng(1);
    expect(generateQuestion('k-see-to-5', 'blank', rng, 3000).needsHearing).toBe(true);
    for (const stage of ['counters', 'numerals', 'missing', 'fast'] as const) {
      expect(generateQuestion('k-see-to-5', stage, rng, 3000).needsHearing).toBe(false);
    }
  });

  it('shows quantities at counters, a blank frame at blank, and no frame at numeral stages', () => {
    const rng = seededRng(2);
    const c = generateQuestion('k-see-6-to-10', 'counters', rng, 2000);
    expect(c.frame).toBe('ten-frame');
    expect(c.showCounters).toBe(true);
    expect(c.flashMs).toBe(2000);
    const b = generateQuestion('k-see-6-to-10', 'blank', rng, 2000);
    expect(b.frame).toBe('ten-frame');
    expect(b.showCounters).toBe(false);
    expect(b.flashMs).toBeNull();
    const n = generateQuestion('k-see-6-to-10', 'numerals', rng, 2000);
    expect(n.frame).toBeNull();
    expect(n.equation).toBe('numerals');
    const m = generateQuestion('k-see-6-to-10', 'missing', rng, 2000);
    expect(m.equation).toBe('missing-part');
  });

  it('the flash frame asks how many, then how many more make the target', () => {
    const q = generateQuestion('k-see-6-to-10', 'counters', () => 0, 3000, {
      kind: 'see',
      count: 7,
      target: 10,
    });
    expect(q.expected).toEqual([7, 3]);
  });

  it('adding across a ten with counters asks how many fill the ten, then the total', () => {
    const q = generateQuestion('g1-add-across-10', 'counters', () => 0, 3000, { kind: 'add', a: 8, b: 6 });
    expect(q.expected).toEqual([2, 14]);
    const r = generateQuestion('g1-add-across-next-ten', 'counters', () => 0, 3000, {
      kind: 'add-across',
      a: 87,
      b: 7,
    });
    expect(r.expected).toEqual([3, 94]);
  });

  it('adding across a ten asks two parts only at counters, for every fact', () => {
    for (const skill of ['g1-add-across-10', 'g1-add-across-next-ten'] as const) {
      const stages = getSkill(skill).stages;
      expect(stages).toEqual(['counters', 'blank', 'numerals', 'missing']);
      for (const fact of factsForSkill(skill)) {
        if (fact.kind !== 'add' && fact.kind !== 'add-across') throw new Error('wrong fact kind');
        for (const stage of stages) {
          const q = generateQuestion(skill, stage, () => 0, 3000, fact);
          if (stage === 'counters') {
            // How many fill the ten, worked out here rather than taken from the question.
            const toTen = 10 - (fact.a % 10);
            expect(q.expected).toEqual([toTen, fact.a + fact.b]);
            // The part that fills the ten is part of the second number, with some of it left. That it and the
            // rest make the second number (toTen + rest = b) is the picture's, for every fact: checkLayout in
            // src/pictures/make-ten.test.ts; Make-ten mover refuses a key whose first part is not that toTen.
            expect(q.expected[0]!).toBeLessThan(fact.b);
          } else if (stage === 'missing') {
            expect(q.expected).toEqual([fact.b]);
          } else {
            expect(q.expected).toEqual([fact.a + fact.b]);
          }
        }
      }
    }
  });

  it('no skill whose facts add across a ten has a speed stage, so the two-part answer with the picture is only ever at counters', () => {
    // expectedFor asks two parts whenever the picture is shown (counters or fast); these skills never reach fast.
    const adding = SKILLS.filter((s) => factsForSkill(s.id).some((f) => f.kind === 'add' || f.kind === 'add-across'));
    expect(adding.map((s) => s.id)).toEqual(['g1-add-across-10', 'g1-add-across-next-ten', 'g1-add-across-10-other-way', 'g1-add-across-10-five-and-five']);
    for (const s of adding) {
      expect(s.speed, s.id).toBe(false);
      expect(s.stages, s.id).not.toContain('fast');
    }
  });

  it('a question spec carries nothing that tells a check from practice', () => {
    const q = generateQuestion('k-see-to-5', 'counters', seededRng(3), 3000);
    for (const key of ['kind', 'hints', 'droppedFrom', 'scored']) expect(q).not.toHaveProperty(key);
  });

  it('item keys name the maths, not the stage', () => {
    const fact = { kind: 'bond', total: 7, part: 3 } as const;
    const a = generateQuestion('k-split-to-10', 'counters', () => 0, 3000, fact);
    const b = generateQuestion('k-split-to-10', 'missing', () => 0, 3000, fact);
    expect(a.itemKey).toBe(b.itemKey);
  });
});
