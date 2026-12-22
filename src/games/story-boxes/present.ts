/**
 * What Story boxes shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers. See docs/teaching/story-boxes.md.
 *
 * A story is told a sentence at a time. Its first three sentences each tell one number (or "some", the number it
 * does not give), and the child says whether that number is a part or the total by tapping a box: the first three
 * answer parts. Each box sends its own STORY_BOX value whatever the question, so nothing on the page tells which is
 * right. The last answer part is the missing number, on the number pad.
 *
 * At the counters stage every number in a box, and the number being placed, has its counters; at the numerals stage
 * they come with the help and at the end. The help after a wrong number shows the counters of what is known: both
 * parts, or the total with the known part's counters hollow, so the solid ones are the part asked for.
 *
 * It reads only the runner's phase, the part reached and the question, never the plan step's meta, so a delayed
 * check looks and sounds like practice until the child answers (tested).
 */
import { STORY_BOX, storyNumbers, type Fact, type QuestionSpec, type StoryNumber } from '../../engine';
import type { RunnerState } from '../../session';
import { LINES, storyLines, type Line, type Utterance } from '../../voice';
import { eq, minus, num, plus, type Pad, type Token } from '../shared/view';

type StoryFact = Extract<Fact, { kind: 'story' }>;

/** What stands in a box: nothing yet, the question mark, or a number (`found`: the one the child worked out). */
export interface BoxFace {
  readonly kind: 'empty' | 'unknown' | 'known' | 'found';
  readonly value: number | null;
  /** Its counters are drawn, the first `outlined` of them hollow. */
  readonly counters: boolean;
  readonly outlined: number;
  /** Just shown as the right box, after a second miss. */
  readonly shown: boolean;
}

export interface Sentence {
  readonly line: Line;
  /** `later`: its room is kept and nothing is written in it yet. */
  readonly state: 'told' | 'now' | 'later';
}

export interface Presentation {
  readonly sentences: readonly Sentence[];
  readonly total: BoxFace;
  /** The two part boxes, filled in the order the story tells the parts. */
  readonly parts: readonly [BoxFace, BoxFace];
  /**
   * The boxes answer, while a number is being placed: all of them, full ones too, so what is left empty never
   * gives a number's place away.
   */
  readonly answering: boolean;
  /** The most counters a box holds. */
  readonly holds: 5 | 10 | 20;
  /** The number being placed; `value` null for the one the story does not give. */
  readonly chip: { readonly value: number | null; readonly counters: boolean } | null;
  /** The finished maths: `3 + 2 = 5`, or `14 − 9 = 5` and `9 + 5 = 14`. Empty until the end. */
  readonly equations: readonly (readonly Token[])[];
  readonly prompt: Utterance | null;
  readonly pad: Pad | null;
  readonly room: Pad;
  readonly celebration: readonly Token[] | null;
}

const PLACED = 3;
const HOLDS: Readonly<Record<string, 5 | 10 | 20>> = { 'k-story-to-5': 5, 'k-story-to-10': 10, 'g1-story-to-20': 20, 'g1-story-change': 20, 'g1-story-start': 20 };
const FRAME = { 5: 'five-frame', 10: 'ten-frame', 20: 'two-ten-frames' } as const;

/** Whether Story boxes can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  const holds = HOLDS[q.skill];
  if (f.kind !== 'story' || holds === undefined || q.flashMs !== null || f.a < 1 || f.b < 1 || f.a + f.b > holds) return false;
  if (f.story === 'together' && f.unknown !== 'end') return false;
  const picture = q.stage === 'counters' && q.showCounters && q.frame === FRAME[holds];
  const written = q.stage === 'numerals' && !q.showCounters && q.frame === null;
  if (!picture && !written) return false;
  const told = storyNumbers(f);
  const expected = [...told.map((x) => x.box), told.find((x) => !x.known)!.value];
  return q.expected.length === expected.length && expected.every((v, i) => q.expected[i] === v);
}

function assertPlayable(q: QuestionSpec): asserts q is QuestionSpec & { fact: StoryFact } {
  if (!canPresent(q)) throw new Error(`Story boxes cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

/** The missing number is answered on a pad from 0 to as many as the skill's stories reach: 5, 10 or 20. */
export const padFor = (q: QuestionSpec): Pad => ({ min: 0, max: HOLDS[q.skill]! });

const EMPTY: BoxFace = { kind: 'empty', value: null, counters: false, outlined: 0, shown: false };

/** The two parts in the order the story tells them, as the boxes hold them. */
const partsTold = (f: StoryFact) => storyNumbers(f).filter((x) => x.box === STORY_BOX.part).map((x) => x.value) as [number, number];

