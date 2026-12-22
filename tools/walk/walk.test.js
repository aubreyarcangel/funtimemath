// The identical-pages walk's pure parts (tools/walk/lib.js): which walks there are, how each is answered,
// and how two records are compared and reported. No page is drawn here.
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill } from '../../src/engine';
import { startSession, step } from '../../src/session';
import { questionStep } from '../../src/test-support';
import { diffRecords, excerpt, exitCode, nextEvent, parseArgs, planWalks, report, stateName, stepRuleFor, thrownReport, thrownWalks, walkId } from './lib.js';

const catalogue = [
  { skill: 'a-one', game: 'g1', stages: ['counters', 'numerals'], facts: [{ kind: 'see', count: 1 }, { kind: 'see', count: 2 }] },
  { skill: 'a-two', game: 'g1', stages: ['counters'], facts: [{ kind: 'see', count: 3 }] },
  { skill: 'b-one', game: 'g2', stages: ['counters', 'blank', 'missing'], facts: [{ kind: 'bond', total: 5, part: 2 }] },
];

describe('the walks planned', () => {
  it('every skill, stage and fact, in practice and in a check, by each of the three paths', () => {
    const walks = planWalks(catalogue, {});
    // (2 stages × 2 facts + 1 × 1 + 3 × 1) × 2 kinds × 3 paths
    expect(walks).toHaveLength((4 + 1 + 3) * 2 * 3);
    const first = walks.slice(0, 6).map((w) => `${w.kind} ${w.path}`);
    expect(first).toEqual(['practice right', 'practice wrong-right', 'practice wrong-twice', 'check right', 'check wrong-right', 'check wrong-twice']);
    expect(walks[0]).toMatchObject({ game: 'g1', skill: 'a-one', stage: 'counters', fact: { kind: 'see', count: 1 } });
    expect(new Set(walks.map((w) => JSON.stringify(w))).size).toBe(walks.length);
  });

  it('narrowed by game and by skill; both narrow together', () => {
    expect(new Set(planWalks(catalogue, { games: ['g2'] }).map((w) => w.skill))).toEqual(new Set(['b-one']));
    expect(new Set(planWalks(catalogue, { skills: ['a-two', 'b-one'] }).map((w) => w.skill))).toEqual(new Set(['a-two', 'b-one']));
    expect(planWalks(catalogue, { games: ['g1'], skills: ['b-one'] })).toEqual([]);
  });

  it('an unknown game or skill is an error that names it', () => {
    expect(() => planWalks(catalogue, { games: ['nope'] })).toThrow(/unknown game nope/);
    expect(() => planWalks(catalogue, { skills: ['nope'] })).toThrow(/unknown skill nope/);
  });

  it('every skill of the app is planned: seven games', () => {
    const real = SKILLS.map((s) => ({ skill: s.id, game: s.game, stages: s.stages, facts: factsForSkill(s.id) }));
    const walks = planWalks(real, {});
    expect(new Set(walks.map((w) => w.game)).size).toBe(7);
    expect(new Set(walks.map((w) => w.skill)).size).toBe(SKILLS.length);
    const questions = SKILLS.reduce((n, s) => n + s.stages.length * factsForSkill(s.id).length, 0);
    expect(walks).toHaveLength(questions * 6);
  });
});

describe('the plan-step rule a tree is walked by', () => {
  const own = () => 'own';
  const branch = () => 'branch';
  it('its own test kit’s, so a change to the planner’s rule shows as a difference', () => {
    expect(stepRuleFor(own, branch)).toBe(own);
    expect(stepRuleFor(own, null)).toBe(own);
  });
  it('this checkout’s, for a tree from before the kit; an error when neither has one', () => {
    expect(stepRuleFor(null, branch)).toBe(branch);
    expect(() => stepRuleFor(null, null)).toThrow(/no test kit/);
  });
});

