/**
 * What moving a child to the other grade would do (the grown-up's grade setting
 * words this; see docs/engine.md, "Grade change"). Tested through the barrel.
 */
import { describe, expect, it } from 'vitest';
import {
  GAMES,
  SKILLS,
  adultSummary,
  createChildState,
  deserialize,
  gradeChangeSummary,
  masteryAwardedSkills,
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
import { SETTLED, answer, at, masteryCreatureAwarded, passGate, placementPassed, stagesAt } from './test-helpers';

const NOW = at(2026, 11, 11);
const K_SKILLS = skillsForGrade('K').map((d) => d.id);
const G1_SKILLS = SKILLS.filter((d) => d.grade === '1').map((d) => d.id);
const isOpen = (s: ChildState, id: SkillId) => Object.values(s.skills[id]?.stages ?? {}).some((t) => t.status !== 'locked');

/** Rex part-way through kindergarten: counters through its gate on seven skills; Split 6 to 10 open, never tried. */
function rexMidway(): ChildState {
  let s = createChildState('rex');
  for (const id of ['k-see-to-5', 'k-see-6-to-10', 'k-join-to-5', 'k-more-to-10', 'k-split-to-5', 'k-join-to-10', 'k-teens'] as SkillId[]) s = passGate(s, id, 'counters', NOW);
  return s;
}

/** Sparkle with every skill outside Make-ten mover mastered (placements passed), and adding across 10 through its counters gate. */
function sparkleMidway(): ChildState {
  let s = createChildState('sparkle');
  for (const def of skillsForGrade('1')) {
    if (def.game === 'make-ten-mover') continue;
    if (def.grade === 'K') s = placementPassed(s, def.id, NOW);
    s = stagesAt(s, def.id, SETTLED, NOW);
  }
  s = stagesAt(s, 'g1-add-across-10', { kind: 'open' }, NOW, ['counters']);
  return passGate(deserialize(serialize(s)), 'g1-add-across-10', 'counters', NOW);
}

/** One placement answer on each of these kindergarten skills. */
function placementAnswers(state: ChildState, skills: readonly SkillId[], correct = true): ChildState {
  return skills.reduce((s, id) => recordAnswer(s, answer(id, 'counters', correct, { kind: 'placement' }), NOW).state, state);
}

describe('what moving up to grade 1 would do', () => {
  it('Rex part-way through kindergarten: the untried kindergarten skills are marked known, the tried ones carry on, three grade 1 skills open', () => {
    const before = rexMidway();
    // Within 5 of Many ways is open, never tried, so it is marked known with the rest.
    const untried: SkillId[] = ['k-split-to-10', 'k-see-21-to-50', 'k-see-51-to-100', 'k-compare-to-5', 'k-compare-to-10', 'k-balance-to-5', 'k-balance-to-10', 'k-story-to-5', 'k-story-to-10', 'k-cut-bars', 'k-cut-squares', 'k-bridge-to-10', 'k-forms-to-5', 'k-forms-to-10', 'k-forms-teens'];
    expect(gradeChangeSummary(before, '1', GAMES)).toEqual({
      direction: 'up',
      from: 'K',
      to: '1',
      gamesJoining: [],
      // Their open skills were never tried, so they are marked known; Many ways has no grade 1 skill.
      gamesLeaving: ['match-maker', 'many-ways', 'story-boxes'],
      gamesWaiting: ['make-ten-mover', 'match-maker', 'steady-scale', 'story-boxes', 'bridge-builder'],
      placementsWaiting: [],
      markedKnown: untried,
      everySkillMarked: false,
      everyPlacementWaiting: false,
      placementsPartlyAnswered: false,
      earlierTried: true,
      newSkills: G1_SKILLS.length,
      newComesBack: false,
      newOpen: ['g1-pairs-to-10', 'g1-see-to-20', 'g1-cut-circles'],
    });

    // And each of those is what setGrade does.
    const after = setGrade(before, '1');
    expect(Object.keys(after.marks!)).toEqual(untried);
    for (const id of K_SKILLS) expect(after.skills[id], id).toEqual(before.skills[id]); // carry on as they are
    expect(G1_SKILLS.filter((id) => isOpen(after, id))).toEqual(['g1-pairs-to-10', 'g1-see-to-20', 'g1-cut-circles']);
    expect(after.itemDrops).toEqual(before.itemDrops);
    expect(after.sessionsFinished).toBe(before.sessionsFinished);
  });

  it('a brand-new Rex: every kindergarten skill is marked known, and grade 1 work opens at once', () => {
    const before = createChildState('rex');
    expect(gradeChangeSummary(before, '1', GAMES)).toEqual({
      direction: 'up',
      from: 'K',
      to: '1',
      gamesJoining: ['bond-builder', 'equal-cuts'],
      gamesLeaving: [],
      gamesWaiting: ['make-ten-mover', 'match-maker', 'steady-scale', 'story-boxes', 'bridge-builder'],
      placementsWaiting: [],
      everyPlacementWaiting: false,
      placementsPartlyAnswered: false,
      markedKnown: K_SKILLS,
      everySkillMarked: true,
      earlierTried: false,
      newSkills: G1_SKILLS.length,
      newComesBack: false,
      newOpen: ['g1-pairs-to-10', 'g1-see-to-20', 'g1-cut-circles'],
    });
    const after = setGrade(before, '1');
    expect(Object.keys(after.marks!)).toEqual(K_SKILLS);
    expect(unlockedGames(before)).toEqual(['flash-frame']);
    expect(unlockedGames(after)).toEqual(['flash-frame', 'bond-builder', 'equal-cuts']);
  });

  it('back up again: grade 1 comes back where it was left, and quick questions part-answered are counted as such', () => {
    // A new grade 1 child answers one quick question on two skills, then is moved back.
    const answered = placementAnswers(createChildState('sparkle'), ['k-see-to-5', 'k-join-to-5']);
    const down = setGrade(answered, 'K');
    const s = gradeChangeSummary(down, '1', GAMES);
    expect(s).toMatchObject({ to: '1', placementsWaiting: K_SKILLS, everyPlacementWaiting: true, placementsPartlyAnswered: true, earlierTried: false, newComesBack: true });
    // One quick question waiting, the rest decided: the tried skills carry on.
    const placed = placementAnswers(createChildState('sparkle'), K_SKILLS.slice(1), false);
    const decided = [0, 1, 2].reduce((st) => placementAnswers(st, K_SKILLS.slice(1), false), placed);
    expect(gradeChangeSummary(setGrade(decided, 'K'), '1', GAMES)).toMatchObject({ placementsWaiting: [K_SKILLS[0]], everyPlacementWaiting: false, placementsPartlyAnswered: false, earlierTried: true });
  });

  it('a grade 1 skill counts as open with a stage awaiting its checks or mastered, not only in practice', () => {
    const see = stagesAt(createChildState('sparkle'), 'g1-see-to-20', SETTLED, NOW);
    const pairs = stagesAt(see, 'g1-pairs-to-10', { kind: 'checking', gateDaysAgo: 2, checksPassed: 1, lastCheckDaysAgo: 1 }, NOW, ['counters']);
    const down = setGrade(deserialize(serialize(pairs)), 'K');
    const s = gradeChangeSummary(down, '1', GAMES);
    expect(s.direction === 'up' && s.newOpen).toEqual(G1_SKILLS.filter((id) => isOpen(setGrade(down, '1'), id)));
    expect(s.direction === 'up' && s.newOpen).toEqual(expect.arrayContaining(['g1-pairs-to-10', 'g1-see-to-20']));
    // Neither has a stage in practice.
    for (const id of ['g1-pairs-to-10', 'g1-see-to-20'] as SkillId[]) expect(Object.values(down.skills[id]!.stages).some((t) => t.status === 'practice'), id).toBe(false);
  });

  it('only the games the caller can show: none joins, leaves or waits outside `playable`, and joining keeps game order', () => {
    const rex = createChildState('rex');
    expect(gradeChangeSummary(rex, '1', ['flash-frame'])).toMatchObject({ gamesJoining: [], gamesWaiting: [], gamesLeaving: [] });
    expect(gradeChangeSummary(rex, '1', ['match-maker', 'bond-builder'])).toMatchObject({ gamesJoining: ['bond-builder'], gamesWaiting: ['match-maker'] });
    expect(gradeChangeSummary(sparkleMidway(), 'K', ['flash-frame', 'bond-builder'])).toMatchObject({ gamesLeaving: [] });
  });
});

describe('what moving back to kindergarten would do', () => {
  it('Sparkle part-way through grade 1: Make-ten mover leaves, and grade 1 checks wait', () => {
    const before = sparkleMidway();
    expect(gradeChangeSummary(before, 'K', GAMES)).toEqual({
      direction: 'down',
      from: '1',
      to: 'K',
      gamesJoining: [],
      gamesLeaving: ['make-ten-mover'],
      placementsWaiting: [],
      everyPlacementWaiting: false,
      placementsPartlyAnswered: false,
      marksLifted: [],
      checksPutAway: true,
    });
    const after = setGrade(before, 'K');
    expect(after.skills).toEqual(before.skills); // nothing deleted, nothing changed
    expect(adultSummary(after, NOW).skills.map((s) => s.skill)).toEqual(K_SKILLS); // grade 1 put away: not shown
    expect(setGrade(after, '1')).toEqual(before); // back up again: grade 1 exactly where it was left
  });

  it('a brand-new Sparkle: the kindergarten quick questions still waiting are still asked', () => {
    const before = createChildState('sparkle');
    expect(gradeChangeSummary(before, 'K', GAMES)).toEqual({
      direction: 'down',
      from: '1',
      to: 'K',
      gamesJoining: [],
      gamesLeaving: [],
      placementsWaiting: K_SKILLS,
      everyPlacementWaiting: true,
      placementsPartlyAnswered: false,
      marksLifted: [],
      checksPutAway: false,
    });
    const plan = planSession(setGrade(before, 'K'), 'bond-builder', NOW, seededRng(1));
    expect(plan.steps.flatMap((s) => (s.type === 'question' ? [s.meta.kind] : []))).toContain('placement');
  });

  it('every grade 1 stage mastered, none awaiting its checks: no grade 1 checks wait', () => {
    const mastered = G1_SKILLS.reduce((s, id) => stagesAt(s, id, SETTLED, NOW), createChildState('sparkle'));
    expect(gradeChangeSummary(deserialize(serialize(mastered)), 'K', GAMES)).toMatchObject({ to: 'K', checksPutAway: false });
  });

  it('some quick questions still waiting: only those skills are named', () => {
    const decided = [0, 1, 2, 3].reduce((st) => placementAnswers(st, K_SKILLS.slice(2), true), createChildState('sparkle'));
    expect(gradeChangeSummary(decided, 'K', GAMES)).toMatchObject({ placementsWaiting: K_SKILLS.slice(0, 2), everyPlacementWaiting: false });
  });

  it('move up, back and up again gives identical records', () => {
    const up = setGrade(rexMidway(), '1');
    expect(setGrade(setGrade(up, 'K'), '1')).toEqual(up);
  });
});

describe('the skills whose mastery creature was awarded', () => {
  it('lists every skill the model awarded, in either grade, in record order', () => {
    expect(masteryAwardedSkills(createChildState('rex'))).toEqual([]);
    const awarded: SkillId[] = ['g1-add-across-10', 'k-teens', 'k-see-to-5'];
    const s = deserialize(serialize(awarded.reduce((st, id) => masteryCreatureAwarded(stagesAt(st, id, SETTLED, NOW), id), createChildState('sparkle'))));
    // Record order is the order the app restores lost creatures in, as it always has.
    const inRecordOrder = (Object.keys(s.skills) as SkillId[]).filter((id) => awarded.includes(id));
    expect(inRecordOrder).toEqual(['k-see-to-5', 'k-teens', 'g1-add-across-10']);
    expect(masteryAwardedSkills(s)).toEqual(inRecordOrder);
    // A grade 1 award is still listed on a profile moved back to kindergarten (the adult summary leaves it out).
    expect(masteryAwardedSkills(setGrade(s, 'K'))).toEqual(inRecordOrder);
  });
});
