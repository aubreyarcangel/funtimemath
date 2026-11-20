/**
 * Many ways (throwaway prototype, issue 122): one number shown in different forms, as cards on a table.
 * Pure: no DOM. A card stores only numbers and a form; whether two cards are the same is always worked out
 * from the numbers here, never stored. Fixed lists: six pick questions and four pairs boards for each step
 * and range.
 *
 * The words are placeholders, kept plain. "=" is read "is the same as", "+" is read "plus", and a bond's two
 * parts are joined with "and". Nothing here points by side; the screen points with the gold highlight.
 */
import { choice, type Choices } from '../shared/query';

export type Form = 'frame' | 'bond' | 'equation' | 'numeral';
export const SYMBOL_FORMS: readonly Form[] = ['bond', 'equation', 'numeral'];

/** Total last (3 + 4 = ▢) or total first (▢ = 3 + 4). */
export type Order = 'total-last' | 'total-first';

export type Card =
  | { readonly form: 'frame' | 'numeral'; readonly n: number }
  | { readonly form: 'bond'; readonly parts: readonly [number, number] }
  | { readonly form: 'equation'; readonly parts: readonly [number, number]; readonly order: Order };

export interface PickQuestion {
  readonly top: Card;
  readonly choices: readonly [Card, Card, Card];
}

export interface Board {
  /** Six cards in reading order: three across, two down (two across, three down on a tall screen). */
  readonly cards: readonly Card[];
}

export type Action = 'pick' | 'pairs';
export type Step = 'counters' | 'symbols';
export type Range = 10 | 20;
export type Totals = 'hidden' | 'shown';
export type VoiceSetting = 'on' | 'off';

export const ACTIONS: readonly Action[] = ['pick', 'pairs'];
export const STEPS: readonly Step[] = ['counters', 'symbols'];
export const RANGES: readonly Range[] = [10, 20];
export const TOTALS: readonly Totals[] = ['hidden', 'shown'];
export const VOICES: readonly VoiceSetting[] = ['on', 'off'];

export interface Settings {
  readonly action: Action;
  readonly step: Step;
  readonly range: Range;
  readonly totals: Totals;
  readonly voice: VoiceSetting;
}

export function readSettings(query: Choices): Settings {
  return {
    action: choice(query, 'action', ACTIONS, 'pick'),
    step: choice(query, 'step', STEPS, 'counters'),
    range: choice(query, 'range', RANGES, 10),
    totals: choice(query, 'totals', TOTALS, 'hidden'),
    voice: choice(query, 'voice', VOICES, 'on'),
  };
}

export function settingsQuery(s: Settings): Record<string, string> {
  return { action: s.action, step: s.step, range: String(s.range), totals: s.totals, voice: s.voice };
}

// ---------- Cards and sameness

/** The number a card shows. */
export function valueOf(card: Card): number {
  return card.form === 'bond' || card.form === 'equation' ? card.parts[0] + card.parts[1] : card.n;
}

/** The parts written on a card (none on a frame or a numeral). */
export function partsOf(card: Card): readonly number[] {
  return card.form === 'bond' || card.form === 'equation' ? card.parts : [];
}

/** Two cards are the same when they show the same number. */
export function isSame(a: Card, b: Card): boolean {
  return valueOf(a) === valueOf(b);
}

/** A choice that is not the same but has the top card's number written as one of its parts (top 7; 7 + 1). */
export function isTrap(top: Card, c: Card): boolean {
  return !isSame(top, c) && partsOf(c).includes(valueOf(top));
}

/** Which choice is the same as the top card (exactly one, in every list). */
export function rightChoice(q: PickQuestion): number {
  return q.choices.findIndex((c) => isSame(q.top, c));
}

/** The pairs on a board, as positions: each pair is two cards that show the same number. */
export function pairsOf(board: Board): [number, number][] {
  const out: [number, number][] = [];
  board.cards.forEach((a, i) => {
    board.cards.forEach((b, j) => {
      if (i < j && isSame(a, b)) out.push([i, j]);
    });
  });
  return out;
}

// ---------- Words

/** A card read aloud: "7", "3 plus 4" (equation) or "3 and 4" (bond). */
export function readCard(card: Card): string {
  if (card.form === 'equation') return `${card.parts[0]} plus ${card.parts[1]}`;
  if (card.form === 'bond') return `${card.parts[0]} and ${card.parts[1]}`;
  return String(card.n);
}

export const PROMPT: Readonly<Record<Action, string>> = {
  pick: 'Which card shows the same number?',
  pairs: 'Find two cards that show the same number.',
};

/** After a choice that is not the same: point at the counters, then the question again. */
export function lookAgain(action: Action): string {
  return `Look at the counters. ${PROMPT[action]}`;
}

/**
 * After two cards that are the same: a plain confirmation of what is true. A card with parts is read first
 * ("3 plus 4 is the same as 7"), so the sentence ends on the number.
 */
export function confirmation(a: Card, b: Card): string {
  const swap = partsOf(a).length === 0 && partsOf(b).length > 0;
  const [x, y] = swap ? [readCard(b), readCard(a)] : [readCard(a), readCard(b)];
  return x === y ? `Yes. They both show ${x}.` : `Yes. ${x} is the same as ${y}.`;
}

