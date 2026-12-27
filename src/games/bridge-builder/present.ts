/**
 * What Bridge builder shows and says for each state of the session runner.
 * Pure: no DOM, no theme, no timers. See docs/teaching/bridge-builder.md.
 *
 * Both answer parts are a bridge: the child's planks are added up (building.ts) and sent as a BRIDGE_RESULT when the
 * child taps Check. The planks are the child's and live on the page, so nothing here knows them: what is said after a
 * miss is true of any miss, and the picture shows which it was.
 */
import { BRIDGE_RESULT, type Fact, type QuestionSpec } from '../../engine';
import { shownWay, type BridgeBoard } from '../../pictures';
import type { PartSteps, RunnerState } from '../../session';
import { LINES, type Utterance } from '../../voice';
import { num, word, type Token } from '../shared/view';

type BridgeFact = Extract<Fact, { kind: 'bridge' }>;

/** How long the crossing takes. */
export const CROSS_MS = 1600;

export interface Presentation {
  readonly board: BridgeBoard;
  /**
   * `build`: the child is choosing planks. `help`: choosing again after a miss, laid over the gap with the miss picked
   * out. `cross`: the bridge is crossed. `done`: it stands. `still`: as the child left it, nothing told (an unhelped miss).
   */
  readonly mode: 'build' | 'help' | 'cross' | 'done' | 'still';
  /** The planks lie over the gap at their own length while they are chosen. */
  readonly laid: boolean;
  /** How many ways are found by now, the child's own or the game's. */
  readonly ways: 0 | 1 | 2;
  readonly ask: readonly Token[] | null;
  readonly prompt: Utterance | null;
  readonly celebration: readonly Token[] | null;
}

const RANGE: Readonly<Record<string, readonly [number, number, 2 | 3]>> = { 'k-bridge-to-10': [5, 10, 2], 'g1-bridge-to-20': [11, 20, 3] };

/** Whether Bridge builder can present this question. Anything else is a bug in the plan or the game. */
export function canPresent(q: QuestionSpec): boolean {
  const f = q.fact;
  const range = RANGE[q.skill];
  return (
    f.kind === 'bridge' &&
    range !== undefined &&
    f.gap >= range[0] &&
    f.gap <= range[1] &&
    f.most === range[2] &&
    (q.stage === 'counters' || q.stage === 'numerals') &&
    q.frame === null &&
    q.flashMs === null &&
    q.expected.length === 2 &&
    q.expected.every((e) => e === BRIDGE_RESULT.fits)
  );
}

function assertPlayable(q: QuestionSpec): asserts q is QuestionSpec & { fact: BridgeFact } {
  if (!canPresent(q)) throw new Error(`Bridge builder cannot present ${q.skill}/${q.stage} ${q.itemKey}`);
}

/** The first bridge is crossed before another is asked for. With reduced motion it stands crossed for as long. */
export const partSteps: PartSteps = (_, part) => (part === 1 ? [{ kind: 'wait', ms: CROSS_MS, still: true }] : []);

export function present(state: RunnerState): Presentation {
  const st = state.step;
  if (!st || st.type !== 'question') throw new Error('Bridge builder presents only a question as it is asked');
  const q = st.question;
  assertPlayable(q);
  const { gap, most } = q.fact;
  const board: BridgeBoard = { gap, most };
  const first = [num(gap), word(most === 2 ? 'with 2 planks' : 'with 2 or 3 planks')];
  const second = [num(gap), word('another way')];
  const base = { board, laid: q.stage === 'counters', celebration: null } as const;
  const phase = state.phase;
  switch (phase.kind) {
    case 'present':
      // The game's own bridge, laid after two misses, is crossed with nothing said: it is no fit of the child's.
      return { ...base, mode: 'cross', ways: 1, ask: first, prompt: state.progress.secondTryCorrect === false ? null : [LINES.itFits()] };
    case 'answer': {
      const again = phase.part === 1;
      const ask = again ? LINES.crossAnotherWay(gap) : LINES.crossTheGap(gap, most);
      const at = { ...base, ways: again ? 1 : 0, ask: again ? second : first } as const;
      if (!phase.helped) return { ...at, mode: 'build', prompt: [ask] };
      return { ...at, mode: 'help', laid: true, prompt: [LINES.letsLookTogether(), again ? LINES.useDifferentPlanks() : LINES.planksJustAsLong(), ask] };
    }
    case 'showAnswer': {
      if (phase.part === 1) return { ...base, mode: 'done', ways: 2, ask: second, prompt: [LINES.hereIsAnotherWay()] };
      const [a, b] = shownWay(board, null) as [number, number];
      return { ...base, mode: 'done', ways: 1, ask: first, prompt: [gap > 10 && gap < 20 ? LINES.isAnd(gap, a, b) : LINES.makes(a, b, gap)] };
    }
    case 'celebrate':
      return { ...base, mode: 'cross', ways: 2, ask: null, prompt: [LINES.twoWaysToMake(gap)], celebration: [num(gap), word('in 2 ways')] };
    case 'moveOn': {
      // After a fix or a shown answer both ways are in view; an unhelped miss reveals nothing.
      if (state.progress.secondTryCorrect !== null) return { ...base, mode: 'done', ways: 2, ask: second, prompt: [LINES.nextOne()] };
      const found = state.progress.reached > 0;
      return { ...base, mode: 'still', ways: found ? 1 : 0, ask: found ? second : first, prompt: [LINES.nextOne()] };
    }
    // Nothing is presented before the first part and nothing flashes (canPresent).
    case 'ready':
    case 'flash':
    case 'playBreak':
    case 'finished':
      throw new Error(`Bridge builder presents only a question as it is asked, not in its ${phase.kind} phase`);
  }
}
