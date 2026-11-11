import { describe, expect, it } from 'vitest';
import { NO_PICK, ONES_KEYS, TENS_KEYS, pickKey, pickTotal, type PadRow, type TensOnesPick } from './tens-ones-pad';

/** Taps in order from a fresh pick; every answer given along the way. */
function taps(list: readonly (readonly [PadRow, number])[], from: TensOnesPick = NO_PICK) {
  let pick = from;
  const answers: number[] = [];
  for (const [row, value] of list) {
    const out = pickKey(pick, row, value);
    pick = out.pick;
    if (out.answer !== null) answers.push(out.answer);
  }
  return { pick, answers };
}

describe('the tens and ones pad: picking', () => {
  it('has a complete tens row (10 to 90) and a complete ones row (0 to 9)', () => {
    expect(TENS_KEYS).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]);
    expect(ONES_KEYS).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('starts with nothing picked and no answer', () => {
    expect(NO_PICK).toEqual({ tens: null, ones: null, answered: false });
    expect(pickTotal(NO_PICK)).toBeNull();
  });

  it('answers tens + ones on the pick that completes the pair, in either order', () => {
    expect(taps([['tens', 90], ['ones', 4]]).answers).toEqual([94]);
    expect(taps([['ones', 4], ['tens', 90]]).answers).toEqual([94]);
    // A reversal cannot come from the order of the taps.
    expect(taps([['ones', 9], ['tens', 40]]).answers).toEqual([49]);
  });

  it('gives no answer while only one row is picked, however often it is tapped', () => {
    expect(taps([['tens', 30]]).answers).toEqual([]);
    expect(taps([['ones', 7], ['ones', 2], ['ones', 7]]).answers).toEqual([]);
    expect(taps([['tens', 30]]).pick).toEqual({ tens: 30, ones: null, answered: false });
    expect(pickTotal(taps([['tens', 30]]).pick)).toBeNull();
  });

  it('a second tap in the same row, before the pair is complete, changes that pick', () => {
    const { pick, answers } = taps([['tens', 80], ['tens', 90], ['ones', 4]]);
    expect(answers).toEqual([94]);
    expect(pick).toEqual({ tens: 90, ones: 4, answered: true });
    expect(taps([['ones', 3], ['ones', 4], ['tens', 90]]).answers).toEqual([94]);
  });

  it('answers exactly once: taps after the answer change nothing', () => {
    const done = taps([['tens', 90], ['ones', 4]]);
    const after = taps([['ones', 5], ['tens', 10], ['ones', 4]], done.pick);
    expect(after.answers).toEqual([]);
    expect(after.pick).toBe(done.pick);
    expect(pickTotal(done.pick)).toBe(94);
  });

  it('a fresh pick for the next question (or a fix) starts again from nothing', () => {
    const first = taps([['tens', 90], ['ones', 4]]);
    expect(first.pick.answered).toBe(true);
    const next = taps([['ones', 1], ['tens', 20]], NO_PICK);
    expect(next.answers).toEqual([21]);
  });

  it('every pair of keys gives its own total, once', () => {
    const seen = new Set<number>();
    for (const t of TENS_KEYS) {
      for (const o of ONES_KEYS) {
        const { answers } = taps([['tens', t], ['ones', o]]);
        expect(answers).toEqual([t + o]);
        seen.add(answers[0]!);
      }
    }
    expect(seen.size).toBe(90);
  });

  it('refuses a key that is not on its row', () => {
    expect(() => pickKey(NO_PICK, 'tens', 4)).toThrow(RangeError);
    expect(() => pickKey(NO_PICK, 'tens', 100)).toThrow(RangeError);
    expect(() => pickKey(NO_PICK, 'ones', 10)).toThrow(RangeError);
    expect(() => pickKey(NO_PICK, 'ones', 2.5)).toThrow(RangeError);
  });

  it('never changes the pick it is given', () => {
    const start: TensOnesPick = { tens: 60, ones: null, answered: false };
    pickKey(start, 'ones', 5);
    expect(start).toEqual({ tens: 60, ones: null, answered: false });
  });
});
