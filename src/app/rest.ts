/** Rest-card choices and the app's display timings (none of them flash durations). */
import type { Fact, Rng, SessionPlan } from '../engine';
import { offScreenKinds, type OffScreenKind } from '../voice';

/*
 * A screen that shows worked maths (a celebration, or the answer shown after a second miss) stays
 * until its line has been said, then holds (owner decision, 2026-11-12, issue #33). "Said" is the
 * later of the line's real end and its estimated spoken length (`spokenMsEstimate`), heard or not,
 * so the time never rests on the device's speech events alone and the sound off is about as long
 * as the sound on. The hold grows with how much maths is on screen (`holdMs`).
 */

/*
 * There is no separate minimum: the shortest celebration line ("2 and 3 make 5.", estimated 1350 ms)
 * with its hold already stays 1950 ms, longer than the 1.8 s its burst and bounces take.
 */
/** A celebration showing one piece of maths stays this long after its line has been said. */
export const CELEBRATION_HOLD_MS = 600;
/** After a second miss, the answer showing one piece of maths stays this long after it is said. */
export const SHOW_ANSWER_MS = 1200;
/** Each further piece of maths on screen (a bond, a written step) adds this to the hold. */
export const HOLD_PER_PIECE_MS = 700;

/** The hold after a line: `base` for one piece of maths, and HOLD_PER_PIECE_MS for each further piece. */
export function holdMs(base: number, pieces: number): number {
  return base + HOLD_PER_PIECE_MS * Math.max(0, pieces - 1);
}
/** A neutral pause before the next question. */
export const MOVE_ON_MS = 400;
/** The egg wobbles this long before it hatches. */
export const HATCH_MS = 1400;

/** One off-screen prompt, using a fact from the session just played. */
export function pickOffScreen(plan: SessionPlan, rng: Rng): { kind: OffScreenKind; fact: Fact } {
  const facts = plan.steps.flatMap((s) => (s.type === 'question' ? [s.question.fact] : []));
  const fact = facts[Math.floor(rng() * facts.length)] ?? { kind: 'see', count: 5, target: 10 };
  const kinds = offScreenKinds(fact);
  const kind = kinds[Math.floor(rng() * kinds.length)]!;
  return { kind, fact };
}