/** After a pair is found on a board: the confirmation, then (while pairs remain) the way forward. */
export function pairFound(a: Card, b: Card, boardDone: boolean): string {
  return boardDone ? confirmation(a, b) : `${confirmation(a, b)} Find two more cards that show the same number.`;
}

// ---------- The fixed lists

const F = (n: number): Card => ({ form: 'frame', n });
const N = (n: number): Card => ({ form: 'numeral', n });
const B = (a: number, b: number): Card => ({ form: 'bond', parts: [a, b] });
/** An equation, total last: a + b = ▢. */
const E = (a: number, b: number): Card => ({ form: 'equation', parts: [a, b], order: 'total-last' });
/** An equation, total first: ▢ = a + b. */
const Ef = (a: number, b: number): Card => ({ form: 'equation', parts: [a, b], order: 'total-first' });
const q = (top: Card, a: Card, b: Card, c: Card): PickQuestion => ({ top, choices: [a, b, c] });

const PICK: Readonly<Record<Step, Readonly<Record<Range, readonly PickQuestion[]>>>> = {
  counters: {
    10: [
      q(F(5), B(2, 3), N(4), E(3, 3)),
      q(F(7), N(8), E(7, 1), Ef(3, 4)),
      q(F(4), E(3, 2), N(4), B(2, 1)),
      q(F(9), B(4, 4), B(5, 4), N(10)),
      q(F(6), E(4, 2), N(7), B(3, 4)),
      q(F(8), B(8, 2), Ef(2, 7), N(8)),
    ],
    20: [
      q(F(14), B(10, 4), N(15), E(9, 4)),
      q(F(12), N(13), E(12, 1), Ef(9, 3)),
      q(F(16), E(8, 7), N(16), B(10, 5)),
      q(F(8), B(4, 5), E(6, 2), N(10)),
      q(F(13), E(8, 5), N(14), B(10, 4)),
      q(F(18), N(17), Ef(10, 9), N(18)),
    ],
  },
  symbols: {
    10: [
      q(N(6), B(3, 3), E(6, 1), B(2, 2)),
      q(B(4, 3), N(8), N(7), Ef(4, 4)),
      q(E(5, 4), B(5, 3), N(10), B(6, 3)),
      q(Ef(2, 3), N(5), B(3, 3), N(4)),
      q(N(8), B(4, 3), E(5, 3), E(8, 2)),
      q(B(5, 5), Ef(5, 4), N(9), Ef(6, 4)),
    ],
    20: [
      q(N(15), B(10, 5), E(15, 1), B(9, 4)),
      q(B(8, 6), N(15), N(14), Ef(8, 5)),
      q(E(9, 5), B(9, 6), N(13), B(10, 4)),
      q(Ef(4, 3), N(7), B(4, 4), N(6)),
      q(N(17), B(9, 7), E(9, 8), E(17, 2)),
      q(B(10, 2), Ef(10, 1), N(13), Ef(7, 5)),
    ],
  },
};

const PAIRS: Readonly<Record<Step, Readonly<Record<Range, readonly Board[]>>>> = {
  counters: {
    10: [
      { cards: [F(5), B(3, 3), F(9), N(5), E(4, 5), F(6)] },
      { cards: [E(1, 2), F(4), F(3), N(8), B(2, 2), F(8)] },
      { cards: [F(7), B(1, 1), Ef(5, 3), F(2), N(7), F(8)] },
      { cards: [F(9), Ef(6, 4), B(3, 1), E(5, 4), F(10), F(4)] },
    ],
    20: [
      { cards: [F(14), B(10, 5), F(8), E(9, 5), N(8), F(15)] },
      { cards: [Ef(8, 4), F(13), F(12), N(17), B(10, 3), F(17)] },
      { cards: [F(16), B(10, 1), E(9, 8), F(11), N(16), F(17)] },
      { cards: [F(18), Ef(10, 9), B(4, 2), E(9, 9), F(19), F(6)] },
    ],
  },
  symbols: {
    10: [
      { cards: [N(6), E(4, 3), B(2, 1), B(4, 2), N(3), N(7)] },
      { cards: [B(5, 3), N(9), Ef(6, 2), E(3, 2), B(6, 3), N(5)] },
      { cards: [E(2, 2), N(10), B(4, 1), B(7, 3), N(4), Ef(3, 2)] },
      { cards: [B(5, 4), N(2), Ef(7, 3), E(6, 3), B(1, 1), N(10)] },
    ],
    20: [
      { cards: [N(13), E(8, 6), B(5, 4), B(10, 3), N(9), N(14)] },
      { cards: [B(9, 6), N(16), Ef(10, 5), E(7, 5), B(8, 8), N(12)] },
      { cards: [E(9, 2), N(18), B(6, 6), B(10, 8), N(11), Ef(8, 4)] },
      { cards: [B(10, 9), N(20), Ef(4, 3), E(9, 10), B(10, 10), N(7)] },
    ],
  },
};

export function pickList(step: Step, range: Range): readonly PickQuestion[] {
  return PICK[step][range];
}

export function pairsList(step: Step, range: Range): readonly Board[] {
  return PAIRS[step][range];
}
