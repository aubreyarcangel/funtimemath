/** One skill marked known, brought back, and the suggestion to bring it back (issue #151, ADR 0013 points 3 and 6). */
import { describe, expect, it } from 'vitest';
import {
  DEFAULTS,
  GAMES,
  adultSummary,
  bringBackSkill,
  canMarkKnown,
  createChildState,
  deserialize,
  gradeChangeSummary,
  markKnown,
  planSession,
  recordAnswer,
  seededRng,
  serialize,
  setGrade,
  skillsForGrade,
  unlockedGames,
  type ChildState,
  type SkillId,
} from './index';
import { isMarked } from './state';
import { SETTLED, answer, at, passGate, play, stagesAt } from './test-helpers';

const NOW = at(2026, 12, 28);
const DAY = 86_400_000;
const reload = (s: ChildState) => deserialize(serialize(s));
const first = (s: ChildState, id: SkillId) => Object.values(s.skills[id]!.stages)[0]!;
const askedSkills = (s: ChildState) =>
  new Set(unlockedGames(s).flatMap((g) => [1, 2, 3].flatMap((seed) => planSession(s, g, NOW, seededRng(seed)).steps.flatMap((x) => (x.type === 'question' ? [x.question.skill] : [])))));

describe('marking one skill known', () => {
  it('stops it being asked and opens the skills that build on it', () => {
    const rex = createChildState('rex');
    expect(first(rex, 'k-join-to-5').status).toBe('locked');
    const s = markKnown(rex, 'k-see-to-5');
    expect(first(s, 'k-join-to-5').status).toBe('practice');
    expect(askedSkills(s).has('k-see-to-5')).toBe(false);
    expect(recordAnswer(s, answer('k-see-to-5', 'counters', true), NOW).scored).toBe(false);
    expect(reload(s)).toEqual(s);
  });

  it('brought back, the skill has the record it had, and what the mark opened stays open', () => {
    const before = play(createChildState('rex'), 'k-see-to-5', 'counters', [true, false, true], NOW).state;
    const back = bringBackSkill(reload(markKnown(before, 'k-see-to-5')), 'k-see-to-5');
    expect(isMarked(back, 'k-see-to-5')).toBe(false);
    expect(back.skills['k-see-to-5']).toEqual(before.skills['k-see-to-5']);
    expect(first(back, 'k-join-to-5').status).toBe('practice');
    expect(askedSkills(back).has('k-see-to-5')).toBe(true);
    expect(reload(back)).toEqual(back);
  });

  it('a skill marked by the starting grade and never started begins with practice, also after a reload', () => {
    const s = reload(bringBackSkill(createChildState('p1', '1'), 'k-see-to-5'));
    expect(first(s, 'k-see-to-5').status).toBe('practice');
    expect(s.skills['k-see-to-5']!.placement).toBeNull();
  });

  it('every mark of a move up brought back one by one: Rex gets practice, never quick questions', () => {
    let s = setGrade(createChildState('rex'), '1');
    for (const d of skillsForGrade('K')) s = bringBackSkill(s, d.id);
    s = reload(s);
    for (const d of skillsForGrade('K')) expect(s.skills[d.id]!.placement, d.id).toBeNull();
    expect(first(s, 'k-see-to-5').status).toBe('practice');
  });

  it('one skill marked for Sparkle marks nothing else, and its waiting quick questions come back with it', () => {
    const sparkle = createChildState('sparkle');
    const s = reload(markKnown(sparkle, 'k-see-to-5'));
    expect(Object.keys(s.marks!)).toEqual(['k-see-to-5']);
    expect(recordAnswer(s, answer('k-see-to-5', 'counters', true, { kind: 'placement' }), NOW).scored).toBe(false);
    // A kindergarten skill added by an update is still set for quick questions, as it is without a mark.
    const { 'k-teens': _gone, ...older } = s.skills;
    const updated = reload({ ...s, skills: older });
    expect(updated.skills['k-teens']!.placement!.status).toBe('pending');
    expect(isMarked(updated, 'k-teens')).toBe(false);
    expect(bringBackSkill(s, 'k-see-to-5').skills['k-see-to-5']).toEqual(sparkle.skills['k-see-to-5']);
  });

  it('is refused for a mastered skill, a marked one, one of a later grade, and the last one left to play', () => {
    const rex = createChildState('rex');
    const solid = stagesAt(rex, 'k-see-to-5', SETTLED, NOW);
    expect(markKnown(solid, 'k-see-to-5')).toBe(solid);
    const g1 = skillsForGrade('1').find((d) => d.grade === '1')!.id;
    expect(markKnown(rex, g1)).toBe(rex);
    let s: ChildState = rex;
    for (const d of skillsForGrade('K')) s = markKnown(s, d.id);
    const left = skillsForGrade('K').filter((d) => !isMarked(s, d.id));
    expect(left).toHaveLength(1);
    expect(canMarkKnown(s, left[0]!.id)).toBe(false);
    expect(unlockedGames(s)).toHaveLength(1);
  });

  it('moving back to a grade lifts the marks on its own skills; a later grade’s mark waits for the way up', () => {
    const g1 = skillsForGrade('1').find((d) => d.grade === '1')!.id;
    const s = markKnown(createChildState('p1', '1'), g1);
    const down = reload(setGrade(s, 'K'));
    expect(down.marks).toEqual({ [g1]: 'skill' });
    expect(isMarked(setGrade(down, '1'), g1)).toBe(true);
    expect(isMarked(setGrade(s, '2'), g1)).toBe(true);
    expect(setGrade(s, '2').marks![g1]).toBe('skill');
  });

  it('a move never leaves nothing to play, whatever was marked', () => {
    let s = bringBackSkill(createChildState('p1', '1'), 'k-see-to-5');
    for (const d of skillsForGrade('1')) if (d.id !== 'k-see-to-5') s = markKnown(s, d.id);
    expect(unlockedGames(setGrade(setGrade(s, 'K'), '1')).length).toBeGreaterThan(0);
  });

  it('the grade panel promises no quick questions on a marked skill', () => {
    const s = markKnown(createChildState('sparkle'), 'k-see-to-5');
    expect(gradeChangeSummary(s, '2', GAMES).placementsWaiting).not.toContain('k-see-to-5');
  });
});

