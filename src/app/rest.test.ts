import { describe, expect, it } from 'vitest';
import { createChildState, planSession, seededRng } from '../engine';
import { dinosaurs, unicorns } from '../theme/themes';
import { hatchlingOrder } from '../theme';
import { APP_PROFILES, rosterFor } from './profiles';
import { CELEBRATION_MS, pickOffScreen } from './rest';

describe('rest card', () => {
  it('the off-screen prompt uses maths from the session just played', () => {
    const plan = planSession(createChildState('rex'), 'flash-frame', 0, seededRng(3));
    const facts = plan.steps.flatMap((s) => (s.type === 'question' ? [s.question.fact] : []));
    const kinds = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const pick = pickOffScreen(plan, seededRng(seed));
      expect(facts).toContainEqual(pick.fact);
      kinds.add(pick.kind);
    }
    expect([...kinds].sort()).toEqual(['cubes', 'fingers', 'grown-up']);
  });

  it('a celebration lasts under 2 seconds', () => {
    expect(CELEBRATION_MS).toBeLessThan(2000);
  });
});

describe('app profiles', () => {
  it('Rex plays with dinosaurs and Sparkle with unicorns, by nickname only', () => {
    expect(APP_PROFILES.map((p) => [p.id, p.nickname, p.theme.id])).toEqual([
      ['rex', 'Rex', 'dinosaurs'],
      ['sparkle', 'Sparkle', 'unicorns'],
    ]);
  });

  it('a theme’s roster lists its hatchlings in hatching order', () => {
    expect(rosterFor(dinosaurs).hatchlings).toEqual(hatchlingOrder(dinosaurs).map((c) => c.id));
    expect(rosterFor(unicorns).mastery).toEqual(unicorns.masteryCreatures.map((c) => c.id));
  });
});
