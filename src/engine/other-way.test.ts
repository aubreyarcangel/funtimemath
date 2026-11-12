/**
 * Adding across 10 the other way (issue #10; rules R72): the first number is
 * broken and a part of it moves to fill the second number's ten. 9 + 6: the 9
 * as 4 and 5, 6 + 4 = 10, then 10 + 5 = 15 (owner decision, 2026-11-11; the
 * source is recorded in docs/teaching/make-ten-mover.md).
 *
 * It is its own skill and opens only once the first way (`g1-add-across-10`,
 * the second number broken) is secure: every support stage through the
 * accuracy gate, as each later subtracting method waits for the one before
 * (`prerequisiteStage: 'missing'`, owner decision 2026-11-11). Nothing new: no
 * timing, no other count.
 */
import { describe, expect, it } from 'vitest';
import {
  SKILLS,
  adultSummary,
  buildQuestion,
  createChildState,
  deserialize,
  dueChecks,
  factsForSkill,
  getSkill,
  planSession,
  recordAnswer,
  seededRng,
  serialize,
  DEFAULTS,
  type ChildState,
  type Fact,
  type SkillId,
} from './index';
import { factKey } from './items';
import { at, miss, ok, passAllGates, passGate, play } from './test-helpers';

const NOW = at(2026, 11, 11);
const FIRST: SkillId = 'g1-add-across-10';
const OTHER: SkillId = 'g1-add-across-10-other-way';
const SUPPORT = ['counters', 'blank', 'numerals', 'missing'] as const;
const open = (s: ChildState, id: SkillId) => Object.values(s.skills[id]!.stages).some((r) => r.status !== 'locked');
type AddFact = Extract<Fact, { kind: 'add' }>;

/** Sparkle with every skill before adding across 10 placed or passed, and adding across 10 open at counters. */
function sparkleAdding(): ChildState {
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
  expect(open(s, FIRST)).toBe(true);
  return s;
}

describe('adding across 10 the other way: the skill and when it opens', () => {
  it('is a grade 1 Make-ten mover skill with the same four stages and picture as the first way, and no speed stage', () => {
    const def = getSkill(OTHER);
    expect(def).toMatchObject({ grade: '1', game: 'make-ten-mover', prerequisites: [FIRST], prerequisiteStage: 'missing', speed: false, frame: getSkill(FIRST).frame, flashCounters: false });
    expect(def.stages).toEqual(getSkill(FIRST).stages);
    // After every other Make-ten mover skill (owner decision, 2026-11-11), so it is the session's focus once open;
    // only the third way, five and five (issue #18), which opens after it, is listed later.
    expect(SKILLS.filter((d) => d.game === 'make-ten-mover').map((d) => d.id).slice(-2)).toEqual([OTHER, 'g1-add-across-10-five-and-five']);
    expect(SKILLS.at(-2)!.id).toBe(OTHER);
  });

  it('once open it is the session\'s focus, even while a later-listed skill before it is in practice', () => {
    // The first way secure, and the next ten and subtracting open at counters (they open from its counters stage).
    const s = passAllGates(sparkleAdding(), FIRST, SUPPORT, NOW);
    for (const id of ['g1-subtract-across-10', 'g1-next-ten'] as const) expect(s.skills[id]!.stages.counters!.status, id).toBe('practice');
    for (let seed = 1; seed <= 20; seed++) {
      const qs = planSession(s, 'make-ten-mover', NOW, seededRng(seed)).steps.flatMap((st) => (st.type === 'question' && st.meta.kind === 'practice' ? [st.question] : []));
      // Every question but the review slots (every third) is the other way's counters stage.
      const focus = qs.filter((_, i) => i % 3 !== 2);
      expect(focus.length, `seed ${seed}`).toBeGreaterThan(0);
      for (const q of focus) expect(`${q.skill}/${q.stage}`, `seed ${seed}`).toBe(`${OTHER}/counters`);
    }
  });

  it('stays locked until every support stage of the first way has passed the accuracy gate', () => {
    let s = sparkleAdding();
    expect(open(s, OTHER)).toBe(false);
    for (const [i, stage] of SUPPORT.entries()) {
      s = passGate(s, FIRST, stage, NOW);
      expect(open(s, OTHER), `after ${stage}`).toBe(i === SUPPORT.length - 1);
    }
    // It opens at its counters stage only.
    expect(s.skills[OTHER]!.stages.counters!.status).toBe('practice');
    for (const stage of ['blank', 'numerals', 'missing'] as const) expect(s.skills[OTHER]!.stages[stage]!.status).toBe('locked');
  });

  it('a session while only the first way is open never asks the other way', () => {
    const s = passAllGates(sparkleAdding(), FIRST, ['counters', 'blank', 'numerals'], NOW);
    for (let seed = 1; seed <= 40; seed++) {
      for (const st of planSession(s, 'make-ten-mover', NOW, seededRng(seed)).steps) {
        if (st.type !== 'question') continue;
        expect(st.question.skill, `seed ${seed}`).not.toBe(OTHER);
        if (st.question.fact.kind === 'add') expect((st.question.fact as AddFact).split, `seed ${seed}`).toBeUndefined();
      }
    }
  });

  it('once open, each question asks one way only: the other way breaks the first number, the first way the second', () => {
    const s = passAllGates(sparkleAdding(), FIRST, SUPPORT, NOW);
    let asked = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const st of planSession(s, 'make-ten-mover', NOW, seededRng(seed)).steps) {
        if (st.type !== 'question') continue;
        const q = st.question;
        if (q.skill === OTHER) {
          asked++;
          expect(q.fact).toMatchObject({ kind: 'add', split: 'first' });
          expect(q.makeTen?.split).toBe('first');
        } else if (q.fact.kind === 'add') {
          expect((q.fact as AddFact).split).toBeUndefined();
          expect(q.makeTen?.split).toBe('second');
        }
      }
    }
    expect(asked).toBeGreaterThan(0);
  });
});

