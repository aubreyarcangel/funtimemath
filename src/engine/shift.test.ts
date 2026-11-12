// Rule book (docs/teaching/rules.md), held in this file: R101: shifting a ten is a grade 1 skill.
/**
 * Shifting a ten (issue #11 part A): 43 is 40 and 3; shift a ten, and 43 is 30
 * and 13. Within 50 (docs/teaching/make-ten-mover.md). A grade 1 Make-ten
 * mover skill on the tens and ones picture, with two answers at every stage:
 * the ones (on 0 to 10), then the ones and the ten shifted (on 0 to 20).
 */
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, createChildState, deserialize, factsForSkill, getSkill, planSession, seededRng, serialize, type ChildState, type SkillId } from './index';
import { at, passGate } from './test-helpers';

const NOW = at(2026, 11, 12);
const SHIFT: SkillId = 'g1-shift-a-ten';
const open = (s: ChildState, id: SkillId) => Object.values(s.skills[id]!.stages).some((r) => r.status !== 'locked');

/** Sparkle with every kindergarten skill placed (its placement settled) and every skill before the next ten through counters. */
function sparkleBeforeNextTen(): ChildState {
  let s = createChildState('sparkle');
  for (const id of SKILLS.filter((d) => d.grade === 'K').map((d) => d.id)) {
    s = { ...s, skills: { ...s.skills, [id]: { ...s.skills[id]!, placement: null } } };
  }
  for (const def of SKILLS) {
    if (def.id === 'g1-next-ten' || def.id === SHIFT) continue;
    if (def.grade === '1' && def.game === 'make-ten-mover' && def.id !== 'g1-add-across-10') continue;
    const rec = s.skills[def.id]!;
    if (rec.stages.counters!.status === 'locked') s = { ...s, skills: { ...s.skills, [def.id]: { ...rec, stages: { ...rec.stages, counters: { ...rec.stages.counters!, status: 'practice' } } } } };
    s = passGate(s, def.id, 'counters', NOW);
  }
  expect(s.skills['g1-next-ten']!.stages.counters!.status).toBe('practice');
  return s;
}

describe('shifting a ten: the skill', () => {
  it('is a grade 1 Make-ten mover skill on the tens and ones picture, four stages, no speed stage', () => {
    const def = getSkill(SHIFT);
    expect(def).toMatchObject({ grade: '1', game: 'make-ten-mover', prerequisites: ['g1-next-ten', 'k-see-21-to-50'], speed: false, frame: 'tens-and-ones', flashCounters: false });
    // Like the next ten and adding across it, a new skill (not another way of the same sum) opens from its prerequisites' counters stage.
    expect(def.prerequisiteStage).toBeUndefined();
    expect(def.stages).toEqual(['counters', 'blank', 'numerals', 'missing']);
  });

  it('comes right after adding across the next ten and before subtracting within 100, and the other ways of adding across 10 stay the last two', () => {
    const ids = SKILLS.filter((d) => d.game === 'make-ten-mover').map((d) => d.id);
    expect(ids.indexOf(SHIFT)).toBe(ids.indexOf('g1-add-across-next-ten') + 1);
    expect(ids.indexOf('g1-subtract-within-100')).toBe(ids.indexOf(SHIFT) + 1);
    expect(ids.slice(-2)).toEqual(['g1-add-across-10-other-way', 'g1-add-across-10-five-and-five']);
    expect(ids.at(-1)).toBe('g1-add-across-10-five-and-five');
  });

  it('its facts: 21 to 49, never a multiple of ten (27)', () => {
    const facts = factsForSkill(SHIFT);
    expect(facts).toHaveLength(27);
    const ns = facts.map((f) => (f.kind === 'shift-ten' ? f.n : NaN));
    expect(ns).toEqual([...Array(29).keys()].map((i) => 21 + i).filter((n) => n % 10 !== 0));
  });

  it('asks two parts at every stage: the ones, then the ones with the ten shifted (43: 3, then 13)', () => {
    for (const stage of getSkill(SHIFT).stages) {
      for (const f of factsForSkill(SHIFT)) {
        if (f.kind !== 'shift-ten') throw new Error('wrong fact kind');
        const q = buildQuestion({ skill: SHIFT, stage, fact: f, flashMs: 3000 });
        expect(q.expected, `${stage} ${f.n}`).toEqual([f.n % 10, (f.n % 10) + 10]);
        expect(q.itemKey).toBe(`shift-ten:${f.n}`);
        expect(q.makeTen).toBeNull();
      }
    }
    const q = buildQuestion({ skill: SHIFT, stage: 'counters', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 });
    expect(q.expected).toEqual([3, 13]);
    expect(q).toMatchObject({ frame: 'tens-and-ones', showCounters: true, flashMs: null, equation: 'none' });
    expect(buildQuestion({ skill: SHIFT, stage: 'blank', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 })).toMatchObject({ frame: 'tens-and-ones', showCounters: false, needsHearing: true });
    expect(buildQuestion({ skill: SHIFT, stage: 'numerals', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 })).toMatchObject({ frame: null, equation: 'numerals' });
    expect(buildQuestion({ skill: SHIFT, stage: 'missing', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 })).toMatchObject({ frame: null, equation: 'missing-part' });
  });
});

describe('shifting a ten: when it opens', () => {
  it('stays locked until the next ten passes its counters gate, then opens at counters only', () => {
    let s = sparkleBeforeNextTen();
    expect(open(s, SHIFT)).toBe(false);
    s = passGate(s, 'g1-next-ten', 'counters', NOW);
    expect(s.skills[SHIFT]!.stages.counters!.status).toBe('practice');
    for (const stage of ['blank', 'numerals', 'missing'] as const) expect(s.skills[SHIFT]!.stages[stage]!.status).toBe('locked');
  });

  it('once open, it is planned in Make-ten mover', () => {
    const s = passGate(sparkleBeforeNextTen(), 'g1-next-ten', 'counters', NOW);
    let asked = 0;
    for (let seed = 1; seed <= 20; seed++) {
      for (const st of planSession(s, 'make-ten-mover', NOW, seededRng(seed)).steps) {
        if (st.type === 'question' && st.question.skill === SHIFT) {
          asked++;
          expect(st.question.fact.kind).toBe('shift-ten');
        }
      }
    }
    expect(asked).toBeGreaterThan(0);
  });

  it('a save made before the skill existed loads, with the skill locked', () => {
    const raw = JSON.parse(serialize(createChildState('sparkle')));
    delete raw.skills[SHIFT];
    const s = deserialize(JSON.stringify(raw));
    expect(open(s, SHIFT)).toBe(false);
  });
});
