/**
 * Grade 2's nine skills (docs/teaching/grade-2-skill-map.md): their facts and answers, what a child who starts there
 * meets, and that nothing of a kindergarten or grade 1 child's record changes because they exist.
 */
import { describe, expect, it } from 'vitest';
import { factKey, factsForSkill, generateQuestion, isDouble, onesOf, pairThatMakesTen, type Fact } from './items';
import { deserialize, serialize } from './persistence';
import { planSession, unlockedGames } from './plan';
import { seededRng } from './rng';
import { SKILLS, getSkill, skillsForGrade, type SkillId } from './skills';
import { createChildState, isMarked, setGrade } from './state';
import { adultSummary } from './summary';
import { at, passAllGates } from './test-helpers';

const NOW = at(2026, 12, 27);
const GRADE_2 = SKILLS.filter((s) => s.grade === '2');
const facts = <K extends Fact['kind']>(skill: SkillId, kind: K) => {
  const all = factsForSkill(skill);
  expect(all.every((f) => f.kind === kind), skill).toBe(true);
  return all as readonly Extract<Fact, { kind: K }>[];
};
const answers = (skill: SkillId, fact: Fact, stage: 'counters' | 'numerals' | 'missing' = 'counters') => generateQuestion(skill, stage, () => 0, 3000, fact).expected;

describe('grade 2: the skills', () => {
  it('are nine, listed after every earlier skill, each after its own prerequisites, none timed', () => {
    expect(GRADE_2).toHaveLength(9);
    expect(SKILLS.slice(-9)).toEqual(GRADE_2);
    for (const s of GRADE_2) {
      expect(s.speed, s.id).toBe(false);
      for (const p of s.prerequisites) expect(SKILLS.indexOf(getSkill(p)), `${s.id} after ${p}`).toBeLessThan(SKILLS.indexOf(s));
    }
  });

  it('have enough facts to vary, none twice', () => {
    for (const s of GRADE_2) {
      const keys = factsForSkill(s.id).map(factKey);
      expect(new Set(keys).size, s.id).toBe(keys.length);
      expect(keys.length, s.id).toBeGreaterThanOrEqual(44);
    }
  });
});

describe('grade 2: the facts', () => {
  it('46 on cards: the right one, its digits read as its parts, and its digits the wrong way round, in every place', () => {
    const all = facts('g2-forms-two-digit', 'forms');
    const f = all.find((x) => x.a === 40 && x.b === 6 && x.card === 'bond')!;
    expect([...f.cards].map((c) => c.join('+')).sort()).toEqual(['4+6', '40+6', '60+4']);
    const same = all.find((x) => x.a === 40 && x.b === 4 && x.card === 'bond')!;
    expect([...same.cards].map((c) => c.join('+')).sort()).toEqual(['4+4', '40+4', '40+5']);
    const places = all.map((x) => x.cards.findIndex((c) => c[0] === x.a && c[1] === x.b));
    for (const p of [0, 1, 2]) expect(places.filter((x) => x === p).length).toBeGreaterThan(all.length / 5);
    // No other card is true too: none shows the right parts the other way round (22 as 2 and 20).
    for (const x of all) expect(x.cards.some((c) => c[0] === x.b && c[1] === x.a), JSON.stringify(x)).toBe(false);
    // The ones-blank cards all show the total asked about.
    for (const x of all.filter((y) => y.card === 'bond-part' && y.a !== y.b * 10)) expect(new Set(x.cards.map((c) => c.join('+'))).size).toBe(3);
  });

  it('three numbers: the pair that makes ten is asked by its place, then the total', () => {
    expect(answers('g2-three-addends', { kind: 'add-three', numbers: [6, 5, 4] })).toEqual([2, 15]);
    expect(answers('g2-three-addends', { kind: 'add-three', numbers: [6, 5, 4] }, 'numerals')).toEqual([15]);
    const places = facts('g2-three-addends', 'add-three').map((f) => pairThatMakesTen(f.numbers));
    for (const p of [1, 2, 3]) expect(places.filter((x) => x === p).length).toBe(places.length / 3);
  });

  it('tens: 30 and 40 make 70, 80 take away 50 leaves 30', () => {
    expect(answers('g2-add-tens', { kind: 'join-tens', a: 30, b: 40 })).toEqual([70]);
    expect(answers('g2-subtract-tens', { kind: 'take-tens', total: 80, take: 50 }, 'missing')).toEqual([30]);
  });

  it('two-digit adding asks the tens, the ones, then both; a new ten only in the skill that is about it', () => {
    expect(answers('g2-add-two-digit-regroup', { kind: 'add-places', numbers: [47, 25] })).toEqual([60, 12, 72]);
    const ones = (skill: SkillId) => facts(skill, 'add-places').map((f) => f.numbers.reduce((t, n) => t + onesOf(n), 0));
    expect(Math.max(...ones('g2-add-two-digit'))).toBe(9);
    expect(Math.min(...ones('g2-add-two-digit-regroup'))).toBe(10);
    expect([Math.min(...ones('g2-add-three-two-digit')), Math.max(...ones('g2-add-three-two-digit'))]).toEqual([10, 19]);
  });

  it('two-digit take aways: about two in three need a ten shifted, so the child has to look', () => {
    expect(answers('g2-subtract-two-digit', { kind: 'take-places', a: 53, b: 27 })).toEqual([13, 20, 6, 26]);
    expect(answers('g2-subtract-two-digit', { kind: 'take-places', a: 58, b: 27 })).toEqual([30, 1, 31]);
    const all = facts('g2-subtract-two-digit', 'take-places');
    const shifting = all.filter((f) => onesOf(f.a) < onesOf(f.b)).length / all.length;
    expect(shifting).toBeGreaterThan(0.55);
    expect(shifting).toBeLessThan(0.8);
  });
});

