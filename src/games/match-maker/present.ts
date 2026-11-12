/**
 * What Match maker shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers. See docs/teaching/match-maker.md.
 *
 * Two numbers, one above the other, box over box (rules R48, R51), at the
 * counters stage only. His order of questions (R90): are they the same, and
 * if not which has more (or fewer), then how many more (or fewer). Each fact
 * says which word it is asked with (`ask`), same pairs too, so the question
 * never tells whether the two are the same. The child taps the top picture,
 * the bottom picture or the same key (=); then, unless they are the same, says
 * how many on the number pad. Each tap target sends the same value
 * whatever the question (COMPARE_CHOICE), so nothing on the page tells which
 * is right.
 *
 * After a wrong first try (a helped question) the help model appears: a line
 * joins each counter to the one beneath it and a ring goes round each extra
 * (R51), and the same question is asked again. Each part gets its own help, as
 * in Make-ten mover: a right fix of the first part goes on to "how many more",
 * asked afresh with the picture as it was, because the rings would answer it.
 *
 * It reads only the runner's phase, the part the question has reached and the
 * question (`QuestionSpec`), never the plan step's meta, so a delayed check
 * looks and sounds exactly like practice until the child answers (tested).
 */
import { COMPARE_CHOICE, type Fact, type QuestionSpec } from '../../engine';
import { isPictureKind, layoutCompare, type CompareLayout, type PictureKind } from '../../pictures';
import type { RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import type { Pad } from '../shared/view';

type CompareFact = Extract<Fact, { kind: 'compare' }>;

export interface Presentation {
  /** Both numbers, always in view (R48). `matched`: the help model's lines and rings are drawn. */
  readonly picture: { readonly layout: CompareLayout; readonly matched: boolean };
  /** Whether the top picture, the bottom picture and the same key answer now (the first part only). */
  readonly choices: boolean;
  /** Said on entering this state; the repeat button says it again. */
  readonly prompt: Utterance | null;
  /** The number pad for "how many more", or null when it is not asked. */
  readonly pad: Pad | null;
  /** The pad's place, kept at its size all question long, so the picture never moves. */
  readonly room: Pad;
  /** The maths restated by a celebration: the two numbers as they stand, and the extras. */
  readonly celebration: { readonly top: number; readonly bottom: number; readonly extra: number } | null;
}

/** Whether Match maker can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  if (f.kind !== 'compare' || q.stage !== 'counters' || !q.showCounters || q.flashMs !== null || q.equation !== 'none') return false;
  if (q.frame === null || !isPictureKind(q.frame)) return false;
  const expected = f.top === f.bottom ? 1 : 2;
  if (q.expected.length !== expected) return false;
  try {
    layoutCompare(q.frame, f.top, f.bottom);
    return true;
  } catch {
    return false;
  }
}

function assertPlayable(q: QuestionSpec): asserts q is QuestionSpec & { fact: CompareFact; frame: PictureKind } {
  if (!canPresent(q)) throw new Error(`Match maker cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

/** "How many more" is answered on a pad from 0 to as many as one number's frames hold. */
export function padFor(q: QuestionSpec): Pad {
  assertPlayable(q);
  return { min: 0, max: q.frame === 'five-frame' ? 5 : q.frame === 'ten-frame' ? 10 : 20 };
}

const ROW_OF: Readonly<Record<number, 'top' | 'bottom'>> = { [COMPARE_CHOICE.top]: 'top', [COMPARE_CHOICE.bottom]: 'bottom' };

export function present(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') throw new Error('Match maker presents only a question');
  const q = st.question;
  assertPlayable(q);
  const { top, bottom } = q.fact;
  const layout = layoutCompare(q.frame, top, bottom);
  const room = padFor(q);
  const same = top === bottom;
  const big = Math.max(top, bottom);
  const small = Math.min(top, bottom);
  const extra = big - small;
  const row = same ? null : ROW_OF[q.expected[0]!]!;

  const base = (matched: boolean, choices: boolean): Presentation => ({ picture: { layout, matched }, choices, prompt: null, pad: null, room, celebration: null });
  const word = q.fact.ask;
  const moreLine = LINES.moreThan(big, extra, small);
  const fewerLine = LINES.fewerThan(small, extra, big);
  /** The maths said, the form that was asked first. */
  const restated = word === 'more' ? [moreLine, fewerLine] : [fewerLine, moreLine];
  const ask = (part: number): Utterance => (part === 0 ? LINES.compareAsk(word) : [LINES.howManyOn(word, row!)]);
  /** The answer said with the matching in view, after a wrong fix. */
  const shown = (part: number): Utterance =>
    part === 0 ? [same ? LINES.theyAreTheSame() : LINES.rowHas(word, row!)] : [LINES.itIs(extra), restated[0]!];

  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
    case 'ready':
    case 'flash':
      // Nothing is presented before the question and nothing flashes in this game.
      return base(false, false);
    case 'answer': {
      const first = phase.part === 0;
      const pad = first ? null : room;
      if (!phase.helped) return { ...base(false, first), prompt: ask(phase.part), pad };
      return { ...base(true, first), prompt: [LINES.letsLookTogether(), LINES.matchThemUp(), ...ask(phase.part)], pad };
    }
    case 'showAnswer':
      return { ...base(true, false), prompt: shown(phase.part) };
    case 'celebrate':
      return {
        ...base(true, false),
        prompt: same ? [LINES.theyAreTheSame(), LINES.bothTheSame(top)] : restated,
        celebration: { top, bottom, extra },
      };
    case 'moveOn': {
      // An unhelped miss reveals nothing; after a wrong fix the matching was already in view.
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...base(fixed, false), prompt: [LINES.nextOne()] };
    }
    case 'playBreak':
    case 'finished':
      throw new Error('Match maker presents only a question');
  }
}
