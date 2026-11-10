import { describe, expect, it } from 'vitest';
import { factsForSkill, generateQuestion, type QuestionSpec } from './items';
import { seededRng } from './rng';
import { SKILLS, skillsForGrade, type Grade } from './skills';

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
  walk(q.makeTen);
  return out;
}

/**
 * The grade caps from docs/design.md §2, written out independently of the engine.
 * K: within 10; teens only as 10 + n up to 19.
 * Grade 1: within 20; plus next-ten and single-digit-across-the-next-ten within 100.
 */
function violatesCap(q: QuestionSpec, grade: Grade): string | null {
  const nums = numbersIn(q);
  if (nums.some((n) => !Number.isInteger(n) || n < 0)) return 'non-whole or negative number';
  const max = Math.max(...nums);
  const f = q.fact;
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
  return max <= 20 ? null : `grade 1 item over 20 (${max})`;
}

describe('grade caps', () => {
  for (const grade of ['K', '1'] as const) {
    it(`no generated item for grade ${grade} exceeds the cap, over many seeds`, () => {
      let checked = 0;
      for (const def of skillsForGrade(grade)) {
        for (const stage of def.stages) {
          for (let seed = 1; seed <= 300; seed++) {
            const rng = seededRng(seed * 7919 + def.stages.indexOf(stage));
            const q = generateQuestion(def.id, stage, 'practice', rng, 3000);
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
          const q = generateQuestion(def.id, stage, 'practice', () => 0, 3000, fact);
          expect(violatesCap(q, def.grade), `${def.id} ${q.itemKey}`).toBeNull();
        }
      }
    }
  });

  it('kindergarten skills never show a number over 10 except a teen as 10 and n', () => {
    for (const def of skillsForGrade('K')) {
      for (const fact of factsForSkill(def.id)) {
        if (fact.kind === 'teen') continue;
        const q = generateQuestion(def.id, 'counters', 'practice', () => 0, 3000, fact);
        expect(Math.max(...numbersIn(q))).toBeLessThanOrEqual(10);
      }
    }
  });
});

describe('item generators', () => {
  it('make-ten items split the second addend first', () => {
    for (const skill of ['g1-add-across-10', 'g1-add-across-next-ten'] as const) {
      for (const fact of factsForSkill(skill)) {
        const q = generateQuestion(skill, 'counters', 'practice', () => 0, 3000, fact);
        if (fact.kind !== 'add' && fact.kind !== 'add-across') throw new Error('wrong fact kind');
        expect(q.makeTen?.split).toBe('second');
        const toTen = 10 - (fact.a % 10);
        expect(q.makeTen?.toTen).toBe(toTen);
        expect(q.makeTen?.rest).toBe(fact.b - toTen);
        expect(q.makeTen!.rest).toBeGreaterThan(0);
      }
    }
  });

  it('only the blank stage needs the prompt heard', () => {
    const rng = seededRng(1);
    expect(generateQuestion('k-see-to-5', 'blank', 'practice', rng, 3000).needsHearing).toBe(true);
    for (const stage of ['counters', 'numerals', 'missing', 'fast'] as const) {
      expect(generateQuestion('k-see-to-5', stage, 'practice', rng, 3000).needsHearing).toBe(false);
    }
  });

  it('shows quantities at counters, a blank frame at blank, and no frame at numeral stages', () => {
    const rng = seededRng(2);
    const c = generateQuestion('k-see-6-to-10', 'counters', 'practice', rng, 2000);
    expect(c.frame).toBe('ten-frame');
    expect(c.showCounters).toBe(true);
    expect(c.flashMs).toBe(2000);
    const b = generateQuestion('k-see-6-to-10', 'blank', 'practice', rng, 2000);
    expect(b.frame).toBe('ten-frame');
    expect(b.showCounters).toBe(false);
    expect(b.flashMs).toBeNull();
    const n = generateQuestion('k-see-6-to-10', 'numerals', 'practice', rng, 2000);
    expect(n.frame).toBeNull();
    expect(n.equation).toBe('numerals');
    const m = generateQuestion('k-see-6-to-10', 'missing', 'practice', rng, 2000);
    expect(m.equation).toBe('missing-part');
  });

  it('the flash frame asks how many, then how many more make the target', () => {
    const q = generateQuestion('k-see-6-to-10', 'counters', 'practice', () => 0, 3000, {
      kind: 'see',
      count: 7,
      target: 10,
    });
    expect(q.expected).toEqual([7, 3]);
  });

  it('checks and placements carry no hints; practice does', () => {
    const rng = seededRng(3);
    expect(generateQuestion('k-see-to-5', 'counters', 'practice', rng, 3000).hints).toBe(true);
    expect(generateQuestion('k-see-to-5', 'counters', 'check', rng, 3000).hints).toBe(false);
    expect(generateQuestion('k-see-to-5', 'counters', 'placement', rng, 3000).hints).toBe(false);
  });

  it('item keys name the maths, not the stage', () => {
    const fact = { kind: 'bond', total: 7, part: 3 } as const;
    const a = generateQuestion('k-split-to-10', 'counters', 'practice', () => 0, 3000, fact);
    const b = generateQuestion('k-split-to-10', 'missing', 'practice', () => 0, 3000, fact);
    expect(a.itemKey).toBe(b.itemKey);
  });
});
