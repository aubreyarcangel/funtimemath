// Rule book (docs/teaching/rules.md), held in this file: R101: shifting a ten is a grade 1 skill; R85: the steps,
// 43 is 40 and 3, then 30 and 13, within 50, the bond after the shift asked in both its parts.
/**
 * Shifting a ten (issue #11 part A): 43 is 40 and 3; shift a ten, and 43 is 30
 * and 13. Within 50 (docs/teaching/make-ten-mover.md). A grade 1 Make-ten
 * mover skill on the tens and ones picture. At every stage the child gives the
 * first step's ones, then both parts of the bond after the shift (issue #49), or,
 * with `SHIFT_FIRST_STEP_BOTH_PARTS`, both parts of each bond. The tests read the
 * parts from `shiftParts`, so they hold either way; one test per setting pins them.
 */
import { describe, expect, it } from 'vitest';
import { SHIFT_FIRST_STEP_BOTH_PARTS, SKILLS, skillsForGrade, buildQuestion, createChildState, deserialize, factsForSkill, getSkill, planSession, seededRng, serialize, shiftParts, type ChildState, type SkillId } from './index';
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
  for (const def of skillsForGrade('1')) {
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
    const ids = SKILLS.filter((d) => d.grade === '1' && d.game === 'make-ten-mover').map((d) => d.id);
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

  it('asks the parts of shiftParts at every stage: the ones, then, a ten shifted, both parts of the new bond (issue #49)', () => {
    for (const stage of getSkill(SHIFT).stages) {
      for (const f of factsForSkill(SHIFT)) {
        if (f.kind !== 'shift-ten') throw new Error('wrong fact kind');
        const q = buildQuestion({ skill: SHIFT, stage, fact: f, flashMs: 3000 });
        expect(q.expected, `${stage} ${f.n}`).toEqual(shiftParts(f.n).map((p) => p.value));
        // After the shift, always both parts: the tens less a ten, then the ones and a ten.
        expect(q.expected.slice(-2), `${stage} ${f.n}`).toEqual([f.n - (f.n % 10) - 10, (f.n % 10) + 10]);
        expect(q.itemKey).toBe(`shift-ten:${f.n}`);
      }
    }
    const q = buildQuestion({ skill: SHIFT, stage: 'counters', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 });
    expect(q).toMatchObject({ frame: 'tens-and-ones', showCounters: true, flashMs: null, equation: 'none' });
    expect(buildQuestion({ skill: SHIFT, stage: 'blank', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 })).toMatchObject({ frame: 'tens-and-ones', showCounters: false, needsHearing: true });
    expect(buildQuestion({ skill: SHIFT, stage: 'numerals', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 })).toMatchObject({ frame: null, equation: 'numerals' });
    expect(buildQuestion({ skill: SHIFT, stage: 'missing', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 })).toMatchObject({ frame: null, equation: 'missing-part' });
  });

  it('the parts in order, each with its step and its place in the bond, for either setting of the switch', () => {
    // As built: the first step's ones as a missing part, then both parts of the new bond.
    expect(shiftParts(27, false)).toEqual([
      { step: 0, role: 'ones', value: 7 },
      { step: 1, role: 'tens', value: 10 },
      { step: 1, role: 'ones', value: 17 },
    ]);
    // The other choice, his first example: both parts of each bond.
    expect(shiftParts(43, true)).toEqual([
      { step: 0, role: 'tens', value: 40 },
      { step: 0, role: 'ones', value: 3 },
      { step: 1, role: 'tens', value: 30 },
      { step: 1, role: 'ones', value: 13 },
    ]);
    expect(shiftParts(43)).toEqual(shiftParts(43, SHIFT_FIRST_STEP_BOTH_PARTS));
  });

  it.runIf(!SHIFT_FIRST_STEP_BOTH_PARTS)('as set (three parts): 43 asks 3, then 30 and 13', () => {
    expect(buildQuestion({ skill: SHIFT, stage: 'counters', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 }).expected).toEqual([3, 30, 13]);
  });

  it.runIf(SHIFT_FIRST_STEP_BOTH_PARTS)('as set (four parts): 43 asks 40 and 3, then 30 and 13', () => {
    expect(buildQuestion({ skill: SHIFT, stage: 'counters', fact: { kind: 'shift-ten', n: 43 }, flashMs: 3000 }).expected).toEqual([40, 3, 30, 13]);
  });
});

