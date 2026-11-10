/**
 * Behaviour of the mastery bar for simulated children answering at a steady
 * accuracy. This documents what the 9-of-10 window plus three delayed checks
 * does; the audit found a streak rule let a 50% child climb.
 *
 * Each simulated child:
 * 1. practises one skill stage (k-see-to-5, counters) for up to 40 questions;
 * 2. if the accuracy gate passed, plays one session a day for 28 days: any due
 *    delayed check first (DEFAULTS.checkLength questions), then 13 practice questions if the
 *    stage is back in practice after a slip.
 * Every answer is right with probability p, independently.
 */
import { describe, expect, it } from 'vitest';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { recordAnswer } from './record';
import { seededRng } from './rng';
import { createChildState, type ChildState } from './state';
import { answer, at } from './test-helpers';

const TRIALS = 4000;
const SKILL = 'k-see-to-5' as const;
const STAGE = 'counters' as const;

interface Outcome {
  gateWithin40: number;
  masteredGivenGate: number;
  masteredOverall: number;
  /** Mastered with no slip on the way: all three checks passed first time. */
  masteredNoSlipGivenGate: number;
}

function simulate(p: number, seed: number): Outcome {
  let gate = 0;
  let mastered = 0;
  let noSlip = 0;
  for (let t = 0; t < TRIALS; t++) {
    const rng = seededRng(seed * 100_003 + t);
    const status = (s: ChildState) => s.skills[SKILL]!.stages[STAGE]!.status;
    const day = (d: number) => at(2026, 1, 5 + d, 16);
    let s = createChildState('rex');
    for (let i = 0; i < 40 && status(s) === 'practice'; i++) {
      s = recordAnswer(s, answer(SKILL, STAGE, rng() < p), day(0)).state;
    }
    if (status(s) === 'practice') continue;
    gate++;
    for (let d = 1; d <= 28 && status(s) !== 'mastered'; d++) {
      const now = day(d);
      if (dueChecks(s, now).some((c) => c.skill === SKILL && c.stage === STAGE)) {
        for (let i = 0; i < DEFAULTS.checkLength; i++) s = recordAnswer(s, answer(SKILL, STAGE, rng() < p, { kind: 'check' }), now).state;
      }
      if (status(s) === 'practice') {
        for (let i = 0; i < 13; i++) s = recordAnswer(s, answer(SKILL, STAGE, rng() < p), now).state;
      }
    }
    if (status(s) === 'mastered') {
      mastered++;
      if (s.skills[SKILL]!.stages[STAGE]!.slips === 0) noSlip++;
    }
  }
  return {
    gateWithin40: gate / TRIALS,
    masteredGivenGate: gate === 0 ? 0 : mastered / gate,
    masteredOverall: mastered / TRIALS,
    masteredNoSlipGivenGate: gate === 0 ? 0 : noSlip / gate,
  };
}

describe('simulated children at steady accuracy', () => {
  const results = new Map<number, Outcome>();
  for (const p of [0.5, 0.7, 0.9]) results.set(p, simulate(p, Math.round(p * 10)));

  it('reports the numbers', () => {
    const rows = [...results].map(([p, r]) => ({
      accuracy: `${p * 100}%`,
      'gate within 40': r.gateWithin40.toFixed(3),
      'mastered | gate (28 days)': r.masteredGivenGate.toFixed(3),
      'mastered | gate, no slip': r.masteredNoSlipGivenGate.toFixed(3),
      'mastered overall': r.masteredOverall.toFixed(3),
    }));
    console.table(rows);
    expect(rows).toHaveLength(3);
  });

  it('a 50% child almost never passes the gate and almost never reaches mastered', () => {
    const r = results.get(0.5)!;
    expect(r.gateWithin40).toBeLessThan(0.15);
    expect(r.masteredOverall).toBeLessThan(0.005);
  });

  it('a 70% child sometimes passes the gate, and checks catch many of those', () => {
    const r = results.get(0.7)!;
    expect(r.gateWithin40).toBeGreaterThan(0.2);
    expect(r.gateWithin40).toBeLessThan(0.9);
    expect(r.masteredOverall).toBeLessThan(0.4);
    // Six-question checks at 5 of 6: about 0.42 per check, so very few pass all three first time.
    expect(r.masteredNoSlipGivenGate).toBeLessThan(0.15);
  });

  it('a 90% child nearly always passes the gate and usually reaches mastered', () => {
    const r = results.get(0.9)!;
    expect(r.gateWithin40).toBeGreaterThan(0.9);
    expect(r.masteredGivenGate).toBeGreaterThan(0.9);
    expect(r.masteredNoSlipGivenGate).toBeGreaterThan(0.55);
  });

  it('more accurate children do better at every step', () => {
    const [a, b, c] = [results.get(0.5)!, results.get(0.7)!, results.get(0.9)!];
    expect(a.gateWithin40).toBeLessThan(b.gateWithin40);
    expect(b.gateWithin40).toBeLessThan(c.gateWithin40);
    expect(a.masteredOverall).toBeLessThan(b.masteredOverall);
    expect(b.masteredOverall).toBeLessThan(c.masteredOverall);
  });
});
