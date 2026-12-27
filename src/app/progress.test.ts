import { describe, expect, it } from 'vitest';
import { DEFAULTS, SKILLS, adultSummary, createChildState, deserialize, recordAnswer, serialize, markKnown, setFasterPace, setGrade, skillsForGrade, type ChildState, type GameId, type SkillId } from '../engine';
import { SETTLED, placementPassed, stagesAt } from '../test-support';
import { PROGRESS_GUIDE, STANDINGS, STANDING_WORDS, progressView, standingOf, type SkillLine } from './progress';
import { passCounters, rexMidway } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime(); // Wednesday 11 November 2026
const DAY = 24 * 60 * 60 * 1000;
const gameName = (g: GameId) => g;
const view = (s: ChildState, now = NOW, nick = 'Rex') => progressView(adultSummary(deserialize(serialize(s)), now), s.grade, nick, gameName);
const line = (s: ChildState, skill: SkillId, now = NOW): SkillLine => view(s, now).groups.flatMap((g) => g.rows).find((r) => r.skill === skill)!;
const answers = (s: ChildState, skill: SkillId, kind: 'practice' | 'check' | 'placement', right: readonly boolean[], now = NOW, stage: 'counters' | 'missing' = 'counters') =>
  right.reduce((st, firstTryCorrect) => recordAnswer(st, { skill, stage, itemKey: 'x', firstTryCorrect, kind, muted: false, responseMs: 1 }, now).state, s);
const allMastered = (state: ChildState) =>
  skillsForGrade(state.grade).reduce((s, def) => stagesAt(state.grade === '1' && def.grade === 'K' ? placementPassed(s, def.id, NOW) : s, def.id, SETTLED, NOW), state);

