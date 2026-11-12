import { describe, expect, it } from 'vitest';
import { GAMES, createChildState, finishSession, planSession, recordAnswer, seededRng, skillsForGrade, unlockedGames, type ChildState, type GameId, type SkillId } from '../engine';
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

/** The same, after a finished Flash frame session today, so Bond builder (never played) has waited longest. */
function rexWithBondBuilderSuggested(): ChildState {
  return finishSession(rexWithBondBuilder(), 'flash-frame', NOW).state;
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
    // Bond builder has gone longest without a session, so the engine suggests it.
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
  const all: GameId[] = [...GAMES];

  it('starts as a new kindergarten child does: Flash frame only, practising k-see-to-5 counters', () => {
    const s = failEveryPlacement();
    expect(skillsForGrade('K').every((d) => s.skills[d.id]!.placement?.status === 'failed')).toBe(true);
    expect(unlockedGames(s)).toEqual(['flash-frame']);
    expect(hubGames(s, NOW, all)).toEqual({ games: ['flash-frame'], highlighted: 'flash-frame' });
    const plan = planSession(s, 'flash-frame', NOW, seededRng(1));
    const asked = new Set(plan.steps.flatMap((st) => (st.type === 'question' ? [`${st.question.skill}/${st.question.stage}/${st.meta.kind}`] : [])));
    expect([...asked]).toEqual(['k-see-to-5/counters/practice']);
  });

  it('Bond builder (and Match maker, comparing within 5) opens once k-see-to-5 passes counters', () => {
    const s = passCounters(failEveryPlacement(), 'k-see-to-5');
    expect(unlockedGames(s)).toEqual(['flash-frame', 'bond-builder', 'match-maker']);
    expect(hubGames(s, NOW, all).games).toEqual(['flash-frame', 'bond-builder', 'match-maker']);
    expect(s.skills['k-join-to-5']!.stages.counters!.status).toBe('practice');
  });
});

describe('a game open but not shown (still being built) does not pin the highlight (issue #31)', () => {
  /** A grade 1 child with Flash frame, Bond builder and Make-ten mover open at counters, nothing through a gate, so no check is ever due. */
  function threeOpen(): ChildState {
    let s = createChildState('sparkle');
    for (const def of skillsForGrade('K')) {
      for (let i = 0; i < 4; i++) {
        s = recordAnswer(s, { skill: def.id, stage: 'counters', itemKey: 'x', firstTryCorrect: false, kind: 'placement', muted: false, responseMs: 1 }, NOW).state;
      }
    }
    for (const skill of ['k-join-to-5', 'g1-add-across-10'] as const) {
      const rec = s.skills[skill]!;
      s = { ...s, skills: { ...s.skills, [skill]: { ...rec, stages: { ...rec.stages, counters: { ...rec.stages.counters!, status: 'practice' } } } } };
    }
    return s;
  }

  it('with Make-ten mover open but not built, the highlight still alternates between the two shown games', () => {
    let s = threeOpen();
    expect(unlockedGames(s)).toEqual(['flash-frame', 'bond-builder', 'make-ten-mover']);
    const shown: GameId[] = ['flash-frame', 'bond-builder'];
    const seen: (GameId | null)[] = [];
    for (let day = 0; day < 4; day++) {
      const now = NOW + day * 86_400_000;
      const { games, highlighted } = hubGames(s, now, shown);
      expect(games).toEqual(shown);
      seen.push(highlighted);
      s = finishSession(s, highlighted!, now).state;
    }
    expect(seen).toEqual(['flash-frame', 'bond-builder', 'flash-frame', 'bond-builder']);
  });
});
