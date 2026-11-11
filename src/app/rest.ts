/** Rest-card choices and the app's display timings (none of them flash durations). */
import type { Fact, Rng, SessionPlan } from '../engine';
import type { OffScreenKind } from '../voice';

/** A right answer's celebration stays on screen this long: under 2 seconds. */
export const CELEBRATION_MS = 1800;
/** After a second miss, the answer stays in view this long after it is said. */
export const SHOW_ANSWER_MS = 1200;
/** A neutral pause before the next question. */
export const MOVE_ON_MS = 400;
/** The egg wobbles this long before it hatches. */
export const HATCH_MS = 1400;

const KINDS: readonly OffScreenKind[] = ['fingers', 'cubes', 'grown-up'];

/** One off-screen prompt, using a fact from the session just played. */
export function pickOffScreen(plan: SessionPlan, rng: Rng): { kind: OffScreenKind; fact: Fact } {
  const facts = plan.steps.flatMap((s) => (s.type === 'question' ? [s.question.fact] : []));
  const fact = facts[Math.floor(rng() * facts.length)] ?? { kind: 'see', count: 5, target: 10 };
  const kind = KINDS[Math.floor(rng() * KINDS.length)]!;
  return { kind, fact };
}
