/**
 * What Equal cuts shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers. See docs/teaching/equal-cuts.md.
 *
 * The first answer part is the cutting: the child's lines are measured (cutting.ts) and sent as a CUT_RESULT when the
 * child taps Check. The second is the name of one part, on three keys that never change. The lines themselves are the
 * child's and live on the page, so nothing here knows them: what is said after a miss is true of any miss, and the
 * picture shows which it was.
 *
 * It reads only the runner's phase and the question, never the plan step's meta, so a delayed check looks and sounds
 * like practice until the child answers.
 */
import { CUT_RESULT, type Fact, type QuestionSpec } from '../../engine';
import type { CutBoard } from '../../pictures';
import type { RunnerState } from '../../session';
import { LINES, PART_NAMES, type Utterance } from '../../voice';
import { num, word, type Token } from '../shared/view';

type CutFact = Extract<Fact, { kind: 'cut' }>;

export interface Presentation {
  readonly board: CutBoard;
  /**
   * `cut`: the child is cutting. `help`: cutting again after a miss, with what helps drawn. `parts`: the shape stands
   * cut into equal parts, by the child's own cuts if they were equal. `shown`: by the game's cuts. `still`: as the
   * child left it, nothing told (an unhelped miss).
   */
  readonly mode: 'cut' | 'help' | 'parts' | 'shown' | 'still';
  /** Written over the picture: "3 equal parts", or the question about their name. */
  readonly ask: readonly Token[] | null;
  /** Which keys answer now. */
  readonly keys: 'cutting' | 'names' | null;
  readonly prompt: Utterance | null;
  readonly celebration: readonly Token[] | null;
}

const SHAPE = { 'k-cut-bars': 'bar', 'k-cut-squares': 'square', 'g1-cut-circles': 'circle' } as const;

/** Whether Equal cuts can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  return (
    f.kind === 'cut' &&
    (SHAPE as Record<string, string>)[q.skill] === f.shape &&
    q.stage === 'counters' &&
    q.frame === null &&
    q.flashMs === null &&
    q.expected.length === 2 &&
    q.expected[0] === CUT_RESULT.equal &&
    q.expected[1] === f.parts
  );
}

function assertPlayable(q: QuestionSpec): asserts q is QuestionSpec & { fact: CutFact } {
  if (!canPresent(q)) throw new Error(`Equal cuts cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

export function present(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') throw new Error('Equal cuts presents only a question as it is asked');
  const q = st.question;
  assertPlayable(q);
  const { shape, parts, size } = q.fact;
  const board: CutBoard = { whole: shape, parts, size };
  const count = [num(parts), word('equal parts')];
  const name = [num(1), word(PART_NAMES[parts])];
  const base = { board, ask: count, keys: null, celebration: null } as const;
  const phase = state.phase;
  switch (phase.kind) {
    case 'answer': {
      const look: Utterance = phase.helped ? [LINES.letsLookTogether()] : [];
      if (phase.part === 0) return { ...base, mode: phase.helped ? 'help' : 'cut', keys: 'cutting', prompt: [...look, ...(phase.helped ? [LINES.equalPartsAre()] : []), LINES.cutInto(shape, parts)] };
      return { ...base, mode: 'parts', keys: 'names', prompt: [...look, ...(phase.helped ? [LINES.countTheParts(), LINES.equalParts(parts)] : []), LINES.whatIsEachPart()] };
    }
    case 'showAnswer':
      return phase.part === 0 ? { ...base, mode: 'shown', prompt: [LINES.equalParts(parts)] } : { ...base, mode: 'parts', ask: name, prompt: [LINES.eachPartIs(parts)] };
    case 'celebrate':
      return { ...base, mode: 'parts', ask: null, prompt: [LINES.equalParts(parts), LINES.eachPartIs(parts)], celebration: name };
    case 'moveOn': {
      // After a wrong fix the answer was already in view; an unhelped miss reveals nothing.
      const fixed = state.progress.secondTryCorrect !== null;
      return { ...base, mode: fixed || state.progress.reached > 0 ? 'parts' : 'still', ask: fixed ? name : count, prompt: [LINES.nextOne()] };
    }
    // The game declares no presentation steps and no question of it flashes (canPresent).
    case 'present':
    case 'ready':
    case 'flash':
    case 'playBreak':
    case 'finished':
      throw new Error(`Equal cuts presents only a question as it is asked, not in its ${phase.kind} phase`);
  }
}
