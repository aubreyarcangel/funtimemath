/**
 * Each sky's big moment, as plain logic every sky shares (kept apart from sky.ts, which imports the skies).
 */
import { FLY_S } from './rules';
import type { SkyContext, SkyMoment } from './sky';

/**
 * Each sky's big moment: one thing of its own the tiger flies past or through in the middle of the flying, between
 * the two boost hoops, from MOMENT_AT seconds into the flying for MOMENT_S. Like the rest of the sky it keeps out of
 * where the tiger can be steered, catches nothing and shows no number; it happens whatever the child does.
 */
export const MOMENT_AT = 10.5;
export const MOMENT_S = 6;

/** Seconds into the flying when the tiger's body is at world `z` (it moves on at a fixed speed). */
export function flownAt(ctx: Pick<SkyContext, 'fromZ' | 'toZ'>, z: number): number {
  return ((z - ctx.fromZ) / (ctx.toZ - ctx.fromZ)) * FLY_S;
}

/**
 * Follows a sky's moment through one part: how many seconds into it the tiger is now (null before it, and in the run-up,
 * the leap and the landing), and its sound once, as it begins.
 */
export function momentClock(ctx: Pick<SkyContext, 'fromZ' | 'toZ' | 'wonder'>) {
  let begun = false;
  return {
    /** A new part: the moment has not begun. */
    reset() {
      begun = false;
    },
    at(m: SkyMoment): number | null {
      if (!m.flying) return null;
      const s = flownAt(ctx, m.tiger.z) - MOMENT_AT;
      if (s < 0) return null;
      if (!begun) {
        begun = true;
        ctx.wonder();
      }
      return s;
    },
  };
}

/** Where the moment is along the way: the world z the tiger's body is at `s` seconds into it. */
export function momentZ(ctx: Pick<SkyContext, 'fromZ' | 'toZ'>, s: number): number {
  return ctx.fromZ + ((MOMENT_AT + s) / FLY_S) * (ctx.toZ - ctx.fromZ);
}