describe('grade 2: a child who starts there', () => {
  const fresh = createChildState('p1', '2');

  it('never opens a tens stage on a double: 10 + 10, or 40 take away 20 (R68, R137)', () => {
    expect(isDouble({ kind: 'join-tens', a: 10, b: 10 })).toBe(true);
    expect(isDouble({ kind: 'take-tens', total: 40, take: 20 })).toBe(true);
    const opened = passAllGates(fresh, 'g2-add-tens', ['counters'], NOW);
    for (let seed = 1; seed <= 150; seed++) {
      for (const s of [fresh, opened]) {
        const met = new Set<string>();
        for (const step of planSession(s, 'bond-builder', NOW, seededRng(seed)).steps) {
          if (step.type !== 'question') continue;
          const { skill, stage, fact } = step.question;
          const first = !met.has(`${skill}/${stage}`) && s.skills[skill]!.stages[stage]!.scoredAnswers === 0;
          met.add(`${skill}/${stage}`);
          if (first) expect(isDouble(fact), `seed ${seed} ${JSON.stringify(fact)}`).toBe(false);
        }
      }
    }
  });


  it('has every earlier skill marked known, and starts on grade 2 work alone, in three games', () => {
    for (const s of skillsForGrade('1')) expect(isMarked(fresh, s.id), s.id).toBe(true);
    expect(new Set(unlockedGames(fresh))).toEqual(new Set(['bond-builder', 'make-ten-mover', 'many-ways']));
    for (const game of unlockedGames(fresh)) {
      for (const step of planSession(fresh, game, NOW, seededRng(1)).steps) if (step.type === 'question') expect(getSkill(step.question.skill).grade, game).toBe('2');
    }
  });

  it('is saved and loaded as it is', () => {
    expect(deserialize(serialize(fresh))).toEqual(fresh);
  });
});

describe('grade 2 changes nothing for a child in an earlier grade', () => {
  it('their record holds no grade 2 skill, and their grade can be complete without one', () => {
    for (const grade of ['K', '1'] as const) {
      const s = createChildState('sparkle', grade);
      expect(Object.keys(s.skills).filter((id) => id.startsWith('g2-'))).toEqual([]);
      expect(adultSummary(s, NOW).skills.some((x) => x.skill.startsWith('g2-'))).toBe(false);
    }
  });

  it('moving to grade 2 and back keeps every record they earned', () => {
    const first = 'k-see-to-5';
    const played = passAllGates(createChildState('rex', 'K'), first, getSkill(first).stages, NOW);
    const there = setGrade(played, '2');
    expect(there.skills[first]).toEqual(played.skills[first]);
    const back = setGrade(there, 'K');
    for (const [id, rec] of Object.entries(played.skills)) expect(back.skills[id as SkillId], id).toEqual(rec);
  });
});
