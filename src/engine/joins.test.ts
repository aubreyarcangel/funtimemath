/**
 * Bond builder asks two parts for the total before it asks for a missing part
 * (docs/teaching/rules.md R103 to R105: the result unknown first). The total
 * from two parts is its own skill in each range, before the split skill of
 * that range; the split opens once the join's counters stage has passed its
 * gate, as every prerequisite does. A double is never the first bond a child
 * meets in a stage (R68, R137).
 */
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, createChildState, deserialize, factsForSkill, getSkill, planSession, seededRng, serialize, type Fact } from './index';
import { at, passGate } from './test-helpers';

const NOW = at(2026, 11, 11);
const ids = () => SKILLS.map((d) => d.id);
const isOpen = (s: ReturnType<typeof createChildState>, id: string) => Object.values(s.skills[id as 'k-join-to-5']!.stages).some((r) => r.status !== 'locked');

describe('two parts to the total come first', () => {
  it('a join skill in each range comes before the split skill of that range', () => {
    expect(ids().indexOf('k-join-to-5')).toBeLessThan(ids().indexOf('k-split-to-5'));
    expect(ids().indexOf('k-join-to-10')).toBeLessThan(ids().indexOf('k-split-to-10'));
    for (const id of ['k-join-to-5', 'k-join-to-10'] as const) {
      const d = getSkill(id);
      expect([d.grade, d.game, d.speed], id).toEqual(['K', 'bond-builder', false]);
    }
    expect(getSkill('k-join-to-5').frame).toBe('five-frame');
    expect(getSkill('k-join-to-10').frame).toBe('ten-frame');
    expect(getSkill('k-join-to-5').prerequisites).toEqual(['k-see-to-5']);
    expect(getSkill('k-split-to-5').prerequisites).toEqual(['k-join-to-5']);
    expect(getSkill('k-join-to-10').prerequisites).toEqual(['k-join-to-5', 'k-see-6-to-10']);
    expect(getSkill('k-split-to-10').prerequisites).toEqual(['k-split-to-5', 'k-join-to-10']);
  });

  it('every join fact is two parts of at least 1, totals 2 to 5 and 6 to 10; every stage asks the total', () => {
    const totals = (id: 'k-join-to-5' | 'k-join-to-10') => factsForSkill(id).map((f) => (f.kind === 'join' ? f.a + f.b : NaN));
    expect(Math.min(...totals('k-join-to-5'))).toBe(2);
    expect(Math.max(...totals('k-join-to-5'))).toBe(5);
    expect(Math.min(...totals('k-join-to-10'))).toBe(6);
    expect(Math.max(...totals('k-join-to-10'))).toBe(10);
    for (const id of ['k-join-to-5', 'k-join-to-10'] as const) {
      for (const f of factsForSkill(id)) {
        if (f.kind !== 'join') throw new Error('not a join');
        expect(f.a).toBeGreaterThanOrEqual(1);
        expect(f.b).toBeGreaterThanOrEqual(1);
        for (const stage of getSkill(id).stages) expect(buildQuestion({ skill: id, stage, fact: f, flashMs: 1000 }).expected).toEqual([f.a + f.b]);
      }
    }
  });

  it('for a kindergarten child Bond builder opens with the join, and the split follows once the join passes counters', () => {
    let s = createChildState('rex');
    s = passGate(s, 'k-see-to-5', 'counters', NOW);
    expect(isOpen(s, 'k-join-to-5')).toBe(true);
    expect(isOpen(s, 'k-split-to-5')).toBe(false);
    s = passGate(s, 'k-join-to-5', 'counters', NOW);
    expect(isOpen(s, 'k-split-to-5')).toBe(true);
  });
});

describe('a double is not the first bond a child meets (R68, R137)', () => {
  const isDouble = (f: Fact) => (f.kind === 'join' ? f.a === f.b : f.kind === 'bond' ? f.part * 2 === f.total : false);
  it('the first question of a bond or join stage never answered is not a double', () => {
    let s = createChildState('rex');
    s = passGate(s, 'k-see-to-5', 'counters', NOW);
    for (let seed = 1; seed <= 200; seed++) {
      const plan = planSession(s, 'bond-builder', NOW, seededRng(seed));
      const first = plan.steps.find((st) => st.type === 'question' && st.question.skill === 'k-join-to-5');
      expect(first && first.type === 'question' && isDouble(first.question.fact), `seed ${seed}`).toBe(false);
    }
  });
});

describe('saves from before the joins load', () => {
  it('a kindergarten save with the split open loads without quarantine; the join is filled in and open, the split stays open', () => {
    let s = createChildState('rex');
    s = passGate(s, 'k-see-to-5', 'counters', NOW);
    const raw = JSON.parse(serialize(s));
    delete raw.skills['k-join-to-5'];
    delete raw.skills['k-join-to-10'];
    raw.skills['k-split-to-5'].stages.counters.status = 'practice';
    raw.skills['k-split-to-5'].stages.counters.window = [true, false, true];
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.skills['k-split-to-5']!.stages.counters!.window).toEqual([true, false, true]);
    expect(loaded.skills['k-split-to-5']!.stages.counters!.status).toBe('practice');
    expect(isOpen(loaded, 'k-join-to-5')).toBe(true);
    expect(isOpen(loaded, 'k-join-to-10')).toBe(false);
  });

  it('a grade 1 save places the joins it never answered, as it places every kindergarten skill', () => {
    const raw = JSON.parse(serialize(createChildState('sparkle')));
    delete raw.skills['k-join-to-5'];
    delete raw.skills['k-join-to-10'];
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.skills['k-join-to-5']!.placement?.status).toBe('pending');
    expect(loaded.skills['k-join-to-10']!.placement?.status).toBe('pending');
  });
});
