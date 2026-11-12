/**
 * Subtracting a single digit across a ten within 100 (issue #12; rules R81, R100;
 * the ADR 0001 amendment of 2026-11-12). 25 − 6: take the 5 ones to reach 20,
 * then 1 more from a ten. Owner decisions on the issue: grade 1; start numbers
 * 21 to 99; take 2 to 9; take to ten only, so only questions that cross a ten;
 * "within 100" means at most 100, so 103 − 8 stays out. Never a multiple of ten
 * (judgement: there is no first piece to take to the ten).
 */
import { describe, expect, it } from 'vitest';
import {
  DEFAULTS,
  SKILLS,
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
  skillsForGrade,
  tryOutState,
  type ChildState,
  type Fact,
  type SkillId,
  type Stage,
} from './index';
import { at, ok, passAllGates, passGate, play } from './test-helpers';

const NOW = at(2026, 11, 12);
const ID: SkillId = 'g1-subtract-within-100';
const SUPPORT: readonly Stage[] = ['counters', 'blank', 'numerals', 'missing'];
const isOpen = (s: ChildState, id: SkillId) => Object.values(s.skills[id]!.stages).some((r) => r.status !== 'locked');
const fact = (a: number, b: number): Fact => ({ kind: 'subtract-across', a, b });

describe('the skill', () => {
  it('is a grade 1 Make-ten mover skill on the tens and ones picture, with the four support stages and no speed stage', () => {
    const d = getSkill(ID);
    expect([d.grade, d.game, d.frame, d.flashCounters, d.speed]).toEqual(['1', 'make-ten-mover', 'tens-and-ones', false, false]);
    expect(d.stages).toEqual(SUPPORT);
    expect(skillsForGrade('K').map((x) => x.id)).not.toContain(ID);
    expect(skillsForGrade('1').map((x) => x.id)).toContain(ID);
  });

  it('opens once take to ten within 20 and the next ten have each passed counters (the usual rule)', () => {
    const d = getSkill(ID);
    expect(d.prerequisites).toEqual(['g1-subtract-across-10', 'g1-next-ten']);
    expect(d.prerequisiteStage).toBeUndefined();
  });

  it('sits with the other skills within 100, after adding across the next ten and before the other way and five and five, which stay the last two (owner decision, 2026-11-12)', () => {
    const ids = SKILLS.map((x) => x.id);
    // After adding across the next ten, with shifting a ten (issue #11) between them: it opens from the
    // next ten's counters gate too, so it is listed first, and this skill stays the focus once it opens.
    expect(ids.indexOf(ID)).toBeGreaterThan(ids.indexOf('g1-add-across-next-ten'));
    expect(ids.indexOf(ID)).toBe(ids.indexOf('g1-shift-a-ten') + 1);
    expect(ids.slice(-2)).toEqual(['g1-add-across-10-other-way', 'g1-add-across-10-five-and-five']);
  });
});

describe('its facts', () => {
  const facts = factsForSkill(ID);
  const pairs = facts.map((f) => (f.kind === 'subtract-across' ? [f.a, f.b] : [NaN, NaN]));

  it('are every start from 21 to 99, not a multiple of ten, take 2 to 9 more than its ones: each crosses a ten', () => {
    const expected: number[][] = [];
    for (let a = 21; a <= 99; a++) for (let b = 2; b <= 9; b++) if (a % 10 !== 0 && b > a % 10) expected.push([a, b]);
    expect(pairs).toEqual(expected);
    expect(facts.length).toBe(288);
  });

  it('include his examples 25 − 6, 52 − 5 and 84 − 9, and not 103 − 8 (past 100), 30 − 6 (no ones to take first) or 27 − 4 (no ten crossed)', () => {
    const has = (a: number, b: number) => pairs.some(([x, y]) => x === a && y === b);
    expect([has(25, 6), has(52, 5), has(84, 9)]).toEqual([true, true, true]);
    expect([has(103, 8), has(30, 6), has(27, 4)]).toEqual([false, false, false]);
  });

  it('never put a number past 100 in front of the child: the largest is 98 (a start ending in 9 has no take of 2 to 9 that crosses its ten)', () => {
    const all = facts.flatMap((f) => (f.kind === 'subtract-across' ? [f.a, f.b, f.a - f.b] : []));
    expect(Math.max(...all)).toBe(98);
    expect(facts.some((f) => f.kind === 'subtract-across' && f.a % 10 === 9)).toBe(false);
    expect(Math.min(...facts.map((f) => (f.kind === 'subtract-across' ? f.a - f.b : NaN)))).toBe(12);
  });

  it('each first piece reaches the ten and the second comes off it: the ones (1 to 8), then 1 to 8 more', () => {
    for (const f of facts) {
      if (f.kind !== 'subtract-across') throw new Error('wrong kind');
      const first = f.a % 10;
      const second = f.b - first;
      expect(first, `${f.a} − ${f.b}`).toBeGreaterThanOrEqual(1);
      expect(second, `${f.a} − ${f.b}`).toBeGreaterThanOrEqual(1);
      expect(f.a - first).toBe(Math.floor(f.a / 10) * 10);
    }
  });
});

