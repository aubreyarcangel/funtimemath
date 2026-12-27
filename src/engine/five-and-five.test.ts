/**
 * Adding across 10 with five and five (issue #18; rules R73): the third make-ten way. Nothing
 * moves: the child sees a ten in the two fives, the top rows of the two ten frames. 9 + 6 is 5 and
 * 4 and 5 and 1: 5 + 5 = 10, 4 + 1 = 5, then 10 + 5 = 15 (owner decision, 2026-11-11).
 *
 * It is its own skill and opens only once the other way (`g1-add-across-10-other-way`) is secure:
 * every support stage through the accuracy gate, as the other way waits for the first way
 * (`prerequisiteStage: 'missing'`). Both numbers are 6 to 9, so each has a full top row and some
 * in its bottom row (16 facts).
 */
import { describe, expect, it } from 'vitest';
import {
  SKILLS,
  skillsForGrade,
  adultSummary,
  buildQuestion,
  createChildState,
  deserialize,
  dueChecks,
  factsForSkill,
  getSkill,
  planSession,
  seededRng,
  serialize,
  DEFAULTS,
  type ChildState,
  type Fact,
  type SkillId,
} from './index';
import { factKey } from './items';
import { at, miss, ok, passAllGates, passGate, play } from './test-helpers';

const NOW = at(2026, 11, 12);
const FIRST: SkillId = 'g1-add-across-10';
const OTHER: SkillId = 'g1-add-across-10-other-way';
const FIVES: SkillId = 'g1-add-across-10-five-and-five';
const SUPPORT = ['counters', 'blank', 'numerals', 'missing'] as const;
const open = (s: ChildState, id: SkillId) => Object.values(s.skills[id]!.stages).some((r) => r.status !== 'locked');
type AddFact = Extract<Fact, { kind: 'add' }>;

/** Sparkle with every skill before adding across 10 placed or passed, the first way secure, and the other way open at counters. */
function sparkleOtherWay(): ChildState {
  let s = createChildState('sparkle');
  for (const id of SKILLS.filter((d) => d.grade === 'K').map((d) => d.id)) {
    s = { ...s, skills: { ...s.skills, [id]: { ...s.skills[id]!, placement: null } } };
  }
  for (const def of SKILLS) {
    if (def.id === FIRST) break;
    const rec = s.skills[def.id]!;
    if (rec.stages.counters!.status === 'locked') s = { ...s, skills: { ...s.skills, [def.id]: { ...rec, stages: { ...rec.stages, counters: { ...rec.stages.counters!, status: 'practice' } } } } };
    s = passGate(s, def.id, 'counters', NOW);
  }
  s = passAllGates(s, FIRST, SUPPORT, NOW);
  expect(open(s, OTHER)).toBe(true);
  return s;
}

