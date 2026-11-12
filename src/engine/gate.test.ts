// Rule book (docs/teaching/rules.md), held in this file: R24, R134: numerals are not offered until the counters stage has passed ("order rule"); R30: a second miss drops the item one stage, not the skill; R119, R120, R144: response time is recorded but changes nothing else.
import { describe, expect, it } from 'vitest';
import { factsForSkill, factKey } from './items';
import { unlockedGames } from './plan';
import { recordAnswer } from './record';
import { createChildState, isStageOffered } from './state';
import { answer, at, miss, ok, passAllGates, passGate, play } from './test-helpers';

const NOW = at(2026, 11, 10);

describe('a new profile', () => {
  it('kindergarten starts with only the first skill at the counters stage', () => {
    const s = createChildState('rex');
    expect(s.grade).toBe('K');
    expect(s.skills['k-see-to-5']!.stages.counters!.status).toBe('practice');
    expect(s.skills['k-see-to-5']!.stages.blank!.status).toBe('locked');
    expect(s.skills['k-see-6-to-10']!.stages.counters!.status).toBe('locked');
    expect(s.skills['g1-pairs-to-10']).toBeUndefined();
  });
});

describe('accuracy gate', () => {
  const start = createChildState('rex');
  const counters = (results: boolean[]) => play(start, 'k-see-to-5', 'counters', results, NOW).state;

  it('passes at 9 of the last 10 first tries', () => {
    const s = counters([false, ...ok(9)]);
    expect(s.skills['k-see-to-5']!.stages.counters!.status).toBe('awaitingChecks');
  });

  it('does not pass at 8 of 10', () => {
    const s = counters([false, true, false, ...ok(7)]);
    expect(s.skills['k-see-to-5']!.stages.counters!.status).toBe('practice');
  });

  it('does not pass before 10 answers, even if all are correct', () => {
    const s = counters(ok(9));
    expect(s.skills['k-see-to-5']!.stages.counters!.status).toBe('practice');
  });

  it('has no streak rule: misses anywhere in the window count the same', () => {
    expect(counters([...ok(5), false, ...ok(4)]).skills['k-see-to-5']!.stages.counters!.status).toBe(
      'awaitingChecks',
    );
    expect(counters([...ok(9), false]).skills['k-see-to-5']!.stages.counters!.status).toBe('awaitingChecks');
  });

  it('lets an old miss age out of the window', () => {
    const eight = counters([false, false, ...ok(8)]);
    expect(eight.skills['k-see-to-5']!.stages.counters!.status).toBe('practice');
    const nine = play(eight, 'k-see-to-5', 'counters', ok(1), NOW).state;
    expect(nine.skills['k-see-to-5']!.stages.counters!.status).toBe('awaitingChecks');
  });

  it('unlocks the next stage immediately, without waiting for delayed checks', () => {
    const s = counters(ok(10));
    expect(s.skills['k-see-to-5']!.stages.blank!.status).toBe('practice');
    expect(s.skills['k-see-to-5']!.stages.counters!.gatePassedDay).not.toBeNull();
  });

  it('unlocks skills once each prerequisite has passed its counters stage', () => {
    expect(start.skills['k-see-6-to-10']!.stages.counters!.status).toBe('locked');
    const t = passGate(start, 'k-see-to-5', 'counters', NOW);
    expect(t.skills['k-see-6-to-10']!.stages.counters!.status).toBe('practice');
    // Bond builder opens with two parts to the total (rules R105); the split follows it.
    expect(t.skills['k-join-to-5']!.stages.counters!.status).toBe('practice');
    expect(t.skills['k-split-to-5']!.stages.counters!.status).toBe('locked');
    const j = passGate(t, 'k-join-to-5', 'counters', NOW);
    expect(j.skills['k-split-to-5']!.stages.counters!.status).toBe('practice');
    // k-split-to-10 needs k-split-to-5 and k-join-to-10, which needs k-join-to-5 and k-see-6-to-10
    expect(j.skills['k-split-to-10']!.stages.counters!.status).toBe('locked');
    const u = passGate(passGate(j, 'k-split-to-5', 'counters', NOW), 'k-see-6-to-10', 'counters', NOW);
    expect(u.skills['k-join-to-10']!.stages.counters!.status).toBe('practice');
    expect(u.skills['k-split-to-10']!.stages.counters!.status).toBe('locked');
    expect(passGate(u, 'k-join-to-10', 'counters', NOW).skills['k-split-to-10']!.stages.counters!.status).toBe('practice');
  });

  it('opens Bond builder (and Match maker) for a fresh kindergarten child after k-see-to-5 counters', () => {
    expect(unlockedGames(start)).toEqual(['flash-frame']);
    const t = passGate(start, 'k-see-to-5', 'counters', NOW);
    expect(unlockedGames(t)).toEqual(['flash-frame', 'bond-builder', 'match-maker']);
  });

  it('a newly opened skill still starts at counters; numerals wait for its own counters gate', () => {
    const t = passGate(start, 'k-see-to-5', 'counters', NOW);
    expect(isStageOffered(t, 'k-join-to-5', 'counters')).toBe(true);
    expect(isStageOffered(t, 'k-join-to-5', 'numerals')).toBe(false);
  });

  it('does not let answers for a locked stage count', () => {
    const r = recordAnswer(start, answer('k-see-to-5', 'numerals', true), NOW);
    expect(r.scored).toBe(false);
    expect(r.state).toEqual(start);
  });
});

