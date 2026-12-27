import { describe, expect, it } from 'vitest';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { getSkill, skillsForGrade, type SkillId, type Stage } from './skills';
import { createChildState, setGrade, type ChildState } from './state';
import { adultSummary } from './summary';
import { at, miss, ok, passAllGates, passGate, play } from './test-helpers';

const DAY0 = at(2026, 11, 2);
const rating = (s: ReturnType<typeof createChildState>, skill: string, now = DAY0) =>
  adultSummary(s, now).skills.find((x) => x.skill === skill)!;

describe('adult summary', () => {
  it('lists every skill of the grade, all untouched at first', () => {
    const sum = adultSummary(createChildState('rex'), DAY0);
    expect(sum.skills.map((s) => s.skill)).toEqual([
      'k-see-to-5',
      'k-see-6-to-10',
      'k-more-to-10',
      'k-join-to-5',
      'k-split-to-5',
      'k-join-to-10',
      'k-split-to-10',
      'k-teens',
      'k-see-21-to-50',
      'k-see-51-to-100',
      'k-compare-to-5',
      'k-compare-to-10',
      'k-balance-to-5',
      'k-balance-to-10',
      'k-story-to-5',
      'k-story-to-10',
      'k-cut-bars',
      'k-cut-squares',
      'k-bridge-to-10',
      'k-forms-to-5',
      'k-forms-to-10',
      'k-forms-teens',
    ]);
    expect(sum.skills.every((s) => s.rating === 'untouched')).toBe(true);
  });

  it('a skill in practice is shaky, with the true stage state', () => {
    const s = play(createChildState('rex'), 'k-see-to-5', 'counters', [true, false, true], DAY0).state;
    const r = rating(s, 'k-see-to-5');
    expect(r.rating).toBe('shaky');
    expect(r.stages[0]).toMatchObject({ stage: 'counters', status: 'practice', windowCorrect: 2, windowLength: 3 });
  });

  it('awaiting checks is shaky and shows the next check date', () => {
    const s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', DAY0);
    const r = rating(s, 'k-see-to-5');
    expect(r.rating).toBe('shaky');
    expect(r.stages[0]).toMatchObject({ status: 'awaitingChecks', checksPassed: 0, nextCheckDate: '2026-11-03' });
  });

  it('a slipped skill is shaky and its slip is counted', () => {
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', DAY0);
    s = play(s, 'k-see-to-5', 'counters', miss(DEFAULTS.checkLength), at(2026, 11, 3), 'check').state;
    const r = rating(s, 'k-see-to-5', at(2026, 11, 3));
    expect(r.rating).toBe('shaky');
    expect(r.stages[0]).toMatchObject({ status: 'practice', slips: 1 });
  });

  it('solid only when every stage is mastered', () => {
    const def = getSkill('k-see-6-to-10');
    let s = passAllGates(createChildState('rex'), 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0);
    s = passAllGates(s, def.id, def.stages, DAY0);
    for (const day of [3, 5, 9]) {
      for (const stage of def.stages) s = play(s, def.id, stage, ok(DEFAULTS.checkLength), at(2026, 11, day), 'check').state;
    }
    expect(rating(s, def.id, at(2026, 11, 9)).rating).toBe('solid');
    expect(rating(s, 'k-see-to-5', at(2026, 11, 9)).rating).toBe('shaky');
  });

  it('a grade 1 placement in progress is shown', () => {
    const s = createChildState('sparkle');
    expect(rating(s, 'k-see-to-5').placement).toBe('pending');
    expect(rating(s, 'k-see-to-5').rating).toBe('untouched');
    const placed = play(s, 'k-see-to-5', 'counters', ok(4), DAY0, 'placement').state;
    expect(rating(placed, 'k-see-to-5')).toMatchObject({ placement: 'passed', placementTrack: 'checks', rating: 'shaky' });
  });
});

/**
 * Play a whole grade on the clock: place every pending skill (all right), pass
 * every stage's accuracy gate on Nov 2, then answer every due delayed check
 * all right on Nov 3 and 5. On Nov 9 (the third checks) `lastCheck` gives the
 * answers for each due check: all right unless a test says otherwise.
 */
function playGrade(
  state: ChildState,
  lastCheck: (skill: SkillId, stage: Stage) => boolean[] = () => ok(DEFAULTS.checkLength),
): ChildState {
  let s = state;
  for (const def of skillsForGrade(s.grade)) {
    if (s.skills[def.id]?.placement?.status === 'pending') {
      s = play(s, def.id, 'counters', ok(DEFAULTS.placementLength), DAY0, 'placement').state;
    }
    s = passAllGates(s, def.id, def.stages, DAY0);
  }
  for (const day of [3, 5, 9]) {
    const now = at(2026, 11, day);
    for (const c of dueChecks(s, now)) {
      const answers = day === 9 ? lastCheck(c.skill, c.stage) : ok(c.remaining);
      s = play(s, c.skill, c.stage, answers, now, 'check').state;
    }
  }
  return s;
}

