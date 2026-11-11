/**
 * A repeat tap cannot answer the next part (app.md, "Pad guard").
 *
 * When a tap answers one part of a question (or a first try), the next pad can
 * appear at once under the child's finger: with reduced motion the 0 to 20 pad
 * replaces the 0 to 10 pad, and in Flash frame "how many more" follows "how
 * many" on a pad of the same size. A quick double tap would then answer the
 * next part (or the fix) by accident, and count as a wrong try.
 *
 * So after a key answers, the pads ignore taps until every press that was down
 * at that moment (a finger, or a key held on a keyboard) has been released, and
 * for `PAD_GUARD_MS` after that. Only a press the app saw arms it: a tap with
 * no press behind it (an assistive click) is never held back. This is not a
 * time limit on answers: it only drops a tap that lands before the next
 * question could have been heard, and the pad answers the next tap as usual.
 * Pure: the clock is passed in.
 */

/** How long after the answering press is released the next pad ignores taps. About a double tap's gap. */
export const PAD_GUARD_MS = 400;
/** A press counts as the one behind an answer only if it began this recently. */
export const PRESS_WINDOW_MS = 1000;

export interface PadGuard {
  /** A finger or key went down (pointerdown, keydown); `id` tells presses apart. */
  pressed(id: string): void;
  /** That finger or key came up (pointerup, pointercancel, keyup). */
  released(id: string): void;
  /** A key just answered: hold back the next pad's taps. */
  answered(): void;
  /** Whether a tap on a pad now counts. */
  accepts(): boolean;
}

export function createPadGuard(now: () => number): PadGuard {
  const held = new Set<string>();
  let lastPress = -Infinity;
  /** Presses still to be released, and when the last of them was. */
  let guard: { readonly waitFor: Set<string>; releasedAt: number | null } | null = null;
  return {
    pressed(id) {
      held.add(id);
      lastPress = now();
    },
    released(id) {
      held.delete(id);
      if (!guard || guard.releasedAt !== null) return;
      guard.waitFor.delete(id);
      if (guard.waitFor.size === 0) guard.releasedAt = now();
    },
    answered() {
      if (now() - lastPress > PRESS_WINDOW_MS) {
        guard = null;
        return;
      }
      const waitFor = new Set(held);
      guard = { waitFor, releasedAt: waitFor.size === 0 ? now() : null };
    },
    accepts() {
      if (!guard) return true;
      if (guard.releasedAt === null || now() - guard.releasedAt < PAD_GUARD_MS) return false;
      guard = null;
      return true;
    },
  };
}