describe('the suggestion to bring a marked skill back', () => {
  const marked = markKnown(createChildState('rex'), 'k-see-to-5');
  const suggestion = (s: ChildState, now = NOW) => adultSummary(s, now).bringBack;
  const tries = (right: number) => Array.from({ length: DEFAULTS.windowSize }, (_, i) => i < right);

  it('comes with fewer than 7 of the last 10 right in a skill that builds on it, not with 7, nor before 10 answers', () => {
    expect(suggestion(marked)).toBeNull();
    expect(suggestion(play(marked, 'k-join-to-5', 'counters', tries(7), NOW).state)).toBeNull();
    expect(suggestion(play(marked, 'k-join-to-5', 'counters', Array.from({ length: 9 }, () => false), NOW).state)).toBeNull();
    const s = play(marked, 'k-join-to-5', 'counters', tries(6), NOW).state;
    expect(suggestion(s)).toEqual({ skill: 'k-see-to-5', struggling: 'k-join-to-5', why: 'many-wrong' });
    expect(isMarked(s, 'k-see-to-5')).toBe(true);
    expect(suggestion(bringBackSkill(s, 'k-see-to-5'))).toBeNull();
  });

  it('comes too when the wrong answers are review, after the practice was finished', () => {
    const s = play(passGate(marked, 'k-join-to-5', 'counters', NOW), 'k-join-to-5', 'counters', tries(4), NOW).state;
    expect(s.skills['k-join-to-5']!.stages.counters!.status).toBe('awaitingChecks');
    expect(suggestion(s)?.why).toBe('many-wrong');
  });

  it('comes when a skill that builds on it misses a later check, and never without a mark', () => {
    const fail = (s: ChildState) =>
      play(passGate(s, 'k-join-to-5', 'counters', NOW), 'k-join-to-5', 'counters', Array.from({ length: DEFAULTS.checkLength }, () => false), NOW + DAY, 'check').state;
    expect(suggestion(fail(marked), NOW + DAY)).toEqual({ skill: 'k-see-to-5', struggling: 'k-join-to-5', why: 'missed-check' });
    expect(suggestion(fail(passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW)), NOW + DAY)).toBeNull();
  });
});
