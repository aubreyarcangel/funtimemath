// The measuring script's pure parts (tools/measure/lib.js, games.js): no browser.
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill } from '../../src/engine';
import { GAME_MODULES } from '../../src/games/registry';
import { COMMON_BOXES, DEFAULT_SKILLS, GAME_BOXES, SKILL_GAMES, SKILL_PLANS } from './games.js';
import { checkShotsDir, classifyProblems, diffRuns, meets, outside, parseArgs, planJobs, screenProblems, sheetRows, stateName, unsteady } from './lib.js';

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

  it('reports a box, key or screen on one side only', () => {
    expect(diffRuns(run(304, 50), run(304, 50, { lane: box(1, 2, 3, 4) }), 0.05).map((d) => d.what)).toEqual(['lane']);
    const keyless = run(304, 50).map((s) => ({ ...s, keys: [], derived: {} }));
    expect(diffRuns(run(304, 50), keyless, 0.05).map((d) => d.what)).toEqual(['key 1', 'smallestKey']);
    expect(diffRuns(run(304, 50), [], 0.05)).toEqual([{ id: 's|asked', what: 'screen', base: 'measured', branch: 'not reached' }]);
  });
});

describe('the tables cover every game and skill', () => {
  it('every game in the registry has a table with its boxes, counter and steady boxes', () => {
    expect(Object.keys(GAME_BOXES).sort()).toEqual(GAME_MODULES.map((g) => g.id).sort());
    for (const [id, g] of Object.entries(GAME_BOXES)) {
      expect(g.boxes.panel, id).toBeTruthy();
      expect(g.boxes.drawing, id).toBeTruthy();
      expect(g.counter, id).toBeTruthy();
      const names = [...Object.keys(COMMON_BOXES), ...Object.keys(g.boxes), ...Object.keys(g.lanes ?? {})];
      for (const s of g.steady) expect(names, `${id} steady ${s}`).toContain(s);
    }
  });

  it('every skill has a question that is one of its own facts, in the game it is played in', () => {
    expect(Object.keys(SKILL_PLANS).sort()).toEqual(SKILLS.map((s) => s.id).sort());
    for (const s of SKILLS) {
      expect(SKILL_GAMES[s.id], s.id).toBe(s.game);
      const keys = new Set(factsForSkill(s.id).map((f) => buildQuestion({ skill: s.id, stage: 'counters', fact: f, flashMs: 3000 }).itemKey));
      const plan = SKILL_PLANS[s.id];
      for (const fact of [plan.fact, ...(plan.also ?? []).map((a) => a.fact)]) {
        expect(keys.has(buildQuestion({ skill: s.id, stage: 'counters', fact, flashMs: 3000 }).itemKey), `${s.id} ${JSON.stringify(fact)}`).toBe(true);
      }
    }
  });

  it('the default set reaches every game', () => {
    expect(new Set(DEFAULT_SKILLS.map((s) => SKILL_GAMES[s]))).toEqual(new Set(GAME_MODULES.map((g) => g.id)));
  });
});

describe('options and screens', () => {
  it('measures the insets at 1024x768 only, unless asked for every size', () => {
    const jobs = planJobs(parseArgs(['--skills', 'k-see-to-5', '--worlds', 'rex']));
    expect(jobs.map((j) => `${j.size.w}x${j.size.h}/${j.inset}`)).toEqual(['1180x820/0', '1024x768/0', '1024x768/20', '1024x768/34', '820x1180/0', '744x1133/0']);
    expect(planJobs(parseArgs(['--skills', 'k-see-to-5', '--worlds', 'rex', '--insets', '0,34'])).length).toBe(8);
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