describe('first tries only', () => {
  it('a fixed second try still counts as a miss', () => {
    const start = createChildState('rex');
    const results = [false, false, ...ok(8)];
    const s = play(start, 'k-see-to-5', 'counters', results, NOW, 'practice', { secondTryCorrect: true }).state;
    expect(s.skills['k-see-to-5']!.stages.counters!.window.filter(Boolean)).toHaveLength(8);
    expect(s.skills['k-see-to-5']!.stages.counters!.status).toBe('practice');
  });

  it('response time is recorded but changes nothing else', () => {
    const start = createChildState('rex');
    const slow = play(start, 'k-see-to-5', 'counters', ok(10), NOW, 'practice', { responseMs: 60_000 }).state;
    const fast = play(start, 'k-see-to-5', 'counters', ok(10), NOW, 'practice', { responseMs: 300 }).state;
    const strip = (s: typeof slow) => JSON.parse(JSON.stringify(s, (k, v) => (k === 'recentResponseMs' ? [] : v)));
    expect(strip(slow)).toEqual(strip(fast));
    expect(slow.skills['k-see-to-5']!.stages.counters!.recentResponseMs).toContain(60_000);
  });
});

describe('voice gate', () => {
  const blankOpen = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);

  it('does not score a must-hear question answered while muted', () => {
    const r = play(blankOpen, 'k-see-to-5', 'blank', ok(10), NOW, 'practice', { muted: true });
    expect(r.scored).toBe(0);
    expect(r.state.skills['k-see-to-5']!.stages.blank!.window).toEqual([]);
    expect(r.state.skills['k-see-to-5']!.stages.blank!.status).toBe('practice');
  });

  it('scores a question that does not need hearing even when muted', () => {
    const r = play(createChildState('rex'), 'k-see-to-5', 'counters', ok(3), NOW, 'practice', { muted: true });
    expect(r.scored).toBe(3);
  });

  it('scores a must-hear question when sound is on', () => {
    const r = play(blankOpen, 'k-see-to-5', 'blank', ok(3), NOW);
    expect(r.scored).toBe(3);
  });
});

describe('second miss drops the item, not the skill', () => {
  const s0 = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
  const key = factKey(factsForSkill('k-see-to-5')[2]!);

  it('drops that item one stage after a second miss', () => {
    const r = recordAnswer(
      s0,
      answer('k-see-to-5', 'blank', false, { itemKey: key, secondTryCorrect: false }),
      NOW,
    );
    expect(r.state.itemDrops).toEqual([
      expect.objectContaining({ skill: 'k-see-to-5', itemKey: key, homeStage: 'blank', shownAt: 'counters' }),
    ]);
    // The skill's stages are unchanged.
    expect(r.state.skills['k-see-to-5']!.stages.blank!.status).toBe('practice');
    expect(r.state.skills['k-see-to-5']!.stages.counters!.status).toBe('awaitingChecks');
  });

  it('does not drop after a first miss that is then fixed', () => {
    const r = recordAnswer(s0, answer('k-see-to-5', 'blank', false, { itemKey: key, secondTryCorrect: true }), NOW);
    expect(r.state.itemDrops).toEqual([]);
  });

  it('cannot drop below the counters stage', () => {
    const r = recordAnswer(
      createChildState('rex'),
      answer('k-see-to-5', 'counters', false, { itemKey: key, secondTryCorrect: false }),
      NOW,
    );
    expect(r.state.itemDrops).toEqual([]);
  });

  it('returns the item to its stage after a correct first try at the lower stage', () => {
    const dropped = recordAnswer(
      s0,
      answer('k-see-to-5', 'blank', false, { itemKey: key, secondTryCorrect: false }),
      NOW,
    ).state;
    const back = recordAnswer(dropped, answer('k-see-to-5', 'counters', true, { itemKey: key }), NOW).state;
    expect(back.itemDrops).toEqual([]);
  });
});

describe('order rule: numerals only after counters', () => {
  it('numeral stages are not offered until the counters stage has passed', () => {
    let s = createChildState('rex');
    expect(isStageOffered(s, 'k-see-to-5', 'numerals')).toBe(false);
    expect(isStageOffered(s, 'k-see-to-5', 'missing')).toBe(false);
    s = passAllGates(s, 'k-see-to-5', ['counters', 'blank'], NOW);
    expect(isStageOffered(s, 'k-see-to-5', 'numerals')).toBe(true);
  });

  it('missing answers at the counters stage keep numerals closed', () => {
    const s = play(createChildState('rex'), 'k-see-to-5', 'counters', miss(3), NOW).state;
    expect(isStageOffered(s, 'k-see-to-5', 'numerals')).toBe(false);
  });
});