describe('each stage', () => {
  const q = (stage: Stage) => buildQuestion({ skill: ID, stage, fact: fact(25, 6), flashMs: 3000 });
  it('counters shows the tens and ones and asks how many are left; blank asks it heard; numerals asks it; missing asks the number taken', () => {
    expect(q('counters')).toMatchObject({ itemKey: 'subtract-across:25-6', frame: 'tens-and-ones', showCounters: true, flashMs: null, equation: 'none', expected: [19], needsHearing: false, makeTen: null });
    expect(q('blank')).toMatchObject({ frame: 'tens-and-ones', showCounters: false, flashMs: null, equation: 'none', expected: [19], needsHearing: true });
    expect(q('numerals')).toMatchObject({ frame: null, showCounters: false, equation: 'numerals', expected: [19], needsHearing: false });
    expect(q('missing')).toMatchObject({ frame: null, showCounters: false, equation: 'missing-part', expected: [6], needsHearing: false });
  });

  it('its item key is its own, never a within-20 subtraction\'s', () => {
    const within20 = new Set(['g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-subtract-missing-part'].flatMap((k) => factsForSkill(k as SkillId).map((f) => JSON.stringify(f))));
    for (const f of factsForSkill(ID)) expect(within20.has(JSON.stringify(f))).toBe(false);
  });
});

/** A grade 1 child with every placement passed. */
function placed(): ChildState {
  let s = createChildState('sparkle');
  for (const def of skillsForGrade('K')) {
    if (s.skills[def.id]?.placement?.status === 'pending') s = play(s, def.id, 'counters', ok(DEFAULTS.placementLength), NOW, 'placement').state;
  }
  return s;
}

/** Ready for the new skill's prerequisites: pairs to 10 and adding across 10 through counters. */
function upToAdding(): ChildState {
  let s = passGate(placed(), 'g1-pairs-to-10', 'counters', NOW);
  return passGate(s, 'g1-add-across-10', 'counters', NOW);
}

describe('when it opens', () => {
  it('not with take to ten alone, nor with the next ten alone; with both through counters, at counters', () => {
    const base = upToAdding();
    expect(isOpen(passGate(base, 'g1-subtract-across-10', 'counters', NOW), ID)).toBe(false);
    expect(isOpen(passGate(base, 'g1-next-ten', 'counters', NOW), ID)).toBe(false);
    const both = passGate(passGate(base, 'g1-subtract-across-10', 'counters', NOW), 'g1-next-ten', 'counters', NOW);
    expect(both.skills[ID]!.stages.counters!.status).toBe('practice');
    expect(both.skills[ID]!.stages.blank!.status).toBe('locked');
  });

  it('a Make-ten mover session focuses on it once it opens (the other way not yet open)', () => {
    const s = passGate(passGate(upToAdding(), 'g1-subtract-across-10', 'counters', NOW), 'g1-next-ten', 'counters', NOW);
    const skills = planSession(s, 'make-ten-mover', NOW, seededRng(4)).steps.flatMap((st) => (st.type === 'question' ? [st.question.skill] : []));
    expect(skills.filter((k) => k === ID).length).toBeGreaterThan(skills.length / 2);
  });

  it('a try-out of any stage plans a session of it on the tens and ones picture or in numerals', () => {
    for (const stage of SUPPORT) {
      const plan = planSession(tryOutState('sparkle', ID, stage, NOW), 'make-ten-mover', NOW, seededRng(2));
      const own = plan.steps.flatMap((st) => (st.type === 'question' && st.question.skill === ID ? [st.question] : []));
      expect(own.length, stage).toBeGreaterThan(0);
      for (const q of own) expect(q.stage).toBe(stage);
    }
  });
});

/** A save as the app wrote it before this skill: the same state without its record. */
function oldSave(s: ChildState): string {
  const raw = JSON.parse(serialize(s));
  delete raw.skills[ID];
  return JSON.stringify(raw);
}

describe('saves from before it', () => {
  it('load without quarantine; it is filled in locked, or open at counters for a child already past both prerequisites', () => {
    const early = deserialize(oldSave(upToAdding()));
    expect(early.skills[ID]).toBeDefined();
    expect(isOpen(early, ID)).toBe(false);
    const past = passGate(passGate(upToAdding(), 'g1-subtract-across-10', 'counters', NOW), 'g1-next-ten', 'counters', NOW);
    const loaded = deserialize(oldSave(past));
    expect(loaded.skills[ID]!.stages.counters!.status).toBe('practice');
  });

  it('a kindergarten save never sees it', () => {
    const s = deserialize(oldSave(createChildState('rex')));
    expect(adultSummary(s, NOW).skills.map((x) => x.skill)).not.toContain(ID);
  });
});

describe('grade complete', () => {
  /** Every grade 1 skill that `which` picks, placed or practised through every gate, then all its checks passed. */
  function completeGrade(state: ChildState, which: (id: SkillId) => boolean): ChildState {
    const day0 = at(2026, 11, 2);
    let s = state;
    for (const def of skillsForGrade(s.grade)) {
      if (!which(def.id)) continue;
      if (s.skills[def.id]?.placement?.status === 'pending') s = play(s, def.id, 'counters', ok(DEFAULTS.placementLength), day0, 'placement').state;
      s = passAllGates(s, def.id, def.stages, day0);
    }
    for (const day of [3, 5, 9]) {
      const now = at(2026, 11, day);
      for (const c of dueChecks(s, now)) if (which(c.skill)) s = play(s, c.skill, c.stage, ok(c.remaining), now, 'check').state;
    }
    return s;
  }

  it('a grade 1 child complete before this skill is not complete after it, until it is mastered', () => {
    const old = deserialize(oldSave(completeGrade(createChildState('sparkle'), (id) => id !== ID)));
    expect(adultSummary(old, at(2026, 11, 20)).gradeComplete).toBe(false);
    expect(adultSummary(completeGrade(createChildState('sparkle'), () => true), at(2026, 11, 20)).gradeComplete).toBe(true);
  });
});
