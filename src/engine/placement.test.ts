import { describe, expect, it } from 'vitest';
import { dayNumber } from './calendar';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { unlockedGames } from './plan';
import { getSkill, skillsForGrade } from './skills';
import { createChildState, setGrade } from './state';
import { at, ok, play } from './test-helpers';

const NOW = at(2026, 11, 10);

describe('grade 1 placement of the kindergarten skills', () => {
  const fresh = createChildState('sparkle');

  it('a new grade 1 profile has every kindergarten skill waiting for placement', () => {
    expect(fresh.grade).toBe('1');
    for (const def of skillsForGrade('K')) {
      const rec = fresh.skills[def.id]!;
      expect(rec.placement?.status).toBe('pending');
      for (const stage of def.stages) expect(rec.stages[stage]!.status).toBe('locked');
    }
    expect(fresh.skills['g1-pairs-to-10']!.stages.counters!.status).toBe('locked');
  });

  it('a placement set has its own length and pass mark, separate from delayed checks', () => {
    expect(DEFAULTS.placementLength).toBe(4);
    expect(DEFAULTS.placementPassCount).toBe(3);
    const three = play(fresh, 'k-see-to-5', 'counters', ok(3), NOW, 'placement').state;
    expect(three.skills['k-see-to-5']!.placement?.status).toBe('pending');
  });

  it('only games holding a kindergarten skill are open before placement', () => {
    expect(unlockedGames(fresh)).toEqual(['flash-frame', 'bond-builder']);
  });

  it('passing placement treats every stage as gate-passed, and delayed checks still apply', () => {
    const r = play(fresh, 'k-see-to-5', 'counters', [true, true, false, true], NOW, 'placement');
    expect(r.scored).toBe(4);
    const rec = r.state.skills['k-see-to-5']!;
    expect(rec.placement?.status).toBe('passed');
    for (const stage of getSkill('k-see-to-5').stages) {
      expect(rec.stages[stage]!.status).toBe('awaitingChecks');
      expect(rec.stages[stage]!.gatePassedDay).toBe(dayNumber(NOW));
    }
    const due = dueChecks(r.state, at(2026, 11, 11));
    expect(due.map((d) => d.stage)).toEqual(getSkill('k-see-to-5').stages);
  });

  it('failing placement starts that skill at the counters stage', () => {
    const r = play(fresh, 'k-see-to-5', 'counters', [true, false, false, true], NOW, 'placement');
    const rec = r.state.skills['k-see-to-5']!;
    expect(rec.placement?.status).toBe('failed');
    expect(rec.stages.counters!.status).toBe('practice');
    expect(rec.stages.blank!.status).toBe('locked');
  });

  it('a passed placement unlocks grade 1 skills whose prerequisites are now met', () => {
    const r = play(fresh, 'k-split-to-10', 'counters', ok(4), NOW, 'placement');
    expect(r.state.skills['g1-pairs-to-10']!.stages.counters!.status).toBe('practice');
    expect(unlockedGames(r.state)).toContain('bond-builder');
  });

  it('placement answers for a skill not awaiting placement are not scored', () => {
    const rex = createChildState('rex');
    expect(play(rex, 'k-see-to-5', 'counters', ok(4), NOW, 'placement').scored).toBe(0);
  });
});

describe('grade is data, changed only by setGrade', () => {
  it('Rex is kindergarten and Sparkle is grade 1 by default', () => {
    expect(createChildState('rex').grade).toBe('K');
    expect(createChildState('sparkle').grade).toBe('1');
  });

  it('promoting keeps kindergarten progress and only places untouched kindergarten skills', () => {
    const rex = play(createChildState('rex'), 'k-see-to-5', 'counters', ok(10), NOW).state;
    const promoted = setGrade(rex, '1');
    expect(promoted.grade).toBe('1');
    expect(promoted.skills['k-see-to-5']!.placement).toBeNull();
    expect(promoted.skills['k-see-to-5']!.stages.counters!.status).toBe('awaitingChecks');
    expect(promoted.skills['k-teens']!.placement?.status).toBe('pending');
    expect(promoted.skills['g1-pairs-to-10']).toBeDefined();
  });

  it('moving back to kindergarten removes nothing', () => {
    const sparkle = createChildState('sparkle');
    const k = setGrade(sparkle, 'K');
    expect(k.grade).toBe('K');
    expect(k.skills['g1-pairs-to-10']).toEqual(sparkle.skills['g1-pairs-to-10']);
    expect(unlockedGames(k)).not.toContain('make-ten-mover');
  });
});
