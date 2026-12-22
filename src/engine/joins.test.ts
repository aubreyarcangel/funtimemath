// Rule book (docs/teaching/rules.md), held in this file: R136, R137: a double is never the first bond a child meets; R141: the first question about a bond asks the total from two parts (result unknown).
/**
 * Bond builder asks two parts for the total before it asks for a missing part
 * (docs/teaching/rules.md R103 to R105: the result unknown first). The total
 * from two parts is its own skill in each range, before the split skill of
 * that range; the split opens once the join's counters stage has passed its
 * gate, as every prerequisite does. A double is never the first bond a child
 * meets in a stage (R68, R137).
 */
import { describe, expect, it } from 'vitest';
import { GAMES, SKILLS, buildQuestion, createChildState, deserialize, factsForSkill, finishSession, getSkill, planSession, recordAnswer, seededRng, serialize, type Fact } from './index';
import { at, passGate, stagesAt } from './test-helpers';

const NOW = at(2026, 11, 11);
const ids = () => SKILLS.map((d) => d.id);
const isOpen = (s: ReturnType<typeof createChildState>, id: string) => Object.values(s.skills[id as 'k-join-to-5']!.stages).some((r) => r.status !== 'locked');

describe('two parts to the total come first', () => {
  it('a join skill in each range comes before the split skill of that range', () => {
    expect(ids().indexOf('k-join-to-5')).toBeLessThan(ids().indexOf('k-split-to-5'));
    expect(ids().indexOf('k-join-to-10')).toBeLessThan(ids().indexOf('k-split-to-10'));
    for (const id of ['k-join-to-5', 'k-join-to-10'] as const) {
      const d = getSkill(id);
      expect([d.grade, d.game, d.speed], id).toEqual(['K', 'bond-builder', false]);
    }
    expect(getSkill('k-join-to-5').frame).toBe('five-frame');
    expect(getSkill('k-join-to-10').frame).toBe('ten-frame');
    expect(getSkill('k-join-to-5').prerequisites).toEqual(['k-see-to-5']);
    expect(getSkill('k-split-to-5').prerequisites).toEqual(['k-join-to-5']);
    expect(getSkill('k-join-to-10').prerequisites).toEqual(['k-join-to-5', 'k-see-6-to-10']);
    expect(getSkill('k-split-to-10').prerequisites).toEqual(['k-split-to-5', 'k-join-to-10']);
  });

  it('every join fact is two parts of at least 1, totals 2 to 5 and 6 to 10; every stage asks the total', () => {
    const totals = (id: 'k-join-to-5' | 'k-join-to-10') => factsForSkill(id).map((f) => (f.kind === 'join' ? f.a + f.b : NaN));
    expect(Math.min(...totals('k-join-to-5'))).toBe(2);
    expect(Math.max(...totals('k-join-to-5'))).toBe(5);
    expect(Math.min(...totals('k-join-to-10'))).toBe(6);
    expect(Math.max(...totals('k-join-to-10'))).toBe(10);
    for (const id of ['k-join-to-5', 'k-join-to-10'] as const) {
      for (const f of factsForSkill(id)) {
        if (f.kind !== 'join') throw new Error('not a join');
        expect(f.a).toBeGreaterThanOrEqual(1);
        expect(f.b).toBeGreaterThanOrEqual(1);
        for (const stage of getSkill(id).stages) expect(buildQuestion({ skill: id, stage, fact: f, flashMs: 1000 }).expected).toEqual([f.a + f.b]);
      }
    }
  });

  it('for a kindergarten child Bond builder opens with the join, and the split follows once the join passes counters', () => {
    let s = createChildState('rex');
    s = passGate(s, 'k-see-to-5', 'counters', NOW);
    expect(isOpen(s, 'k-join-to-5')).toBe(true);
    expect(isOpen(s, 'k-split-to-5')).toBe(false);
    s = passGate(s, 'k-join-to-5', 'counters', NOW);
    expect(isOpen(s, 'k-split-to-5')).toBe(true);
  });
});

