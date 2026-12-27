// @vitest-environment happy-dom
// The measuring script's pure parts (tools/measure/lib.js, games.js): no browser. happy-dom only
// to hold the counter selectors to a real drawing.
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill } from '../../src/engine';
import { BUILT_GAMES, GAME_MODULES, IN_PROGRESS_GAMES } from '../../src/games/registry';
import { layoutTensAndOnes } from '../../src/pictures/tens-and-ones';
import { renderTensAndOnes } from '../../src/pictures/tens-and-ones-render';
import { COMMON_BOXES, DEFAULT_INSETS, DEFAULT_SKILLS, GAME_BOXES, KNOWN_SMALL, SKILL_GAMES, SKILL_PLANS, STAGES } from './games.js';
import {
  checkShotsDir,
  classifyProblems,
  counterSizes,
  diffRuns,
  jobId,
  knownSmall,
  knownSmallLine,
  meets,
  outside,
  parseArgs,
  planJobs,
  questionsOf,
  screenOrder,
  screenProblems,
  selectorsFor,
  sheetRows,
  sizeKey,
  skippedLine,
  skippedStages,
  stagesOf,
  stateName,
  unsteady,
} from './lib.js';

const box = (x, y, w, h) => ({ x, y, w, h });

describe('meets and outside', () => {
  it('two boxes meet only when they overlap by more than half a pixel both ways', () => {
    expect(meets(box(0, 0, 10, 10), box(9, 9, 10, 10))).toBe(true);
    expect(meets(box(0, 0, 10, 10), box(9.6, 0, 10, 10))).toBe(false); // 0.4 px: rounding
    expect(meets(box(9.6, 0, 10, 10), box(0, 0, 10, 10))).toBe(false); // either way round
    expect(meets(box(0, 0, 10, 10), box(10, 0, 10, 10))).toBe(false); // touching
    expect(meets(box(0, 0, 10, 10), box(0, 20, 10, 10))).toBe(false);
    expect(meets(box(0, 0, 10, 10), null)).toBe(false);
  });

  it('a box is outside when it reaches more than half a pixel past any edge', () => {
    expect(outside(box(0, 0, 100, 100), 100, 100)).toBe(false);
    expect(outside(box(-0.4, 0, 100.8, 100), 100, 100)).toBe(false);
    expect(outside(box(-1, 0, 50, 50), 100, 100)).toBe(true);
    expect(outside(box(0, 60, 50, 41), 100, 100)).toBe(true);
    expect(outside(box(60, 0, 41, 50), 100, 100)).toBe(true);
    expect(outside(box(0, -1, 50, 50), 100, 100)).toBe(true);
  });
});

