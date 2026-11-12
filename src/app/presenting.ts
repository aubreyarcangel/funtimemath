/**
 * What the app does for a game's presentation steps (session runner
 * `PresentStep`), before a question is asked:
 * - `tap`: say the step's line; the tap opens only once that line has
 *   finished (heard, or unheard: then at once). A tap during the line does
 *   nothing and does not cut it off. A repeat closes it again until the
 *   repeated line has finished.
 * - `wait`: complete the step `ms` after the picture is painted, or at once
 *   with reduced motion (nothing moves, so nothing is waited for; the step
 *   still runs, so the route through the runner is the same). A `still` wait
 *   (a group highlighted before it moves) is a still picture, not a movement:
 *   it is held for its `ms` with reduced motion too.
 *
 * Effects are tied to an effect run: a result for a cancelled run does nothing.
 * The app wires this to its speech, timers and runner; it decides nothing else.
 */
import type { PresentStep } from '../session';
import type { Utterance } from '../voice';

export interface PresentingDeps {
  /** Say a step's line; resolves once it (or a repeat that replaced it) has finished, whatever the outcome. */
  readonly sayLine: (line: Utterance) => Promise<unknown>;
  /** Run once what was just rendered has been painted. */
  readonly afterPaint: (fn: () => void) => void;
  /** Run after `ms`, unless the effects are cancelled first. */
  readonly later: (ms: number, fn: () => void) => void;
  /** Whether effect run `run` is still the current one. */
  readonly still: (run: number) => boolean;
  /** The current step is done: tell the runner. */
  readonly presented: () => void;
  /** The viewer asked for reduced motion (prefers-reduced-motion). */
  readonly reducedMotion: () => boolean;
}

export interface Presenting {
  /** Run the effects of entering `step`, with its line (if any), for effect run `run`. */
  enter(step: PresentStep, line: Utterance | null, run: number): void;
  /** The step's line was said again (the repeat button); `finished` resolves when it has. */
  lineRepeated(finished: Promise<unknown>, run: number): void;
  /** The child tapped the picture. Completes a tap step that is open; returns whether it did. */
  tap(step: PresentStep | null): boolean;
  /** Shut the tap: the effects were cancelled (a new phase, a hidden page, another screen). */
  close(): void;
}

export function createPresenting(deps: PresentingDeps): Presenting {
  let tapOpen = false;
  const openWhenFinished = (finished: Promise<unknown>, run: number) => {
    tapOpen = false;
    void finished.then(() => {
      if (deps.still(run)) tapOpen = true;
    });
  };
  return {
    enter(step, line, run) {
      tapOpen = false;
      if (step.kind === 'tap') {
        if (line) openWhenFinished(deps.sayLine(line), run);
        else tapOpen = true;
        return;
      }
      if (line) void deps.sayLine(line);
      if (deps.reducedMotion() && !step.still) {
        // Completed at once, but not from inside the effects that entered it.
        void Promise.resolve().then(() => {
          if (deps.still(run)) deps.presented();
        });
        return;
      }
      deps.afterPaint(() =>
        deps.later(step.ms, () => {
          if (deps.still(run)) deps.presented();
        }),
      );
    },
    lineRepeated(finished, run) {
      openWhenFinished(finished, run);
    },
    tap(step) {
      if (step?.kind !== 'tap' || !tapOpen) return false;
      tapOpen = false;
      deps.presented();
      return true;
    },
    close() {
      tapOpen = false;
    },
  };
}
