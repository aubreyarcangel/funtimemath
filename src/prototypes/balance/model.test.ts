import { describe, expect, it } from 'vitest';
import { ACTIONS, RANGES, STEPS, blankSide, isSame, listFor, numberKeys, solutions, startKind, tilt, total, totals, type Question, type Range } from './model';
import { confirmation, lookAgain, prompt } from './words';

const each = ACTIONS.flatMap((action) => STEPS.flatMap((step) => RANGES.map((range) => ({ action, step, range, list: listFor(action, step, range) }))));
const name = (c: { action: string; step: string; range: number }) => `${c.action}/${c.step}/${c.range}`;
const parts = (q: Question) => q.sides.flatMap((s) => s.filter((p): p is number => p !== null));
/** Each side's total once solved (make) or as given (judge); make/counters uses the fixed side's total twice. */
function solvedTotals(q: Question): readonly number[] {
  const fill = blankSide(q) === null ? null : (solutions(q, numberKeys(20))[0] ?? null);
  return totals(q, fill).map((t) => t ?? -1);
}

describe('the fixed lists', () => {
  it('there are 18 lists of six questions', () => {
    expect(each).toHaveLength(18);
    for (const c of each) expect(c.list, name(c)).toHaveLength(6);
  });

  it('every number and every total stays within the range; addition only (no part below 0)', () => {
    for (const c of each) {
      for (const q of c.list) {
        for (const p of parts(q)) expect(p, name(c)).toBeGreaterThanOrEqual(0);
        for (const t of solvedTotals(q)) {
          expect(t, name(c)).toBeGreaterThanOrEqual(1);
          expect(t, name(c)).toBeLessThanOrEqual(c.range);
        }
        if (q.start !== undefined) expect(q.start, name(c)).toBeLessThanOrEqual(c.range);
      }
    }
  });

  it('range 20 uses totals 11 to 20 at least four times in six', () => {
    for (const c of each.filter((x) => x.range === 20)) {
      expect(c.list.filter((q) => solvedTotals(q).every((t) => t >= 11)).length, name(c)).toBeGreaterThanOrEqual(4);
    }
  });

  it('each side is one or two parts', () => {
    for (const c of each) for (const q of c.list) for (const s of q.sides) expect([1, 2], name(c)).toContain(s.length);
  });
});

describe('judge lists', () => {
  const judge = each.filter((c) => c.action === 'judge');

  it('have no blank, three same and three not the same, not alternating, and a not-same pair 1 apart', () => {
    for (const c of judge) {
      expect(c.list.every((q) => blankSide(q) === null), name(c)).toBe(true);
      const same = c.list.map((q) => isSame(q));
      expect(same.filter(Boolean), name(c)).toHaveLength(3);
      expect(same.every((s, i) => i === 0 || s !== same[i - 1]), name(c)).toBe(false);
      expect(
        c.list.some((q) => {
          const [a, b] = totals(q, null);
          return Math.abs(a! - b!) === 1;
        }),
        name(c),
      ).toBe(true);
    }
  });

  it('at the equations step: an identity, a total first, two with an operation on both sides, and a trap', () => {
    for (const c of judge.filter((x) => x.step === 'equations')) {
      const [first, second] = [(q: Question) => q.sides[0], (q: Question) => q.sides[1]];
      expect(c.list.some((q) => first(q).length === 1 && second(q).length === 1 && isSame(q)), `${name(c)} identity`).toBe(true);
      expect(c.list.some((q) => first(q).length === 1 && second(q).length === 2), `${name(c)} total first`).toBe(true);
      expect(c.list.filter((q) => first(q).length === 2 && second(q).length === 2).length, `${name(c)} both sides`).toBeGreaterThanOrEqual(2);
      // The trap: the number straight after "=" is the first side's total, and it is not true.
      expect(c.list.some((q) => q.sides[1][0] === total(q.sides[0]) && q.sides[1].length === 2 && !isSame(q)), `${name(c)} trap`).toBe(true);
    }
  });

  it('range 20 equations hold the make-ten forms and the near miss', () => {
    const list = listFor('judge', 'equations', 20);
    const has = (a: readonly number[], b: readonly number[]) => list.some((q) => JSON.stringify(q.sides) === JSON.stringify([a, b]));
    expect(has([8, 6], [10, 4])).toBe(true);
    expect(has([14], [10, 4])).toBe(true);
    expect(has([8, 6], [10, 5])).toBe(true);
  });
});