describe('the answer paths through the real runner', () => {
  const T0 = 1000;
  /** The names of the states a walk passes, and the taps it gives. */
  function drive(question, kind, path) {
    let s = startSession({ game: 'match-maker', steps: [questionStep(question, kind)] }, T0);
    const names = [stateName(s.phase)];
    const taps = [];
    for (let e = nextEvent(s.phase, question.expected, path, T0); e; e = nextEvent(s.phase, question.expected, path, T0)) {
      if (e.type === 'tap') taps.push(e.value);
      s = step(s, e).state;
      names.push(stateName(s.phase));
    }
    return { names, taps };
  }
  // 8 and 5: which has more (part 1), then how many more (part 2).
  const q = buildQuestion({ skill: 'k-compare-to-10', stage: 'counters', fact: factsForSkill('k-compare-to-10').find((f) => f.top !== f.bottom), flashMs: 1500 });

  it('practice: right; wrong then right; wrong twice on every part', () => {
    expect(q.expected).toHaveLength(2);
    expect(drive(q, 'practice', 'right').names).toEqual(['part 1 asked', 'part 2 asked', 'celebrate']);
    expect(drive(q, 'practice', 'wrong-right').names).toEqual(['part 1 asked', 'part 1 helped', 'part 2 asked', 'part 2 helped', 'celebrate']);
    expect(drive(q, 'practice', 'wrong-twice').names).toEqual(['part 1 asked', 'part 1 helped', 'part 1 shown', 'part 2 asked', 'part 2 helped', 'part 2 shown']);
  });

  it('a check moves on after the first wrong try, by either wrong path', () => {
    expect(drive(q, 'check', 'right').names).toEqual(['part 1 asked', 'part 2 asked', 'celebrate']);
    expect(drive(q, 'check', 'wrong-right').names).toEqual(['part 1 asked', 'moveOn']);
    expect(drive(q, 'check', 'wrong-twice').names).toEqual(['part 1 asked', 'moveOn']);
  });

  it('a right tap is the part asked; a wrong one is not, and is never below 0', () => {
    const { taps } = drive(q, 'practice', 'wrong-right');
    expect(taps.filter((_, i) => i % 2 === 1)).toEqual(q.expected);
    taps.filter((_, i) => i % 2 === 0).forEach((t, i) => {
      expect(t).not.toBe(q.expected[i]);
      expect(t).toBeGreaterThanOrEqual(0);
    });
    expect(nextEvent({ kind: 'answer', part: 0, helped: false }, [0], 'wrong-twice', T0)).toEqual({ type: 'tap', value: 1, now: T0 });
  });

  it('presenting, the flash, and a step between parts are walked through', () => {
    expect(nextEvent({ kind: 'present', step: 0 }, [1], 'right', T0)).toEqual({ type: 'presented', now: T0 });
    expect(nextEvent({ kind: 'ready' }, [1], 'right', T0)).toEqual({ type: 'show' });
    expect(nextEvent({ kind: 'flash' }, [1], 'right', T0)).toEqual({ type: 'flashEnded', now: T0 });
    expect(nextEvent({ kind: 'showAnswer', part: 0 }, [1, 2], 'wrong-twice', T0)).toEqual({ type: 'next', now: T0 });
    expect(nextEvent({ kind: 'showAnswer', part: 1 }, [1, 2], 'wrong-twice', T0)).toBeNull();
    expect(stateName({ kind: 'present', step: 0 })).toBe('present 1');
    expect(stateName({ kind: 'present', step: 1, part: 1 })).toBe('part 2 present 2');
  });
});

