/**
 * Rules of docs/teaching/rules.md that are about the shape of the skill model and the flash
 * schedule, held by tests of their own (the coverage map is in docs/fidelity/README.md, section 12).
 */
import { describe, expect, it } from 'vitest';
import { DEFAULTS } from './config';
import { flashDurationMs, shortestFlashIndex, stageFlashes, stepFlash } from './flash';
import { factsForSkill, type Fact } from './items';
import { SKILLS, getSkill, type SkillId } from './skills';
import { createChildState, newStageRecord } from './state';

/** Every skill that must have passed before `id` can open, however far back. */
function ancestors(id: SkillId, seen = new Set<SkillId>()): Set<SkillId> {
  for (const p of getSkill(id).prerequisites) {
    if (!seen.has(p)) {
      seen.add(p);
      ancestors(p, seen);
    }
  }
  return seen;
}

describe('every way to make a number (R66)', () => {
  const splits = SKILLS.filter((s) => factsForSkill(s.id).some((f) => f.kind === 'bond'));
  const joins = SKILLS.filter((s) => factsForSkill(s.id).some((f) => f.kind === 'join'));

  it('there are split skills and join skills to hold to it', () => {
    expect(splits.length).toBeGreaterThanOrEqual(3);
    expect(joins.length).toBeGreaterThanOrEqual(2);
  });

  /**
   * The totals a skill is meant to cover, from the skill model: up to what its frame holds, and from just above the
   * next smaller skill of the same kind and grade (or from 2, the first total with two parts).
   */
  const CAPACITY: Readonly<Record<string, number>> = { 'five-frame': 5, 'ten-frame': 10, 'two-ten-frames': 20 };
  const holds = (s: { readonly frame: string | null }) => CAPACITY[s.frame ?? '']!;
  const statedTotals = (id: SkillId, kind: 'bond' | 'join'): number[] => {
    const me = getSkill(id);
    const same = SKILLS.filter((s) => s.grade === me.grade && s.game === me.game && factsForSkill(s.id).some((f) => f.kind === kind));
    const smaller = same.filter((s) => holds(s) < holds(me)).map((s) => holds(s));
    const lo = smaller.length ? Math.max(...smaller) + 1 : 2;
    return Array.from({ length: holds(me) - lo + 1 }, (_, i) => lo + i);
  };

  for (const s of splits) {
    it(`${s.id}: every total in its range is asked, and for each total every part from 1 to the total less 1 (a part of 0 may be asked too)`, () => {
      const parts = new Map<number, Set<number>>();
      for (const f of factsForSkill(s.id) as readonly Extract<Fact, { kind: 'bond' }>[]) {
        parts.set(f.total, (parts.get(f.total) ?? new Set()).add(f.part));
      }
      const totals = statedTotals(s.id, 'bond');
      expect(totals.length, 'the skill states a range').toBeGreaterThan(0);
      for (const total of totals) {
        expect(parts.has(total), `total ${total} is asked`).toBe(true);
        for (let part = 1; part < total; part++) expect(parts.get(total)!.has(part), `total ${total}, part ${part}`).toBe(true);
      }
    });
  }

  for (const s of joins) {
    it(`${s.id}: every total in its range is asked, and for each every pair of parts of at least 1, in both orders`, () => {
      const pairs = new Map<number, Set<string>>();
      for (const f of factsForSkill(s.id) as readonly Extract<Fact, { kind: 'join' }>[]) {
        pairs.set(f.a + f.b, (pairs.get(f.a + f.b) ?? new Set()).add(`${f.a}+${f.b}`));
      }
      const totals = statedTotals(s.id, 'join');
      expect(totals.length, 'the skill states a range').toBeGreaterThan(0);
      for (const total of totals) {
        expect(pairs.has(total), `total ${total} is asked`).toBe(true);
        for (let a = 1; a < total; a++) expect(pairs.get(total)!.has(`${a}+${total - a}`), `${a}+${total - a}`).toBe(true);
      }
    });
  }
});

describe('the order his grade placement implies (R93, R94, R99, R107 to R109)', () => {
  it('R93: all the ways to make 10 are a kindergarten skill', () => {
    const k = SKILLS.filter((s) => s.grade === 'K' && factsForSkill(s.id).some((f) => f.kind === 'bond' && f.total === 10));
    expect(k.map((s) => s.id)).toContain('k-split-to-10');
  });

  it('R94: teens are a kindergarten skill', () => {
    expect(getSkill('k-teens').grade).toBe('K');
  });

  it('R107, R108: adding across 10 waits for teens and for breaking a number into two parts', () => {
    const before = ancestors('g1-add-across-10');
    expect(before.has('k-teens')).toBe(true);
    expect(before.has('g1-pairs-to-10')).toBe(true);
  });

  it('R109: make ten within 20 comes before make ten within 100', () => {
    expect(getSkill('g1-next-ten').prerequisites).toContain('g1-add-across-10');
    expect(ancestors('g1-add-across-next-ten').has('g1-add-across-10')).toBe(true);
  });

  it('R99: adding within 100, with the next ten, is grade 1 and comes after adding across 10 (later in the year)', () => {
    const within100 = SKILLS.filter((s) => factsForSkill(s.id).some((f) => f.kind === 'next-ten' || f.kind === 'add-across'));
    expect(within100.map((s) => s.id)).toEqual(expect.arrayContaining(['g1-next-ten', 'g1-add-across-next-ten']));
    for (const s of within100) {
      expect(s.grade, s.id).toBe('1');
      expect(ancestors(s.id).has('g1-add-across-10'), s.id).toBe(true);
    }
  });
});

describe('the flash schedule (R115, R116, R118)', () => {
  const durations = DEFAULTS.flashDurationsMs as readonly number[];

  it('R118: the first flash is 3 seconds, and the schedule only shortens', () => {
    expect(durations[0]).toBe(3000);
    for (let i = 1; i < durations.length; i++) expect(durations[i]!, `step ${i}`).toBeLessThan(durations[i - 1]!);
  });

  it('R116: half a second is the end of the schedule, never its start', () => {
    expect(durations[0]).toBeGreaterThan(500);
    expect(durations[durations.length - 1]).toBe(500);
  });

  it('R116: the shortest flash is half a second, and for the quantities past 20 one second (never half a second)', () => {
    const quantities = ['k-see-21-to-50', 'k-see-51-to-100'];
    for (const s of SKILLS.filter((s) => s.stages.some((st) => stageFlashes(s.id, st)))) {
      expect(durations[shortestFlashIndex(s.id)], s.id).toBe(quantities.includes(s.id) ? 1000 : 500);
    }
  });

  const flashing = SKILLS.flatMap((s) => s.stages.filter((st) => stageFlashes(s.id, st)).map((st) => [s.id, st] as const));

  it('there are flashing skill stages to hold to it', () => {
    expect(flashing.length).toBeGreaterThan(3);
  });

  for (const [id, stage] of flashing) {
    it(`${id} ${stage}: a new child's first flash is 3000 ms, and right answers only ever shorten it, to the skill's floor`, () => {
      expect(flashDurationMs(createChildState('rex'), id, stage)).toBe(3000);
      const floor = shortestFlashIndex(id);
      let rec = newStageRecord('practice');
      let previous = rec.flashIndex;
      for (let i = 0; i < 60; i++) {
        rec = stepFlash(rec, true, floor);
        expect(rec.flashIndex, `after ${i + 1} right answers`).toBeGreaterThanOrEqual(previous);
        expect(rec.flashIndex).toBeLessThanOrEqual(floor);
        previous = rec.flashIndex;
      }
      expect(previous).toBe(floor);
    });
  }
});
