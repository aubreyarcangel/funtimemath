/**
 * The flight's sky: one thing, so a later flight can have a different one (slice 2 of issue #115).
 * Today there is one sky, the print's: near black with a soft grain, grey clouds, a rainbow.
 */
export interface Sky {
  /** The dome's colours, sRGB 0 to 1: overhead, and low down. */
  readonly top: readonly [number, number, number];
  readonly low: readonly [number, number, number];
  /** How many background stars, and the seed that scatters them. */
  readonly stars: number;
  readonly starSeed: number;
  /** The seed of the course (rules.ts, layoutCourse): where the stars, rings, clouds and hoops are. */
  readonly courseSeed: number;
  /** The clouds' tint (a hex colour). */
  readonly cloudTint: number;
}

/** The one sky of slice 1. */
export const PRINT_SKY: Sky = {
  top: [0.075, 0.065, 0.09],
  low: [0.13, 0.11, 0.14],
  stars: 1400,
  starSeed: 77,
  courseSeed: 2024,
  cloudTint: 0xffffff,
};