describe('adding across 10 with five and five: the skill and when it opens', () => {
  it('is a grade 1 Make-ten mover skill with the same four stages and picture kind as the other ways, and no speed stage', () => {
    const def = getSkill(FIVES);
    expect(def).toMatchObject({ grade: '1', game: 'make-ten-mover', prerequisites: [OTHER], prerequisiteStage: 'missing', speed: false, frame: getSkill(FIRST).frame, flashCounters: false });
    expect(def.stages).toEqual(getSkill(FIRST).stages);
    // Last of the skills (owner decision, 2026-11-12), so it is the session's focus once open.
    expect(SKILLS.filter((d) => d.grade !== '2').at(-1)!.id).toBe(FIVES);
    expect(SKILLS.filter((d) => d.grade !== '2').at(-2)!.id).toBe(OTHER);
  });

  it('stays locked until every support stage of the other way has passed the accuracy gate', () => {
    let s = sparkleOtherWay();
    expect(open(s, FIVES)).toBe(false);
    for (const [i, stage] of SUPPORT.entries()) {
      s = passGate(s, OTHER, stage, NOW);
      expect(open(s, FIVES), `after ${stage}`).toBe(i === SUPPORT.length - 1);
    }
    expect(s.skills[FIVES]!.stages.counters!.status).toBe('practice');
    for (const stage of ['blank', 'numerals', 'missing'] as const) expect(s.skills[FIVES]!.stages[stage]!.status).toBe('locked');
  });

  it('the first way secure alone does not open it', () => {
    const s = sparkleOtherWay();
    expect(open(s, FIVES)).toBe(false);
    for (let seed = 1; seed <= 20; seed++) {
      for (const st of planSession(s, 'make-ten-mover', NOW, seededRng(seed)).steps) {
        if (st.type !== 'question') continue;
        expect(st.question.skill, `seed ${seed}`).not.toBe(FIVES);
        if (st.question.fact.kind === 'add') expect((st.question.fact as AddFact).split, `seed ${seed}`).not.toBe('fives');
      }
    }
  });

  it('once open it is the session\'s focus; each question asks one way only, five and five’s facts its own (that nothing moves is the game’s: games/make-ten-mover/five-and-five.test.ts)', () => {
    const s = passAllGates(sparkleOtherWay(), OTHER, SUPPORT, NOW);
    let asked = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const steps = planSession(s, 'make-ten-mover', NOW, seededRng(seed)).steps.flatMap((st) => (st.type === 'question' && st.meta.kind === 'practice' ? [st.question] : []));
      const focus = steps.filter((_, i) => i % 3 !== 2);
      for (const q of focus) expect(`${q.skill}/${q.stage}`, `seed ${seed}`).toBe(`${FIVES}/counters`);
      for (const q of steps) {
        if (q.skill === FIVES) {
          asked++;
          expect(q.fact).toMatchObject({ kind: 'add', split: 'fives' });
        } else if (q.skill === OTHER) expect(q.fact).toMatchObject({ split: 'first' });
        else if (q.fact.kind === 'add') expect((q.fact as AddFact).split).toBeUndefined();
      }
    }
    expect(asked).toBeGreaterThan(0);
  });

  it('a slip of the other way after it has opened leaves it open with its progress', () => {
    let s = passAllGates(sparkleOtherWay(), OTHER, SUPPORT, NOW);
    s = passGate(s, FIVES, 'counters', NOW);
    const before = s.skills[FIVES];
    const next = at(2026, 11, 13);
    expect(dueChecks(s, next).some((c) => c.skill === OTHER && c.stage === 'missing')).toBe(true);
    s = play(s, OTHER, 'missing', miss(DEFAULTS.checkLength), next, 'check').state;
    expect(s.skills[OTHER]!.stages.missing!.status).toBe('practice');
    expect(s.skills[FIVES]).toEqual(before);
    expect(open(s, FIVES)).toBe(true);
  });
});

