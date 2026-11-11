import { describe, expect, it } from 'vitest';
import { DEFAULTS } from './config';
import { getSkill } from './skills';
import { createChildState } from './state';
import { adultSummary } from './summary';
import { at, miss, ok, passAllGates, passGate, play } from './test-helpers';

const DAY0 = at(2026, 11, 2);
const rating = (s: ReturnType<typeof createChildState>, skill: string, now = DAY0) =>
  adultSummary(s, now).find((x) => x.skill === skill)!;

describe('adult summary', () => {
  it('lists every skill of the grade, all untouched at first', () => {
    const sum = adultSummary(createChildState('rex'), DAY0);
    expect(sum.map((s) => s.skill)).toEqual([
      'k-see-to-5',
      'k-see-6-to-10',
      'k-more-to-10',
      'k-join-to-5',
      'k-split-to-5',
      'k-join-to-10',
      'k-split-to-10',
      'k-teens',
    ]);
    expect(sum.every((s) => s.rating === 'untouched')).toBe(true);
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
