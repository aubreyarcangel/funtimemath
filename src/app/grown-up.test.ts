import { describe, expect, it } from 'vitest';
import {
  DEFAULTS,
  SKILLS,
  factsForSkill,
  adultSummary,
  createChildState,
  dayNumber,
  deserialize,
  planSession,
  seededRng,
  serialize,
  setGrade,
  skillsForGrade,
  unlockedGames,
  type ChildState,
  type GameId,
  type SkillId,
} from '../engine';
import { BUILT_GAMES } from '../games/registry';
import {
  GRADE_CONFIRM_HOLD_MS,
  PARENT_SKILLS,
  PARENT_STAGE_NAMES,
  RATING_WORDS,
  formatCheckDate,
  gradeChange,
  progressView,
} from './grown-up';
import { passCounters, rexMidway as rexMidwayAt, sparkleReadyForMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime(); // Wednesday 11 November 2026
const DAY = 24 * 60 * 60 * 1000;
const NAMES: Record<GameId, string> = { 'flash-frame': 'Flash frame', 'bond-builder': 'Bond builder', 'make-ten-mover': 'Make-ten mover', 'match-maker': 'Match maker' };
const gameName = (g: GameId) => NAMES[g];
const built = BUILT_GAMES;
const rexMidway = () => rexMidwayAt(NOW);
/** How many grade 1 skills there are, from the skill model (it grows as skills are added). */
const G1_COUNT = SKILLS.filter((d) => d.grade === '1').length;

/** Every stage of every skill of the profile's grade mastered (and placements passed). */
function allMastered(state: ChildState, now = NOW): ChildState {
  const raw = JSON.parse(serialize(state));
  const today = dayNumber(now);
  for (const def of skillsForGrade(state.grade)) {
    const skill = raw.skills[def.id];
    if (state.grade === '1' && def.grade === 'K') skill.placement = { status: 'passed', results: [true, true, true, true], day: today - 20, track: 'mastered' };
    for (const stage of Object.keys(skill.stages)) {
      skill.stages[stage] = { ...skill.stages[stage], status: 'mastered', gatePassedEver: true, gatePassedDay: today - 15, checksPassed: 3, masteredDay: today - 5 };
    }
  }
  return deserialize(JSON.stringify(raw));
}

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
    expect(RATING_WORDS).toEqual({ solid: 'Solid', shaky: 'Shaky', untouched: 'Untouched' });
    expect(GRADE_CONFIRM_HOLD_MS).toBe(2000);
  });

  it('writes a check date as weekday, day and month', () => {
    expect(formatCheckDate('2026-11-12')).toBe('Thu 12 Nov');
    expect(formatCheckDate('2027-01-01')).toBe('Fri 1 Jan');
  });
});