/** Both ways of writing a missing part, or the one sum where the total is missing, the unknown worked out. */
function equationsOf(f: StoryFact): Token[][] {
  const missing = storyNumbers(f).find((x) => !x.known)!;
  const [p, s] = partsTold(f);
  const sum = f.a + f.b;
  const added = [num(p), plus, num(s), eq, num(sum)];
  return missing.box === STORY_BOX.total ? [added] : [[num(sum), minus, num(sum - missing.value), eq, num(missing.value)], added];
}

export function present(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') throw new Error('Story boxes presents only a question as it is asked');
  const q = st.question;
  assertPlayable(q);
  const f = q.fact;
  const told = storyNumbers(f);
  const lines = storyLines(f);
  const missing = told.find((x) => !x.known)!;
  const knownPart = told.find((x) => x.known && x.box === STORY_BOX.part)!.value;
  const drawn = q.showCounters;
  const room = padFor(q);

  /**
   * The page with the first `placed` numbers in their boxes. `help`: counters in the boxes whatever the stage, the
   * known part hollow in the total; `done`: the missing number written in; `shown`: the number just placed is picked out.
   */
  const page = (placed: number, now: number | null, how: { help?: boolean; done?: boolean; shown?: boolean } = {}): Presentation => {
    const face = (x: StoryNumber, i: number): BoxFace => {
      const shown = how.shown === true && i === placed - 1;
      if (!x.known && !how.done) return { ...EMPTY, kind: 'unknown', shown };
      const hollow = how.help && !how.done && x.box === STORY_BOX.total && missing.box === STORY_BOX.part;
      return { kind: x.known ? 'known' : 'found', value: x.value, counters: drawn || !!how.help || !!how.done, outlined: hollow ? knownPart : 0, shown };
    };
    const inBox = (box: number) => told.map((x, i) => ({ x, i })).filter(({ x, i }) => x.box === box && i < placed).map(({ x, i }) => face(x, i));
    const parts = inBox(STORY_BOX.part);
    const total = inBox(STORY_BOX.total)[0] ?? EMPTY;
    return {
      sentences: lines.map((line, i) => ({ line, state: now === null || i < now ? 'told' : i === now ? 'now' : 'later' })),
      total,
      parts: [parts[0] ?? EMPTY, parts[1] ?? EMPTY],
      answering: false,
      holds: HOLDS[q.skill]!,
      chip: null,
      equations: how.done ? equationsOf(f) : [],
      prompt: null,
      pad: null,
      room,
      celebration: null,
    };
  };

  const question = lines.length - 1;
  const phase = state.phase;
  switch (phase.kind) {
    case 'answer': {
      const look: Utterance = phase.helped ? [LINES.letsLookTogether()] : [];
      if (phase.part === PLACED) return { ...page(PLACED, question, { help: phase.helped }), prompt: [...look, lines[question]!], pad: room };
      const x = told[phase.part]!;
      const value = x.known ? x.value : null;
      return {
        ...page(phase.part, phase.part),
        answering: true,
        chip: { value, counters: value !== null && (drawn || phase.helped) },
        // Helped, the sentence is said again, so "that" has something to point at and the repeat button gives it.
        prompt: [...look, lines[phase.part]!, ...(phase.helped ? [LINES.storyHelp(x.box)] : []), LINES.partOrTotal(value)],
      };
    }
    case 'showAnswer':
      return phase.part === PLACED
        ? { ...page(PLACED, null, { done: true }), prompt: [LINES.itIs(missing.value), said(f)] }
        : { ...page(phase.part + 1, phase.part, { shown: true }), prompt: [LINES.itsBox(told[phase.part]!.box)] };
    case 'celebrate':
      return { ...page(PLACED, null, { done: true }), prompt: [said(f)], celebration: equationsOf(f)[0]! };
    case 'moveOn': {
      // After a wrong fix the answer was already in view; an unhelped miss reveals nothing.
      const fixed = state.progress.secondTryCorrect !== null;
      const placed = Math.min(state.progress.reached, PLACED);
      return { ...(fixed ? page(PLACED, null, { done: true }) : page(placed, Math.min(state.progress.reached, question))), prompt: [LINES.nextOne()] };
    }
    // The game declares no presentation steps and no question of it flashes (canPresent).
    case 'present':
    case 'ready':
    case 'flash':
    case 'playBreak':
    case 'finished':
      throw new Error(`Story boxes presents only a question as it is asked, not in its ${phase.kind} phase`);
  }
}

/** The maths said, the parts in the order the card writes them: "3 and 2 make 5.", or for a missing part "14 take away 9 is 5." */
function said(f: StoryFact): Line {
  const missing = storyNumbers(f).find((x) => !x.known)!;
  const sum = f.a + f.b;
  return missing.box === STORY_BOX.total ? LINES.makes(...partsTold(f), sum) : LINES.takeAwayIs(sum, sum - missing.value, missing.value);
}