describe('a double is not the first bond a child meets (R68, R137)', () => {
  const isDouble = (f: Fact) => (f.kind === 'join' ? f.a === f.b : f.kind === 'bond' ? f.part * 2 === f.total : false);
  it('the first question of a bond or join stage never answered is not a double', () => {
    let s = createChildState('rex');
    s = passGate(s, 'k-see-to-5', 'counters', NOW);
    for (let seed = 1; seed <= 200; seed++) {
      const plan = planSession(s, 'bond-builder', NOW, seededRng(seed));
      const first = plan.steps.find((st) => st.type === 'question' && st.question.skill === 'k-join-to-5');
      expect(first && first.type === 'question' && isDouble(first.question.fact), `seed ${seed}`).toBe(false);
    }
  });

  it('still plans, with no double first, when the random source only ever draws a double', () => {
    const alwaysFirst = () => 0; // the first k-join-to-5 fact is 1 + 1
    expect(isDouble(factsForSkill('k-join-to-5')[0]!)).toBe(true);
    const rex = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    for (const s of [rex, createChildState('sparkle')]) {
      const plan = planSession(s, 'bond-builder', NOW, alwaysFirst);
      const first = plan.steps.find((st) => st.type === 'question' && st.question.skill === 'k-join-to-5');
      expect(first?.type === 'question' && isDouble(first.question.fact), s.grade).toBe(false);
    }
  });

  /**
   * A seeded simulation through the real planner and recordAnswer: many new
   * kindergarten and grade 1 children, and old saves, play sessions of every
   * game for a month of days, right or wrong at random. Whatever kind the
   * question is (placement, warm-up, check or practice), the first question a
   * child is ever shown on a stage of a bond or join skill is not a double.
   * The one exception is an item brought back one stage lower after two
   * misses: the child has met that very item already.
   */
  const firstShownNotDouble = (start: () => ReturnType<typeof createChildState>, seeds: number) => {
    let checked = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      const rng = seededRng(seed * 7919);
      let s = start();
      const shown = new Set<string>();
      for (let day = 0; day < 30; day++) {
        const now = at(2026, 11, 12 + day, 16);
        for (const game of GAMES) {
          const plan = planSession(s, game, now, rng);
          for (const st of plan.steps) {
            if (st.type !== 'question') continue;
            const { question: q, meta } = st;
            const key = `${q.skill}|${q.stage}`;
            if (!shown.has(key) && meta.droppedFrom === null && factsForSkill(q.skill).some((f) => !isDouble(f))) {
              checked++;
              expect(isDouble(q.fact), `seed ${seed}, day ${day}, ${meta.kind} ${key} ${q.itemKey}`).toBe(false);
            }
            shown.add(key);
            const ok = rng() < 0.75;
            s = recordAnswer(
              s,
              { skill: q.skill, stage: q.stage, itemKey: q.itemKey, firstTryCorrect: ok, ...(ok || !meta.hints ? {} : { secondTryCorrect: rng() < 0.5 }), kind: meta.kind, muted: false, responseMs: 1500 },
              now,
            ).state;
          }
          s = finishSession(s, game, now).state;
        }
      }
    }
    return checked;
  };

  it('in placement, warm-up, checks and practice, for new kindergarten children', () => {
    expect(firstShownNotDouble(() => createChildState('rex'), 40)).toBeGreaterThan(0);
  });

  it('in placement, warm-up, checks and practice, for new grade 1 children', () => {
    expect(firstShownNotDouble(() => createChildState('sparkle'), 40)).toBeGreaterThan(0);
  }, 20_000);

  it('for a grade 1 child, the very first placement question of every bond or join skill is not a double', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const plan = planSession(createChildState('sparkle'), 'bond-builder', NOW, seededRng(seed));
      const seen = new Set<string>();
      for (const st of plan.steps) {
        if (st.type !== 'question' || seen.has(st.question.skill)) continue;
        seen.add(st.question.skill);
        expect(st.meta.kind, `seed ${seed}`).toBe('placement');
        expect(isDouble(st.question.fact), `seed ${seed} ${st.question.skill} ${st.question.itemKey}`).toBe(false);
      }
      expect(seen.size).toBeGreaterThan(0);
    }
  }, 20_000);

  it('for old saves: a grade 1 save from before the joins, and a kindergarten save with the split open', () => {
    const g1 = () => {
      const raw = JSON.parse(serialize(createChildState('sparkle')));
      delete raw.skills['k-join-to-5'];
      delete raw.skills['k-join-to-10'];
      return deserialize(JSON.stringify(raw));
    };
    const k = () => {
      let s = createChildState('rex');
      s = passGate(s, 'k-see-to-5', 'counters', NOW);
      // Split 1 to 5 open, in a save from before the joins: it holds no record of them.
      const raw = JSON.parse(serialize(stagesAt(s, 'k-split-to-5', { kind: 'open' }, NOW, ['counters'])));
      delete raw.skills['k-join-to-5'];
      delete raw.skills['k-join-to-10'];
      return deserialize(JSON.stringify(raw));
    };
    expect(firstShownNotDouble(g1, 25)).toBeGreaterThan(0);
    expect(firstShownNotDouble(k, 25)).toBeGreaterThan(0);
  }, 20_000);
});

describe('saves from before the joins load', () => {
  it('a kindergarten save with the split open loads without quarantine; the join is filled in and open, the split stays open', () => {
    let s = createChildState('rex');
    s = passGate(s, 'k-see-to-5', 'counters', NOW);
    const raw = JSON.parse(serialize(s));
    delete raw.skills['k-join-to-5'];
    delete raw.skills['k-join-to-10'];
    raw.skills['k-split-to-5'].stages.counters.status = 'practice';
    raw.skills['k-split-to-5'].stages.counters.window = [true, false, true];
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.skills['k-split-to-5']!.stages.counters!.window).toEqual([true, false, true]);
    expect(loaded.skills['k-split-to-5']!.stages.counters!.status).toBe('practice');
    expect(isOpen(loaded, 'k-join-to-5')).toBe(true);
    expect(isOpen(loaded, 'k-join-to-10')).toBe(false);
  });

  it('a grade 1 save places the joins it never answered, as it places every kindergarten skill', () => {
    const raw = JSON.parse(serialize(createChildState('sparkle')));
    delete raw.skills['k-join-to-5'];
    delete raw.skills['k-join-to-10'];
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.skills['k-join-to-5']!.placement?.status).toBe('pending');
    expect(loaded.skills['k-join-to-10']!.placement?.status).toBe('pending');
  });
});