describe('a skill’s standing', () => {
  const FIRST = 'k-see-to-5';
  it('not started: locked, or open and never answered', () => {
    const s = createChildState('rex');
    expect(line(s, FIRST).standing).toBe('not-started');
    expect(line(s, FIRST).left).toBe('Ready to start the next time Rex plays flash-frame.');
    expect(line(s, 'k-see-6-to-10')).toMatchObject({ standing: 'not-started', left: 'Opens when this is going well: See 1 to 5 at a glance.' });
  });

  it('learning: one answer is enough, and it stays so with other steps waiting for checks', () => {
    expect(line(answers(createChildState('rex'), FIRST, 'practice', [true]), FIRST)).toMatchObject({ standing: 'learning', steps: '0 of 5 steps done', left: 'Rex is practising “With counters”.' });
    const s = passCounters(createChildState('rex'), FIRST, NOW);
    expect(line(s, FIRST)).toMatchObject({ standing: 'learning', left: 'The next step, “Picture it”, is ready to start.' });
  });

  it('checking it sticks: every step through practice, checks still to pass; never while a step is in practice', () => {
    const checking = stagesAt(createChildState('rex'), 'k-compare-to-5', { kind: 'checking', gateDaysAgo: 2, checksPassed: 1, lastCheckDaysAgo: 1 }, NOW);
    expect(line(checking, 'k-compare-to-5')).toMatchObject({ standing: 'checking', steps: '2 checks to go', left: 'Practice is finished. 2 later checks are left before this counts as known.' });
  });

  it('knows it: only when every step is mastered', () => {
    const s = stagesAt(createChildState('rex'), FIRST, SETTLED, NOW);
    expect(line(s, FIRST).standing).toBe('knows');
    expect(line(stagesAt(createChildState('rex'), FIRST, SETTLED, NOW, ['counters', 'blank', 'numerals', 'missing']), FIRST).standing).not.toBe('knows');
  });

  it('a missed check: learning again, and worth a look, until its practice is finished again', () => {
    let s = passCounters(createChildState('rex'), FIRST, NOW - 3 * DAY);
    s = answers(s, FIRST, 'check', Array.from({ length: DEFAULTS.checkLength }, () => false), NOW - DAY);
    const v = view(s);
    expect(line(s, FIRST).standing).toBe('learning');
    expect(v.look).toEqual({ skill: FIRST, name: 'See 1 to 5 at a glance', text: 'Rex missed a later check on Tue 10 Nov, so this is back in practice. That is normal, and nothing Rex earned is lost.' });
    expect(line(s, FIRST).stages[0]).toMatchObject({ mark: 'practice', state: 'Missed a later check on Tue 10 Nov. Practising again: Needs 9 of the last 10 right first time.' });
    const again = answers(s, FIRST, 'practice', Array.from({ length: DEFAULTS.windowSize }, () => true));
    expect(view(again).look).toBeNull();
  });

  it('quick questions: waiting ones say so; passed ones wait for one set of checks; failed ones on a locked skill leave it not started', () => {
    const s = createChildState('sparkle');
    expect(line(s, FIRST)).toMatchObject({ standing: 'not-started', left: 'Starts with 4 quick questions in flash-frame, to see if Rex knows it already.' });
    const passed = answers(s, 'k-more-to-10', 'placement', [true, true, true, true]);
    const p = line(passed, 'k-more-to-10');
    expect(p).toMatchObject({ standing: 'checking', steps: '3 checks to go' });
    expect(p.stages.map((t) => t.state)).toEqual([
      ...Array.from({ length: 3 }, () => 'Rex showed this in the opening quick questions. It is checked with the other steps.'),
      'Rex showed this in the opening quick questions. 0 of 3 later checks passed. Next check from Thu 12 Nov.',
    ]);
    const some = answers(s, 'k-more-to-10', 'placement', [true, true, true]);
    expect(line(some, 'k-more-to-10').left).toMatch(/^1 quick question left in /);
    const failed = answers(s, 'k-see-6-to-10', 'placement', [false, false, false, false]);
    expect(line(failed, 'k-see-6-to-10')).toMatchObject({ standing: 'not-started', left: 'Opens when this is going well: See 1 to 5 at a glance.' });
  });

  it('a skill passed by quick questions, then missed: a step the app will not ask yet never says it is ready', () => {
    let s = answers(createChildState('sparkle'), FIRST, 'placement', [true, true, true, true], NOW - 3 * DAY);
    const fast = () => line(s, FIRST).stages.find((t) => t.stage === 'fast')!;
    expect(line(s, FIRST).left).toBe('The next step, “By heart”, is ready to start.');
    s = answers(s, FIRST, 'check', Array.from({ length: DEFAULTS.checkLength }, () => false), NOW - DAY, 'missing');
    expect(fast()).toMatchObject({ mark: 'locked', state: 'Waits until “With counters” is finished again.' });
    expect(line(s, FIRST).left).toBe('Rex is practising “With counters”.');
  });

  it('the latest of two misses is the one worth a look', () => {
    const missed = (skill: SkillId, daysAgo: number) => (s: ChildState) =>
      answers(s, skill, 'check', Array.from({ length: DEFAULTS.checkLength }, () => false), NOW - daysAgo * DAY);
    const open = stagesAt(createChildState('rex'), 'k-more-to-10', { kind: 'open' }, NOW - 9 * DAY, ['counters']);
    const start = passCounters(passCounters(open, FIRST, NOW - 9 * DAY), 'k-more-to-10', NOW - 9 * DAY);
    expect(view(missed('k-more-to-10', 2)(missed(FIRST, 5)(start))).look!.skill).toBe('k-more-to-10');
    expect(view(missed(FIRST, 2)(missed('k-more-to-10', 5)(start))).look!.skill).toBe(FIRST);
  });

  it('every skill of real part-way children has exactly one standing, true of its stages', () => {
    for (const s of [rexMidway(NOW), setGrade(rexMidway(NOW), '1'), createChildState('sparkle')]) {
      for (const sum of adultSummary(s, NOW).skills) {
        const st = standingOf(sum);
        const states = sum.stages.map((t) => t.status);
        expect(st === 'knows', sum.skill).toBe(states.every((x) => x === 'mastered'));
        expect(st === 'checking', sum.skill).toBe(states.every((x) => x === 'mastered' || x === 'awaitingChecks') && states.includes('awaitingChecks'));
        if (st === 'not-started') expect(states.every((x) => x === 'locked' || x === 'practice'), sum.skill).toBe(true);
      }
    }
  });
});

