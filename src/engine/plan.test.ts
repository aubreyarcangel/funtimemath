import { describe, expect, it } from 'vitest';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import type { QuestionSpec } from './items';
import { planSession, suggestedGame, unlockedGames, type SessionPlan } from './plan';
import { recordAnswer } from './record';
import { seededRng } from './rng';
import { getSkill, skillsForGrade } from './skills';
import { createChildState } from './state';
import { answer, at, passAllGates, passGate } from './test-helpers';

const DAY0 = at(2026, 11, 2);
const questions = (p: SessionPlan): QuestionSpec[] =>
  p.steps.flatMap((s) => (s.type === 'question' ? [s.question] : []));

describe('session shape', () => {
  const rex = createChildState('rex');

  it('has 12 to 15 questions', () => {
    const lengths = new Set<number>();
    for (let seed = 0; seed < 200; seed++) {
      const n = questions(planSession(rex, 'flash-frame', DAY0, seededRng(seed))).length;
      expect(n).toBeGreaterThanOrEqual(DEFAULTS.sessionLength.min);
      expect(n).toBeLessThanOrEqual(DEFAULTS.sessionLength.max);
      lengths.add(n);
    }
    expect(lengths.size).toBe(4);
  });

  it('puts one play break at the midpoint', () => {
    for (let seed = 0; seed < 50; seed++) {
      const plan = planSession(rex, 'flash-frame', DAY0, seededRng(seed));
      const breaks = plan.steps.flatMap((s, i) => (s.type === 'playBreak' ? [i] : []));
      expect(breaks).toEqual([Math.floor(questions(plan).length / 2)]);
    }
  });

  it('is deterministic given the same state, clock and seed', () => {
    const s = passAllGates(rex, 'k-see-to-5', ['counters', 'blank'], DAY0);
    const a = planSession(s, 'flash-frame', at(2026, 11, 3), seededRng(42));
    const b = planSession(s, 'flash-frame', at(2026, 11, 3), seededRng(42));
    expect(a).toEqual(b);
    const c = planSession(s, 'flash-frame', at(2026, 11, 3), seededRng(43));
    expect(c).not.toEqual(a);
  });
});