describe('screen problems', () => {
  const screen = (boxes, extra = {}) => ({
    viewport: { w: 1000, h: 800 },
    boxes: {
      topbar: box(16, 12, 968, 80),
      pad: box(16, 700, 968, 88),
      characterDrawing: box(2, 560, 120, 120),
      ...boxes,
    },
    keys: [],
    controls: [box(16, 12, 80, 80), box(904, 12, 80, 80)].map((b, i) => ({ name: `c${i}`, ...b })),
    ...extra,
  });
  const rules = (s) => screenProblems(s).map((p) => `${p.rule}: ${p.what}`);

  it('finds nothing on a clean screen, and a panel in the top bar between its controls is fine', () => {
    expect(rules(screen({ panel: box(200, 100, 600, 300), celebration: box(300, 420, 300, 100) }))).toEqual([]);
    expect(rules(screen({ written: box(400, 50, 200, 80) }))).toEqual([]);
  });

  it('finds each kind of problem', () => {
    expect(rules(screen({ panel: box(200, 100, 600, 650) }))).toEqual(['over the pad: panel']);
    expect(rules(screen({ panel: box(60, 60, 600, 300) }))).toEqual(['under the top bar: panel']);
    expect(rules(screen({ panel: box(100, 300, 600, 300) }))).toEqual(["over the character's drawing: panel"]);
    expect(rules(screen({ panel: box(200, 100, 600, 300), celebration: box(300, 350, 300, 100) }))).toEqual(['under the celebration card: panel']);
    expect(rules(screen({ panel: box(200, 100, 600, 300), same: box(780, 200, 100, 100) }))).toEqual(['over the = key: panel']);
    expect(rules(screen({ panel: box(200, 100, 900, 300) }))).toEqual(['outside the screen: panel']);
    expect(rules(screen({}, { keys: [{ key: '3', ...box(40, 600, 60, 80) }] }))).toEqual(["over the character's drawing: key 3"]);
  });

  it('finds a counter under 12 px too small, and one at 12 px not', () => {
    const at = (counter) => screenProblems(screen({ panel: box(200, 100, 600, 300) }, { counter }));
    expect(at(11.94)).toEqual([{ rule: 'too small', what: 'counter', detail: '11.94 px, under the 12 px floor' }]);
    expect(at(9.3)).toEqual([{ rule: 'too small', what: 'counter', detail: '9.3 px, under the 12 px floor' }]);
    expect(at(12)).toEqual([]);
    // Judged to 0.1 px, as the report gives sizes: Match maker's strip of 20 on a phone, accepted at 12 px, measures 11.97.
    expect(at(11.97)).toEqual([]);
    expect(at(11.95)).toEqual([]);
    expect(at(null)).toEqual([]); // no counter drawn
  });

  it('finds a line of text that runs out of its box', () => {
    const cutText = [{ text: 'How many ducks are on the pond now?', by: 56 }];
    expect(screenProblems(screen({ panel: box(200, 100, 600, 300) }, { cutText }))).toEqual([{ rule: 'text past its line', what: '"How many ducks are on the pond now?"', detail: '56 px too wide' }]);
  });

  it("holds a small ten's counter to its own floor, 6 px", () => {
    const at = (smallTenCounter) => rules(screen({ panel: box(200, 100, 600, 300) }, { counter: 20.5, smallTenCounter }));
    expect(at(5.9)).toEqual(['too small: small ten']);
    expect(at(5.94)).toEqual(['too small: small ten']);
    expect(at(6)).toEqual([]);
    expect(at(5.96)).toEqual([]);
    expect(at(8.8)).toEqual([]);
    expect(at(null)).toEqual([]);
  });

  it('finds the celebration card over the pad, under a top-bar control and over the character', () => {
    expect(rules(screen({ celebration: box(300, 650, 300, 100) }))).toEqual(['over the pad: celebration']);
    expect(rules(screen({ celebration: box(850, 40, 100, 100) }))).toEqual(['under the top bar: celebration']);
    expect(rules(screen({ celebration: box(100, 500, 100, 100) }))).toEqual(["over the character's drawing: celebration"]);
  });
});

describe('boxes that must not change within a question', () => {
  const states = [
    { state: 'asked', boxes: { panel: box(16, 200, 1000, 304), same: box(1050, 300, 100, 100) } },
    { state: 'helped', boxes: { panel: box(16, 200.04, 1000, 304), same: box(1050, 300, 100, 100) } },
    { state: 'celebration', boxes: { panel: box(16, 200, 1000, 305.8) } },
  ];

  it('reports a steady box that changes by more than the tolerance, and nothing else', () => {
    expect(unsteady(states, ['panel', 'same']).map((p) => p.what)).toEqual(['panel']);
    expect(unsteady(states.slice(0, 2), ['panel', 'same'])).toEqual([]);
    expect(unsteady(states, ['same'])).toEqual([]); // compared only where present
  });
});

