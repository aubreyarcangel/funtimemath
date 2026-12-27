import { describe, expect, it } from 'vitest';
import { BRIDGE_RESULT, buildQuestion, factsForSkill } from './items';
import { SKILLS } from './skills';

const own = SKILLS.filter((s) => s.game === 'bridge-builder');

describe('two ways to make a total (docs/teaching/bridge-builder.md)', () => {
  it('within 10 with 2 planks, then to 20 with 2 or 3, each with the planks laid and then as numbers only', () => {
    expect(own.map((s) => [s.id, s.grade, s.prerequisites])).toEqual([
      ['k-bridge-to-10', 'K', ['k-split-to-10']],
      ['g1-bridge-to-20', '1', ['k-bridge-to-10', 'g1-add-across-10']],
    ]);
    for (const s of own) expect([s.stages, s.speed, s.frame], s.id).toEqual([['counters', 'numerals'], false, null]);
  });
  it('asks every gap once', () => {
    expect(own.map((s) => factsForSkill(s.id).map((f) => (f.kind === 'bridge' ? [f.gap, f.most] : f)))).toEqual([
      [5, 6, 7, 8, 9, 10].map((g) => [g, 2]),
      [11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((g) => [g, 3]),
    ]);
  });
  it('asks for a bridge that fits, then for another; nothing flashes and nothing is a frame', () => {
    const q = buildQuestion({ skill: 'k-bridge-to-10', stage: 'numerals', fact: { kind: 'bridge', gap: 8, most: 2 }, flashMs: 1500 });
    expect([q.expected, q.frame, q.flashMs]).toEqual([[BRIDGE_RESULT.fits, BRIDGE_RESULT.fits], null, null]);
  });
});
