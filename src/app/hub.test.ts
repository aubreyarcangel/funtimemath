import { describe, expect, it } from 'vitest';
import { createChildState, planSession, recordAnswer, seededRng, skillsForGrade, unlockedGames, type ChildState, type GameId, type SkillId } from '../engine';
import { hubGames } from './hub';

const NOW = new Date(2026, 10, 10, 10).getTime();

function passCounters(state: ChildState, skill: SkillId): ChildState {
  let s = state;
  for (let i = 0; i < 10; i++) {
    const a = { skill, stage: 'counters', itemKey: 'x', firstTryCorrect: true, kind: 'practice', muted: false, responseMs: 1 } as const;
    s = recordAnswer(s, a, NOW).state;
  }
  return s;
}

/** Pass counters on every Flash frame skill, so Bond builder is open. */
function rexWithBondBuilder(): ChildState {
  const skills: SkillId[] = ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens', 'k-see-21-to-50', 'k-see-51-to-100'];
  return skills.reduce(passCounters, createChildState('rex'));
}

/** Stages of Rex's skills in a game that are not mastered (what the suggestion counts). */
function unfinishedIn(s: ChildState, game: GameId): number {
  return skillsForGrade('K')
    .filter((d) => d.game === game)
    .reduce((n, d) => n + d.stages.filter((st) => s.skills[d.id]!.stages[st]!.status !== 'mastered').length, 0);
}

/**
 * The same, with Flash frame stages mastered (last skill first) until Bond builder has the most
 * unfinished stages, so the test holds whatever the skill list.
 */
function rexWithBondBuilderSuggested(): ChildState {
  let s = rexWithBondBuilder();
  for (const def of [...skillsForGrade('K')].reverse().filter((d) => d.game === 'flash-frame')) {
    for (const st of [...def.stages].reverse()) {
      if (unfinishedIn(s, 'flash-frame') < unfinishedIn(s, 'bond-builder')) return s;
      const sk = s.skills[def.id]!;
      s = { ...s, skills: { ...s.skills, [def.id]: { ...sk, stages: { ...sk.stages, [st]: { ...sk.stages[st]!, status: 'mastered' } } } } };
    }
  }
  if (unfinishedIn(s, 'flash-frame') >= unfinishedIn(s, 'bond-builder')) throw new Error('cannot give Bond builder the most unfinished stages');
  return s;
}

describe('the hub', () => {
  const built: GameId[] = ['flash-frame'];

  it('shows only games that are unlocked and built', () => {
    const s = rexWithBondBuilder();
    expect(hubGames(s, NOW, built).games).toEqual(['flash-frame']);
    expect(hubGames(s, NOW, ['flash-frame', 'bond-builder', 'make-ten-mover']).games).toEqual(['flash-frame', 'bond-builder']);
  });

  it('highlights the engine’s suggestion when it is built and unlocked', () => {
    const s = rexWithBondBuilderSuggested();
    // Bond builder has the most unfinished stages, so the engine suggests it.
    expect(hubGames(s, NOW, ['flash-frame', 'bond-builder']).highlighted).toBe('bond-builder');
  });

  it('otherwise highlights the first built unlocked game', () => {
    expect(hubGames(rexWithBondBuilder(), NOW, built).highlighted).toBe('flash-frame');
  });

  it('highlights nothing when nothing is built and unlocked', () => {
    expect(hubGames(createChildState('rex'), NOW, ['make-ten-mover'])).toEqual({ games: [], highlighted: null });
  });
});

describe('a grade 1 child who fails every placement (engine.md, Interpretation 39)', () => {
  /** Four wrong placement answers to every kindergarten skill, in list order. */
  function failEveryPlacement(): ChildState {
    let s = createChildState('sparkle');
    for (const def of skillsForGrade('K')) {
      for (let i = 0; i < 4; i++) {
        s = recordAnswer(s, { skill: def.id, stage: 'counters', itemKey: 'x', firstTryCorrect: false, kind: 'placement', muted: false, responseMs: 1 }, NOW).state;
      }
    }
    return s;
  }
  const all: GameId[] = ['flash-frame', 'bond-builder', 'make-ten-mover'];

  it('starts as a new kindergarten child does: Flash frame only, practising k-see-to-5 counters', () => {
    const s = failEveryPlacement();
    expect(skillsForGrade('K').every((d) => s.skills[d.id]!.placement?.status === 'failed')).toBe(true);
    expect(unlockedGames(s)).toEqual(['flash-frame']);
    expect(hubGames(s, NOW, all)).toEqual({ games: ['flash-frame'], highlighted: 'flash-frame' });
    const plan = planSession(s, 'flash-frame', NOW, seededRng(1));
    const asked = new Set(plan.steps.flatMap((st) => (st.type === 'question' ? [`${st.question.skill}/${st.question.stage}/${st.meta.kind}`] : [])));
    expect([...asked]).toEqual(['k-see-to-5/counters/practice']);
  });

  it('Bond builder opens once k-see-to-5 passes counters', () => {
    const s = passCounters(failEveryPlacement(), 'k-see-to-5');
    expect(unlockedGames(s)).toEqual(['flash-frame', 'bond-builder']);
    expect(hubGames(s, NOW, all).games).toEqual(['flash-frame', 'bond-builder']);
    expect(s.skills['k-join-to-5']!.stages.counters!.status).toBe('practice');
  });
});