describe('the difference between two builds', () => {
  const run = (panelH, counter, extra = {}) => [
    { id: 's|asked', boxes: { panel: box(16, 200, 1000, panelH), ...extra }, keys: [{ key: '1', ...box(16, 700, 80, 88) }], counter, derived: { smallestKey: 80 } },
  ];

  it('reports only what differs by more than the tolerance', () => {
    expect(diffRuns(run(304, 67.3), run(304.04, 67.32), 0.05)).toEqual([]);
    expect(diffRuns(run(304, 67.3), run(305.8, 68.3), 0.05).map((d) => d.what)).toEqual(['panel', 'counter']);
    expect(diffRuns(run(304, 67.3), run(305.8, 68.3), 2)).toEqual([]);
  });

  it("reports a small ten's counter that differs, or is on one side only", () => {
    const tens = (n) => run(304, 50).map((s) => ({ ...s, smallTenCounter: n }));
    expect(diffRuns(tens(12), tens(12.04), 0.05)).toEqual([]);
    expect(diffRuns(tens(12), tens(14), 0.05)).toEqual([{ id: 's|asked', what: 'smallTenCounter', base: '12', branch: '14' }]);
    expect(diffRuns(run(304, 50), tens(12), 0.05).map((d) => d.what)).toEqual(['smallTenCounter']);
  });

  it('reports a box, key or screen on one side only', () => {
    expect(diffRuns(run(304, 50), run(304, 50, { lane: box(1, 2, 3, 4) }), 0.05).map((d) => d.what)).toEqual(['lane']);
    const keyless = run(304, 50).map((s) => ({ ...s, keys: [], derived: {} }));
    expect(diffRuns(run(304, 50), keyless, 0.05).map((d) => d.what)).toEqual(['key 1', 'smallestKey']);
    expect(diffRuns(run(304, 50), [], 0.05)).toEqual([{ id: 's|asked', what: 'screen', base: 'measured', branch: 'not reached' }]);
  });
});

/**
 * A game still being built (IN_PROGRESS_GAMES) has no screen to measure, so it has no table and its skills no
 * question here; CI's measure takes every skill in SKILL_PLANS (--all). Once a game is built,
 * these tests ask for its table, its skills' questions and a skill in the default set.
 */
const BUILT_SKILLS = SKILLS.filter((s) => BUILT_GAMES.includes(s.game));

describe('the tables cover every game and skill', () => {
  it('a game still being built has no table and none of its skills a question, so no run measures a screen not yet drawn', () => {
    expect(GAME_MODULES.length).toBe(BUILT_GAMES.length + IN_PROGRESS_GAMES.length);
    for (const id of IN_PROGRESS_GAMES) {
      expect(GAME_BOXES[id], id).toBeUndefined();
      for (const s of SKILLS.filter((d) => d.game === id)) expect(SKILL_PLANS[s.id], s.id).toBeUndefined();
    }
  });

  it('every built game in the registry has a table with its boxes, counter and steady boxes', () => {
    expect(Object.keys(GAME_BOXES).sort()).toEqual([...BUILT_GAMES].sort());
    for (const [id, g] of Object.entries(GAME_BOXES)) {
      expect(g.boxes.panel, id).toBeTruthy();
      expect(g.boxes.drawing, id).toBeTruthy();
      // Null, said outright, where a game draws no counters: only Equal cuts and Bridge builder.
      if (id === 'equal-cuts' || id === 'bridge-builder') expect(g.counter).toBeNull();
      else expect(g.counter, id).toBeTruthy();
      const names = [...Object.keys(COMMON_BOXES), ...Object.keys(g.boxes), ...Object.keys(g.lanes ?? {})];
      for (const s of g.steady) expect(names, `${id} steady ${s}`).toContain(s);
    }
  });

  it('every skill of a built game has a question that is one of its own facts, in the game it is played in', () => {
    expect(Object.keys(SKILL_PLANS).sort()).toEqual(BUILT_SKILLS.map((s) => s.id).sort());
    for (const s of BUILT_SKILLS) {
      expect(SKILL_GAMES[s.id], s.id).toBe(s.game);
      const keys = new Set(factsForSkill(s.id).map((f) => buildQuestion({ skill: s.id, stage: 'counters', fact: f, flashMs: 3000 }).itemKey));
      const plan = SKILL_PLANS[s.id];
      for (const fact of [plan.fact, ...(plan.also ?? []).map((a) => a.fact)]) {
        expect(keys.has(buildQuestion({ skill: s.id, stage: 'counters', fact, flashMs: 3000 }).itemKey), `${s.id} ${JSON.stringify(fact)}`).toBe(true);
      }
    }
  });

  it('every skill of a built game has the stages it has in the engine', () => {
    for (const s of BUILT_SKILLS) expect(stagesOf(s.id), s.id).toEqual(s.stages);
  });

  it('the default set reaches every built game', () => {
    expect(new Set(DEFAULT_SKILLS.map((s) => SKILL_GAMES[s]))).toEqual(new Set(BUILT_GAMES));
  });
});