describe('adding across 10 the other way: when the first way slips after it has opened', () => {
  it('it stays open with its progress, as each later subtracting method does; the first way goes back to practice', () => {
    let s = passAllGates(sparkleAdding(), FIRST, SUPPORT, NOW);
    s = passGate(s, OTHER, 'counters', NOW);
    const before = s.skills[OTHER];
    const next = at(2026, 11, 12);
    expect(dueChecks(s, next).some((c) => c.skill === FIRST && c.stage === 'missing')).toBe(true);
    // A failed delayed check on the first way's missing stage: a slip.
    s = play(s, FIRST, 'missing', miss(DEFAULTS.checkLength), next, 'check').state;
    expect(s.skills[FIRST]!.stages.missing!.status).toBe('practice');
    expect(s.skills[FIRST]!.stages.missing!.slips).toBe(1);
    // The other way is untouched: still open, its counters gate still passed, its blank stage in practice.
    expect(s.skills[OTHER]).toEqual(before);
    expect(open(s, OTHER)).toBe(true);
    expect(s.skills[OTHER]!.stages.blank!.status).toBe('practice');
    // And it is still planned.
    const asked = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((seed) => planSession(s, 'make-ten-mover', next, seededRng(seed)).steps).filter((st) => st.type === 'question' && st.question.skill === OTHER);
    expect(asked.length).toBeGreaterThan(0);
  });
});

describe('adding across 10 the other way: which facts it asks', () => {
  it('a and b from 2 to 9, a + b over 10, never a double, and the part moved at most 5 (owner decision): 26 facts', () => {
    const facts = factsForSkill(OTHER) as readonly AddFact[];
    expect(facts.every((f) => f.kind === 'add' && f.split === 'first')).toBe(true);
    const pairs = facts.map((f) => `${f.a}+${f.b}`);
    const expected: string[] = [];
    for (let a = 2; a <= 9; a++) for (let b = 2; b <= 9; b++) if (a + b > 10 && a !== b && 10 - b <= 5) expected.push(`${a}+${b}`);
    expect(pairs).toEqual(expected);
    expect(facts).toHaveLength(26);
    // The six with a part of 6 or more are not asked.
    for (const gone of ['7+4', '8+4', '9+4', '8+3', '9+3', '9+2']) expect(pairs).not.toContain(gone);
    // How many facts move each size of part: 1 to 5.
    const bySize = [1, 2, 3, 4, 5].map((n) => facts.filter((f) => 10 - f.b === n).length);
    expect(bySize).toEqual([7, 6, 5, 4, 4]);
    // Both orders: 9 + 6 (the part moves to the smaller number, his example) and 4 + 9 (the issue's).
    expect(pairs).toContain('9+6');
    expect(pairs).toContain('4+9');
    // The part that moves is never the whole first number, and always leaves some of it: a real break.
    for (const f of facts) {
      const toTen = 10 - f.b;
      expect(toTen).toBeGreaterThanOrEqual(1);
      expect(f.a - toTen).toBeGreaterThanOrEqual(1);
    }
  });

  it('the first way is unchanged: its 36 facts, with no split, under the same keys as before', () => {
    const first = factsForSkill(FIRST) as readonly AddFact[];
    expect(first).toHaveLength(36);
    expect(first.every((f) => f.split === undefined)).toBe(true);
    expect(factKey({ kind: 'add', a: 8, b: 6 })).toBe('add:8+6');
    // The other way's keys are its own, so a drop or a record of one way is never the other's.
    expect(factKey({ kind: 'add', a: 9, b: 6, split: 'first' })).toBe('add:9+6:split-first');
    const keys = new Set(first.map(factKey));
    for (const f of factsForSkill(OTHER)) expect(keys.has(factKey(f))).toBe(false);
  });

  it('9 + 6 at each stage: how many fill the 6\'s ten, then the total; the total; the first number at the missing stage', () => {
    const q = (stage: (typeof SUPPORT)[number]) => buildQuestion({ skill: OTHER, stage, fact: { kind: 'add', a: 9, b: 6, split: 'first' }, flashMs: 3000 });
    expect(q('counters').expected).toEqual([4, 15]);
    expect(q('blank').expected).toEqual([15]);
    expect(q('numerals').expected).toEqual([15]);
    // ☐ + 6 = 15: the number broken is the one asked, as 8 + ☐ = 14 asks the 6 the first way breaks.
    expect(q('missing').expected).toEqual([9]);
    for (const stage of SUPPORT) expect(q(stage).makeTen, stage).toEqual({ split: 'first', toTen: 4, rest: 5 });
    expect(q('counters').itemKey).toBe('add:9+6:split-first');
    // The first way's 8 + 6 is as before.
    expect(buildQuestion({ skill: FIRST, stage: 'counters', fact: { kind: 'add', a: 8, b: 6 }, flashMs: 3000 }).makeTen).toEqual({ split: 'second', toTen: 2, rest: 4 });
  });
});

