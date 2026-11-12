/** The day each game was last played: what counts, and what keeps it (issue #31). */
import { describe, expect, it } from 'vitest';
import { dayNumber } from './calendar';
import { finishSession, settleClock } from './record';
import { createChildState, setGrade } from './state';
import { at, ok, play } from './test-helpers';
import { tryOutState } from './tryout';

const DAY0 = at(2026, 11, 2);

describe('the day each game was last played (issue #31)', () => {
  it('a new profile has played no game; a finished session records its game and calendar day, and nothing else', () => {
    const s = createChildState('rex');
    expect(s.lastPlayedDay).toEqual({});
    const a = finishSession(s, 'flash-frame', DAY0).state;
    expect(a.lastPlayedDay).toEqual({ 'flash-frame': dayNumber(DAY0) });
    const b = finishSession(a, 'bond-builder', at(2026, 11, 5)).state;
    expect(b.lastPlayedDay).toEqual({ 'flash-frame': dayNumber(DAY0), 'bond-builder': dayNumber(at(2026, 11, 5)) });
    expect(a.lastPlayedDay).toEqual({ 'flash-frame': dayNumber(DAY0) });
  });

  it('answering questions does not count as playing: only a finished session does', () => {
    const s = play(createChildState('rex'), 'k-see-to-5', 'counters', ok(5), DAY0).state;
    expect(s.lastPlayedDay).toEqual({});
  });

  it('survives a grade change either way', () => {
    const rex = finishSession(createChildState('rex'), 'bond-builder', DAY0).state;
    const up = setGrade(rex, '1');
    expect(up.lastPlayedDay).toEqual(rex.lastPlayedDay);
    const down = setGrade(finishSession(up, 'make-ten-mover', at(2026, 11, 3)).state, 'K');
    expect(down.lastPlayedDay).toEqual({ 'bond-builder': dayNumber(DAY0), 'make-ten-mover': dayNumber(at(2026, 11, 3)) });
    expect(setGrade(down, '1').lastPlayedDay).toEqual(down.lastPlayedDay);
  });

  it('a day stored under a wrong, future clock is written back as today', () => {
    const wrong = finishSession(createChildState('rex'), 'flash-frame', at(2030, 6, 1)).state;
    expect(settleClock(wrong, DAY0).lastPlayedDay).toEqual({ 'flash-frame': dayNumber(DAY0) });
    expect(settleClock(finishSession(createChildState('rex'), 'flash-frame', DAY0).state, DAY0).lastPlayedDay).toEqual({ 'flash-frame': dayNumber(DAY0) });
  });

  it('a try-out starts from a skill model that has played nothing', () => {
    expect(tryOutState('rex', 'k-join-to-5', 'counters', DAY0).lastPlayedDay).toEqual({});
  });
});

