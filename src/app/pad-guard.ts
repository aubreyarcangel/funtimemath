/**
 * A repeat tap cannot answer the next part (app.md, "Pad guard").
 *
 * When a tap answers one part of a question (or a first try), the next pad can
 * appear at once under the child's finger: with reduced motion the 0 to 20 pad
 * replaces the 0 to 10 pad, in Flash frame "how many more" follows "how many"
 * on a pad of the same size, and after a wrong first try (in all three games)
 * the fix is asked on the same pad. A quick double tap would then answer the
 * next part (or the fix) by accident, and count as a wrong try.
 *
 * The rule looks only at the press behind a tap (a finger or a key; the most
 * recent one that is still down or came up less than `PAD_GUARD_MS` ago):
 * - a press that began before the answer (a finger or key still down when it
 *   answered, or the answering press itself) is held back while it lasts;
 * - a press that began less than `PAD_GUARD_MS` after the answer is held back
 *   (the second tap of a double tap);
 * - any other tap is accepted: a press that began `PAD_GUARD_MS` or more after
 *   the answer, and a tap with no press behind it (an assistive click).
 * After a wrong first try only a tap on the same key is held back: the fix is
 * asked on the same pad, so a repeat tap lands on that key, and a child who
 * corrects at once on another key is not ignored.
 *
 * The invariant, by construction: from any reachable state, a new deliberate
 * press that starts at least `PAD_GUARD_MS` after the last answer is accepted.
 * A new press is always the most recent one, so nothing left over can stand in
 * for it, whatever presses were lost. Lost releases (a key down when the window
 * lost focus, a touch cut off by a system gesture) are cleared besides, so they
 * cannot hold back a tap with no press behind it: `releaseAll` on blur, page
 * hide and visibility change, `released` on pointercancel and
 * lostpointercapture, and any press down longer than `HELD_AT_MOST_MS` is
 * forgotten.
 *
 * Only a press the app saw arms it: an answer with no press in the last
 * `PRESS_WINDOW_MS` is never guarded. This is not a time limit on answers: it
 * only drops a tap that lands before the next question could have been heard,
 * and the pad answers the next tap as usual. Pure: the clock is passed in.
 */

/** How long after an answer a newly begun press is still taken for a repeat tap. About a double tap's gap. */
export const PAD_GUARD_MS = 400;
/** A press counts as the one behind an answer only if it began this recently. */
export const PRESS_WINDOW_MS = 1000;
/** A press down longer than this is forgotten: its release was lost (no child holds a key this long to answer). */
export const HELD_AT_MOST_MS = 10_000;

/** How an answer went on: to a new part or question, or to the fix on the same pad. */
export type AnsweredHow = { readonly fix: false } | { readonly fix: true; readonly key: string };

export interface PadGuard {
  /** A finger or key went down (pointerdown, keydown); `id` tells presses apart. */
  pressed(id: string): void;
  /** That finger or key came up (pointerup, pointercancel, lostpointercapture, keyup). */
  released(id: string): void;
  /** Every press is over: the window lost focus or the page was hidden. */
  releaseAll(): void;
  /** A key just answered. `how.fix`: it was a wrong first try, and `how.key` the key that gave it. */
  answered(how?: AnsweredHow): void;
  /** Whether a tap on a pad key (`key` tells keys apart within a pad) now counts. */
  accepts(key?: string): boolean;
}

interface Press {
  readonly start: number;
  /** When it came up, or null while it is down. */
  end: number | null;
}

export function createPadGuard(now: () => number): PadGuard {
  const presses = new Map<string, Press>();
  let lastPress = -Infinity;
  /** The last guarded answer: when, and (after a wrong first try) the only key held back. */
  let guard: { readonly at: number; readonly onlyKey: string | null } | null = null;

  /** Forgets presses that can no longer stand behind a tap. */
  const prune = (t: number) => {
    for (const [id, p] of presses) {
      if (p.end !== null ? t - p.end >= PAD_GUARD_MS : t - p.start > HELD_AT_MOST_MS) presses.delete(id);
    }
  };

  /** The press behind a tap now: the most recently begun of those still down or just up. */
  const behind = (t: number): Press | null => {
    prune(t);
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
    answered(how = { fix: false }) {
      const t = now();
      guard = t - lastPress > PRESS_WINDOW_MS ? null : { at: t, onlyKey: how.fix ? how.key : null };
    },
    accepts(key) {
      if (!guard) return true;
      const t = now();
      const p = behind(t);
      if (!p) return true;
      const repeat = p.start < guard.at + PAD_GUARD_MS;
      if (!repeat) return true;
      return guard.onlyKey !== null && key !== guard.onlyKey;
    },
  };
}
