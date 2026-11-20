import { describe, expect, it } from 'vitest';
import {
  RANGES,
  STEPS,
  SYMBOL_FORMS,
  confirmation,
  isSame,
  isTrap,
  lookAgain,
  pairFound,
  pairsList,
  pairsOf,
  partsOf,
  pickList,
  readSettings,
  rightChoice,
  valueOf,
  type Card,
  type Range,
  type Step,
} from './model';

const LISTS: { step: Step; range: Range }[] = STEPS.flatMap((step) => RANGES.map((range) => ({ step, range })));

/** Every number a card writes or stands for: its value and its parts. */
const numbersOf = (c: Card) => [valueOf(c), ...partsOf(c)];

function obeysRange(cards: readonly Card[], range: Range): void {
  for (const c of cards) {
    expect(valueOf(c)).toBeGreaterThanOrEqual(1);
    expect(valueOf(c)).toBeLessThanOrEqual(range);
  }
  const zeros = cards.flatMap(partsOf).filter((p) => p === 0).length;
  expect(zeros).toBeLessThanOrEqual(range === 10 ? 1 : 0);
}

describe('sameness, from the numbers', () => {
  it('a frame, a numeral, a bond and an equation are the same when they show one number', () => {
    const seven: Card[] = [
      { form: 'frame', n: 7 },
      { form: 'numeral', n: 7 },
      { form: 'bond', parts: [3, 4] },
      { form: 'equation', parts: [5, 2], order: 'total-first' },
    ];
    for (const a of seven) for (const b of seven) expect(isSame(a, b)).toBe(true);
    expect(isSame({ form: 'numeral', n: 7 }, { form: 'equation', parts: [7, 1], order: 'total-last' })).toBe(false);
  });

  it('a trap writes the top number as a part but shows another number', () => {
    expect(isTrap({ form: 'frame', n: 7 }, { form: 'equation', parts: [7, 1], order: 'total-last' })).toBe(true);
    expect(isTrap({ form: 'frame', n: 7 }, { form: 'bond', parts: [3, 4] })).toBe(false);
  });

  it('reads the equal sign "is the same as", plus for +, and and between a bond\'s parts', () => {
    expect(confirmation({ form: 'equation', parts: [3, 4], order: 'total-last' }, { form: 'numeral', n: 7 })).toBe('Yes. 3 plus 4 is the same as 7.');
    expect(confirmation({ form: 'bond', parts: [10, 4] }, { form: 'frame', n: 14 })).toBe('Yes. 10 and 4 is the same as 14.');
    expect(confirmation({ form: 'frame', n: 14 }, { form: 'bond', parts: [10, 4] })).toBe('Yes. 10 and 4 is the same as 14.');
    expect(confirmation({ form: 'frame', n: 7 }, { form: 'numeral', n: 7 })).toBe('Yes. They both show 7.');
    expect(pairFound({ form: 'bond', parts: [10, 4] }, { form: 'frame', n: 14 }, false)).toBe('Yes. 10 and 4 is the same as 14. Find two more cards that show the same number.');
    expect(pairFound({ form: 'bond', parts: [10, 4] }, { form: 'frame', n: 14 }, true)).toBe('Yes. 10 and 4 is the same as 14.');
    expect(lookAgain('pick')).toBe('Look at the counters. Which card shows the same number?');
  });

  it('reads its settings from the address, with plain defaults', () => {
    expect(readSettings(new URLSearchParams(''))).toEqual({ action: 'pick', step: 'counters', range: 10, totals: 'hidden', voice: 'on' });
    expect(readSettings(new URLSearchParams('action=pairs&step=symbols&range=20&totals=shown&voice=off'))).toEqual({ action: 'pairs', step: 'symbols', range: 20, totals: 'shown', voice: 'off' });
  });
});