describe('comparing two records', () => {
  const st = (name, markup = 'm', speech = 's', said = 'Said.', maths = 1, answer = '') => ({ name, markup, speech, said, maths, answer });
  const rec = (path, states, error) => ({ id: walkId({ game: 'g1', skill: 'a-one', stage: 'counters', kind: 'practice', path }, 'see:1/5'), game: 'g1', skill: 'a-one', stage: 'counters', fact: 'see:1/5', kind: 'practice', path, states, ...(error ? { error } : {}) });

  it('the same record has no difference', () => {
    const a = [rec('right', [st('part 1 asked'), st('celebrate')])];
    expect(diffRecords(a, structuredClone(a))).toEqual([]);
  });

  it('markup, speech, maths and the answer recorded are each reported at their state, with both sides', () => {
    const right = '{"firstTryCorrect":true}';
    const wrong = '{"firstTryCorrect":false}';
    const base = [rec('right', [st('part 1 asked'), st('celebrate', 'm', 's', 'Said.', 1, right)])];
    const branch = [rec('right', [st('part 1 asked', 'm2'), st('celebrate', 'm', 's2', 'Said too.', 2, wrong)])];
    const d = diffRecords(base, branch);
    expect(d.map((x) => [x.state, x.index, x.what])).toEqual([
      ['part 1 asked', 0, 'markup'],
      ['celebrate', 1, 'speech'],
      ['celebrate', 1, 'maths'],
      ['celebrate', 1, 'answer'],
    ]);
    expect(d[1]).toMatchObject({ base: 'Said.', branch: 'Said too.', game: 'g1', skill: 'a-one', fact: 'see:1/5', stage: 'counters', kind: 'practice', path: 'right' });
    expect(d[2]).toMatchObject({ base: 1, branch: 2 });
    expect(d[3]).toMatchObject({ base: right, branch: wrong });
  });

  it('a different state, a missing walk, a walk that throws on one side', () => {
    const base = [rec('right', [st('part 1 asked'), st('celebrate')]), rec('wrong-right', [st('part 1 asked')])];
    const branch = [rec('right', [st('part 1 asked'), st('moveOn')]), rec('wrong-twice', [st('part 1 asked')], 'boom')];
    const d = diffRecords(base, branch);
    expect(d.map((x) => `${x.path} ${x.what} ${x.base} ${x.branch}`)).toEqual([
      'right state celebrate moveOn',
      'wrong-right walk walked not walked',
      'wrong-twice walk not walked walked',
      'wrong-twice error - boom',
    ]);
  });

  it('walks that throw, on either side or both, are listed by side', () => {
    const base = [rec('right', [st('part 1 asked')], 'boom'), rec('wrong-right', [])];
    const branch = [rec('right', [st('part 1 asked')], 'boom'), rec('wrong-right', [], 'bang')];
    // Both sides throw the same on `right`: no difference, but both are listed.
    expect(diffRecords(base, branch).map((x) => `${x.path} ${x.what}`)).toEqual(['wrong-right error']);
    const thrown = thrownWalks([{ label: 'base', record: base }, { label: 'branch', record: branch }]);
    expect(thrown.map((t) => `${t.label} ${t.id.split(' ').at(-1)} ${t.after} ${t.error}`)).toEqual(['base right 1 boom', 'branch right 1 boom', 'branch wrong-right 0 bang']);
    const text = thrownReport(thrown, 2);
    expect(text).toContain('3 walks threw:');
    expect(text).toContain('  base: g1 a-one counters see:1/5 practice right · after 1 state · boom');
    expect(text).toContain('1 more not shown');
    expect(thrownReport([], 2)).toBe('No walk throws.');
  });

  it('a walk one side ends early: the states after are reported once', () => {
    const base = [rec('right', [st('part 1 asked'), st('celebrate')])];
    const branch = [rec('right', [st('part 1 asked')])];
    expect(diffRecords(base, branch).map((x) => `${x.what} ${x.index} ${x.base} ${x.branch}`)).toEqual(['state 1 celebrate -']);
  });
});