describe('saves from before the other way still load', () => {
  /** A save as the app wrote it before this skill: no record of it at all. */
  function oldSave(s: ChildState): string {
    const raw = JSON.parse(serialize(s));
    delete raw.skills[OTHER];
    return JSON.stringify(raw);
  }

  it('a child still on the first way: everything kept, the other way filled in and locked', () => {
    const before = passGate(sparkleAdding(), FIRST, 'counters', NOW);
    const s = deserialize(oldSave(before));
    expect(s.skills[FIRST]).toEqual(before.skills[FIRST]);
    for (const def of SKILLS) if (def.id !== OTHER) expect(s.skills[def.id], def.id).toEqual(before.skills[def.id]);
    expect(s.skills[OTHER]).toBeDefined();
    expect(open(s, OTHER)).toBe(false);
  });

  it('a child already secure in the first way finds the other way open at counters on load', () => {
    const s = deserialize(oldSave(passAllGates(sparkleAdding(), FIRST, SUPPORT, NOW)));
    expect(s.skills[OTHER]!.stages.counters!.status).toBe('practice');
    expect(s.skills[OTHER]!.placement).toBeNull();
  });

  it('a save holding a fact no longer asked (9 + 2, a part of 8) loads; that drop is let go and nothing else changes', () => {
    // The skill never shipped with these facts, so no real save holds them; this checks nothing would break if one did.
    const s = passGate(passAllGates(sparkleAdding(), FIRST, SUPPORT, NOW), OTHER, 'counters', NOW);
    const raw = JSON.parse(serialize(s));
    raw.itemDrops = [
      { skill: OTHER, itemKey: 'add:9+2:split-first', homeStage: 'blank', shownAt: 'counters', fact: { kind: 'add', a: 9, b: 2, split: 'first' } },
      { skill: OTHER, itemKey: 'add:9+6:split-first', homeStage: 'blank', shownAt: 'counters', fact: { kind: 'add', a: 9, b: 6, split: 'first' } },
    ];
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.itemDrops.map((d) => d.itemKey)).toEqual(['add:9+6:split-first']);
    expect(loaded.skills).toEqual(s.skills);
    // An answer recorded under that key still counts toward the stage and drops nothing.
    const after = recordAnswer(loaded, { skill: OTHER, stage: 'blank', itemKey: 'add:9+2:split-first', firstTryCorrect: false, kind: 'practice', muted: false, responseMs: 1 }, NOW).state;
    expect(after.skills[OTHER]!.stages.blank!.window).toEqual([false]);
    expect(after.itemDrops).toEqual(loaded.itemDrops);
  });

  it('a child whose grade was complete is no longer complete: the new skill is untouched; every other skill is still solid', () => {
    const DAY0 = at(2026, 11, 2);
    let s = createChildState('sparkle');
    for (const def of SKILLS) {
      // Five and five (issue #18) waits for the other way, so it is untouched too.
      if (def.id === OTHER || def.id === 'g1-add-across-10-five-and-five') continue;
      if (s.skills[def.id]?.placement?.status === 'pending') s = play(s, def.id, 'counters', ok(DEFAULTS.placementLength), DAY0, 'placement').state;
      s = passAllGates(s, def.id, def.stages, DAY0);
    }
    for (const day of [3, 5, 9]) {
      const now = at(2026, 11, day);
      for (const c of dueChecks(s, now)) s = play(s, c.skill, c.stage, ok(c.remaining), now, 'check').state;
    }
    const loaded = deserialize(oldSave(s));
    const sum = adultSummary(loaded, at(2026, 11, 9));
    expect(sum.skills.filter((x) => x.rating !== 'solid').map((x) => x.skill)).toEqual([OTHER, 'g1-add-across-10-five-and-five']);
    expect(sum.skills.find((x) => x.skill === OTHER)!.rating).toBe('untouched');
    expect(sum.gradeComplete).toBe(false);
    // Nothing earned is touched: every mastered stage is still mastered.
    for (const def of SKILLS) if (def.id !== OTHER && def.id !== 'g1-add-across-10-five-and-five') expect(Object.values(loaded.skills[def.id]!.stages).every((r) => r.status === 'mastered'), def.id).toBe(true);
  });
});
