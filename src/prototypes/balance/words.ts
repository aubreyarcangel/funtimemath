/**
 * Steady scale's words: what is shown and said. Pure: no DOM. Placeholders, kept plain.
 *
 * The equal sign is read "is the same as", "+" is read "plus". At the numerals step no sign is written, so two
 * cards on one pan are read "4 and 3". The counters step says no number at all. No word here points by side:
 * the screen points with the gold highlight.
 */
import { filled, isSame, type Action, type Question, type Side, type Step } from './model';

/** One side read aloud: "4 plus 3", "4 plus what" (equations) or "4 and 3" (numerals). */
export function readSide(side: Side, fill: number | null, step: Step): string {
  const join = step === 'equations' ? ' plus ' : ' and ';
  return filled(side, fill)
    .map((p) => (p === null ? 'what' : String(p)))
    .join(join);
}

/** The two sides read as one sentence, without its full stop. */
function reading(question: Question, fill: number | null, step: Step, same: boolean): string {
  const [a, b] = question.sides;
  return `${readSide(a, fill, step)} ${same ? 'is the same as' : 'is not the same as'} ${readSide(b, fill, step)}`;
}

/** The question, as first asked. */
export function prompt(action: Action, step: Step, question: Question): string {
  if (action === 'make') {
    if (step === 'counters') return 'Make them the same.';
    if (step === 'numerals') return 'Which number goes here to keep them the same?';
    return `${reading(question, null, step, true)}?`;
  }
  // Ask first, then read the equation, so the line never states a possibly false equation as a fact.
  if (step === 'equations') return `Is this true? ${reading(question, null, step, true)}.`;
  return 'Are they the same?';
}

/** After an answer that was not right: point at the scale, then the question again. */
export function lookAgain(action: Action, step: Step, question: Question): string {
  return `Look at the scale. ${prompt(action, step, question)}`;
}

/** After a right answer: a plain confirmation of what is true. `fill` is the child's number, if any. */
export function confirmation(step: Step, question: Question, fill: number | null): string {
  const same = isSame(question, fill);
  if (step === 'counters') return same ? 'Yes. They are the same.' : 'Yes. They are not the same.';
  const sentence = reading(question, fill, step, same);
  return `Yes. ${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

/** The keys of a judge question. */
export function judgeKeys(step: Step): { readonly same: string; readonly notSame: string } {
  return step === 'equations' ? { same: 'True', notSame: 'Not true' } : { same: 'Same', notSame: 'Not the same' };
}

export const LET_GO = 'Let go';
export const NEXT = 'Next';
