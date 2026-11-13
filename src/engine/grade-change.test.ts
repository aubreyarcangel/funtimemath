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
  dayNumber,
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
import { answer, at, passGate } from './test-helpers';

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
  const raw = JSON.parse(serialize(createChildState('sparkle')));
  const today = dayNumber(NOW);
  for (const def of SKILLS) {
    if (def.game === 'make-ten-mover') continue;
    const skill = raw.skills[def.id];
    if (def.grade === 'K') skill.placement = { status: 'passed', results: [true, true, true, true], day: today - 20, track: 'mastered' };
    for (const st of Object.keys(skill.stages)) skill.stages[st] = { ...skill.stages[st], status: 'mastered', gatePassedEver: true, gatePassedDay: today - 15, checksPassed: 3, masteredDay: today - 5 };
  }
  raw.skills['g1-add-across-10'].stages.counters.status = 'practice';
  return passGate(deserialize(JSON.stringify(raw)), 'g1-add-across-10', 'counters', NOW);
}

/** One placement answer on each of these kindergarten skills. */
function placementAnswers(state: ChildState, skills: readonly SkillId[], correct = true): ChildState {
  return skills.reduce((s, id) => recordAnswer(s, answer(id, 'counters', correct, { kind: 'placement' }), NOW).state, state);
}

describe('what moving up to grade 1 would do', () => {
  it('Rex part-way through kindergarten: the untried kindergarten skills are placed, the tried ones carry on, one grade 1 skill opens', () => {
    const before = rexMidway();
    const untried: SkillId[] = ['k-split-to-10', 'k-see-21-to-50', 'k-see-51-to-100', 'k-compare-to-5', 'k-compare-to-10'];
    expect(gradeChangeSummary(before, '1', GAMES)).toEqual({
      to: '1',
      gamesJoining: [],
      gamesLeaving: [],
      gamesWaiting: ['make-ten-mover'],
      placementsWaiting: untried,
      everyPlacementWaiting: false,
      placementsPartlyAnswered: false,
      kindergartenTried: true,
      gradeOneSkills: G1_SKILLS.length,
      gradeOneComesBack: false,
      gradeOneOpen: ['g1-see-to-20'],
    });

    // And each of those is what setGrade does.
    const after = setGrade(before, '1');
    const placed = SKILLS.filter((d) => before.skills[d.id]?.placement == null && after.skills[d.id]?.placement?.status === 'pending').map((d) => d.id);
    expect(placed).toEqual(untried);
    for (const id of K_SKILLS) if (!placed.includes(id)) expect(after.skills[id], id).toEqual(before.skills[id]); // carry on as they are
    expect(G1_SKILLS.filter((id) => isOpen(after, id))).toEqual(['g1-see-to-20']);
    expect(after.itemDrops).toEqual(before.itemDrops);
    expect(after.sessionsFinished).toBe(before.sessionsFinished);
  });

  it('a brand-new Rex: every kindergarten skill waits for its quick questions, and Bond builder and Match maker join at once', () => {
    const before = createChildState('rex');
    expect(gradeChangeSummary(before, '1', GAMES)).toEqual({
      to: '1',
      gamesJoining: ['bond-builder', 'match-maker'],
      gamesLeaving: [],
      gamesWaiting: ['make-ten-mover'],
      placementsWaiting: K_SKILLS,
      everyPlacementWaiting: true,
      placementsPartlyAnswered: false,
      kindergartenTried: false,
      gradeOneSkills: G1_SKILLS.length,
      gradeOneComesBack: false,
      gradeOneOpen: [],
    });
    const after = setGrade(before, '1');
    expect(K_SKILLS.every((id) => after.skills[id]!.placement?.status === 'pending')).toBe(true);
    expect(unlockedGames(before)).toEqual(['flash-frame']);
    expect(unlockedGames(after)).toEqual(['flash-frame', 'bond-builder', 'match-maker']);
  });

  it('back up again: grade 1 comes back where it was left, and quick questions part-answered are counted as such', () => {
    // A new grade 1 child answers one quick question on two skills, then is moved back.
    const answered = placementAnswers(createChildState('sparkle'), ['k-see-to-5', 'k-join-to-5']);
    const down = setGrade(answered, 'K');
    const s = gradeChangeSummary(down, '1', GAMES);
    expect(s).toMatchObject({ to: '1', placementsWaiting: K_SKILLS, everyPlacementWaiting: true, placementsPartlyAnswered: true, kindergartenTried: false, gradeOneComesBack: true });
    // One quick question waiting, the rest decided: the tried skills carry on.
    const placed = placementAnswers(createChildState('sparkle'), K_SKILLS.slice(1), false);
    const decided = [0, 1, 2].reduce((st) => placementAnswers(st, K_SKILLS.slice(1), false), placed);
    expect(gradeChangeSummary(setGrade(decided, 'K'), '1', GAMES)).toMatchObject({ placementsWaiting: [K_SKILLS[0]], everyPlacementWaiting: false, placementsPartlyAnswered: false, kindergartenTried: true });
  });

  it('a grade 1 skill counts as open with a stage awaiting its checks or mastered, not only in practice', () => {
    const raw = JSON.parse(serialize(createChildState('sparkle')));
    const today = dayNumber(NOW);
    const see = raw.skills['g1-see-to-20'].stages;
    for (const st of Object.keys(see)) see[st] = { ...see[st], status: 'mastered', gatePassedEver: true, gatePassedDay: today - 15, checksPassed: 3, masteredDay: today - 5 };
    const pairs = raw.skills['g1-pairs-to-10'].stages;
    pairs.counters = { ...pairs.counters, status: 'awaitingChecks', gatePassedEver: true, gatePassedDay: today - 2, checksPassed: 1, lastCheckDay: today - 1 };
    const down = setGrade(deserialize(JSON.stringify(raw)), 'K');
    const s = gradeChangeSummary(down, '1', GAMES);
    expect(s.to === '1' && s.gradeOneOpen).toEqual(G1_SKILLS.filter((id) => isOpen(setGrade(down, '1'), id)));
    expect(s.to === '1' && s.gradeOneOpen).toEqual(expect.arrayContaining(['g1-pairs-to-10', 'g1-see-to-20']));
    // Neither has a stage in practice.
    for (const id of ['g1-pairs-to-10', 'g1-see-to-20'] as SkillId[]) expect(Object.values(down.skills[id]!.stages).some((t) => t.status === 'practice'), id).toBe(false);
  });

  it('only the games the caller can show: none joins, leaves or waits outside `playable`, and joining keeps game order', () => {
    const rex = createChildState('rex');
    expect(gradeChangeSummary(rex, '1', ['flash-frame'])).toMatchObject({ gamesJoining: [], gamesWaiting: [], gamesLeaving: [] });
    expect(gradeChangeSummary(rex, '1', ['match-maker', 'bond-builder'])).toMatchObject({ gamesJoining: ['bond-builder', 'match-maker'], gamesWaiting: [] });
    expect(gradeChangeSummary(sparkleMidway(), 'K', ['flash-frame', 'bond-builder'])).toMatchObject({ gamesLeaving: [] });
  });
});