describe('the progress screen’s rows: only what adultSummary returns', () => {
  it('a new grade 1 child: a kindergarten group and a grade 1 group, kindergarten skills waiting for their quick questions, grade 1 skills not open', () => {
    const v = progressView(adultSummary(createChildState('sparkle'), NOW), '1', 'Sparkle');
    expect(v.title).toBe('Sparkle’s progress');
    expect(v.banner).toBeNull();
    expect(v.groups.map((g) => g.heading)).toEqual(['Kindergarten skills', 'Grade 1 skills']);
    expect(v.groups.map((g) => g.rows.map((r) => r.skill))).toEqual([
      skillsForGrade('K').map((d) => d.id),
      SKILLS.filter((d) => d.grade === '1').map((d) => d.id),
    ]);
    for (const r of v.groups[0]!.rows) {
      expect(r.rating).toBe('untouched');
      expect(r.workingOn).toEqual({ stage: null, how: 'Quick questions waiting' });
      expect(r.nextCheck).toEqual({ text: null, due: false });
    }
    for (const r of v.groups[1]!.rows) expect(r.workingOn).toEqual({ stage: null, how: 'Comes later' });
    expect(v.note).toBe(`Nothing played yet. Grade 1 starts with ${DEFAULTS.placementLength} quick questions on each kindergarten skill, to see what is known already.`);
  });

  it('a new kindergarten child: one list of every kindergarten skill, the first skill open at its first stage', () => {
    const v = progressView(adultSummary(createChildState('rex'), NOW), 'K', 'Rex');
    expect(v.groups).toHaveLength(1);
    expect(v.groups[0]!.heading).toBeNull();
    expect(v.groups[0]!.rows.map((r) => r.skill)).toEqual(skillsForGrade('K').map((d) => d.id));
    expect(v.groups[0]!.rows[0]!.workingOn).toEqual({ stage: 'With counters', how: 'practising' });
    expect(v.groups[0]!.rows[1]!.workingOn).toEqual({ stage: null, how: 'Comes later' });
    expect(v.note).toBe('Nothing played yet.');
  });

  it('working on: the furthest open stage not yet mastered; next check: the earliest date, or due now', () => {
    const s = passCounters(createChildState('rex'), 'k-see-to-5', NOW);
    const row = (now: number) => progressView(adultSummary(s, now), 'K', 'Rex').groups[0]!.rows[0]!;
    // Counters passed its gate today: its first check is tomorrow, and the next stage is open for practice.
    const sum = adultSummary(s, NOW).skills[0]!;
    expect(sum.stages.find((t) => t.stage === 'counters')!.nextCheckDate).toBe('2026-11-12');
    expect(row(NOW).rating).toBe('shaky');
    expect(row(NOW).workingOn).toEqual({ stage: 'Picture it', how: 'practising' });
    expect(row(NOW).nextCheck).toEqual({ text: 'Thu 12 Nov', due: false });
    expect(row(NOW + DAY).nextCheck).toEqual({ text: 'Due now', due: true });
    expect(progressView(adultSummary(s, NOW), 'K', 'Rex').note).toBeNull();
  });

  it('a stage waiting for its checks is "checking"; a solid skill has all steps done', () => {
    const raw = JSON.parse(serialize(createChildState('rex')));
    const today = dayNumber(NOW);
    const st = raw.skills['k-see-to-5'].stages;
    for (const k of ['counters', 'blank', 'numerals']) st[k] = { ...st[k], status: 'mastered', gatePassedEver: true, checksPassed: 3, masteredDay: today - 1 };
    st.missing = { ...st.missing, status: 'awaitingChecks', gatePassedEver: true, gatePassedDay: today - 2, checksPassed: 1, lastCheckDay: today - 1 };
    const r = progressView(adultSummary(deserialize(JSON.stringify(raw)), NOW), 'K', 'Rex').groups[0]!.rows[0]!;
    expect(r.workingOn).toEqual({ stage: 'Missing number', how: 'checking' });
    const done = progressView(adultSummary(allMastered(createChildState('rex')), NOW), 'K', 'Rex');
    for (const x of done.groups[0]!.rows) {
      expect(x.rating).toBe('solid');
      expect(x.workingOn).toEqual({ stage: null, how: 'All steps done' });
    }
  });

  it('says plainly when the grade is complete', () => {
    const rex = progressView(adultSummary(allMastered(createChildState('rex')), NOW), 'K', 'Rex');
    expect(rex.banner).toEqual({ title: 'Kindergarten complete: every skill is solid.', sub: 'You can move Rex up to grade 1 from the grown-up menu.' });
    const sparkle = progressView(adultSummary(allMastered(createChildState('sparkle')), NOW), '1', 'Sparkle');
    expect(sparkle.banner).toEqual({ title: 'Grade 1 complete: every skill is solid.', sub: 'Grade 1 is the top grade in the app.' });
    expect(progressView(adultSummary(rexMidway(), NOW), 'K', 'Rex').banner).toBeNull();
  });
});

/** The skill ids named in a line's brackets, by their parent names. */
const named = (line: string): SkillId[] => {
  const inside = /\(([^)]*)\)\.?$/.exec(line)?.[1] ?? '';
  return SKILLS.filter((d) => inside.split(', ').includes(PARENT_SKILLS[d.id].name)).map((d) => d.id);
};

describe('the grade panel’s numbers line is true of the skills', () => {
  it('"to 50 in shifting a ten, and to 100 in the next-ten skills and in taking away within 100": exactly those grade 1 skills ask a number past 20', () => {
    const past20 = SKILLS.filter((d) => d.grade === '1' && factsForSkill(d.id).some((f) => Object.values(f).some((v) => typeof v === 'number' && v > 20))).map((d) => d.id);
    expect(past20.sort()).toEqual(['g1-add-across-next-ten', 'g1-next-ten', 'g1-shift-a-ten', 'g1-subtract-within-100']);
  });
});