describe('adding across 10 with five and five: which facts it asks', () => {
  it('both numbers 6 to 9, both orders, doubles included: 16 facts', () => {
    const facts = factsForSkill(FIVES) as readonly AddFact[];
    expect(facts.every((f) => f.kind === 'add' && f.split === 'fives')).toBe(true);
    const pairs = facts.map((f) => `${f.a}+${f.b}`);
    const expected: string[] = [];
    for (let a = 6; a <= 9; a++) for (let b = 6; b <= 9; b++) expected.push(`${a}+${b}`);
    expect(pairs).toEqual(expected);
    expect(facts).toHaveLength(16);
    // Each number has a full top row (5) and at least one in its bottom row: two real bonds, and the sum crosses 10.
    for (const f of facts) {
      expect(f.a - 5).toBeGreaterThanOrEqual(1);
      expect(f.b - 5).toBeGreaterThanOrEqual(1);
      expect(f.a + f.b).toBeGreaterThan(10);
    }
    // Not with a 5: 5 + 7 would be 5 + 5 = 10, then + 2, the first way's move (7 as 5 and 2).
    expect(pairs.some((p) => p.startsWith('5+') || p.endsWith('+5'))).toBe(false);
  });

  it('its keys are its own, so a record or a drop of one way is never another\'s', () => {
    expect(factKey({ kind: 'add', a: 9, b: 6, split: 'fives' })).toBe('add:9+6:fives');
    const others = new Set([...factsForSkill(FIRST), ...factsForSkill(OTHER)].map(factKey));
    for (const f of factsForSkill(FIVES)) expect(others.has(factKey(f))).toBe(false);
    // The other two ways are unchanged.
    expect(factsForSkill(FIRST)).toHaveLength(36);
    expect(factsForSkill(OTHER)).toHaveLength(26);
  });

  it('9 + 6 at each stage: how many in the bottom rows, then the total; the total; the second number at the missing stage', () => {
    const q = (stage: (typeof SUPPORT)[number]) => buildQuestion({ skill: FIVES, stage, fact: { kind: 'add', a: 9, b: 6, split: 'fives' }, flashMs: 3000 });
    expect(q('counters').expected).toEqual([5, 15]);
    expect(q('blank').expected).toEqual([15]);
    expect(q('numerals').expected).toEqual([15]);
    // 9 + ☐ = 15, as the first way asks 8 + ☐ = 14.
    expect(q('missing').expected).toEqual([6]);
    // Nothing moves (no part fills a ten): the game's steps, games/make-ten-mover/five-and-five.test.ts.
    expect(q('counters').itemKey).toBe('add:9+6:fives');
    // 6 + 6: the bottom rows hold 1 and 1.
    expect(buildQuestion({ skill: FIVES, stage: 'counters', fact: { kind: 'add', a: 6, b: 6, split: 'fives' }, flashMs: 3000 }).expected).toEqual([2, 12]);
  });
});

describe('saves from before five and five still load', () => {
  function oldSave(s: ChildState): string {
    const raw = JSON.parse(serialize(s));
    delete raw.skills[FIVES];
    return JSON.stringify(raw);
  }

  it('a child on the other way: everything kept, five and five filled in and locked', () => {
    const before = passGate(sparkleOtherWay(), OTHER, 'counters', NOW);
    const s = deserialize(oldSave(before));
    for (const def of SKILLS) if (def.id !== FIVES) expect(s.skills[def.id], def.id).toEqual(before.skills[def.id]);
    expect(open(s, FIVES)).toBe(false);
  });

  it('a child already secure in the other way finds five and five open at counters on load', () => {
    const s = deserialize(oldSave(passAllGates(sparkleOtherWay(), OTHER, SUPPORT, NOW)));
    expect(s.skills[FIVES]!.stages.counters!.status).toBe('practice');
    expect(s.skills[FIVES]!.placement).toBeNull();
  });

  it('a child whose grade was complete is no longer complete: the new skill is untouched; every other skill is still solid', () => {
    const DAY0 = at(2026, 11, 2);
    let s = createChildState('sparkle');
    for (const def of skillsForGrade('1')) {
      if (def.id === FIVES) continue;
      if (s.skills[def.id]?.placement?.status === 'pending') s = play(s, def.id, 'counters', ok(DEFAULTS.placementLength), DAY0, 'placement').state;
      s = passAllGates(s, def.id, def.stages, DAY0);
    }
    for (const day of [3, 5, 9]) {
      const now = at(2026, 11, day);
      for (const c of dueChecks(s, now)) s = play(s, c.skill, c.stage, ok(c.remaining), now, 'check').state;
    }
    const loaded = deserialize(oldSave(s));
    const sum = adultSummary(loaded, at(2026, 11, 9));
    expect(sum.skills.filter((x) => x.rating !== 'solid').map((x) => x.skill)).toEqual([FIVES]);
    expect(sum.gradeComplete).toBe(false);
  });
});
