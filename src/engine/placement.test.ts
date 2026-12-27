import { describe, expect, it } from 'vitest';
import { dayNumber } from './calendar';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { unlockedGames } from './plan';
import { getSkill, skillsForGrade } from './skills';
import { createChildState, placementTrackStage, setGrade, type ChildState } from './state';
import { at, miss, ok, passGate, play } from './test-helpers';
import type { SkillId } from './skills';

const NOW = at(2026, 11, 10);
const SUPPORT = ['counters', 'blank', 'numerals', 'missing'] as const;

/** Answer the placement track's check (on the missing stage) on day `day` of November 2026. */
function trackCheck(s: ChildState, skill: SkillId, results: boolean[], day: number) {
  return play(s, skill, 'missing', results, at(2026, 11, day), 'check');
}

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
    expect(unlockedGames(fresh)).toEqual(['flash-frame', 'bond-builder', 'match-maker', 'steady-scale', 'many-ways', 'story-boxes', 'equal-cuts', 'bridge-builder']);
  });

  it('passing placement passes the support stages and runs one check track on the missing stage', () => {
    const r = play(fresh, 'k-see-to-5', 'counters', [true, true, false, true], NOW, 'placement');
    expect(r.scored).toBe(4);
    const rec = r.state.skills['k-see-to-5']!;
    expect(rec.placement).toMatchObject({ status: 'passed', track: 'checks' });
    for (const stage of SUPPORT) {
      expect(rec.stages[stage]!.status).toBe('awaitingChecks');
      expect(rec.stages[stage]!.gatePassedEver).toBe(true);
    }
    expect(rec.stages.missing!.gatePassedDay).toBe(dayNumber(NOW));
    // The speed stage is earned normally.
    expect(rec.stages.fast!.status).toBe('practice');
    const due = dueChecks(r.state, at(2026, 11, 11));
    expect(due.map((d) => `${d.skill}/${d.stage}`)).toEqual(['k-see-to-5/missing']);
  });

  it('placing every kindergarten skill brings one check per skill, not one per stage', () => {
    let s = fresh;
    for (const def of skillsForGrade('K')) s = play(s, def.id, 'counters', ok(4), NOW, 'placement').state;
    const due = dueChecks(s, at(2026, 11, 11));
    expect(due).toHaveLength(skillsForGrade('K').length);
    // On the missing stage; a skill without one (comparing and the forms of a number: counters only; stories: counters and numerals) on its last support stage.
    expect(due.every((d) => d.stage === placementTrackStage(getSkill(d.skill)))).toBe(true);
    expect(due.filter((d) => d.stage !== 'missing').map((d) => d.skill)).toEqual(['k-compare-to-5', 'k-compare-to-10', 'k-story-to-5', 'k-story-to-10', 'k-cut-bars', 'k-cut-squares', 'k-bridge-to-10', 'k-forms-to-5', 'k-forms-to-10', 'k-forms-teens']);
  });

  it('three passed track checks master every support stage of the placed skill', () => {
    let s = play(fresh, 'k-see-to-5', 'counters', ok(4), NOW, 'placement').state;
    for (const day of [11, 13, 17]) s = trackCheck(s, 'k-see-to-5', ok(DEFAULTS.checkLength), day).state;
    const rec = s.skills['k-see-to-5']!;
    for (const stage of SUPPORT) expect(rec.stages[stage]!.status).toBe('mastered');
    expect(rec.placement?.track).toBe('mastered');
    // The speed stage still has to be earned, so no mastery creature yet.
    expect(rec.stages.fast!.status).toBe('practice');
    expect(rec.masteryAwarded).toBe(false);
  });

  it('a placed skill without a speed stage earns its mastery creature from the track', () => {
    let s = play(fresh, 'k-see-6-to-10', 'counters', ok(4), NOW, 'placement').state;
    const events = [];
    for (const day of [11, 13, 17]) {
      const r = trackCheck(s, 'k-see-6-to-10', ok(DEFAULTS.checkLength), day);
      s = r.state;
      events.push(...r.events);
    }
    expect(events).toEqual([{ type: 'skillMastered', skill: 'k-see-6-to-10', day: dayNumber(at(2026, 11, 17)) }]);
  });

  it('a placed-skill slip keeps speed-stage progress untouched', () => {
    let s = play(fresh, 'k-see-to-5', 'counters', ok(4), NOW, 'placement').state;
    s = passGate(s, 'k-see-to-5', 'fast', NOW);
    s = trackCheck(s, 'k-see-to-5', ok(DEFAULTS.checkLength), 11).state;
    const fastBefore = s.skills['k-see-to-5']!.stages.fast!;
    expect(fastBefore.status).toBe('awaitingChecks');
    s = trackCheck(s, 'k-see-to-5', miss(DEFAULTS.checkLength), 13).state;
    const rec = s.skills['k-see-to-5']!;
    expect(rec.placement?.track).toBe('slipped');
    expect(rec.stages.counters!.status).toBe('practice');
    expect(rec.stages.fast).toEqual(fastBefore);
  });

  it('a check answer on a stage that is not offered is not scored', () => {
    // After the slip the speed stage's check is still due, but the stage is not offered.
    let s = play(fresh, 'k-see-to-5', 'counters', ok(4), NOW, 'placement').state;
    s = passGate(s, 'k-see-to-5', 'fast', NOW);
    s = trackCheck(s, 'k-see-to-5', ok(DEFAULTS.checkLength), 11).state;
    s = trackCheck(s, 'k-see-to-5', miss(DEFAULTS.checkLength), 13).state;
    const day = at(2026, 11, 13, 18);
    expect(dueChecks(s, day).map((d) => d.stage)).toEqual(['fast']);
    const r = play(s, 'k-see-to-5', 'fast', ok(DEFAULTS.checkLength), day, 'check');
    expect(r.scored).toBe(0);
    expect(r.state).toEqual(s);
  });

  it('a failed track check slips the skill back to practice at the counters stage', () => {
    let s = play(fresh, 'k-split-to-10', 'counters', ok(4), NOW, 'placement').state;
    expect(s.skills['g1-pairs-to-10']!.stages.counters!.status).toBe('practice');
    s = trackCheck(s, 'k-split-to-10', ok(DEFAULTS.checkLength), 11).state;
    s = trackCheck(s, 'k-split-to-10', miss(DEFAULTS.checkLength), 13).state;
    const rec = s.skills['k-split-to-10']!;
    expect(rec.placement?.track).toBe('slipped');
    expect(rec.stages.counters).toMatchObject({ status: 'practice', window: [], slips: 1 });
    for (const stage of ['blank', 'numerals', 'missing'] as const) expect(rec.stages[stage]!.status).toBe('locked');
    expect(dueChecks(s, at(2026, 11, 20))).toEqual([]);
    // A skill it opened stays open.
    expect(s.skills['g1-pairs-to-10']!.stages.counters!.status).toBe('practice');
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

  it('promoting keeps kindergarten progress and only marks known the untouched kindergarten skills, with no quick questions', () => {
    const rex = play(createChildState('rex'), 'k-see-to-5', 'counters', ok(10), NOW).state;
    const promoted = setGrade(rex, '1');
    expect(promoted.grade).toBe('1');
    expect(promoted.skills['k-see-to-5']!.placement).toBeNull();
    expect(promoted.skills['k-see-to-5']!.stages.counters!.status).toBe('awaitingChecks');
    expect(promoted.skills['k-teens']!.placement).toBeNull();
    expect(promoted.marks).toEqual(Object.fromEntries(skillsForGrade('K').slice(1).map((d) => [d.id, 'grade'])));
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
