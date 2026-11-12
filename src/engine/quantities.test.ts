/**
 * Kindergarten quantities to 100 (issue #13; owner decision, 2026-11-11): two
 * Flash frame skills after the teens, 21 to 50 and then 51 to 100, seen on ten
 * ten frames and answered as tens and ones. The flash steps down to a floor of
 * 1 second (rules R95, R116); every other skill's flash is unchanged.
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
  flashDurationMs,
  getSkill,
  planSession,
  seededRng,
  serialize,
  skillsForGrade,
  unlockedGames,
  type ChildState,
  type SkillId,
  type Stage,
} from './index';
import { stageFlashes } from './flash';
import { at, ok, passAllGates, passGate, play } from './test-helpers';

const NOW = at(2026, 11, 11);
const TO_50 = 'k-see-21-to-50';
const TO_100 = 'k-see-51-to-100';
const NEW: readonly SkillId[] = [TO_50, TO_100];
const SUPPORT: readonly Stage[] = ['counters', 'blank', 'numerals', 'missing'];
const isOpen = (s: ChildState, id: SkillId) => Object.values(s.skills[id]!.stages).some((r) => r.status !== 'locked');

describe('the two skills', () => {
  it('are kindergarten Flash frame skills, right after the teens, on ten ten frames, with the four support stages and no speed stage', () => {
    const ids = SKILLS.map((d) => d.id);
    expect(ids.slice(ids.indexOf('k-teens'), ids.indexOf('k-teens') + 3)).toEqual(['k-teens', TO_50, TO_100]);
    for (const id of NEW) {
      const d = getSkill(id);
      expect([d.grade, d.game, d.frame, d.flashCounters, d.speed], id).toEqual(['K', 'flash-frame', 'frames-to-100', true, false]);
      expect(d.stages).toEqual(SUPPORT);
      expect(d.prerequisiteStage).toBeUndefined();
    }
    expect(getSkill(TO_50).prerequisites).toEqual(['k-teens']);
    expect(getSkill(TO_100).prerequisites).toEqual([TO_50]);
    expect(skillsForGrade('K').map((d) => d.id)).toEqual(expect.arrayContaining([...NEW]));
  });

  it('21 to 50 asks 21 to 49 and 51 to 100 asks 51 to 99, never a multiple of ten (each is tens and 1 to 9 ones, as a teen is 10 and 1 to 9)', () => {
    const counts = (id: SkillId) => factsForSkill(id).map((f) => (f.kind === 'quantity' ? f.n : NaN));
    const expected = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => n % 10 !== 0);
    expect(counts(TO_50)).toEqual(expected(21, 49));
    expect(counts(TO_100)).toEqual(expected(51, 99));
  });

  it('shows each stage as the teens skill does: counters flash and ask the number, blank and numerals ask it, missing asks the ones', () => {
    const fact = { kind: 'quantity', n: 37 } as const;
    const q = (stage: Stage) => buildQuestion({ skill: TO_50, stage, fact, flashMs: 2000 });
    expect(q('counters')).toMatchObject({ itemKey: 'quantity:37', frame: 'frames-to-100', showCounters: true, flashMs: 2000, equation: 'none', expected: [37], needsHearing: false, makeTen: null });
    expect(q('blank')).toMatchObject({ frame: 'frames-to-100', showCounters: false, flashMs: null, equation: 'none', expected: [37], needsHearing: true });
    expect(q('numerals')).toMatchObject({ frame: null, showCounters: false, flashMs: null, equation: 'numerals', expected: [37], needsHearing: false });
    expect(q('missing')).toMatchObject({ frame: null, showCounters: false, flashMs: null, equation: 'missing-part', expected: [7], needsHearing: false });
  });
});

describe('the flash for quantities to 100', () => {
  const ready = (id: SkillId) => {
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    for (const k of ['k-see-6-to-10', 'k-more-to-10', 'k-teens'] as const) s = passGate(s, k, 'counters', NOW);
    return id === TO_100 ? passGate(s, TO_50, 'counters', NOW) : s;
  };
  const after = (id: SkillId, results: boolean[]) => flashDurationMs(play(ready(id), id, 'counters', results, NOW).state, id, 'counters');

  for (const id of NEW) {
    it(`${id}: starts at 3 s and steps down by the usual rule to a floor of 1 s, never 0.5 s`, () => {
      expect(after(id, [])).toBe(3000);
      expect(after(id, ok(5))).toBe(2000);
      expect(after(id, ok(10))).toBe(1500);
      expect(after(id, ok(15))).toBe(1000);
      expect(after(id, ok(60))).toBe(1000);
    });
    it(`${id}: at the floor, two misses in three step back up to 1.5 s`, () => {
      expect(after(id, [...ok(40), false, true, false])).toBe(1500);
    });
  }

  it('every other skill keeps its flash exactly as before: 3000, 2000, 1500, 1000, 500, 5 right to step down', () => {
    expect(DEFAULTS.flashDurationsMs).toEqual([3000, 2000, 1500, 1000, 500]);
    const before = [3000, 2000, 1500, 1000, 500];
    let checked = 0;
    for (const d of SKILLS) {
      if (NEW.includes(d.id)) continue;
      for (const stage of d.stages.filter((st) => stageFlashes(d.id, st))) {
        let s = d.grade === 'K' ? createChildState('rex') : createChildState('sparkle');
        // Open the stage directly: only its flash record matters here.
        const rec = s.skills[d.id]!;
        s = { ...s, skills: { ...s.skills, [d.id]: { ...rec, placement: null, stages: { ...rec.stages, counters: { ...rec.stages.counters!, status: 'practice', gatePassedEver: stage === 'fast' }, [stage]: { ...rec.stages[stage]!, status: 'practice' } } } } };
        for (let n = 0; n <= 30; n++) {
          const got = flashDurationMs(play(s, d.id, stage, ok(n), NOW).state, d.id, stage);
          expect(got, `${d.id}/${stage} after ${n}`).toBe(before[Math.min(Math.floor(n / 5), 4)]);
          checked++;
        }
      }
    }
    // Five Flash frame counters stages and three speed stages, from before this change.
    expect(checked).toBe(8 * 31);
  });
});

describe('when they open', () => {
  it('21 to 50 opens once the teens pass counters; 51 to 100 once 21 to 50 passes counters', () => {
    let s = createChildState('rex');
    for (const k of ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10'] as const) s = passGate(s, k, 'counters', NOW);
    expect(isOpen(s, 'k-teens')).toBe(true);
    expect(isOpen(s, TO_50)).toBe(false);
    s = passGate(s, 'k-teens', 'counters', NOW);
    expect(s.skills[TO_50]!.stages.counters!.status).toBe('practice');
    expect(isOpen(s, TO_100)).toBe(false);
    s = passGate(s, TO_50, 'counters', NOW);
    expect(s.skills[TO_100]!.stages.counters!.status).toBe('practice');
  });

  it('a kindergarten session in Flash frame focuses on the furthest open skill: 21 to 50 once it opens', () => {
    let s = createChildState('rex');
    for (const k of ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens'] as const) s = passGate(s, k, 'counters', NOW);
    const plan = planSession(s, 'flash-frame', NOW, seededRng(3));
    const skills = plan.steps.flatMap((st) => (st.type === 'question' ? [st.question.skill] : []));
    expect(skills.filter((k) => k === TO_50).length).toBeGreaterThan(skills.length / 2);
  });
});

/** A save as the app wrote it before these skills: the same state without their records. */
function oldSave(s: ChildState): string {
  const raw = JSON.parse(serialize(s));
  for (const id of NEW) delete raw.skills[id];
  return JSON.stringify(raw);
}

