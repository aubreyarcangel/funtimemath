import { describe, expect, it } from 'vitest';
import {
  DEFAULTS,
  SKILLS,
  factsForSkill,
  createChildState,
  deserialize,
  recordAnswer,
  setGrade,
  skillsForGrade,
  type ChildState,
  type GameId,
  type SkillId,
} from '../engine';
import { BUILT_GAMES } from '../games/registry';
import {
  GRADE_CONFIRM_HOLD_MS,
  PARENT_SKILLS,
  PARENT_STAGE_NAMES,
  formatCheckDate,
  gradeChange,
} from './grown-up';
import { passCounters, rexMidway as rexMidwayAt, sparkleReadyForMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime(); // Wednesday 11 November 2026
const NAMES: Record<GameId, string> = { 'flash-frame': 'Flash frame', 'bond-builder': 'Bond builder', 'make-ten-mover': 'Make-ten mover', 'match-maker': 'Match maker', 'steady-scale': 'Steady scale', 'many-ways': 'Many ways', 'story-boxes': 'Story boxes', 'equal-cuts': 'Equal cuts', 'bridge-builder': 'Bridge builder' };
const gameName = (g: GameId) => NAMES[g];
const built = BUILT_GAMES;
const rexMidway = () => rexMidwayAt(NOW);
/** How many grade 1 skills there are, from the skill model (it grows as skills are added). */
const G1_COUNT = SKILLS.filter((d) => d.grade === '1').length;

describe('the words for parents', () => {
  it('has a short name and an example for every skill, and the chosen stage and rating words', () => {
    for (const def of SKILLS) {
      expect(PARENT_SKILLS[def.id].name.length, def.id).toBeGreaterThan(0);
      expect(PARENT_SKILLS[def.id].example.length, def.id).toBeGreaterThan(0);
    }
    expect(PARENT_SKILLS['k-see-to-5']).toEqual({ name: 'See 1 to 5 at a glance', example: '3 dots: "3, and 2 more make 5"' });
    expect(PARENT_SKILLS['g1-add-across-next-ten']).toEqual({ name: 'Add past the next ten, to 100', example: '87 + 7 = 90 + 4' });
    expect(PARENT_SKILLS['k-see-21-to-50']).toEqual({ name: 'See 21 to 50 as tens and ones', example: '37 is 30 and 7' });
    expect(PARENT_SKILLS['k-see-51-to-100']).toEqual({ name: 'See 51 to 100 as tens and ones', example: '84 is 80 and 4' });
    expect(PARENT_SKILLS['g1-subtract-within-100']).toEqual({ name: 'Take away past a ten, to 100: down to the ten first', example: '25 − 5 − 1' });
    // Comparing: "more" and "fewer", never tied to + or − (rules R142), never "less" (R15).
    expect(PARENT_SKILLS['k-compare-to-10']).toEqual({ name: 'Comparing two amounts up to 10', example: '4 and 7: 7 is 3 more, 4 is 3 fewer' });
    for (const id of ['k-compare-to-5', 'k-compare-to-10', 'g1-compare-to-20'] as const) {
      expect(PARENT_SKILLS[id].name, id).toMatch(/^Comparing two amounts up to (5|10|20)$/);
      expect(PARENT_SKILLS[id].example, id).not.toMatch(/[+−-]|\bless\b|\badd\b|\bplus\b/);
    }
    expect(PARENT_SKILLS['g1-add-across-10-five-and-five']).toEqual({ name: 'Add past 10: the two fives make a ten', example: '9 + 6 = 5 + 5 + 4 + 1' });
    // Shifting a ten: its "Numbers only" step shows the numbers as a number bond, and the example says so.
    expect(PARENT_SKILLS['g1-shift-a-ten']).toEqual({ name: 'Shift a ten, within 50', example: '43 is 40 and 3, and 30 and 13 ("Numbers only" shows a number bond)' });
    expect(PARENT_STAGE_NAMES).toEqual({ counters: 'With counters', blank: 'Picture it', numerals: 'Numbers only', missing: 'Missing number', fast: 'By heart' });
    expect(GRADE_CONFIRM_HOLD_MS).toBe(2000);
  });

  it('writes a check date as weekday, day and month', () => {
    expect(formatCheckDate('2026-11-12')).toBe('Thu 12 Nov');
    expect(formatCheckDate('2027-01-01')).toBe('Fri 1 Jan');
  });
});

describe('the grade panel’s numbers line is true of the skills', () => {
  it('"to 50 in shifting a ten, and to 100 in the next-ten skills and in taking away within 100": exactly those grade 1 skills ask a number past 20', () => {
    const past20 = SKILLS.filter((d) => d.grade === '1' && factsForSkill(d.id).some((f) => Object.values(f).some((v) => typeof v === 'number' && v > 20))).map((d) => d.id);
    expect(past20.sort()).toEqual(['g1-add-across-next-ten', 'g1-next-ten', 'g1-shift-a-ten', 'g1-subtract-within-100']);
  });
});

// What each change does is the engine's (gradeChangeSummary, tested in src/engine/grade-change.test.ts); these are its words.
describe('the grade panel’s lines', () => {
  it('moving Rex up part-way through kindergarten', () => {
    const before = rexMidway();
    const c = gradeChange(before, 'Rex', built, gameName, '1');
    expect(c.to).toBe('1');
    expect(c.title).toBe('Move Rex up to grade 1?');
    expect(c.lead).toBe('You can move Rex back at any time.');
    expect(c.confirm).toBe('Yes, move up');
    expect(c.stays).toEqual(['Everything Rex has done so far.', 'Kindergarten skills Rex has started carry on as they are.', 'Eggs and creatures Rex has earned.']);
    expect(c.changes).toEqual([
      `${G1_COUNT} grade 1 skills are added. 3 can be played now (All pairs that make each number to 10, See numbers to 20 on two frames, Equal parts of a circle); the others follow one by one, as the skills they build on are going well.`,
      // Part-way Rex has not tried Split 6 to 10, nor the two quantities-to-100 skills after the teens (issue #13),
      // nor the two comparing skills (issue #14), nor the scale's two and the forms' three (issue #122), nor the two kinds of story.
      `15 kindergarten skills Rex has not started count as known, and are not asked (Split numbers 6 to 10, See 21 to 50 as tens and ones, See 51 to 100 as tens and ones, Comparing two amounts up to 5, Comparing two amounts up to 10, True or false equations up to 5, True or false equations up to 10, Story problems up to 5, Story problems from 6 to 10, Equal parts of a bar, Equal parts of a square, Two ways to make each number from 5 to 10, Match two parts to their bond up to 5, Match two parts to a bond or equation from 6 to 10, Match a teen number to its bond of 10 and more).`,
      'Make-ten mover joins the games once its first skill can be played.',
      'Match maker is put away until its first grade 1 skill can be played.',
      'Steady scale joins the games once its first skill can be played.',
      'Story boxes is put away until its first grade 1 skill can be played.',
      'Bridge builder joins the games once its first skill can be played.',
      'Many ways is put away: it has no grade 1 skills.',
      'Numbers go up to 20, to 50 in shifting a ten, and to 100 in the next-ten skills and in taking away within 100.',
    ]);
    expect(c.after).toBe('Moving back to kindergarten brings the skills that count as known back to practise.');
    const back = gradeChange(setGrade(before, '1'), 'Rex', built, gameName, 'K');
    expect(back.changes[0]).toBe('15 kindergarten skills no longer count as known, so Rex can practise them, one by one as they open.');
    expect(back.stays[1]).toBe('Kindergarten skills Rex has started carry on as they are.');
  });

  it('moving a brand-new Rex up: every kindergarten skill counts as known', () => {
    const c = gradeChange(createChildState('rex'), 'Rex', built, gameName, '1');
    expect(c.stays).toEqual(['Everything Rex has done so far.', 'Eggs and creatures Rex has earned.']);
    expect(c.changes).toEqual([
      `${G1_COUNT} grade 1 skills are added. 3 can be played now (All pairs that make each number to 10, See numbers to 20 on two frames, Equal parts of a circle); the others follow one by one, as the skills they build on are going well.`,
      `Rex has not started any kindergarten skill, so all ${skillsForGrade('K').length} count as known. They are not asked.`,
      'Bond builder joins the games now.',
      'Equal cuts joins the games now.',
      'Make-ten mover joins the games once its first skill can be played.',
      'Match maker joins the games once its first skill can be played.',
      'Steady scale joins the games once its first skill can be played.',
      'Story boxes joins the games once its first skill can be played.',
      'Bridge builder joins the games once its first skill can be played.',
      'Numbers go up to 20, to 50 in shifting a ten, and to 100 in the next-ten skills and in taking away within 100.',
    ]);
  });

  it('moving Sparkle back part-way through grade 1', () => {
    const before = passCounters(deserialize(sparkleReadyForMakeTen(NOW)), 'g1-add-across-10', NOW);
    const c = gradeChange(before, 'Sparkle', built, gameName, 'K');
    expect(c.to).toBe('K');
    expect(c.title).toBe('Move Sparkle back to kindergarten?');
    expect(c.lead).toBe('You can move Sparkle up again at any time.');
    expect(c.confirm).toBe('Yes, move back');
    expect(c.stays).toEqual(['Everything Sparkle has done, in both grades. Nothing is deleted.', 'Kindergarten skills carry on as they are.', 'Eggs and creatures Sparkle has earned.']);
    expect(c.changes).toEqual(['Grade 1 skills are put away: not asked, and not shown on the progress screen.', 'Make-ten mover leaves the games.', 'Grade 1 checks wait until Sparkle moves up again.']);
    expect(c.after).toBe('Moving up again brings grade 1 back where Sparkle left it.');
  });

  it('moving a brand-new Sparkle back: the kindergarten quick questions still waiting are still asked', () => {
    const before = createChildState('sparkle');
    const c = gradeChange(before, 'Sparkle', built, gameName, 'K');
    expect(c.stays).toEqual([
      'Everything Sparkle has done, in both grades. Nothing is deleted.',
      `Kindergarten skills carry on as they are, including the quick questions still waiting on all ${skillsForGrade('K').length} of them.`,
      'Eggs and creatures Sparkle has earned.',
    ]);
    expect(c.changes).toEqual(['Grade 1 skills are put away: not asked, and not shown on the progress screen.']);
  });

  it('grade 1 coming back, quick questions part-answered, one skill still waiting, and the waiting one named on the way back', () => {
    const K = skillsForGrade('K').map((d) => d.id);
    const quick = (s: ChildState, skills: readonly SkillId[], correct: boolean) =>
      skills.reduce((st, skill) => recordAnswer(st, { skill, stage: 'counters', itemKey: 'x', firstTryCorrect: correct, kind: 'placement', muted: false, responseMs: 1 }, NOW).state, s);
    const q = DEFAULTS.placementLength;
    // A new grade 1 Sparkle answers one quick question, and is moved back.
    const partly = setGrade(quick(createChildState('sparkle'), [K[0]!], true), 'K');
    expect(gradeChange(partly, 'Sparkle', built, gameName, '1').changes.slice(0, 2)).toEqual([
      `${G1_COUNT} grade 1 skills come back where Sparkle left them. They follow one by one, as the skills they build on are going well.`,
      `Sparkle has not tried any kindergarten skill yet: each starts with up to ${q} quick questions, to see what Sparkle knows already.`,
    ]);
    // Every skill's quick questions answered but the first's.
    const decided = Array.from({ length: q }).reduce<ChildState>((st) => quick(st, K.slice(1), false), createChildState('sparkle'));
    const up = gradeChange(setGrade(decided, 'K'), 'Sparkle', built, gameName, '1');
    expect(up.stays[1]).toBe('Kindergarten skills Sparkle has started carry on as they are.');
    expect(up.changes[1]).toBe(`1 kindergarten skill Sparkle has not tried yet starts with ${q} quick questions, to see if Sparkle knows it already (See 1 to 5 at a glance).`);
    expect(gradeChange(decided, 'Sparkle', built, gameName, 'K').stays[1]).toBe('Kindergarten skills carry on as they are, including the quick questions still waiting on 1 of them (See 1 to 5 at a glance).');
  });
});
