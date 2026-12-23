import { describe, expect, it } from 'vitest';
import { CUT_RESULT, buildQuestion, factsForSkill, type Fact } from './items';
import { SKILLS } from './skills';

type Cut = Extract<Fact, { kind: 'cut' }>;
const own = SKILLS.filter((s) => s.game === 'equal-cuts');

describe('equal parts (docs/teaching/equal-cuts.md)', () => {
  it('bars, then squares, then circles, at one stage, each waiting for the one before', () => {
    expect(own.map((s) => [s.id, s.grade, s.prerequisites])).toEqual([
      ['k-cut-bars', 'K', ['k-split-to-5']],
      ['k-cut-squares', 'K', ['k-cut-bars']],
      ['g1-cut-circles', '1', ['k-cut-squares']],
    ]);
    for (const s of own) expect([s.stages, s.speed, s.frame], s.id).toEqual([['counters'], false, null]);
  });

  it('each skill asks one shape in 2, 3 and 4 parts at every size, each fact with a key of its own', () => {
    for (const s of own) {
      const facts = factsForSkill(s.id) as readonly Cut[];
      expect(new Set(facts.map((f) => f.shape)).size).toBe(1);
      expect(new Set(facts.map((f) => `${f.parts}/${f.size}`)).size).toBe(9);
      expect(new Set(facts.map((fact) => buildQuestion({ skill: s.id, stage: 'counters', fact, flashMs: 1500 }).itemKey)).size).toBe(9);
    }
  });

  it('asks for equal cuts, then for the name of a part; nothing flashes and nothing is a frame', () => {
    const q = buildQuestion({ skill: 'k-cut-bars', stage: 'counters', fact: { kind: 'cut', shape: 'bar', parts: 3, size: 1 }, flashMs: 1500 });
    expect([q.expected, q.frame, q.flashMs]).toEqual([[CUT_RESULT.equal, 3], null, null]);
  });
});