describe('what moving back to kindergarten would do', () => {
  it('Sparkle part-way through grade 1: Make-ten mover leaves, and grade 1 checks wait', () => {
    const before = sparkleMidway();
    expect(gradeChangeSummary(before, 'K', GAMES)).toEqual({
      to: 'K',
      gamesJoining: [],
      gamesLeaving: ['make-ten-mover'],
      placementsWaiting: [],
      everyPlacementWaiting: false,
      placementsPartlyAnswered: false,
      gradeOneChecksWaiting: true,
    });
    const after = setGrade(before, 'K');
    expect(after.skills).toEqual(before.skills); // nothing deleted, nothing changed
    expect(adultSummary(after, NOW).skills.map((s) => s.skill)).toEqual(K_SKILLS); // grade 1 put away: not shown
    expect(setGrade(after, '1')).toEqual(before); // back up again: grade 1 exactly where it was left
  });

  it('a brand-new Sparkle: the kindergarten quick questions still waiting are still asked', () => {
    const before = createChildState('sparkle');
    expect(gradeChangeSummary(before, 'K', GAMES)).toEqual({
      to: 'K',
      gamesJoining: [],
      gamesLeaving: [],
      placementsWaiting: K_SKILLS,
      everyPlacementWaiting: true,
      placementsPartlyAnswered: false,
      gradeOneChecksWaiting: false,
    });
    const plan = planSession(setGrade(before, 'K'), 'bond-builder', NOW, seededRng(1));
    expect(plan.steps.flatMap((s) => (s.type === 'question' ? [s.meta.kind] : []))).toContain('placement');
  });

  it('every grade 1 stage mastered, none awaiting its checks: no grade 1 checks wait', () => {
    const raw = JSON.parse(serialize(createChildState('sparkle')));
    const today = dayNumber(NOW);
    for (const id of G1_SKILLS) {
      const st = raw.skills[id].stages;
      for (const k of Object.keys(st)) st[k] = { ...st[k], status: 'mastered', gatePassedEver: true, gatePassedDay: today - 15, checksPassed: 3, masteredDay: today - 5 };
    }
    expect(gradeChangeSummary(deserialize(JSON.stringify(raw)), 'K', GAMES)).toMatchObject({ to: 'K', gradeOneChecksWaiting: false });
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
    const raw = JSON.parse(serialize(createChildState('sparkle')));
    const awarded: SkillId[] = ['g1-add-across-10', 'k-teens', 'k-see-to-5'];
    for (const id of awarded) raw.skills[id].masteryAwarded = true;
    const s = deserialize(JSON.stringify(raw));
    // Record order is the order the app restores lost creatures in, as it always has.
    const inRecordOrder = (Object.keys(s.skills) as SkillId[]).filter((id) => awarded.includes(id));
    expect(inRecordOrder).toEqual(['k-see-to-5', 'k-teens', 'g1-add-across-10']);
    expect(masteryAwardedSkills(s)).toEqual(inRecordOrder);
    // A grade 1 award is still listed on a profile moved back to kindergarten (the adult summary leaves it out).
    expect(masteryAwardedSkills(setGrade(s, 'K'))).toEqual(inRecordOrder);
  });
});