describe('the grade panel’s lines are worked out from the real state, and are true of setGrade', () => {
  it('moving Rex up part-way through kindergarten', () => {
    const before = rexMidway();
    const c = gradeChange(before, 'Rex', built, gameName);
    expect(c.to).toBe('1');
    expect(c.title).toBe('Move Rex up to grade 1?');
    expect(c.lead).toBe('You can move Rex back at any time.');
    expect(c.confirm).toBe('Yes, move up');
    expect(c.stays).toEqual(['Everything Rex has done so far.', 'Kindergarten skills Rex has tried carry on as they are.', 'Eggs and creatures Rex has earned.']);
    expect(c.changes).toEqual([
      `${G1_COUNT} grade 1 skills are added. 1 can be played now (See numbers to 20 on two frames); the others follow one by one, as the skills they build on are going well.`,
      // Part-way Rex has not tried Split 6 to 10, nor the two quantities-to-100 skills after the teens (issue #13),
      // nor the two comparing skills (issue #14).
      `5 kindergarten skills Rex has not tried yet start with ${DEFAULTS.placementLength} quick questions, to see if Rex knows them already (Split numbers 6 to 10, See 21 to 50 as tens and ones, See 51 to 100 as tens and ones, Comparing two amounts up to 5, Comparing two amounts up to 10).`,
      'Make-ten mover joins the games once its first skill can be played.',
      'Numbers go up to 20, to 50 in shifting a ten, and to 100 in the next-ten skills and in taking away within 100.',
    ]);
    expect(c.after).toBeNull();

    // And each of those is what setGrade does.
    const after = setGrade(before, '1');
    const placed = SKILLS.filter((d) => before.skills[d.id]?.placement == null && after.skills[d.id]?.placement?.status === 'pending').map((d) => d.id);
    expect(placed).toEqual(named(c.changes[1]!));
    for (const def of skillsForGrade('K')) {
      if (placed.includes(def.id)) continue;
      expect(after.skills[def.id], def.id).toEqual(before.skills[def.id]); // carry on as they are
    }
    const g1 = SKILLS.filter((d) => d.grade === '1');
    const open = g1.filter((d) => Object.values(after.skills[d.id]!.stages).some((t) => t.status !== 'locked')).map((d) => d.id);
    expect(open).toEqual(['g1-see-to-20']);
    expect(after.itemDrops).toEqual(before.itemDrops);
    expect(after.sessionsFinished).toBe(before.sessionsFinished);
  });

  it('moving a brand-new Rex up: every kindergarten skill gets its quick questions', () => {
    const c = gradeChange(createChildState('rex'), 'Rex', built, gameName);
    expect(c.stays).toEqual(['Everything Rex has done so far.', 'Eggs and creatures Rex has earned.']);
    expect(c.changes).toEqual([
      `${G1_COUNT} grade 1 skills are added. They follow one by one, as the skills they build on are going well.`,
      `Rex has not tried any kindergarten skill yet: each starts with ${DEFAULTS.placementLength} quick questions, to see what Rex knows already.`,
      // A new Rex has only Flash frame; Bond builder's and Match maker's quick questions open them at once.
      'Bond builder joins the games now.',
      'Match maker joins the games now.',
      'Make-ten mover joins the games once its first skill can be played.',
      'Numbers go up to 20, to 50 in shifting a ten, and to 100 in the next-ten skills and in taking away within 100.',
    ]);
    const after = setGrade(createChildState('rex'), '1');
    expect(skillsForGrade('K').every((d) => after.skills[d.id]!.placement?.status === 'pending')).toBe(true);
    expect(unlockedGames(createChildState('rex'))).toEqual(['flash-frame']);
    expect(unlockedGames(after)).toEqual(['flash-frame', 'bond-builder', 'match-maker']);
  });

  it('moving Sparkle back part-way through grade 1', () => {
    const before = passCounters(deserialize(sparkleReadyForMakeTen(NOW)), 'g1-add-across-10', NOW);
    const c = gradeChange(before, 'Sparkle', built, gameName);
    expect(c.to).toBe('K');
    expect(c.title).toBe('Move Sparkle back to kindergarten?');
    expect(c.lead).toBe('You can move Sparkle up again at any time.');
    expect(c.confirm).toBe('Yes, move back');
    expect(c.stays).toEqual(['Everything Sparkle has done, in both grades. Nothing is deleted.', 'Kindergarten skills carry on as they are.', 'Eggs and creatures Sparkle has earned.']);
    expect(c.changes).toEqual(['Grade 1 skills are put away: not asked, and not shown on the progress screen.', 'Make-ten mover leaves the games.', 'Grade 1 checks wait until Sparkle moves up again.']);
    expect(c.after).toBe('Moving up again brings grade 1 back where Sparkle left it.');

    const after = setGrade(before, 'K');
    expect(after.skills).toEqual(before.skills); // nothing deleted, nothing changed
    expect(adultSummary(after, NOW).skills.map((s) => s.skill)).toEqual(skillsForGrade('K').map((d) => d.id));
    // Back up again: grade 1 exactly where it was left.
    expect(setGrade(after, '1')).toEqual(before);
  });

  it('moving a brand-new Sparkle back: the kindergarten quick questions still waiting are still asked', () => {
    const before = createChildState('sparkle');
    const c = gradeChange(before, 'Sparkle', built, gameName);
    expect(c.stays).toEqual([
      'Everything Sparkle has done, in both grades. Nothing is deleted.',
      `Kindergarten skills carry on as they are, including the quick questions still waiting on all ${skillsForGrade('K').length} of them.`,
      'Eggs and creatures Sparkle has earned.',
    ]);
    expect(c.changes).toEqual(['Grade 1 skills are put away: not asked, and not shown on the progress screen.']);
    const after = setGrade(before, 'K');
    const plan = planSession(after, 'bond-builder', NOW, seededRng(1));
    const kinds = plan.steps.flatMap((s) => (s.type === 'question' ? [s.meta.kind] : []));
    expect(kinds).toContain('placement');
  });

  it('move up, back and up again gives identical records', () => {
    const up = setGrade(rexMidway(), '1');
    expect(setGrade(setGrade(up, 'K'), '1')).toEqual(up);
  });
});
