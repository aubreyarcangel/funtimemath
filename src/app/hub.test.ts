import { describe, expect, it } from 'vitest';
import { createChildState, recordAnswer, type ChildState, type GameId, type SkillId } from '../engine';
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

/** Pass counters on every Flash frame skill, so Bond builder is open and holds the least-advanced skill. */
function rexWithBondBuilder(): ChildState {
  const skills: SkillId[] = ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens'];
  return skills.reduce(passCounters, createChildState('rex'));
}

describe('the hub', () => {
  const built: GameId[] = ['flash-frame'];

  it('shows only games that are unlocked and built', () => {
    const s = rexWithBondBuilder();
    expect(hubGames(s, NOW, built).games).toEqual(['flash-frame']);
    expect(hubGames(s, NOW, ['flash-frame', 'bond-builder', 'make-ten-mover']).games).toEqual(['flash-frame', 'bond-builder']);
  });

  it('highlights the engine’s suggestion when it is built and unlocked', () => {
    const s = rexWithBondBuilder();
    // Bond builder holds the least-advanced skill, so the engine suggests it.
    expect(hubGames(s, NOW, ['flash-frame', 'bond-builder']).highlighted).toBe('bond-builder');
  });

  it('otherwise highlights the first built unlocked game', () => {
    expect(hubGames(rexWithBondBuilder(), NOW, built).highlighted).toBe('flash-frame');
  });

  it('highlights nothing when nothing is built and unlocked', () => {
    expect(hubGames(createChildState('rex'), NOW, ['make-ten-mover'])).toEqual({ games: [], highlighted: null });
  });
});
