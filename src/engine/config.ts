/**
 * Every tunable number in the skill model, in one place.
 *
 * These are design judgement and starting values (docs/design.md §2, §7);
 * they are meant to be tuned by watching the children. Changing a number here
 * is fine; changing the shape of a rule (window plus calendar-day checks) needs
 * a new ADR (docs/adr/0002).
 */
export const DEFAULTS = {
  /** Accuracy gate: how many recent scored first tries are looked at. */
  windowSize: 10,
  /** Accuracy gate: how many of the window must be correct. */
  passCount: 9,
  /** Delayed checks fall due this many calendar days after the gate day. */
  checkOffsetsDays: [1, 3, 7],
  /** Questions in one delayed check. */
  checkLength: 6,
  /** First-try correct answers needed to pass a delayed check. */
  checkPassCount: 5,
  /** Questions in one grade 1 placement set, and in a skill's opening questions at the faster pace. */
  placementLength: 4,
  /** First-try correct answers needed to pass a placement set. */
  placementPassCount: 3,
  /** Most skills whose opening questions one session asks: they are unhelped, so there is room left for practice. */
  maxOpeningsPerSession: 2,
  /** Below this many right of the last `windowSize` first tries, a skill counts as a struggle (bringing back a mark is suggested). */
  struggleBelow: 7,
  /** Questions in a session, inclusive bounds. */
  sessionLength: { min: 12, max: 15 },
  /** Flash display durations, longest first. Only the picture is timed. */
  flashDurationsMs: [3000, 2000, 1500, 1000, 500],
  /** Step to a shorter flash after this many correct of the last `of` at the current duration. */
  flashStepDown: { correct: 5, of: 5 },
  /** Step back to a longer flash after this many misses in the last `of` at the current duration. */
  flashStepUp: { misses: 2, of: 3 },
  /**
   * Most delayed checks woven into one session. One 6-question check alternates
   * with 6 to 9 other questions in a 12-15 question session.
   */
  maxChecksPerSession: 1,
  /** In the practice part of a session, every Nth question is review. */
  reviewEvery: 3,
  /** A prerequisite skill counts as met once this stage has passed its accuracy gate. */
  prerequisiteStage: 'counters',
} as const;

export type Defaults = typeof DEFAULTS;