describe.each(LISTS)('pick list ($step, range $range)', (list) => {
  const qs = pickList(list.step, list.range);

  it('has six questions, each with exactly one choice the same as the top card', () => {
    expect(qs).toHaveLength(6);
    for (const q of qs) expect(q.choices.filter((c) => isSame(q.top, c))).toHaveLength(1);
  });

  it('shows the right forms: a frame on top with symbol choices, or a symbol on top with the other symbol forms', () => {
    for (const q of qs) {
      if (list.step === 'counters') expect(q.top.form).toBe('frame');
      else expect(SYMBOL_FORMS).toContain(q.top.form);
      for (const c of q.choices) {
        expect(SYMBOL_FORMS).toContain(c.form);
        if (list.step === 'symbols') expect(c.form).not.toBe(q.top.form);
      }
    }
  });

  it('every other choice is within 2 of the top card or shares a part with it', () => {
    for (const q of qs) {
      const top = numbersOf(q.top);
      for (const c of q.choices) {
        if (isSame(q.top, c)) continue;
        const near = Math.abs(valueOf(c) - valueOf(q.top)) <= 2 || partsOf(c).some((p) => top.includes(p));
        expect(near, `${JSON.stringify(q.top)} / ${JSON.stringify(c)}`).toBe(true);
      }
    }
  });

  it('has a trap, every symbol form as the right choice, and the right choice in each of the three places', () => {
    expect(qs.some((q) => q.choices.some((c) => isTrap(q.top, c)))).toBe(true);
    const rights = qs.map((q) => q.choices[rightChoice(q)]!);
    for (const f of SYMBOL_FORMS) expect(rights.some((c) => c.form === f), f).toBe(true);
    expect(new Set(qs.map(rightChoice))).toEqual(new Set([0, 1, 2]));
  });

  it('writes equations both ways, total last and total first', () => {
    const orders = new Set(qs.flatMap((q) => [q.top, ...q.choices]).flatMap((c) => (c.form === 'equation' ? [c.order] : [])));
    expect(orders).toEqual(new Set(['total-last', 'total-first']));
  });

  it(`keeps to the range${list.range === 20 ? ', with a top number from 11 to 20 in at least four questions' : ''}`, () => {
    obeysRange(qs.flatMap((q) => [q.top, ...q.choices]), list.range);
    if (list.range === 20) expect(qs.filter((q) => valueOf(q.top) > 10).length).toBeGreaterThanOrEqual(4);
  });
});

describe.each(LISTS)('pairs list ($step, range $range)', (list) => {
  const boards = pairsList(list.step, list.range);

  it('has four boards of six cards, each with exactly three pairs and no card the same as two others', () => {
    expect(boards).toHaveLength(4);
    for (const b of boards) {
      expect(b.cards).toHaveLength(6);
      const pairs = pairsOf(b);
      expect(pairs).toHaveLength(3);
      expect(new Set(pairs.flat()).size).toBe(6);
    }
  });

  it('three different numbers on a board, two of them 1 apart', () => {
    for (const b of boards) {
      const values = [...new Set(b.cards.map(valueOf))].sort((x, y) => x - y);
      expect(values).toHaveLength(3);
      expect(values.some((v, i) => i > 0 && v - values[i - 1]! === 1)).toBe(true);
    }
  });

  it(list.step === 'counters' ? 'pairs one frame with one symbol card' : 'pairs two different symbol forms', () => {
    for (const b of boards) {
      for (const [i, j] of pairsOf(b)) {
        const forms = [b.cards[i]!.form, b.cards[j]!.form];
        if (list.step === 'counters') expect(forms.filter((f) => f === 'frame')).toHaveLength(1);
        else {
          for (const f of forms) expect(SYMBOL_FORMS).toContain(f);
          expect(forms[0]).not.toBe(forms[1]);
        }
      }
    }
  });

  it('never puts a pair side by side, and mixes where the pairs sit from board to board', () => {
    for (const b of boards) for (const [i, j] of pairsOf(b)) expect(j - i).toBeGreaterThan(1);
    const shapes = new Set(boards.map((b) => JSON.stringify(pairsOf(b))));
    expect(shapes.size).toBeGreaterThan(1);
  });

  it('keeps to the range', () => {
    obeysRange(boards.flatMap((b) => b.cards), list.range);
    if (list.range === 20) for (const b of boards) expect(new Set(b.cards.map(valueOf).filter((v) => v > 10)).size).toBeGreaterThanOrEqual(2);
  });
});