describe('make lists', () => {
  const make = each.filter((c) => c.action === 'make');

  it('every question has exactly one solving number, and it is on the number keys', () => {
    for (const c of make) {
      for (const q of c.list) {
        expect(blankSide(q), name(c)).not.toBeNull();
        expect(q.sides.flat().filter((p) => p === null), name(c)).toHaveLength(1);
        const keys = numberKeys(c.range);
        expect(solutions(q, keys), name(c)).toHaveLength(1);
        // No number off the keys solves it either.
        expect(solutions(q, Array.from({ length: 200 }, (_, i) => i - 100)), name(c)).toEqual(solutions(q, keys));
      }
    }
  });

  it('the blank or the child’s pan is on the first side in three questions and on the second in three', () => {
    for (const c of make) expect(c.list.filter((q) => blankSide(q) === 0), name(c)).toHaveLength(3);
  });

  it('at the counters step the child’s pan is the whole side and starts with fewer in three, more in three', () => {
    for (const c of make.filter((x) => x.step === 'counters')) {
      for (const q of c.list) expect(q.sides[blankSide(q)!], name(c)).toEqual([null]);
      const kinds = c.list.map(startKind);
      expect(kinds.filter((k) => k === 'add'), name(c)).toHaveLength(3);
      expect(kinds.filter((k) => k === 'take'), name(c)).toHaveLength(3);
    }
  });

  it('range 20 equations hold the make-ten forms', () => {
    const list = listFor('make', 'equations', 20);
    expect(list.some((q) => JSON.stringify(q.sides) === JSON.stringify([[9, 5], [10, null]]))).toBe(true);
    expect(list.some((q) => q.sides[0].length === 1 && JSON.stringify(q.sides[1]) === JSON.stringify([10, null]))).toBe(true);
  });
});

describe('truth and the beam', () => {
  it('the beam stays flat when the totals are the same and goes down on the side with more', () => {
    expect(tilt(7, 7)).toBe('flat');
    expect(tilt(8, 7)).toBe('first');
    expect(tilt(6, 7)).toBe('second');
  });

  it('truth is worked out from the numbers, the blank filled', () => {
    const q: Question = { sides: [[7], [4, null]] };
    expect(isSame(q)).toBe(false);
    expect(isSame(q, 3)).toBe(true);
    expect(isSame(q, 2)).toBe(false);
    expect(totals(q, 5)).toEqual([7, 9]);
    expect(isSame({ sides: [[3, 4], [5, 2]] })).toBe(true);
    expect(isSame({ sides: [[3, 2], [5, 1]] })).toBe(false);
  });

  it('the number keys are 0 to 10, or 0 to 20 for range 20', () => {
    expect(numberKeys(5)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(numberKeys(10 as Range)).toHaveLength(11);
    expect(numberKeys(20)).toHaveLength(21);
  });
});

describe('words', () => {
  const lines = each.flatMap((c) => c.list.flatMap((q) => {
    const fill = blankSide(q) === null ? null : solutions(q, numberKeys(c.range))[0]!;
    return [prompt(c.action, c.step, q), lookAgain(c.action, c.step, q), confirmation(c.step, q, fill)];
  }));

  it('read "=" as "is the same as", never "makes", "equals" or "the answer is", and never point by side', () => {
    for (const l of lines) expect(l).not.toMatch(/\b(makes|equals?|answer|left|right|wrong|incorrect|oops|clever|smart|less|bigger|smaller)\b/i);
  });

  it('read equations aloud', () => {
    expect(prompt('make', 'equations', { sides: [[7], [4, null]] })).toBe('7 is the same as 4 plus what?');
    expect(prompt('judge', 'equations', { sides: [[3, 4], [5, 2]] })).toBe('Is this true? 3 plus 4 is the same as 5 plus 2.');
    expect(lookAgain('judge', 'equations', { sides: [[2, 2], [4, 1]] })).toBe('Look at the scale. Is this true? 2 plus 2 is the same as 4 plus 1.');
    expect(confirmation('equations', { sides: [[3, 4], [5, 2]] }, null)).toBe('Yes. 3 plus 4 is the same as 5 plus 2.');
    expect(confirmation('equations', { sides: [[2, 3], [4]] }, null)).toBe('Yes. 2 plus 3 is not the same as 4.');
    expect(confirmation('counters', { sides: [[2], [4]] }, null)).toBe('Yes. They are not the same.');
  });

  it('say no number at the counters step', () => {
    for (const c of each.filter((x) => x.step === 'counters')) {
      for (const q of c.list) expect(prompt(c.action, c.step, q) + confirmation(c.step, q, null)).not.toMatch(/\d/);
    }
  });
});
