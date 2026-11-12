// Rule book (docs/teaching/rules.md), held in this file: R78, R79: the three subtracting methods are skills in his order; R82: one method at a time: the next opens only when the one before is secure.
/**
 * Subtracting across 10 leads with one method (docs/teaching/rules.md R76 to
 * R83): the make 10 strategy (take to ten) first; take from ten only once take
 * to ten is secure; the missing part only once take from ten is secure.
 *
 * "Secure" uses the engine's own signals, no new rule: each method is its own
 * skill with the four support stages, and the next method opens once every
 * support stage of the one before has passed its accuracy gate (9 of the last
 * 10 first tries, ADR 0002). Nothing new: no timing, no other count.
 */
import { describe, expect, it } from 'vitest';
import { SKILLS, createChildState, deserialize, factsForSkill, getSkill, planSession, seededRng, serialize, type SkillId } from './index';
import { at, passAllGates, passGate } from './test-helpers';

const NOW = at(2026, 11, 11);
const SUB: SkillId = 'g1-subtract-across-10';
const FROM: SkillId = 'g1-subtract-from-ten';
const PART: SkillId = 'g1-subtract-missing-part';
const SUPPORT = ['counters', 'blank', 'numerals', 'missing'] as const;
const open = (s: ReturnType<typeof createChildState>, id: SkillId) => Object.values(s.skills[id]!.stages).some((r) => r.status !== 'locked');

/** Sparkle with adding across 10 secure enough that subtracting has opened. */
function sparkleSubtracting() {
  let s = createChildState('sparkle');
  for (const id of SKILLS.filter((d) => d.grade === 'K').map((d) => d.id)) {
    s = { ...s, skills: { ...s.skills, [id]: { ...s.skills[id]!, placement: null } } };
  }
  // Pass each counters stage in teaching order, as each opens, up to adding across 10.
  for (const def of SKILLS) {
    if (def.id === SUB) break;
    s = { ...s, skills: { ...s.skills } };
    if (s.skills[def.id]!.stages.counters!.status === 'locked') s = passGate({ ...s, skills: { ...s.skills, [def.id]: { ...s.skills[def.id]!, stages: { ...s.skills[def.id]!.stages, counters: { ...s.skills[def.id]!.stages.counters!, status: 'practice' } } } } }, def.id, 'counters', NOW);
    else s = passGate(s, def.id, 'counters', NOW);
  }
  return s;
}

describe('subtracting across 10: one method at a time, the make 10 strategy first', () => {
  it('each method is its own skill, in his order: take to ten, take from ten, missing part', () => {
    const ids = SKILLS.map((d) => d.id);
    expect(ids.indexOf(SUB)).toBeLessThan(ids.indexOf(FROM));
    expect(ids.indexOf(FROM)).toBeLessThan(ids.indexOf(PART));
    const methods = (id: SkillId) => new Set(factsForSkill(id).map((f) => (f.kind === 'subtract' ? f.method : f.kind)));
    expect(methods(SUB)).toEqual(new Set(['take-to-ten']));
    expect(methods(FROM)).toEqual(new Set(['take-from-ten']));
    expect(methods(PART)).toEqual(new Set(['missing-part']));
    expect(getSkill(FROM).prerequisites).toEqual([SUB]);
    expect(getSkill(PART).prerequisites).toEqual([FROM]);
  });

  it('take to ten alone, until every one of its support stages has passed the accuracy gate', () => {
    let s = sparkleSubtracting();
    expect(open(s, SUB)).toBe(true);
    expect(open(s, FROM)).toBe(false);
    for (const [i, stage] of SUPPORT.entries()) {
      s = passGate(s, SUB, stage, NOW);
      expect(open(s, FROM), `after ${stage}`).toBe(i === SUPPORT.length - 1);
    }
    expect(s.skills[FROM]!.stages.counters!.status).toBe('practice');
    expect(open(s, PART)).toBe(false);
    s = passAllGates(s, FROM, SUPPORT, NOW);
    expect(open(s, PART)).toBe(true);
  });

  it('a session while only take to ten is open asks take to ten only', () => {
    const s = sparkleSubtracting();
    for (let seed = 1; seed <= 40; seed++) {
      const plan = planSession(s, 'make-ten-mover', NOW, seededRng(seed));
      for (const st of plan.steps) {
        if (st.type !== 'question' || st.question.fact.kind !== 'subtract') continue;
        expect(st.question.fact.method, `seed ${seed}`).toBe('take-to-ten');
      }
    }
  });
});

describe('saves from before the methods were split still load', () => {
  /** A save as the app wrote it before: no take-from-ten or missing-part skills, and drops of any method under subtracting across 10. */
  function oldSave(secure: boolean): string {
    let s = sparkleSubtracting();
    s = secure ? passAllGates(s, SUB, SUPPORT, NOW) : passGate(s, SUB, 'counters', NOW);
    const raw = JSON.parse(serialize(s));
    delete raw.skills[FROM];
    delete raw.skills[PART];
    raw.itemDrops = [
      { skill: SUB, itemKey: 'subtract:14-6:take-from-ten', homeStage: 'blank', shownAt: 'counters', fact: { kind: 'subtract', total: 14, take: 6, method: 'take-from-ten' } },
      { skill: SUB, itemKey: 'subtract:13-5:take-to-ten', homeStage: 'blank', shownAt: 'counters', fact: { kind: 'subtract', total: 13, take: 5, method: 'take-to-ten' } },
    ];
    return JSON.stringify(raw);
  }

  it('loads without quarantine: its subtracting progress is kept as take to ten, the new methods are filled in', () => {
    const s = deserialize(oldSave(false));
    expect(s.skills[SUB]!.stages.counters!.gatePassedEver).toBe(true);
    expect(s.skills[FROM]).toBeDefined();
    expect(s.skills[PART]).toBeDefined();
    expect(open(s, FROM)).toBe(false);
    // A drop of another method under take to ten is no longer one of its items: it is dropped, nothing else is.
    expect(s.itemDrops.map((d) => d.itemKey)).toEqual(['subtract:13-5:take-to-ten']);
  });

  it('a child already secure in subtracting finds take from ten open on load', () => {
    const s = deserialize(oldSave(true));
    expect(s.skills[FROM]!.stages.counters!.status).toBe('practice');
    expect(open(s, PART)).toBe(false);
  });
});