describe('options and screens', () => {
  it('measures the insets at 1024x768 only, unless asked for every size', () => {
    const jobs = planJobs(parseArgs(['--skills', 'k-see-to-5', '--worlds', 'rex']));
    expect(jobs.map((j) => `${j.size.w}x${j.size.h}/${j.inset}`)).toEqual(['1180x820/0', '1024x768/0', '1024x768/20', '1024x768/34', '820x1180/0', '744x1133/0']);
    expect(planJobs(parseArgs(['--skills', 'k-see-to-5', '--worlds', 'rex', '--insets', '0,34'])).length).toBe(8);
  });

  it('--phone measures the four phone sizes, each without an inset and with its own', () => {
    const jobs = planJobs(parseArgs(['--phone', '--skills', 'k-see-to-5', '--worlds', 'rex']));
    expect(jobs.map((j) => `${j.size.w}x${j.size.h}/${j.inset}`)).toEqual([
      '393x659/0',
      '393x659/34',
      '393x852/0',
      '393x852/34',
      '852x393/0',
      '852x393/21',
      '852x283/0',
      '852x283/21',
    ]);
    expect(planJobs(parseArgs(['--phone', '--skills', 'k-see-to-5', '--worlds', 'rex', '--insets', '0'])).length).toBe(4);
    expect(() => parseArgs(['--phone', '--sizes', '393x659'])).toThrow(/--phone and --sizes/);
  });

  it('measures the counters stage unless asked, and names a stage in the question only when it is not counters', () => {
    const [j] = planJobs(parseArgs(['--skills', 'k-see-to-5', '--sizes', '744x1133', '--worlds', 'rex']));
    expect(j.stage).toBe('counters');
    expect(jobId(j)).toBe('k-see-to-5|question|744x1133|i0|rex');
    const [n] = planJobs(parseArgs(['--skills', 'k-see-to-5', '--sizes', '744x1133', '--worlds', 'rex', '--stage', 'numerals']));
    expect(jobId(n)).toBe('k-see-to-5|question@numerals|744x1133|i0|rex');
  });

  it('--stages all measures every stage a skill has, and skips the rest once per skill', () => {
    const opts = parseArgs(['--stages', 'all', '--skills', 'g1-add-across-10,k-compare-to-10', '--sizes', '744x1133', '--worlds', 'rex']);
    expect(opts.stages).toEqual(STAGES);
    expect(planJobs(opts).map((j) => `${j.skill} ${j.stage} ${j.scenario.name}`)).toEqual([
      'g1-add-across-10 counters question',
      'g1-add-across-10 blank question',
      'g1-add-across-10 numerals question',
      'g1-add-across-10 missing question',
      'k-compare-to-10 counters question',
      'k-compare-to-10 counters same',
    ]);
    expect(skippedStages(opts)).toEqual([{ skill: 'k-compare-to-10', stages: ['blank', 'numerals', 'missing'] }]);
    expect(skippedLine(skippedStages(opts))).toBe('Skipped, a stage the skill does not have: k-compare-to-10 (blank, numerals, missing).');
    expect(skippedLine(skippedStages(parseArgs(['--stages', 'counters,numerals'])))).toBe(
      'Skipped, a stage the skill does not have: k-compare-to-10 (numerals); g1-compare-to-20 (numerals); k-forms-teens (numerals); g1-cut-circles (numerals).',
    );
    expect(skippedLine([])).toBe(null);
    expect(parseArgs(['--stages', 'numerals,numerals']).stages).toEqual(['numerals']);
  });

  it('refuses an unknown stage, and a run whose every stage is skipped', () => {
    expect(() => parseArgs(['--stages', 'nope'])).toThrow(/unknown stage nope/);
    expect(() => parseArgs(['--stage', 'nope'])).toThrow(/unknown stage nope/);
    expect(() => parseArgs(['--skills', 'k-compare-to-5', '--stage', 'numerals'])).toThrow(/nothing to measure: Skipped, a stage the skill does not have: k-compare-to-5 \(numerals\)/);
  });

  it('orders the screens by skill, then stage, then question', () => {
    const s = (skill, stage, job) => ({ skill, stage, job });
    const screens = [s('b', 'counters', 'b|q'), s('a', 'numerals', 'a|q@numerals|1'), s('a', 'counters', 'a|q|2'), s('a', 'blank', 'a|q@blank'), s('a', 'counters', 'a|q|1')];
    expect(screens.sort(screenOrder).map((x) => x.job)).toEqual(['a|q|1', 'a|q|2', 'a|q@blank', 'a|q@numerals|1', 'b|q']);
  });

  it("adds Match maker's same pair, and --fact changes the question", () => {
    expect(planJobs(parseArgs(['--skills', 'k-compare-to-10', '--sizes', '744x1133', '--worlds', 'rex'])).map((j) => j.scenario.name)).toEqual(['question', 'same']);
    const [j] = planJobs(parseArgs(['--skills', 'k-compare-to-10', '--sizes', '744x1133', '--worlds', 'rex', '--fact', '{"top":4,"bottom":7}']));
    expect(j.scenario.fact).toEqual({ kind: 'compare', top: 4, bottom: 7, ask: 'more' });
  });

  it('refuses what it does not know', () => {
    expect(() => parseArgs(['--skills', 'nope'])).toThrow(/unknown skill/);
    expect(() => parseArgs(['--sizes', '1024'])).toThrow(/WIDTHxHEIGHT/);
    expect(() => parseArgs(['--frobnicate'])).toThrow(/unknown option/);
  });

  it('refuses empty lists, so a run always measures something', () => {
    for (const flag of ['--skills', '--worlds', '--sizes', '--insets']) {
      expect(() => parseArgs([flag, '']), flag).toThrow(/is empty/);
      expect(() => parseArgs([flag, ',']), flag).toThrow(/is empty/);
    }
  });

  it('refuses options that mean nothing together', () => {
    expect(() => parseArgs(['--fail-on-diff'])).toThrow(/--fail-on-diff needs --base/);
    expect(parseArgs(['--table', '--base', 'origin/main']).warnings).toEqual(['--table is ignored with --base: only differences are printed']);
    expect(parseArgs(['--table']).warnings).toEqual([]);
  });

  it("refuses a --fact that is not the skill's kind of question, or names a field it does not have", () => {
    expect(() => parseArgs(['--skills', 'k-see-to-5', '--fact', '{"kind":"join","a":1,"b":2}'])).toThrow(/k-see-to-5 asks a "see" question, not "join"/);
    expect(() => parseArgs(['--skills', 'k-see-to-5', '--fact', '{"top":4}'])).toThrow(/k-see-to-5's question has no "top" \(it has count, target\)/);
    expect(() => parseArgs(['--skills', 'k-see-to-5', '--fact', '[1]'])).toThrow(/--fact takes a JSON object/);
    expect(parseArgs(['--skills', 'k-see-to-5', '--fact', '{"count":4}']).fact).toEqual({ count: 4 });
  });

  it('names the states', () => {
    expect(stateName({ kind: 'answer', part: 0, helped: false })).toBe('asked');
    expect(stateName({ kind: 'answer', part: 0, helped: true })).toBe('helped');
    expect(stateName({ kind: 'answer', part: 1, helped: true }, ['how-many'])).toBe('how-many-helped');
    expect(stateName({ kind: 'answer', part: 2, helped: false })).toBe('part3');
    expect(stateName({ kind: 'celebration' })).toBe('celebration');
  });
});

describe('problems on base and on the branch', () => {
  const p = (id, rule, detail = 'd') => ({ id, rule, what: 'panel', detail });

  it('splits the branch problems into new ones and ones already on base, by their whole text', () => {
    const base = [p('a', 'over the pad'), p('b', 'over the pad', 'x')];
    const branch = [p('a', 'over the pad'), p('b', 'over the pad', 'y'), p('c', 'under the top bar')];
    const { fresh, already } = classifyProblems(base, branch);
    expect(already).toEqual([p('a', 'over the pad')]);
    expect(fresh).toEqual([p('b', 'over the pad', 'y'), p('c', 'under the top bar')]);
  });

  it('treats a too-small screen like any other problem: on base too, it does not fail; new, it does', () => {
    const small = (id, counter) => screenProblems({ viewport: { w: 393, h: 659 }, boxes: {}, counter }).map((x) => ({ ...x, id }));
    const base = [...small('a', 9.3), ...small('b', 20), ...small('c', 9.3)];
    const branch = [...small('a', 9.3), ...small('b', 9.3), ...small('c', 8)];
    const { fresh, already } = classifyProblems(base, branch);
    expect(already.map((x) => x.id)).toEqual(['a']);
    expect(fresh.map((x) => `${x.id} ${x.detail}`)).toEqual(['b 9.3 px, under the 12 px floor', 'c 8 px, under the 12 px floor']);
  });
});

describe('known small screens', () => {
  const entry = { skills: ['k-see-21-to-50', 'k-see-51-to-100'], stages: ['numerals'], size: '393x659', insets: [0, 34], what: 'counter', least: 9.3, record: 'Interpretation 61' };
  const screen = (counter, more = {}) => {
    const s = { skill: 'k-see-21-to-50', stage: 'numerals', size: '393x659', inset: 34, world: 'rex', state: 'asked', counter, ...more };
    s.id = [s.skill, `question@${s.stage}`, s.size, `i${s.inset}`, s.world, s.state].join('|');
    s.problems = screenProblems({ viewport: { w: 393, h: 659 }, boxes: {}, ...s });
    return s;
  };
  const problems = (r) => r.screens.flatMap((s) => s.problems.map((p) => `${s.id}: ${p.rule}: ${p.what}`));

  it('lists a known small screen and does not fail it, in one line', () => {
    const r = knownSmall([screen(9.3), screen(11.4, { inset: 0, world: 'sparkle' })], [entry]);
    expect(problems(r)).toEqual([]);
    expect(r.stale).toEqual([]);
    expect(knownSmallLine(r.listed)).toBe('Known small screens, accepted by the owner (they do not fail the run): 2 screens under 1 entry of KNOWN_SMALL (tools/measure/games.js): counter 9.3 to 11.4 px (Interpretation 61).');
    const tens = { ...entry, what: 'small ten', least: 1.2, record: 'Interpretation 62' };
    const sideways = { ...entry, size: '852x283', least: 4.2, record: 'Interpretation 63' };
    const both = knownSmall([screen(9.3, { smallTenCounter: 1.2 }), screen(4.2, { size: '852x283' })], [entry, tens, sideways]);
    expect(problems(both)).toEqual([]);
    expect(knownSmallLine(both.listed)).toBe(
      'Known small screens, accepted by the owner (they do not fail the run): 2 screens under 3 entries of KNOWN_SMALL (tools/measure/games.js): counter 4.2 to 9.3 px, small ten 1.2 px (Interpretations 61, 62 and 63).',
    );
    expect(knownSmallLine(knownSmall([screen(20)], []).listed)).toBe(null);
  });

  it('still fails a small screen the list does not name, or one smaller than the list accepts', () => {
    const other = (more) => problems(knownSmall([screen(9.3, more)], [entry]));
    expect(other({ size: '852x283' })).toEqual(['k-see-21-to-50|question@numerals|852x283|i34|rex|asked: too small: counter']);
    expect(other({ stage: 'counters' })).toEqual(['k-see-21-to-50|question@counters|393x659|i34|rex|asked: too small: counter']);
    expect(other({ skill: 'k-teens' })).toEqual(['k-teens|question@numerals|393x659|i34|rex|asked: too small: counter']);
    expect(other({ inset: 21 })).toEqual(['k-see-21-to-50|question@numerals|393x659|i21|rex|asked: too small: counter']);
    expect(problems(knownSmall([screen(3)], [entry]))).toEqual(['k-see-21-to-50|question@numerals|393x659|i34|rex|asked: too small: counter']);
    // A small ten's counter is listed apart from the working frame's.
    expect(problems(knownSmall([screen(20, { smallTenCounter: 5.5 })], [{ ...entry, least: 1 }]))).toEqual(['k-see-21-to-50|question@numerals|393x659|i34|rex|asked: too small: small ten']);
  });

  it('reports a listed screen that now measures at or over the floor, each skill, stage and inset apart', () => {
    const r = knownSmall([screen(12), screen(9.3, { inset: 0 }), screen(14, { skill: 'k-see-51-to-100' })], [entry]);
    expect(r.stale).toEqual([
      { id: 'k-see-21-to-50|numerals|393x659|i34', rule: 'no longer too small', what: 'counter', detail: 'listed as known small (Interpretation 61), now 12 px at the least' },
      { id: 'k-see-51-to-100|numerals|393x659|i34', rule: 'no longer too small', what: 'counter', detail: 'listed as known small (Interpretation 61), now 14 px at the least' },
    ]);
    // What a run did not measure is not judged.
    expect(knownSmall([screen(30, { size: '852x283' })], [entry]).stale).toEqual([]);
  });
});

describe('the known small screens list', () => {
  it('names only skills, stages, sizes and insets a run measures, a counter, a size under its floor and an Interpretation', () => {
    for (const e of KNOWN_SMALL) {
      const at = `${e.skills} ${e.size}`;
      for (const s of e.skills) {
        expect(SKILL_PLANS[s], at).toBeTruthy();
        for (const st of e.stages) expect(stagesOf(s), at).toContain(st);
      }
      for (const i of e.insets) expect(DEFAULT_INSETS[e.size], at).toContain(i);
      expect(['counter', 'small ten'], at).toContain(e.what);
      expect(e.least, at).toBeLessThan(e.what === 'counter' ? 12 : 6);
      expect(e.record, at).toMatch(/^Interpretation \d+$/);
    }
  });
});

describe('the screenshot folder', () => {
  const ignored = (abs) => abs.startsWith('/repo/shots/');

  it('takes an ignored folder in the repository, or any folder outside it', () => {
    expect(checkShotsDir('shots/review', '/repo', ignored, '/repo')).toBe('/repo/shots/review');
    expect(checkShotsDir('/elsewhere/shots', '/repo', ignored, '/repo')).toBe('/elsewhere/shots');
    expect(checkShotsDir('../out', '/repo', ignored, '/repo')).toBe('/out');
  });

  it('refuses a folder in the repository that would be tracked', () => {
    expect(() => checkShotsDir('docs/x', '/repo', ignored, '/repo')).toThrow(/docs\/x is not git-ignored/);
    expect(() => checkShotsDir('.', '/repo', ignored, '/repo')).toThrow(/is not git-ignored/);
  });
});

describe('contact sheet rows', () => {
  const s = (state, scenario = 'question') => ({ skill: 'k', scenario, size: '744x1133', inset: 0, world: 'rex', state });

  it('has a row for every state reached on either side, in the order reached', () => {
    const base = [s('asked'), s('helped'), s('celebration')];
    const branch = [s('asked'), s('celebration')];
    expect(sheetRows([base, branch]).map((r) => r.state)).toEqual(['asked', 'helped', 'celebration']);
    expect(sheetRows([branch, base]).map((r) => r.state)).toEqual(['asked', 'helped', 'celebration']);
    expect(sheetRows([[s('asked')], [s('asked', 'same')]]).map((r) => r.scenario)).toEqual(['question', 'same']);
  });
});

describe('the counters measured', () => {
  const cell = (width, smallTen = false) => ({ width, smallTen });

  it("gives the first counter drawn outside a small ten, and a small ten's apart where the game draws them", () => {
    expect(counterSizes([cell(12, true), cell(0), cell(66), cell(60)], true)).toEqual({ counter: 66, smallTenCounter: 12 });
    expect(counterSizes([cell(12, true)], true)).toEqual({ counter: null, smallTenCounter: 12 });
    expect(counterSizes([cell(66)], true)).toEqual({ counter: 66, smallTenCounter: null });
    expect(counterSizes([cell(66), cell(60)], false)).toEqual({ counter: 66 });
    expect(counterSizes([], false)).toEqual({ counter: null });
  });

  it("within 100, Make-ten mover's drawing is told apart: small tens first, then the working frame's counters", () => {
    document.body.innerHTML = '<div class="mtm-stage"><div class="picture"></div></div>';
    document.querySelector('.picture').appendChild(renderTensAndOnes(document, layoutTensAndOnes(65, 0), { counters: 'shown' }));
    const sel = selectorsFor('make-ten-mover');
    // As the page tells them apart (measure.js measurePage): 65 is six small tens and five ones.
    const inSmallTen = [...document.querySelectorAll(sel.counter)].map((c) => Boolean(c.closest(sel.smallTen)));
    expect(inSmallTen[0]).toBe(true);
    expect(inSmallTen.filter(Boolean).length).toBe(60);
    expect(inSmallTen.filter((x) => !x).length).toBe(5);
  });

  it('only a game that draws small tens asks for their counter', () => {
    for (const game of Object.keys(GAME_BOXES)) expect(Boolean(selectorsFor(game).smallTen), game).toBe(['make-ten-mover', 'many-ways'].includes(game));
  });
});

describe('one walk a question, for all its sizes', () => {
  it('groups every page of the same question in the same world, and loses none', () => {
    const jobs = planJobs(parseArgs(['--phone', '--stages', 'counters,numerals', '--skills', 'k-story-to-10,k-see-to-5']));
    const groups = questionsOf(jobs);
    // k-story-to-10 asks two questions, k-see-to-5 one; each at two stages in two worlds.
    expect(groups).toHaveLength((2 + 1) * 2 * 2);
    for (const g of groups) {
      expect(new Set(g.map((j) => `${j.skill} ${j.question} ${j.world}`)).size).toBe(1);
      expect(g.map((j) => `${sizeKey(j.size)} ${j.inset}`)).toEqual(['393x659 0', '393x659 34', '393x852 0', '393x852 34', '852x393 0', '852x393 21', '852x283 0', '852x283 21']);
    }
    expect(groups.flat().map(jobId).sort()).toEqual(jobs.map(jobId).sort());
  });

  it('--separate opens a page for each instead', () => {
    expect(parseArgs([]).separate).toBe(false);
    expect(parseArgs(['--separate']).separate).toBe(true);
  });
});