describe('shifting a ten: progress saved under the two-answer form (before issue #49)', () => {
  /**
   * Written by the code before #49 (2026-11-12): Sparkle's shifting a ten through its counters gate and
   * part-way through the blank stage, answered through the runner with two answers a question (3, then
   * 13), two items dropped to counters after a second miss. Only the skill's record and the item drops
   * are kept here; the rest is a fresh save.
   */
  const OLD_RECORD = {"stages":{"counters":{"status":"awaitingChecks","window":[true,true,true,true,true,true,true,true,true,true],"gatePassedEver":true,"gatePassedDay":20758,"checksPassed":0,"lastCheckDay":null,"checkProgress":null,"masteredDay":null,"slips":0,"lastSlipDay":null,"flashIndex":0,"flashRecent":[],"scoredAnswers":10,"recentResponseMs":[1500,1500,1500,1500,1500,1500,1500,1500,1500,1500]},"blank":{"status":"practice","window":[true,false,false,false,true,true],"gatePassedEver":false,"gatePassedDay":null,"checksPassed":0,"lastCheckDay":null,"checkProgress":null,"masteredDay":null,"slips":0,"lastSlipDay":null,"flashIndex":0,"flashRecent":[],"scoredAnswers":6,"recentResponseMs":[1,1,1,1,1,1]},"numerals":{"status":"locked","window":[],"gatePassedEver":false,"gatePassedDay":null,"checksPassed":0,"lastCheckDay":null,"checkProgress":null,"masteredDay":null,"slips":0,"lastSlipDay":null,"flashIndex":0,"flashRecent":[],"scoredAnswers":0,"recentResponseMs":[]},"missing":{"status":"locked","window":[],"gatePassedEver":false,"gatePassedDay":null,"checksPassed":0,"lastCheckDay":null,"checkProgress":null,"masteredDay":null,"slips":0,"lastSlipDay":null,"flashIndex":0,"flashRecent":[],"scoredAnswers":0,"recentResponseMs":[]}},"placement":null,"masteryAwarded":false};
  const OLD_DROPS = [{"skill":"g1-shift-a-ten","itemKey":"shift-ten:35","fact":{"kind":"shift-ten","n":35},"homeStage":"blank","shownAt":"counters"},{"skill":"g1-shift-a-ten","itemKey":"shift-ten:46","fact":{"kind":"shift-ten","n":46},"homeStage":"blank","shownAt":"counters"}];
  const oldSave = () => {
    const raw = JSON.parse(serialize(createChildState('sparkle')));
    raw.skills[SHIFT] = OLD_RECORD;
    raw.itemDrops = OLD_DROPS;
    return JSON.stringify(raw);
  };

  it('loads with nothing lost: the record and the drops are the same, and saving it again writes the same', () => {
    const s = deserialize(oldSave());
    expect(JSON.parse(serialize(s)).skills[SHIFT]).toEqual(OLD_RECORD);
    expect(JSON.parse(serialize(s)).itemDrops).toEqual(OLD_DROPS);
    expect(serialize(deserialize(serialize(s)))).toBe(serialize(s));
  });

  it('the fact keys are the ones saved, so a dropped item comes back, asked in the new form', () => {
    expect(factsForSkill(SHIFT).map((f) => (f.kind === 'shift-ten' ? `shift-ten:${f.n}` : ''))).toEqual(
      [...Array(29).keys()].map((i) => 21 + i).filter((n) => n % 10 !== 0).map((n) => `shift-ten:${n}`),
    );
    const s = deserialize(oldSave());
    const back: string[] = [];
    for (let seed = 1; seed <= 40; seed++) {
      for (const st of planSession(s, 'make-ten-mover', at(2026, 11, 12), seededRng(seed)).steps) {
        if (st.type !== 'question' || st.question.skill !== SHIFT || st.meta.droppedFrom === null) continue;
        back.push(st.question.itemKey);
        expect(st.question.stage).toBe('counters');
        const n = st.question.fact.kind === 'shift-ten' ? st.question.fact.n : NaN;
        expect(st.question.expected).toEqual(shiftParts(n).map((p) => p.value));
        expect(st.question.expected.slice(-2)).toEqual([n - (n % 10) - 10, (n % 10) + 10]);
      }
    }
    expect(new Set(back)).toEqual(new Set(['shift-ten:35', 'shift-ten:46']));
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