describe('the report', () => {
  it('an excerpt shows the first place two texts differ, on both sides, with some context', () => {
    const a = `${'x'.repeat(200)}<b>8</b>${'y'.repeat(200)}`;
    const b = `${'x'.repeat(200)}<b>9</b>${'y'.repeat(200)}`;
    const e = excerpt(a, b, 10);
    expect(e.base).toBe('…xxxxxxx<b>8</b>yyyyyy…');
    expect(e.branch).toBe('…xxxxxxx<b>9</b>yyyyyy…');
    expect(e.at).toBe(203);
    expect(excerpt('same', 'same', 10)).toBeNull();
    // A long stretch that differs is cut.
    const long = excerpt(`ab${'c'.repeat(1000)}`, `ab${'d'.repeat(1000)}`, 10);
    expect(long.base).toBe(`ab${'c'.repeat(40)}…`);
    expect(long.branch).toBe(`ab${'d'.repeat(40)}…`);
  });

  it('counts by game and skill, then each difference by where it is, up to the limit', () => {
    const d = (skill, what, base, branch, index = 0) => ({ game: 'g1', skill, stage: 'counters', fact: 'see:1/5', kind: 'practice', path: 'right', state: 'part 1 asked', index, what, base, branch });
    const diffs = [d('a-one', 'speech', 'Look.', 'See.'), d('a-one', 'maths', 1, 2), d('a-two', 'markup', 'h1', 'h2')];
    const text = report(diffs, { limit: 2 });
    expect(text).toContain('3 differences');
    expect(text).toMatch(/g1\s+a-one\s+2\s+speech 1, maths 1/);
    expect(text).toMatch(/g1\s+a-two\s+1\s+markup 1/);
    expect(text).toContain('g1 a-one counters see:1/5 practice right · 1 part 1 asked · speech');
    expect(text).toContain('base:   Look.');
    expect(text).toContain('branch: See.');
    expect(text).toContain('1 more not shown');
    expect(report([], { limit: 2 })).toBe('Differences: none.');
  });
});

describe('the options', () => {
  it('reads --base, --games, --skills, --limit, --jobs, --pass-on-diff and --help', () => {
    expect(parseArgs([])).toMatchObject({ base: null, games: null, skills: null, limit: 40, jobs: null, passOnDiff: false, checkPage: false, help: false });
    expect(parseArgs(['--jobs', '2']).jobs).toBe(2);
    expect(parseArgs(['--pass-on-diff']).passOnDiff).toBe(true);
    expect(parseArgs(['--check-page']).checkPage).toBe(true);
    expect(parseArgs(['--base', 'origin/main', '--games', 'flash-frame,match-maker', '--skills', 'k-teens', '--limit', 'all'])).toMatchObject({
      base: 'origin/main',
      games: ['flash-frame', 'match-maker'],
      skills: ['k-teens'],
      limit: Infinity,
    });
    expect(parseArgs(['-h']).help).toBe(true);
  });

  it('a bad option is one sentence', () => {
    expect(() => parseArgs(['--base'])).toThrow(/--base needs a value/);
    expect(() => parseArgs(['--limit', '0'])).toThrow(/--limit/);
    expect(() => parseArgs(['--jobs', '1.5'])).toThrow(/--jobs/);
    expect(() => parseArgs(['--games', ','])).toThrow(/empty/);
    expect(() => parseArgs(['--nope'])).toThrow(/unknown option --nope/);
  });
});

describe('the exit code', () => {
  const diff = { what: 'markup' };
  const throw1 = { label: 'branch', id: 'x', after: 0, error: 'boom' };

  it('0 when nothing differs and no walk throws; 1 on a difference or a walk that throws', () => {
    expect(exitCode({ diffs: [], thrown: [] }, { passOnDiff: false })).toBe(0);
    expect(exitCode({ diffs: [diff], thrown: [] }, { passOnDiff: false })).toBe(1);
    expect(exitCode({ diffs: [], thrown: [throw1] }, { passOnDiff: false })).toBe(1);
  });

  it('with --pass-on-diff, a difference passes and only a walk that throws fails', () => {
    expect(exitCode({ diffs: [diff], thrown: [] }, { passOnDiff: true })).toBe(0);
    expect(exitCode({ diffs: [diff], thrown: [throw1] }, { passOnDiff: true })).toBe(1);
    expect(exitCode({ diffs: [], thrown: [throw1] }, { passOnDiff: true })).toBe(1);
  });
});
