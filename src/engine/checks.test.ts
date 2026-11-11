import { describe, expect, it } from 'vitest';
import { dayNumber } from './calendar';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { finishSession, recordAnswer, settleClock } from './record';
import { adultSummary } from './summary';
import { getSkill, type SkillId, type Stage } from './skills';
import { createChildState, isStageOffered, type ChildState } from './state';
import { answer, at, miss, ok, passAllGates, passGate, play } from './test-helpers';

const GATE_TIME = at(2026, 10, 5, 10);

function check(state: ChildState, skill: SkillId, stage: Stage, results: boolean[], now: number) {
  return play(state, skill, stage, results, now, 'check');
}

const PASS = ok(DEFAULTS.checkLength);
const FAIL = miss(DEFAULTS.checkLength);
const counters = (s: ChildState) => s.skills['k-see-to-5']!.stages.counters!;

describe('delayed-check scheduling', () => {
  const gated = passGate(createChildState('rex'), 'k-see-to-5', 'counters', GATE_TIME);

  it('the sanity of the test clock: tests run in a zone with daylight saving', () => {
    expect(new Date(2026, 0, 15).getTimezoneOffset()).toBe(300);
    expect(new Date(2026, 6, 15).getTimezoneOffset()).toBe(240);
  });

  it('records the gate day as a local calendar day', () => {
    expect(counters(gated).gatePassedDay).toBe(dayNumber(GATE_TIME));
  });

  it('nothing is due on the gate day', () => {
    expect(dueChecks(gated, at(2026, 10, 5, 23, 59))).toEqual([]);
  });

  it('falls due on gate day +1, +3 and +7', () => {
    let s = gated;
    const due1 = dueChecks(s, at(2026, 10, 6, 9));
    expect(due1).toEqual([
      expect.objectContaining({ skill: 'k-see-to-5', stage: 'counters', checkNumber: 1, remaining: DEFAULTS.checkLength }),
    ]);
    s = check(s, 'k-see-to-5', 'counters', PASS, at(2026, 10, 6, 9)).state;
    expect(counters(s).checksPassed).toBe(1);
    expect(dueChecks(s, at(2026, 10, 6, 18))).toEqual([]);
    expect(dueChecks(s, at(2026, 10, 7, 9))).toEqual([]);
    expect(dueChecks(s, at(2026, 10, 8, 9))).toEqual([expect.objectContaining({ checkNumber: 2 })]);
    s = check(s, 'k-see-to-5', 'counters', PASS, at(2026, 10, 8, 9)).state;
    for (const d of [9, 10, 11]) expect(dueChecks(s, at(2026, 10, d, 9))).toEqual([]);
    expect(dueChecks(s, at(2026, 10, 12, 9))).toEqual([expect.objectContaining({ checkNumber: 3 })]);
  });

  it('crosses local midnight: 23:50 gate, check due ten minutes after midnight', () => {
    const s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', at(2026, 3, 9, 23, 50));
    expect(dueChecks(s, at(2026, 3, 9, 23, 59))).toEqual([]);
    expect(dueChecks(s, at(2026, 3, 10, 0, 10))).toHaveLength(1);
  });

  it('counts calendar days, not 24-hour periods, across the daylight-saving change', () => {
    // US clocks fall back on 1 November 2026.
    const s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', at(2026, 10, 31, 23, 30));
    expect(dueChecks(s, at(2026, 11, 1, 0, 5))).toHaveLength(1);
  });

  it('after a multi-week absence, overdue checks happen on return, one per day, in order', () => {
    let s = gated;
    const back = (d: number) => at(2026, 10, 5 + d, 16);
    expect(dueChecks(s, back(21))).toEqual([expect.objectContaining({ checkNumber: 1 })]);
    s = check(s, 'k-see-to-5', 'counters', PASS, back(21)).state;
    expect(dueChecks(s, back(21))).toEqual([]);
    expect(dueChecks(s, back(22))).toEqual([expect.objectContaining({ checkNumber: 2 })]);
    s = check(s, 'k-see-to-5', 'counters', PASS, back(22)).state;
    expect(dueChecks(s, back(22))).toEqual([]);
    s = check(s, 'k-see-to-5', 'counters', PASS, back(23)).state;
    expect(counters(s).status).toBe('mastered');
  });

  it('a clock that jumped forward and back does not strand checks for years', () => {
    // The gate passed while the device clock wrongly read 2030.
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', at(2030, 6, 1));
    // Even before anything is played, nothing is scheduled years ahead.
    expect(adultSummary(s, at(2026, 11, 10)).skills[0]!.stages[0]!.nextCheckDate).toBe('2026-11-11');
    // The first session on the corrected clock writes the future day back as today.
    s = finishSession(s, 'flash-frame', at(2026, 11, 10)).state;
    expect(counters(s).gatePassedDay).toBe(dayNumber(at(2026, 11, 10)));
    expect(dueChecks(s, at(2026, 11, 10))).toEqual([]);
    expect(dueChecks(s, at(2026, 11, 11))).toEqual([expect.objectContaining({ checkNumber: 1 })]);
    const checked = check(s, 'k-see-to-5', 'counters', PASS, at(2026, 11, 11)).state;
    expect(counters(checked).checksPassed).toBe(1);
  });

  describe('a future-dated gate day becomes reachable without any scored answer', () => {
    const wrong = passGate(createChildState('rex'), 'k-see-to-5', 'counters', at(2030, 6, 1));
    const today = at(2026, 11, 10);
    const dueTomorrow = (s: ChildState) => {
      expect(dueChecks(s, at(2026, 11, 10, 20))).toEqual([]);
      expect(dueChecks(s, at(2026, 11, 11))).toEqual([expect.objectContaining({ checkNumber: 1 })]);
    };

    it('settleClock on opening the profile fixes it', () => {
      const s = settleClock(wrong, today);
      expect(counters(s).gatePassedDay).toBe(dayNumber(today));
      dueTomorrow(s);
    });

    it('a session with no answers at all fixes it when it finishes', () => {
      dueTomorrow(finishSession(wrong, 'flash-frame', today).state);
    });

    it('an unscored answer (muted must-hear question) still fixes it', () => {
      const r = recordAnswer(wrong, answer('k-see-to-5', 'blank', true, { muted: true }), today);
      expect(r.scored).toBe(false);
      dueTomorrow(r.state);
    });

    it('settleClock leaves a correct state untouched', () => {
      expect(settleClock(gated, at(2026, 10, 6))).toBe(gated);
    });
  });

  it('a last check recorded under a wrong future clock does not block the next one', () => {
    let s = check(gated, 'k-see-to-5', 'counters', PASS, at(2026, 10, 6)).state;
    // Check 2 finished while the clock wrongly read 2031.
    s = check(s, 'k-see-to-5', 'counters', PASS, at(2031, 1, 1)).state;
    expect(counters(s).checksPassed).toBe(2);
    // Any answer on the corrected clock clamps the stored days.
    s = play(s, 'k-see-to-5', 'blank', ok(1), at(2026, 10, 20)).state;
    expect(counters(s).lastCheckDay).toBe(dayNumber(at(2026, 10, 20)));
    expect(dueChecks(s, at(2026, 10, 20))).toEqual([]);
    expect(dueChecks(s, at(2026, 10, 21))).toEqual([expect.objectContaining({ checkNumber: 3 })]);
  });

  it('a check counts only when one is due; extra check answers are not scored', () => {
    const r = check(gated, 'k-see-to-5', 'counters', PASS, at(2026, 10, 5, 12));
    expect(r.scored).toBe(0);
    expect(counters(r.state).checksPassed).toBe(0);
  });

  it('a check can be finished in a later session the same day', () => {
    const day1 = at(2026, 10, 6, 9);
    let s = check(gated, 'k-see-to-5', 'counters', ok(3), day1).state;
    expect(dueChecks(s, at(2026, 10, 6, 15))).toEqual([expect.objectContaining({ remaining: DEFAULTS.checkLength - 3 })]);
    s = check(s, 'k-see-to-5', 'counters', ok(DEFAULTS.checkLength - 3), at(2026, 10, 6, 15)).state;
    expect(counters(s).checksPassed).toBe(1);
  });

  it('a half-done check is started afresh on a later day', () => {
    const s = check(gated, 'k-see-to-5', 'counters', ok(2), at(2026, 10, 6, 9)).state;
    expect(dueChecks(s, at(2026, 10, 7, 9))).toEqual([expect.objectContaining({ remaining: DEFAULTS.checkLength })]);
  });
});