describe('skills marked known by a starting grade', () => {
  const start = createChildState('p1', '1');
  it('are their own standing, never "Knows it", with nothing asked and the way to bring them back', () => {
    const v = view(start, NOW, 'Comet');
    expect(v.tallies.find((t) => t.standing === 'marked')!.count).toBe(skillsForGrade('K').length);
    expect(v.tallies.some((t) => t.standing === 'knows')).toBe(false);
    expect(v.headline).toBe('Comet is ready to start');
    expect(v.note).toBe(`Nothing played yet. ${skillsForGrade('K').length} earlier skills count as known, so Comet starts on grade 1 work.`);
    expect(v.next!.text).toMatch(/^Ready to start/);
    const row = v.groups[1]!.rows[0]!;
    expect(row).toMatchObject({ standing: 'marked', steps: '', left: 'This counts as known on your word, so Comet is not asked it.', action: 'back' });
    expect(new Set(row.stages.map((t) => t.state))).toEqual(new Set(['Not asked.']));
  });

  it('are never named as something a later skill waits for', () => {
    const v = view(start, NOW, 'Comet');
    const kNames = v.groups[1]!.rows.map((r) => r.name);
    const waiting = v.groups[0]!.rows.filter((r) => r.left.startsWith('Opens when'));
    expect(waiting.length).toBeGreaterThan(5);
    for (const r of waiting) {
      expect(r.left, r.name).not.toMatch(/: \.$/);
      for (const k of kNames) expect(r.left.split(': ').slice(1).join(': ').replace(/\.$/, '').split('; '), r.name).not.toContain(k);
    }
  });

  it('do not hold back the grade’s banner, which says how many there are', () => {
    const g1 = SKILLS.filter((d) => d.grade === '1');
    const done = g1.reduce((s, d) => stagesAt(s, d.id, SETTLED, NOW), start);
    expect(view(done, NOW, 'Comet').banner!.title).toBe(`Grade 1 complete: Comet knows ${g1.length} skills, and ${skillsForGrade('K').length} more count as known on your word.`);
  });
});

describe('one skill marked known, and the faster pace', () => {
  const missed = (s: ChildState, skill: SkillId) => answers(passCounters(s, skill, NOW - 5 * DAY), skill, 'check', Array.from({ length: DEFAULTS.checkLength }, () => false), NOW - DAY);

  it('a skill marked after a missed check is not said to be back in practice', () => {
    const s = missed(createChildState('rex'), 'k-see-to-5');
    expect(view(s).look!.skill).toBe('k-see-to-5');
    expect(view(markKnown(s, 'k-see-to-5')).look).toBeNull();
  });

  it('a miss that suggests bringing a mark back is told once', () => {
    const v = view(missed(markKnown(createChildState('rex'), 'k-see-to-5'), 'k-join-to-5'));
    expect(v.bringBack!.skill).toBe('k-see-to-5');
    expect(v.look).toBeNull();
  });

  it('the first note counts a marked skill once, and calls it earlier only when it is', () => {
    const k = skillsForGrade('K').length;
    expect(view(markKnown(createChildState('sparkle'), 'k-see-to-5')).note).toBe(`Nothing played yet. Grade 1 starts with 4 quick questions on ${k - 1} kindergarten skills, to see what is known already. 1 earlier skill counts as known.`);
    expect(view(markKnown(createChildState('rex'), 'k-see-to-5')).note).toBe('Nothing played yet. 1 skill counts as known.');
  });

  it('a skill at its opening questions says so, on its page and its first step', () => {
    const l = line(setFasterPace(createChildState('rex'), true), 'k-see-to-5');
    expect(l).toMatchObject({ standing: 'not-started', action: 'mark' });
    expect(l.left).toMatch(/^Starts with 4 quick questions in /);
    expect(l.stages[0]).toMatchObject({ mark: 'locked', state: 'Opens after the quick questions.' });
  });
});

