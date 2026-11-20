/**
 * A repeat tap cannot answer the next part (app.md, "Pad guard").
 *
 * When a tap answers one part of a question (or a first try), the next pad can
 * appear at once under the child's finger: in Make-ten mover's five and five
 * the 0 to 20 pad replaces the 0 to 10 pad (where a group moves, it is first
 * highlighted for a moment with no pad, even with reduced motion), in Flash frame "how many more" follows "how many"
 * on a pad of the same size, and after a wrong first try (in all three games)
 * the fix is asked on the same pad. A quick double tap would then answer the
 * next part (or the fix) by accident, and count as a wrong try.
 *
 * The rule looks only at the press behind a tap (a finger, or Enter or Space on
 * a keyboard; the most recent one that is still down or came up less than
 * `PAD_GUARD_MS` ago), and at where the tap lands:
 * - a press that began before the answer (the answering finger or key itself,
 *   or a key still held and repeating) is held back;
 * - a press that began less than `PAD_GUARD_MS` after the answer and lands on
 *   the same spot as the answering tap is held back (the second tap of a double
 *   tap lands where the first did);
 * - any other tap is accepted: a press that began `PAD_GUARD_MS` or more after
 *   the answer, a quick tap on another key (a child who knows both numbers, or
 *   corrects at once), and a tap when no press is held (an assistive click
 *   with no finger or key still down or just up).
 * Nothing is held back more than `GUARD_AT_MOST_MS` after the answer, whatever
 * is held. If the clock steps back, the guard and any press that by the clock
 * began in the future are taken as over, so the bound holds either way.
 *
 * The invariant, by construction: from any reachable state, a new deliberate
 * press that starts at least `PAD_GUARD_MS` after the last answer is accepted.
 * A new press is always the most recent one, so nothing left over can stand in
 * for it, whatever releases were lost. Lost releases (a key down when the
 * window lost focus, a touch cut off by a system gesture) are cleared besides:
 * `releaseAll` on blur, page hide and visibility change, `released` on
 * pointercancel and lostpointercapture.
 *
 * Only a press the app saw arms it: an answer with no press in the last
 * `PRESS_WINDOW_MS` is never guarded. This is not a time limit on answers: it
 * only drops a tap that lands before the next question could have been heard,
 * and the pad answers the next tap as usual. Pure: the clock is passed in.
 */

/** How long after an answer a newly begun press on the same spot is still taken for a repeat tap. About a double tap's gap. */
export const PAD_GUARD_MS = 400;
/** A press counts as the one behind an answer only if it began this recently. */
export const PRESS_WINDOW_MS = 1000;
/** The hard bound: no tap is held back this long after an answer, whatever is held. */
export const GUARD_AT_MOST_MS = 6000;

export interface PadGuard {
  /** A finger or an activating key went down (pointerdown; keydown of Enter or Space); `id` tells presses apart. */
  pressed(id: string): void;
  /** That finger or key came up (pointerup, pointercancel, lostpointercapture, keyup). */
  released(id: string): void;
  /** Every press is over: the window lost focus or the page was hidden. */
  releaseAll(): void;
  /** A key just answered. */
  answered(): void;
  /** Whether a tap on a pad key now counts. `sameSpot`: it lands where the answering tap did (assume so when unknown). */
  accepts(sameSpot?: boolean): boolean;
}

interface Press {
  readonly start: number;
  /** When it came up, or null while it is down. */
  end: number | null;
}

export function createPadGuard(now: () => number): PadGuard {
  const presses = new Map<string, Press>();
  let lastPress = -Infinity;
  /** When the last guarded answer was. */
  let guardAt: number | null = null;

  /** The press behind a tap now: the most recently begun of those still down or just up. */
  const behind = (t: number): Press | null => {
    for (const [id, p] of presses) {
      // A press that, by the clock, began (or ended) in the future is stale: the clock stepped back.
      const stale = t < p.start || (p.end !== null && t < p.end);
      if (stale || (p.end !== null ? t - p.end >= PAD_GUARD_MS : t - p.start >= GUARD_AT_MOST_MS)) presses.delete(id);
    }
    let latest: Press | null = null;
    for (const p of presses.values()) if (!latest || p.start >= latest.start) latest = p;
    return latest;
  };

  return {
    pressed(id) {
      const t = now();
      presses.delete(id);
      presses.set(id, { start: t, end: null });
      lastPress = t;
    },
    released(id) {
      const p = presses.get(id);
      if (p && p.end === null) p.end = now();
    },
    releaseAll() {
      presses.clear();
    },
    answered() {
      const t = now();
      guardAt = t - lastPress > PRESS_WINDOW_MS ? null : t;
    },
    accepts(sameSpot = true) {
      if (guardAt === null) return true;
      const t = now();
      // The bound holds whichever way the clock moves: a clock that stepped back to before the answer ends the guard too.
      if (t < guardAt || t - guardAt >= GUARD_AT_MOST_MS) {
        guardAt = null;
        return true;
      }
      const p = behind(t);
      if (!p) return true;
      if (p.start <= guardAt) return false;
      return !(sameSpot && p.start < guardAt + PAD_GUARD_MS);
    },
  };
}