describe('mastered and slip', () => {
  const gated = passGate(createChildState('rex'), 'k-see-to-5', 'counters', GATE_TIME);

  it('a check is 6 questions and passes at 5 first tries', () => {
    expect(DEFAULTS.checkLength).toBe(6);
    const s = check(gated, 'k-see-to-5', 'counters', [true, false, true, true, true, true], at(2026, 10, 6)).state;
    expect(counters(s).checksPassed).toBe(1);
    expect(counters(s).status).toBe('awaitingChecks');
  });

  it('a check fails at 4 of 6', () => {
    const s = check(gated, 'k-see-to-5', 'counters', [true, false, true, false, true, true], at(2026, 10, 6)).state;
    expect(counters(s).status).toBe('practice');
    expect(counters(s).slips).toBe(1);
  });

  it('a check is not decided until all 6 answers are in', () => {
    const s = check(gated, 'k-see-to-5', 'counters', ok(5), at(2026, 10, 6)).state;
    expect(counters(s).checksPassed).toBe(0);
    expect(counters(s).checkProgress?.results).toHaveLength(5);
  });

  it('is mastered only after all three checks pass', () => {
    let s = check(gated, 'k-see-to-5', 'counters', PASS, at(2026, 10, 6)).state;
    s = check(s, 'k-see-to-5', 'counters', PASS, at(2026, 10, 8)).state;
    expect(counters(s).status).toBe('awaitingChecks');
    s = check(s, 'k-see-to-5', 'counters', PASS, at(2026, 10, 12)).state;
    expect(counters(s).status).toBe('mastered');
    expect(dueChecks(s, at(2026, 10, 30))).toEqual([]);
  });

  it('a failed check is a slip: back to practice, window cleared, checks reset', () => {
    let s = check(gated, 'k-see-to-5', 'counters', PASS, at(2026, 10, 6)).state;
    const before = s;
    s = check(s, 'k-see-to-5', 'counters', [true, false, false, true, true, true], at(2026, 10, 8)).state;
    const c = counters(s);
    expect(c.status).toBe('practice');
    expect(c.window).toEqual([]);
    expect(c.checksPassed).toBe(0);
    expect(c.gatePassedDay).toBeNull();
    expect(c.slips).toBe(1);
    // Later stages already unlocked stay unlocked.
    expect(s.skills['k-see-to-5']!.stages.blank!.status).toBe(before.skills['k-see-to-5']!.stages.blank!.status);
    expect(isStageOffered(s, 'k-see-to-5', 'blank')).toBe(true);
    expect(dueChecks(s, at(2026, 10, 12))).toEqual([]);
  });

  it('a slip removes nothing: sessions, unlocked skills and earned mastery stay', () => {
    const def = getSkill('k-see-to-5');
    let s = passAllGates(createChildState('rex'), 'k-see-to-5', def.stages, GATE_TIME);
    const opened = s.skills['k-see-6-to-10']!.stages.counters!.status;
    expect(opened).toBe('practice');
    s = check(s, 'k-see-to-5', 'missing', FAIL, at(2026, 10, 6)).state;
    expect(s.skills['k-see-to-5']!.stages.missing!.status).toBe('practice');
    expect(s.skills['k-see-to-5']!.stages.fast!.status).not.toBe('locked');
    expect(s.skills['k-see-6-to-10']!.stages.counters!.status).toBe('practice');
  });

  it('after a slip, re-passing the gate schedules fresh checks from the new gate day', () => {
    let s = check(gated, 'k-see-to-5', 'counters', FAIL, at(2026, 10, 6)).state;
    s = play(s, 'k-see-to-5', 'counters', ok(10), at(2026, 10, 6, 15)).state;
    expect(counters(s).gatePassedDay).toBe(dayNumber(at(2026, 10, 6)));
    expect(dueChecks(s, at(2026, 10, 7))).toEqual([expect.objectContaining({ checkNumber: 1 })]);
  });

  it('emits skillMastered once, when the last stage of the skill is mastered', () => {
    const def = getSkill('k-see-6-to-10');
    let s = passAllGates(createChildState('rex'), 'k-see-to-5', getSkill('k-see-to-5').stages, GATE_TIME);
    s = passAllGates(s, 'k-see-6-to-10', def.stages, GATE_TIME);
    const events = [];
    for (const day of [6, 8, 12]) {
      for (const stage of def.stages) {
        const r = check(s, 'k-see-6-to-10', stage, PASS, at(2026, 10, day));
        s = r.state;
        events.push(...r.events);
      }
    }
    expect(events).toEqual([{ type: 'skillMastered', skill: 'k-see-6-to-10', day: dayNumber(at(2026, 10, 12)) }]);
    expect(s.skills['k-see-6-to-10']!.masteryAwarded).toBe(true);
  });
});