describe('a step’s line', () => {
  it('says how many of the last answers were right, when the next check is, and that a due check waits for its game', () => {
    const s = answers(createChildState('rex'), 'k-see-to-5', 'practice', [true, false, true]);
    expect(line(s, 'k-see-to-5').stages[0]!.state).toBe('2 of the last 3 right first time. Needs 9 of the last 10 right first time.');
    const passed = passCounters(createChildState('rex'), 'k-see-to-5', NOW);
    expect(line(passed, 'k-see-to-5').stages[0]!.state).toBe('Practice done. 0 of 3 later checks passed. Next check from Thu 12 Nov.');
    expect(line(passed, 'k-see-to-5', NOW + DAY).stages[0]!.state).toBe('Practice done. 0 of 3 later checks passed. The next check is ready when Rex plays flash-frame.');
    expect(line(passed, 'k-see-to-5').stages[2]).toMatchObject({ mark: 'locked', state: 'Not open yet.' });
  });
});

describe('the summary', () => {
  it('counts every skill once, and names the next skill: ready to start, then waiting, then locked', () => {
    const s = rexMidway(NOW);
    const v = view(s);
    expect(v.tallies.reduce((n, t) => n + t.count, 0)).toBe(skillsForGrade('K').length);
    expect(v.tallies.map((t) => t.standing)).toEqual(STANDINGS.filter((x) => v.tallies.some((t) => t.standing === x)));
    expect(v.headline).toBe(`Rex knows ${v.tallies.find((t) => t.standing === 'knows')?.count ?? 0} of ${skillsForGrade('K').length} skills`);
    expect(line(s, v.next!.skill).left).toMatch(/^Ready to start/);
    expect(view(createChildState('sparkle'), NOW, 'Sparkle').next!.text).toMatch(/^Starts with 4 quick questions/);
  });

  it('a complete grade has its banner, nothing next and nothing to look at', () => {
    const rex = view(allMastered(createChildState('rex')));
    expect(rex.banner).toEqual({ title: 'Kindergarten complete: Rex knows every skill.', sub: 'You can move Rex up to grade 1 from the grown-up menu.' });
    expect([rex.next, rex.look, rex.note]).toEqual([null, null, null]);
    expect(view(allMastered(createChildState('sparkle')), NOW, 'Sparkle').banner!.sub).toBe('You can move Sparkle up to grade 2 from the grown-up menu.');
    expect(view(rexMidway(NOW)).banner).toBeNull();
  });

  it('grade 1 lists its own skills first, then kindergarten; kindergarten lists only its own', () => {
    expect(view(createChildState('sparkle')).groups.map((g) => [g.heading, g.rows.length])).toEqual([
      ['Grade 1 skills', SKILLS.filter((d) => d.grade === '1').length],
      ['Kindergarten skills', skillsForGrade('K').length],
    ]);
    expect(view(createChildState('rex')).groups.map((g) => g.heading)).toEqual(['Kindergarten skills']);
  });
});

it('the guide gives the skill model’s own numbers', () => {
  expect(PROGRESS_GUIDE.map((g) => g.text).join(' ')).toContain('9 of the last 10 questions right on the first try');
  expect(PROGRESS_GUIDE[1]!.text).toContain('about 1, 3 and 7 days later');
  expect(Object.keys(STANDING_WORDS).sort()).toEqual([...STANDINGS].sort());
});
