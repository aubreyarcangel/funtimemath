import { describe, expect, it } from 'vitest';
import { dueChecks } from './checks';
import { planSession, unlockedGames, type QuestionStep } from './plan';
import { recordAnswer } from './record';
import { seededRng } from './rng';
import { SKILLS, getSkill, skillsForGrade } from './skills';
import { createChildState, isStageOffered, stageRecord } from './state';
import { tryOutState } from './tryout';
import { anyKey, at } from './test-helpers';

const NOW = at(2026, 11, 11);
const EVERY = SKILLS.flatMap((def) => def.stages.map((stage) => ({ def, stage })));

describe('tryOutState: a throwaway skill model for trying one skill stage', () => {
  it('for every skill and stage, in either profile, the chosen stage is the planner’s focus', () => {
    for (const profile of ['rex', 'sparkle'] as const) {
      for (const { def, stage } of EVERY) {
        const state = tryOutState(profile, def.id, stage, NOW);
        const label = `${profile} ${def.id} ${stage}`;
        expect(state.profileId, label).toBe(profile);
        // The grade covers the skill, and the stage can be played.
        expect(skillsForGrade(state.grade).some((d) => d.id === def.id), label).toBe(true);
        expect(isStageOffered(state, def.id, stage), label).toBe(true);
        expect(stageRecord(state, def.id, stage)?.status, label).toBe('practice');
        expect(unlockedGames(state), label).toContain(def.game);
        for (let seed = 0; seed < 5; seed++) {
          const steps = planSession(state, def.game, NOW, seededRng(seed)).steps.filter((s): s is QuestionStep => s.type === 'question');
          // A normal practice session: no checks, no placement, no warm-ups.
          expect(steps.every((s) => s.meta.kind === 'practice'), label).toBe(true);
          // Every question but the review (every third) is the chosen skill stage, and the first is.
          const chosen = steps.filter((s) => s.question.skill === def.id && s.question.stage === stage);
          expect(chosen.length, label).toBeGreaterThanOrEqual(Math.ceil((steps.length * 2) / 3));
          expect(steps[0]!.question.skill, label).toBe(def.id);
          expect(steps[0]!.question.stage, label).toBe(stage);
          // Every question is of this game, and nothing beyond what was passed.
          for (const s of steps) expect(isStageOffered(state, s.question.skill, s.question.stage), label).toBe(true);
        }
      }
    }
  });

  it('passes the chosen skill’s prerequisites, all the way back, and its earlier stages; nothing else is open', () => {
    const state = tryOutState('sparkle', 'g1-add-across-next-ten', 'numerals', NOW);
    const ancestors = new Set<string>();
    const walk = (id: (typeof SKILLS)[number]['id']) => {
      for (const p of getSkill(id).prerequisites) {
        ancestors.add(p);
        walk(p);
      }
    };
    walk('g1-add-across-next-ten');
    expect([...ancestors].sort()).toEqual(
      ['g1-add-across-10', 'g1-next-ten', 'g1-pairs-to-10', 'k-teens', 'k-more-to-10', 'k-see-6-to-10', 'k-see-to-5', 'k-split-to-10', 'k-split-to-5', 'k-join-to-5', 'k-join-to-10'].sort(),
    );
    for (const def of skillsForGrade(state.grade)) {
      const rec = state.skills[def.id]!;
      expect(rec.placement, def.id).toBeNull();
      for (const st of def.stages) {
        const status = rec.stages[st]!.status;
        if (ancestors.has(def.id)) expect(status, `${def.id} ${st}`).toBe('mastered');
        else if (def.id !== 'g1-add-across-next-ten') expect(status, `${def.id} ${st}`).toBe('locked');
      }
    }
    const own = state.skills['g1-add-across-next-ten']!.stages;
    expect([own.counters!.status, own.blank!.status, own.numerals!.status, own.missing!.status]).toEqual(['mastered', 'mastered', 'practice', 'locked']);
    expect(dueChecks(state, NOW)).toEqual([]);
    expect(state.sessionsFinished).toBe(0);
    expect(state.itemDrops).toEqual([]);
  });

  it('a kindergarten skill is tried at grade K, so no grade 1 placement comes into the session', () => {
    const state = tryOutState('sparkle', 'k-teens', 'counters', NOW);
    expect(state.grade).toBe('K');
    const steps = planSession(state, 'flash-frame', NOW, seededRng(1)).steps.filter((s): s is QuestionStep => s.type === 'question');
    expect(steps.every((s) => s.meta.kind === 'practice')).toBe(true);
    // A grade 1 skill in Rex's profile is tried at grade 1.
    expect(tryOutState('rex', 'g1-add-across-10', 'counters', NOW).grade).toBe('1');
  });

  it('answers in it score as usual, so a try-out plays like real practice', () => {
    const state = tryOutState('sparkle', 'g1-add-across-10', 'counters', NOW);
    const r = recordAnswer(state, { skill: 'g1-add-across-10', stage: 'counters', itemKey: anyKey('g1-add-across-10'), firstTryCorrect: true, kind: 'practice', muted: false, responseMs: 1 }, NOW);
    expect(r.scored).toBe(true);
    expect(stageRecord(r.state, 'g1-add-across-10', 'counters')?.window).toEqual([true]);
  });

  it('is the same for the same input, and does not depend on the child’s real state', () => {
    expect(tryOutState('rex', 'k-split-to-10', 'missing', NOW)).toEqual(tryOutState('rex', 'k-split-to-10', 'missing', NOW));
    // Built from nothing but the profile id: a real state is not an input.
    expect(tryOutState('rex', 'k-see-to-5', 'counters', NOW).skills['k-see-to-5']!.stages.counters).toEqual(
      createChildState('rex').skills['k-see-to-5']!.stages.counters,
    );
  });

  it('refuses a stage the skill does not have', () => {
    expect(() => tryOutState('rex', 'k-see-6-to-10', 'fast', NOW)).toThrow();
  });
});