describe('saves from before these skills still load', () => {
  it('a kindergarten save loads without quarantine; the new skills are filled in, locked', () => {
    const s = deserialize(oldSave(passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW)));
    expect(s.skills['k-see-to-5']!.stages.counters!.gatePassedEver).toBe(true);
    for (const id of NEW) {
      expect(s.skills[id]).toBeDefined();
      expect(isOpen(s, id)).toBe(false);
      expect(s.skills[id]!.placement).toBeNull();
    }
  });

  it('a kindergarten child already past the teens finds 21 to 50 open on load, and 51 to 100 still locked', () => {
    let s = createChildState('rex');
    for (const k of ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens'] as const) s = passGate(s, k, 'counters', NOW);
    const loaded = deserialize(oldSave(s));
    expect(loaded.skills[TO_50]!.stages.counters!.status).toBe('practice');
    expect(isOpen(loaded, TO_100)).toBe(false);
  });

  it('a grade 1 save whose placement is all done: both new skills wait for placement, so Flash frame opens with them', () => {
    const placed = placeAll(createChildState('sparkle'));
    expect(placed.skills['k-teens']!.placement?.status).toBe('passed');
    const s = deserialize(oldSave(placed));
    for (const id of NEW) expect(s.skills[id]!.placement).toEqual({ status: 'pending', results: [], day: null, track: null });
    expect(unlockedGames(s)).toContain('flash-frame');
    const plan = planSession(s, 'flash-frame', NOW, seededRng(5));
    const kinds = plan.steps.flatMap((st) => (st.type === 'question' ? [`${st.meta.kind}:${st.question.skill}`] : []));
    expect(kinds.slice(0, 8)).toEqual([...Array(4).fill(`placement:${TO_50}`), ...Array(4).fill(`placement:${TO_100}`)]);
  });
});

