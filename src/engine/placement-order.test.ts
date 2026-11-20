/**
 * A failed placement keeps the teaching order (review of issue #13): a skill
 * whose placement fails opens at counters only if its prerequisites are met;
 * otherwise it stays locked and opens by the usual unlock rule once they are.
 * The rule acts at the moment a placement fails; a save in which a failed
 * skill is already open loads with it still open (nothing re-locks on load).
 */
import { describe, expect, it } from 'vitest';
import { deserialize, serialize } from './persistence';
import { planSession } from './plan';
import { seededRng } from './rng';
import { getSkill, skillsForGrade, type SkillId } from './skills';
import { createChildState, type ChildState } from './state';
import { at, miss, ok, passGate, play } from './test-helpers';

const NOW = at(2026, 11, 10);
const status = (s: ChildState, id: SkillId) => s.skills[id]!.stages.counters!.status;
const fail = (s: ChildState, id: SkillId) => play(s, id, 'counters', miss(4), NOW, 'placement').state;
const pass = (s: ChildState, id: SkillId) => play(s, id, 'counters', ok(4), NOW, 'placement').state;

describe('a failed placement keeps the teaching order', () => {
  it('fails 21 to 50 and 51 to 100 before the teens settle: both stay locked', () => {
    let s = createChildState('sparkle');
    s = fail(s, 'k-see-21-to-50');
    s = fail(s, 'k-see-51-to-100');
    expect(s.skills['k-see-21-to-50']!.placement?.status).toBe('failed');
    expect(s.skills['k-see-51-to-100']!.placement?.status).toBe('failed');
    expect(status(s, 'k-see-21-to-50')).toBe('locked');
    expect(status(s, 'k-see-51-to-100')).toBe('locked');
  });

  it('then the teens pass placement: 21 to 50 opens at counters, 51 to 100 waits for it', () => {
    let s = createChildState('sparkle');
    for (const id of ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens'] as const) s = pass(s, id);
    s = fail(s, 'k-see-21-to-50');
    s = fail(s, 'k-see-51-to-100');
    expect(status(s, 'k-see-21-to-50')).toBe('practice');
    expect(status(s, 'k-see-51-to-100')).toBe('locked');
    s = passGate(s, 'k-see-21-to-50', 'counters', NOW);
    expect(status(s, 'k-see-51-to-100')).toBe('practice');
  });

  it('a grade 1 child who fails every Flash frame placement practises 21 to 50 before 51 to 100 is ever the focus', () => {
    let s = createChildState('sparkle');
    for (const def of skillsForGrade('K')) if (def.game === 'flash-frame') s = fail(s, def.id);
    const focus = (st: ChildState) => planSession(st, 'flash-frame', NOW, seededRng(1)).steps.flatMap((x) => (x.type === 'question' && x.meta.kind === 'practice' ? [x.question.skill] : []));
    // Only the first skill of the chain is open; each opens the next by passing counters.
    expect(skillsForGrade('K').filter((d) => d.game === 'flash-frame').map((d) => [d.id, status(s, d.id)])).toEqual([
      ['k-see-to-5', 'practice'],
      ['k-see-6-to-10', 'locked'],
      ['k-more-to-10', 'locked'],
      ['k-teens', 'locked'],
      ['k-see-21-to-50', 'locked'],
      ['k-see-51-to-100', 'locked'],
    ]);
    for (const id of ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens'] as const) s = passGate(s, id, 'counters', NOW);
    expect(status(s, 'k-see-51-to-100')).toBe('locked');
    expect(focus(s)).not.toContain('k-see-51-to-100');
    expect(focus(s)).toContain('k-see-21-to-50');
  });

  it('the existing chains too: failing 6 to 10 while 1 to 5 is still pending leaves it locked until 1 to 5 passes counters', () => {
    let s = createChildState('sparkle');
    s = fail(s, 'k-see-6-to-10');
    expect(status(s, 'k-see-6-to-10')).toBe('locked');
    s = fail(s, 'k-see-to-5');
    expect(status(s, 'k-see-to-5')).toBe('practice');
    expect(status(s, 'k-see-6-to-10')).toBe('locked');
    s = passGate(s, 'k-see-to-5', 'counters', NOW);
    expect(status(s, 'k-see-6-to-10')).toBe('practice');
  });

  it('a skill whose prerequisites are met opens at counters on a failed placement, as before', () => {
    let s = pass(createChildState('sparkle'), 'k-see-to-5');
    s = fail(s, 'k-see-6-to-10');
    expect(status(s, 'k-see-6-to-10')).toBe('practice');
    // A skill with no prerequisites always does.
    expect(status(fail(createChildState('sparkle'), 'k-see-to-5'), 'k-see-to-5')).toBe('practice');
  });

  it('a skill with two prerequisites waits for both (k-join-to-10: k-join-to-5 and k-see-6-to-10)', () => {
    expect(getSkill('k-join-to-10').prerequisites).toEqual(['k-join-to-5', 'k-see-6-to-10']);
    let s = pass(createChildState('sparkle'), 'k-join-to-5');
    s = fail(s, 'k-join-to-10');
    expect(status(s, 'k-join-to-10')).toBe('locked');
    s = pass(pass(s, 'k-see-to-5'), 'k-see-6-to-10');
    expect(status(s, 'k-join-to-10')).toBe('practice');
  });
});

describe('saves from before the rule load unchanged', () => {
  /** The shape the old rule wrote: both skills of a chain failed and open at counters, the first not through its gate. */
  function oldShape(): ChildState {
    let s = createChildState('sparkle');
    s = fail(s, 'k-see-to-5');
    s = fail(s, 'k-see-6-to-10');
    s = fail(s, 'k-see-21-to-50');
    s = fail(s, 'k-see-51-to-100');
    const open = (st: ChildState, id: SkillId): ChildState => {
      const rec = st.skills[id]!;
      return { ...st, skills: { ...st.skills, [id]: { ...rec, stages: { ...rec.stages, counters: { ...rec.stages.counters!, status: 'practice' } } } } };
    };
    return ['k-see-6-to-10', 'k-see-21-to-50', 'k-see-51-to-100'].reduce((st, id) => open(st, id as SkillId), s);
  }

  it('already-open failed skills stay open: nothing re-locks on load', () => {
    const before = oldShape();
    expect(status(before, 'k-see-6-to-10')).toBe('practice');
    const loaded = deserialize(serialize(before));
    for (const id of ['k-see-to-5', 'k-see-6-to-10', 'k-see-21-to-50', 'k-see-51-to-100'] as const) expect(status(loaded, id), id).toBe('practice');
    expect(loaded.skills).toEqual(before.skills);
  });

  it('a save holding a full placement set still marked pending is settled on load by the new rule (it was locked, so nothing open is closed)', () => {
    const s = createChildState('sparkle');
    const raw = JSON.parse(serialize(s));
    raw.skills['k-see-51-to-100'].placement = { status: 'pending', results: [false, false, false, false], day: null, track: null };
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.skills['k-see-51-to-100']!.placement?.status).toBe('failed');
    expect(status(loaded, 'k-see-51-to-100')).toBe('locked');
  });
});