const NOV9 = at(2026, 11, 9);
const complete = (s: ChildState, now = NOV9) => adultSummary(s, now).gradeComplete;

describe('grade complete', () => {
  it('an untouched child is not complete, in either grade', () => {
    expect(complete(createChildState('rex'), DAY0)).toBe(false);
    expect(complete(createChildState('sparkle'), DAY0)).toBe(false);
  });

  it('a kindergarten child is complete when every kindergarten skill is mastered at every stage', () => {
    const s = playGrade(createChildState('rex'));
    const sum = adultSummary(s, NOV9);
    expect(sum.skills.every((x) => x.stages.every((st) => st.status === 'mastered'))).toBe(true);
    expect(sum.gradeComplete).toBe(true);
  });

  it('a grade 1 child is complete when every skill of the grade, placed ones included, is mastered at every stage', () => {
    const s = playGrade(createChildState('sparkle'));
    const sum = adultSummary(s, NOV9);
    expect(sum.skills.map((x) => x.skill)).toEqual(skillsForGrade('1').map((d) => d.id));
    expect(sum.skills.every((x) => x.stages.every((st) => st.status === 'mastered'))).toBe(true);
    expect(sum.gradeComplete).toBe(true);
  });

  it('one stage still awaiting its last check makes the grade not complete', () => {
    const s = playGrade(createChildState('rex'), (skill, stage) =>
      skill === 'k-see-to-5' && stage === 'fast' ? [] : ok(DEFAULTS.checkLength),
    );
    expect(rating(s, 'k-see-to-5', NOV9).stages.find((x) => x.stage === 'fast')).toMatchObject({
      status: 'awaitingChecks',
      checksPassed: 2,
    });
    expect(complete(s)).toBe(false);
  });

  it('one unmastered stage of a grade 1 skill makes a grade 1 child not complete', () => {
    const s = playGrade(createChildState('sparkle'), (skill, stage) =>
      skill === 'g1-add-across-next-ten' && stage === 'missing' ? [] : ok(DEFAULTS.checkLength),
    );
    const sum = adultSummary(s, NOV9);
    expect(sum.skills.filter((x) => x.rating !== 'solid').map((x) => x.skill)).toEqual(['g1-add-across-next-ten']);
    expect(sum.gradeComplete).toBe(false);
  });

  it('one slip (a failed delayed check) makes the grade not complete', () => {
    const s = playGrade(createChildState('rex'), (skill, stage) =>
      skill === 'k-teens' && stage === 'blank' ? miss(DEFAULTS.checkLength) : ok(DEFAULTS.checkLength),
    );
    expect(rating(s, 'k-teens', NOV9).stages.find((x) => x.stage === 'blank')).toMatchObject({
      status: 'practice',
      slips: 1,
    });
    expect(complete(s)).toBe(false);
  });

  it('a slip on a placed skill\'s check track makes a grade 1 child not complete', () => {
    const s = playGrade(createChildState('sparkle'), (skill, stage) =>
      skill === 'k-join-to-5' && stage === 'missing' ? miss(DEFAULTS.checkLength) : ok(DEFAULTS.checkLength),
    );
    expect(rating(s, 'k-join-to-5', NOV9).placementTrack).toBe('slipped');
    expect(complete(s)).toBe(false);
  });

  it('a slipped stage that is mastered again counts: the slip is history, not a block', () => {
    let s = playGrade(createChildState('rex'), (skill, stage) =>
      skill === 'k-teens' && stage === 'blank' ? miss(DEFAULTS.checkLength) : ok(DEFAULTS.checkLength),
    );
    s = passGate(s, 'k-teens', 'blank', NOV9);
    for (const day of [10, 12, 16]) s = play(s, 'k-teens', 'blank', ok(DEFAULTS.checkLength), at(2026, 11, day), 'check').state;
    const now = at(2026, 11, 16);
    expect(rating(s, 'k-teens', now).stages.find((x) => x.stage === 'blank')).toMatchObject({ status: 'mastered', slips: 1 });
    expect(complete(s, now)).toBe(true);
  });

  it('each child is judged on their own grade only', () => {
    const rex = playGrade(createChildState('rex'));
    expect(complete(rex)).toBe(true);
    // Promoted to grade 1: the grade 1 skills are untouched, so grade 1 is not complete.
    const promoted = setGrade(rex, '1');
    expect(complete(promoted)).toBe(false);
    // Back at kindergarten: the hidden grade 1 records, untouched, do not block.
    expect(complete(setGrade(promoted, 'K'))).toBe(true);
  });

  it('a kindergarten child with grade 1 records mastered but kindergarten unfinished is not complete', () => {
    // Every skill of both grades mastered except one kindergarten stage, then judged at kindergarten.
    const s = playGrade(createChildState('sparkle'), (skill, stage) =>
      skill === 'k-split-to-5' && stage === 'fast' ? [] : ok(DEFAULTS.checkLength),
    );
    const k = setGrade(s, 'K');
    expect(adultSummary(k, NOV9).skills.every((x) => getSkill(x.skill).grade === 'K')).toBe(true);
    expect(complete(k)).toBe(false);
  });
});