describe('what two more kindergarten skills do to placement and grade complete', () => {
  it('a new grade 1 child places six Flash frame skills (24 questions), the two new ones last', () => {
    const s = createChildState('sparkle');
    const pending = SKILLS.filter((d) => d.game === 'flash-frame' && s.skills[d.id]?.placement?.status === 'pending').map((d) => d.id);
    expect(pending).toEqual(['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens', TO_50, TO_100]);
    // A session holds 12 to 15 questions, so the placement sets run over two sessions.
    const plan = planSession(s, 'flash-frame', NOW, seededRng(1));
    const placement = plan.steps.filter((st) => st.type === 'question' && st.meta.kind === 'placement');
    expect(placement.length).toBe(plan.steps.filter((st) => st.type === 'question').length);
  });

  it('a kindergarten child complete before these skills is not complete after them, until they are mastered', () => {
    const before = completeGrade(createChildState('rex'), (id) => !NEW.includes(id));
    const old = deserialize(oldSave(before));
    // The old app's skills are every one mastered...
    expect(adultSummary(old, at(2026, 11, 20)).skills.filter((x) => !NEW.includes(x.skill)).every((x) => x.rating === 'solid')).toBe(true);
    // ...but the grade now holds two more, so it shows as not complete again.
    expect(adultSummary(old, at(2026, 11, 20)).gradeComplete).toBe(false);
    expect(adultSummary(old, at(2026, 11, 20)).skills.find((x) => x.skill === TO_50)!.rating).not.toBe('solid');
  });

  it('a grade 1 child complete before these skills is not complete after them: the two are placed first', () => {
    // Shifting a ten came later and builds on seeing 21 to 50, so it was not there before them either.
    const before = completeGrade(createChildState('sparkle'), (id) => !NEW.includes(id) && !getSkill(id).prerequisites.some((p) => NEW.includes(p)));
    const old = deserialize(oldSave(before));
    expect(adultSummary(old, at(2026, 11, 20)).gradeComplete).toBe(false);
    for (const id of NEW) expect(old.skills[id]!.placement?.status).toBe('pending');
  });

  it('with the new skills mastered too, each grade is complete', () => {
    expect(adultSummary(completeGrade(createChildState('rex'), () => true), at(2026, 11, 20)).gradeComplete).toBe(true);
    expect(adultSummary(completeGrade(createChildState('sparkle'), () => true), at(2026, 11, 20)).gradeComplete).toBe(true);
  });
});

/** Every skill of the grade that `which` picks, placed or practised through every gate, then all its checks passed. */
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

/** Every kindergarten skill waiting for placement passes it today. */
function placeAll(state: ChildState): ChildState {
  let s = state;
  for (const def of skillsForGrade('K')) {
    if (s.skills[def.id]?.placement?.status === 'pending') s = play(s, def.id, 'counters', ok(DEFAULTS.placementLength), NOW, 'placement').state;
  }
  return s;
}
