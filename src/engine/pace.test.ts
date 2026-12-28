/** The faster pace: opening questions on every new skill (issue #152, ADR 0013 point 4). */
import { describe, expect, it } from 'vitest';
import {
  DEFAULTS,
  adultSummary,
  bringBackSkill,
  createChildState,
  dayNumber,
  deserialize,
  getSkill,
  isStageOffered,
  planSession,
  seededRng,
  serialize,
  setFasterPace,
  suggestedGame,
  unlockedGames,
  type ChildState,
  type SkillId,
} from './index';
import { isOpening } from './state';
import { at, miss, ok, passGate, play, simulateChild } from './test-helpers';

const NOW = at(2026, 12, 28);
const DAY = 86_400_000;
const FIRST: SkillId = 'k-see-to-5';
const reload = (s: ChildState) => deserialize(serialize(s));
const rec = (s: ChildState, id: SkillId) => s.skills[id]!;
const fresh = createChildState('p1', 'K');
const fast = setFasterPace(fresh, true);
const questions = (s: ChildState, seed = 1, now = NOW) =>
  planSession(s, 'flash-frame', now, seededRng(seed)).steps.flatMap((x) => (x.type === 'question' ? [x] : []));

describe('the faster pace', () => {
  it('is off until turned on, is kept in the save, and off again leaves the save as it was', () => {
    expect(serialize(fresh)).not.toContain('pace');
    expect(reload(fast)).toEqual(fast);
    expect(setFasterPace(fast, true)).toBe(fast);
    expect(serialize(setFasterPace(fast, false))).toBe(serialize(fresh));
    for (const id of ['rex', 'sparkle'] as const) expect(createChildState(id).pace).toBeUndefined();
  });

  it('a new skill opens with 4 unhelped questions, then ordinary practice in a full session', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const qs = questions(fast, seed);
      expect(qs.length).toBeGreaterThanOrEqual(DEFAULTS.sessionLength.min);
      expect(qs.map((q) => q.meta.kind)).toEqual(qs.map((_, i) => (i < DEFAULTS.placementLength ? 'placement' : 'practice')));
      expect(qs.slice(0, DEFAULTS.placementLength).every((q) => !q.meta.hints)).toBe(true);
      const after = qs.reduce((s, q) => play(s, FIRST, q.question.stage, [true], NOW, q.meta.kind).state, fast);
      expect(rec(after, FIRST).stages.counters!.scoredAnswers).toBe(qs.length - DEFAULTS.placementLength);
    }
  });

  it('3 of 4 right skips the practice steps and opens what builds on it, with checks still to pass and "by heart" still to practise', () => {
    const { state: s, events } = play(fast, FIRST, 'counters', [true, false, true, true], NOW, 'placement');
    expect(events).toEqual([]);
    for (const st of getSkill(FIRST).stages) expect(rec(s, FIRST).stages[st]!.status, st).toBe(st === 'fast' ? 'practice' : 'awaitingChecks');
    expect(isOpening(s, 'k-join-to-5')).toBe(true);
    expect(adultSummary(s, NOW).skills.find((x) => x.skill === FIRST)!.rating).toBe('shaky');
    let checked = s;
    for (const day of DEFAULTS.checkOffsetsDays) checked = play(checked, FIRST, 'missing', ok(DEFAULTS.checkLength), NOW + day * DAY, 'check').state;
    expect(rec(checked, FIRST).stages.counters!.status).toBe('mastered');
    expect(rec(checked, FIRST).masteryAwarded).toBe(false);
    const missed = play(s, FIRST, 'missing', miss(DEFAULTS.checkLength), NOW + DAY, 'check').state;
    expect(rec(missed, FIRST).stages.counters!.status).toBe('practice');
    expect(rec(missed, FIRST).stages.missing!.status).toBe('locked');
    expect(isOpening(missed, FIRST)).toBe(false);
  });

  it('2 of 4 right starts normal practice, with no second set of opening questions', () => {
    const s = reload(play(fast, FIRST, 'counters', [true, false, true, false], NOW, 'placement').state);
    expect(rec(s, FIRST).placement!.status).toBe('failed');
    expect(rec(s, FIRST).stages.counters!.status).toBe('practice');
    expect(isOpening(s, FIRST)).toBe(false);
    expect(new Set(questions(s).map((q) => q.meta.kind))).toEqual(new Set(['practice']));
  });

  it('turned on or off, a started skill stays as it is', () => {
    const started = passGate(play(fresh, FIRST, 'counters', [true], NOW).state, FIRST, 'counters', NOW);
    const on = setFasterPace(started, true);
    expect(on.skills).toEqual(started.skills);
    expect(isOpening(on, FIRST)).toBe(false);
    expect(isOpening(on, 'k-join-to-5')).toBe(true);
    const passed = play(on, 'k-join-to-5', 'counters', ok(4), NOW, 'placement').state;
    expect(setFasterPace(passed, false).skills).toEqual(passed.skills);
  });

  it('turned off part-way through the opening questions, the skill is practised as usual', () => {
    const part = reload(play(fast, FIRST, 'counters', ok(2), NOW, 'placement').state);
    expect(rec(part, FIRST).placement).toMatchObject({ status: 'pending', results: [true, true] });
    expect(questions(part).filter((q) => q.meta.kind === 'placement')).toHaveLength(2);
    const off = setFasterPace(part, false);
    expect(serialize(off)).toBe(serialize(fresh));
    expect(new Set(questions(off).map((q) => q.meta.kind))).toEqual(new Set(['practice']));
  });

  it('leaves Sparkle’s waiting quick questions alone, on and off', () => {
    const sparkle = play(createChildState('sparkle'), FIRST, 'counters', ok(2), NOW, 'placement').state;
    expect(setFasterPace(sparkle, true).skills).toEqual(sparkle.skills);
    expect(serialize(setFasterPace(setFasterPace(sparkle, true), false))).toBe(serialize(sparkle));
  });

  it('a skill brought back begins with practice, not opening questions', () => {
    const s = bringBackSkill(setFasterPace(createChildState('p1', '1'), true), FIRST);
    expect(isOpening(s, FIRST)).toBe(false);
    expect(rec(s, FIRST).stages.counters!.status).toBe('practice');
  });

  it('off, a child who had it on and off plays the very same sessions, with the same seed', () => {
    const log = (start: ChildState) => {
      const plans: string[] = [];
      const { state } = simulateChild({ start, choose: (s, now) => suggestedGame(s, now)!, p: 0.9, seed: 7, days: 40, beforeSession: (_s, _n, game, plan) => void plans.push(game + JSON.stringify(plan)) });
      return { plans, save: serialize(state) };
    };
    expect(log(setFasterPace(fast, false))).toEqual(log(fresh));
  });

  it('a skill at its opening questions is new work, not practised yet, and never put before a due check out of turn', () => {
    expect(isStageOffered(fast, FIRST, 'counters')).toBe(false);
    const s = play(fast, FIRST, 'counters', ok(4), NOW, 'placement').state;
    expect(isOpening(s, 'k-join-to-5')).toBe(true);
    const later = NOW + DAY;
    // Flash frame has the due check. Every other session is new work's turn: Flash frame was just played, so Bond builder.
    const turn = (sessionsFinished: number) => suggestedGame({ ...s, sessionsFinished, lastPlayedDay: { 'flash-frame': dayNumber(NOW) } }, later, ['flash-frame', 'bond-builder']);
    expect(turn(2)).toBe('flash-frame');
    expect(turn(1)).toBe('bond-builder');
    // With nothing but opening questions as new work in it, Bond builder still has its turn.
    expect(planSession(s, 'bond-builder', later, seededRng(1)).steps.some((x) => x.type === 'question' && x.meta.kind === 'placement')).toBe(true);
  });

  it('asks the opening questions of at most 2 skills in a session', () => {
    const s = setFasterPace(createChildState('p1', '1'), true);
    let most = 0;
    simulateChild({
      start: s,
      choose: (x, now) => suggestedGame(x, now)!,
      p: 1,
      seed: 3,
      days: 60,
      beforeSession: (_x, _now, _g, plan) => {
        most = Math.max(most, new Set(plan.steps.flatMap((q) => (q.type === 'question' && q.meta.kind === 'placement' ? [q.question.skill] : []))).size);
      },
    });
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(DEFAULTS.maxOpeningsPerSession);
  });
});

describe('a simulated grade 1 child who is always right, one highlighted game a day', () => {
  const run = (faster: boolean) => {
    const start = setFasterPace(createChildState('p1', '1'), faster);
    let allOpen = 0;
    const { state, days } = simulateChild({
      start,
      choose: (s, now) => {
        expect(unlockedGames(s).length).toBeGreaterThan(0);
        return suggestedGame(s, now)!;
      },
      p: 1,
      seed: 1,
      days: 400,
      afterSession: (s, now, day) => {
        const sum = adultSummary(s, now);
        if (!allOpen && sum.skills.every((x) => x.marked || x.stages.some((t) => t.status !== 'locked'))) allOpen = day;
        return sum.gradeComplete;
      },
    });
    expect(adultSummary(state, at(2028, 1, 1)).gradeComplete).toBe(true);
    return { allOpen, days };
  };

  it('finishes grade 1 in fewer sessions with it on', () => {
    const off = run(false);
    const on = run(true);
    console.info(`sessions to open every grade 1 skill: ${off.allOpen} off, ${on.allOpen} on; to finish: ${off.days} off, ${on.days} on`);
    expect(on.allOpen).toBeLessThan(off.allOpen);
    expect(on.days).toBeLessThan(off.days);
  });
});
