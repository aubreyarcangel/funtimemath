import { describe, expect, it } from 'vitest';
import { DEFAULTS } from './config';
import { flashDurationMs } from './flash';
import { createChildState } from './state';
import { at, miss, ok, passAllGates, play } from './test-helpers';

const NOW = at(2026, 11, 10);
const [d0, d1, d2, d3, d4] = DEFAULTS.flashDurationsMs;

describe('flash duration stepping', () => {
  const start = createChildState('rex');
  const after = (results: boolean[]) =>
    flashDurationMs(play(start, 'k-see-to-5', 'counters', results, NOW).state, 'k-see-to-5', 'counters');

  it('starts at the longest duration', () => {
    expect(flashDurationMs(start, 'k-see-to-5', 'counters')).toBe(d0);
  });

  it('steps down after 5 correct of the last 5 at the current duration', () => {
    expect(after(ok(4))).toBe(d0);
    expect(after(ok(5))).toBe(d1);
    expect(after(ok(10))).toBe(d2);
  });

  it('needs 5 fresh answers at each new duration', () => {
    expect(after([...ok(5), ...ok(4)])).toBe(d1);
  });

  it('steps back up after two misses in the last three', () => {
    expect(after([...ok(5), false, true, false])).toBe(d0);
    expect(after([...ok(5), false, true, true, false])).toBe(d1);
  });

  it('never goes past the longest or the shortest duration', () => {
    expect(after(miss(6))).toBe(d0);
    expect(after(ok(40))).toBe(d4);
  });

  it('is kept per skill stage', () => {
    const s = play(start, 'k-see-to-5', 'counters', ok(5), NOW).state;
    expect(flashDurationMs(s, 'k-see-to-5', 'counters')).toBe(d1);
    expect(flashDurationMs(s, 'k-see-to-5', 'blank')).toBe(d0);
  });

  it('delayed-check answers do not move the duration', () => {
    const gated = play(start, 'k-see-to-5', 'counters', ok(10), NOW).state;
    const dur = flashDurationMs(gated, 'k-see-to-5', 'counters');
    const s = play(gated, 'k-see-to-5', 'counters', miss(DEFAULTS.checkLength), at(2026, 11, 11), 'check').state;
    expect(flashDurationMs(s, 'k-see-to-5', 'counters')).toBe(dur);
  });
});

describe('the speed stage', () => {
  const ready = passAllGates(createChildState('rex'), 'k-see-to-5', ['counters', 'blank', 'numerals', 'missing'], NOW);

  it('is open after the missing stage for a skill where speed applies', () => {
    expect(ready.skills['k-see-to-5']!.stages.fast!.status).toBe('practice');
    expect(ready.skills['k-see-6-to-10']!.stages.fast).toBeUndefined();
  });

  it('counts toward the gate only at the shortest duration', () => {
    // 20 correct answers walk the flash 3000 -> 500 without filling the gate window.
    const walked = play(ready, 'k-see-to-5', 'fast', ok(20), NOW).state;
    expect(flashDurationMs(walked, 'k-see-to-5', 'fast')).toBe(d4);
    expect(walked.skills['k-see-to-5']!.stages.fast!.status).toBe('practice');
    expect(walked.skills['k-see-to-5']!.stages.fast!.window).toEqual([]);
    const fast = play(walked, 'k-see-to-5', 'fast', ok(10), NOW).state;
    expect(fast.skills['k-see-to-5']!.stages.fast!.status).toBe('awaitingChecks');
    void d3;
  });
});