describe('what goes into a session', () => {
  it('a fresh kindergarten profile practises the counters stage only', () => {
    for (let seed = 0; seed < 50; seed++) {
      const qs = questions(planSession(createChildState('rex'), 'flash-frame', DAY0, seededRng(seed)));
      expect(qs.every((q) => q.skill === 'k-see-to-5' && q.stage === 'counters' && q.kind === 'practice')).toBe(true);
    }
  });

  it('never offers numeral stages before counters has passed, across many random plays', () => {
    let s = createChildState('rex');
    const rng = seededRng(9);
    for (let session = 0; session < 40; session++) {
      const now = DAY0 + session * 86_400_000;
      for (const q of questions(planSession(s, 'flash-frame', now, rng))) {
        if (q.stage === 'numerals' || q.stage === 'missing' || q.stage === 'fast') {
          expect(s.skills[q.skill]!.stages.counters!.gatePassedEver).toBe(true);
        }
        s = recordAnswer(s, { ...answer(q.skill, q.stage, rng() < 0.85), itemKey: q.itemKey, kind: q.kind }, now).state;
      }
    }
  });

  it('only plans skills of the profile’s grade and of the chosen game', () => {
    const k = skillsForGrade('K').map((d) => d.id);
    let s = createChildState('rex');
    s = passAllGates(s, 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0);
    for (let seed = 0; seed < 50; seed++) {
      const qs = questions(planSession(s, 'bond-builder', DAY0, seededRng(seed)));
      expect(qs.every((q) => k.includes(q.skill) && getSkill(q.skill).game === 'bond-builder')).toBe(true);
    }
  });

  it('mostly practises the current stage of the furthest-unlocked skill, with review mixed in', () => {
    const s = passAllGates(createChildState('rex'), 'k-see-to-5', ['counters', 'blank'], DAY0);
    const qs = questions(planSession(s, 'flash-frame', DAY0, seededRng(5)));
    // k-see-6-to-10 opened when k-see-to-5 passed counters; it is now the furthest skill.
    const isFocus = (q: QuestionSpec) => q.skill === 'k-see-6-to-10' && q.stage === 'counters';
    const review = qs.filter((q) => q.skill === 'k-see-to-5');
    expect(qs.filter(isFocus).length).toBeGreaterThanOrEqual(Math.floor((qs.length * 2) / 3));
    expect(review.length).toBeGreaterThan(0);
    // Review is interleaved, not bunched at the end.
    expect(qs.slice(0, 3).some((q) => !isFocus(q))).toBe(true);
  });

  it('opens with due delayed checks, unhelped and flagged as checks', () => {
    let s = createChildState('rex');
    s = passAllGates(s, 'k-see-to-5', ['counters', 'blank'], DAY0);
    const next = at(2026, 11, 3);
    const due = dueChecks(s, next);
    expect(due).toHaveLength(2);
    const plan = planSession(s, 'flash-frame', next, seededRng(1));
    const qs = questions(plan);
    const expected = due.flatMap((d) => Array.from({ length: d.remaining }, () => d.stage));
    expect(qs.slice(0, expected.length).map((q) => q.stage)).toEqual(expected);
    expect(qs.slice(0, expected.length).every((q) => q.kind === 'check' && !q.hints)).toBe(true);
    expect(qs.slice(expected.length).every((q) => q.kind === 'practice')).toBe(true);
  });

  it('weaves at most DEFAULTS.maxChecksPerSession checks into one session', () => {
    let s = createChildState('rex');
    s = passAllGates(s, 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0);
    const next = at(2026, 11, 3);
    expect(dueChecks(s, next).length).toBe(5);
    const checks = questions(planSession(s, 'flash-frame', next, seededRng(1))).filter((q) => q.kind === 'check');
    expect(checks).toHaveLength(DEFAULTS.maxChecksPerSession * DEFAULTS.checkLength);
  });

  it('checks the speed stage at the shortest flash', () => {
    let s = createChildState('rex');
    s = passAllGates(s, 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0);
    // Finish the first four stages' checks for day +1 so the fast check comes up.
    const next = at(2026, 11, 3);
    for (const d of dueChecks(s, next).slice(0, 4)) {
      for (let i = 0; i < DEFAULTS.checkLength; i++) {
        s = recordAnswer(s, answer(d.skill, d.stage, true, { kind: 'check' }), next).state;
      }
    }
    const fast = questions(planSession(s, 'flash-frame', next, seededRng(1))).filter((q) => q.kind === 'check');
    expect(fast.length).toBe(DEFAULTS.checkLength);
    expect(fast.every((q) => q.stage === 'fast' && q.flashMs === 500)).toBe(true);
  });

  it('starts a grade 1 profile with placement sets for the game’s kindergarten skills', () => {
    const plan = planSession(createChildState('sparkle'), 'bond-builder', DAY0, seededRng(3));
    const qs = questions(plan);
    expect(qs.every((q) => q.kind === 'placement' && q.stage === 'counters' && !q.hints)).toBe(true);
    expect(qs.map((q) => q.skill)).toEqual([...Array(4).fill('k-split-to-5'), ...Array(4).fill('k-split-to-10')]);
  });

  it('re-shows a dropped item one stage lower, marked as dropped', () => {
    let s = passAllGates(createChildState('rex'), 'k-see-to-5', ['counters'], DAY0);
    s = recordAnswer(
      s,
      answer('k-see-to-5', 'blank', false, { itemKey: 'see:3/5', secondTryCorrect: false }),
      DAY0,
    ).state;
    const qs = questions(planSession(s, 'flash-frame', DAY0, seededRng(2)));
    const dropped = qs.filter((q) => q.droppedFrom !== null);
    expect(dropped).toHaveLength(1);
    expect(dropped[0]).toMatchObject({ itemKey: 'see:3/5', stage: 'counters', droppedFrom: 'blank' });
  });
});

describe('games', () => {
  it('a fresh kindergarten profile has only Flash frame', () => {
    const s = createChildState('rex');
    expect(unlockedGames(s)).toEqual(['flash-frame']);
    expect(suggestedGame(s, DAY0)).toBe('flash-frame');
  });

  it('Make-ten mover never opens for kindergarten', () => {
    let s = createChildState('rex');
    for (const def of skillsForGrade('K')) s = passAllGates(s, def.id, def.stages, DAY0);
    expect(unlockedGames(s)).toEqual(['flash-frame', 'bond-builder']);
  });

  it('suggests a game with due checks first', () => {
    let s = passAllGates(createChildState('rex'), 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0);
    s = passGate(s, 'k-split-to-5', 'counters', at(2026, 11, 3));
    // Flash frame has due checks on day +1.
    expect(suggestedGame(s, at(2026, 11, 3))).toBe('flash-frame');
  });

  it('otherwise suggests the game holding the least-advanced skill', () => {
    let s = createChildState('rex');
    for (const skill of ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens'] as const) {
      s = passGate(s, skill, 'counters', DAY0);
    }
    // Same day: no checks due. Every Flash frame skill has a stage through the gate;
    // Bond builder's k-split-to-5 has none.
    expect(suggestedGame(s, DAY0)).toBe('bond-builder');
  });
});
