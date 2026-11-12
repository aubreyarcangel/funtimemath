/**
 * The session runner: a pure, game-agnostic state machine that walks one
 * session plan and produces the Answer objects for recordAnswer.
 *
 * No DOM, no timers: the view tells it when the picture was shown and hidden,
 * when a tap happened and when to move on, and passes the clock in each event.
 *
 * Per question:
 *   present 0 .. k-1 (the game's presentation steps, if it declares any)
 *   -> ready -> flash (only when the question flashes) -> answer part 0 .. n-1,
 *      each later part after its own presentation steps, if any
 *   -> celebrate (right in the end) | moveOn (unhelped miss, or after a second miss)
 * Each part gets its own first try. A wrong first try on a helped question
 * reveals the model (`helped: true`) and the child fixes that part with it in
 * view. A wrong fix shows the answer (`showAnswer`) and the question goes on.
 * firstTryCorrect: every part right first time. secondTryCorrect false: some fix was wrong. An unhelped question (check,
 * placement) moves on neutrally after a wrong first try.
 *
 * The plan step's meta is read only as docs/engine.md allows: `kind` is sent
 * back, `hints` decides reveal-and-fix after a wrong first try, and `scored`
 * false skips producing an answer. Nothing before the first answer depends on it.
 *
 * A game may declare presentation steps for a question (`PresentSteps`): things
 * that happen while the question is being presented, before it is asked, such
 * as the child tapping the counters to split them. A game may also declare
 * steps between two parts (`PartSteps`: a group moving to fill a ten after the
 * child said how many fill it): they are walked whenever the question goes on
 * to that part, after a right first try, a right fix, or a shown answer. The runner only
 * counts them; the view decides what each one is and sends `presented` when it
 * is done. They depend only on the question and the part, so a check walks the
 * same steps as practice.
 */
import type { Answer, PlanStep, QuestionSpec, QuestionStep, SessionPlan } from '../engine';

/** One step of presenting a question before it is asked. */
export type PresentStep =
  /** Wait, untimed, for the child to tap the picture. */
  | { readonly kind: 'tap' }
  /**
   * Let the picture settle (a group moving into place) for `ms`. `still`: the picture holds still for `ms` (a
   * group highlighted before it moves), so the wait is kept with reduced motion too; without it, reduced motion
   * completes the wait at once.
   */
  | { readonly kind: 'wait'; readonly ms: number; readonly still?: true };

/** A game's presentation steps for a question. Read only from the question, never from meta. */
export type PresentSteps = (question: QuestionSpec) => readonly PresentStep[];

/**
 * A game's steps between two answer parts: walked before later part `part` (1
 * or more) is asked. Read only from the question and the part, never from meta.
 */
export type PartSteps = (question: QuestionSpec, part: number) => readonly PresentStep[];

const NO_STEPS: PresentSteps = () => [];
const NO_PART_STEPS: PartSteps = () => [];

export type Phase =
  /**
   * Presentation step `step` of the game's steps for this question. The view
   * sends `presented` when it is done. `part`: the answer part the steps come
   * before, given only for a later part (steps between two parts).
   */
  | { readonly kind: 'present'; readonly step: number; readonly part?: number }
  /** The question is up, the picture not yet shown. The view says its "look" line, then sends `show`. */
  | { readonly kind: 'ready' }
  /** The picture is showing for `question.flashMs`; the view sends `flashEnded`. */
  | { readonly kind: 'flash' }
  /** Waiting for a tap on answer part `part`. `helped`: the model is in view after a wrong first try. */
  | { readonly kind: 'answer'; readonly part: number; readonly helped: boolean }
  /** After a second miss: the answer to `part` is shown with the model. `next` goes on. */
  | { readonly kind: 'showAnswer'; readonly part: number }
  /** The question ended right. A short celebration; `next` goes on. */
  | { readonly kind: 'celebrate' }
  /** The question ended without a celebration; `next` goes on. */
  | { readonly kind: 'moveOn' }
  | { readonly kind: 'playBreak' }
  | { readonly kind: 'finished' };

export type RunnerEvent =
  /** The current presentation step is done (the child tapped, or the picture settled). */
  | { readonly type: 'presented'; readonly now: number }
  | { readonly type: 'show' }
  | { readonly type: 'flashEnded'; readonly now: number }
  | { readonly type: 'tap'; readonly value: number; readonly now: number }
  | { readonly type: 'next'; readonly now: number }
  /** Speech was unavailable or failed for this question's prompt (the voice gate). */
  | { readonly type: 'speechFailed' }
  /** The question's prompt was heard (for example on a repeat): clears an earlier `speechFailed`. */
  | { readonly type: 'speechHeard' }
  /** The page was hidden before the first answer: the flash may not have been seen. */
  | { readonly type: 'interrupted' };

interface Progress {
  /** Every part so far was right on its first try. */
  readonly firstTryCorrect: boolean;
  /** Every fix so far was right; null when no fix was needed. */
  readonly secondTryCorrect: boolean | null;
  readonly muted: boolean;
  /** When the first part was asked. */
  readonly askedAt: number | null;
  readonly responseMs: number | null;
  /** The furthest answer part the question has gone on to (0 until it goes on to a later one). */
  readonly reached: number;
}

export interface RunnerState {
  readonly plan: SessionPlan;
  readonly index: number;
  /** The current plan step, or null when finished. */
  readonly step: PlanStep | null;
  readonly phase: Phase;
  readonly progress: Progress;
  /** The game's presentation steps, fixed for the session. */
  readonly presentSteps: PresentSteps;
  /** The game's steps between answer parts, fixed for the session. */
  readonly partSteps: PartSteps;
}

export interface StepResult {
  readonly state: RunnerState;
  /** An answer to record, produced when a scored question ends. */
  readonly answer: Answer | null;
}

const FRESH: Progress = { firstTryCorrect: true, secondTryCorrect: null, muted: false, askedAt: null, responseMs: null, reached: 0 };

function enter(plan: SessionPlan, index: number, now: number, presentSteps: PresentSteps, partSteps: PartSteps): RunnerState {
  const st = plan.steps[index] ?? null;
  const base = { plan, index, step: st, progress: FRESH, presentSteps, partSteps };
  if (!st) return { ...base, phase: { kind: 'finished' } };
  if (st.type === 'playBreak') return { ...base, phase: { kind: 'playBreak' } };
  if (presentSteps(st.question).length > 0) return { ...base, phase: { kind: 'present', step: 0 } };
  return afterPresenting({ ...base, phase: { kind: 'present', step: 0 } }, st, now);
}

/** Presenting is done: the flash if the question has one, otherwise the question is asked now. */
function afterPresenting(state: RunnerState, st: QuestionStep, now: number): RunnerState {
  if (st.question.flashMs !== null) return { ...state, phase: { kind: 'ready' } };
  return { ...state, phase: { kind: 'answer', part: 0, helped: false }, progress: { ...state.progress, askedAt: now } };
}

/** Go on to a later answer part: its presentation steps first, if the game declares any. */
function toPart(state: RunnerState, st: QuestionStep, part: number): RunnerState {
  const progress = { ...state.progress, reached: part };
  if (state.partSteps(st.question, part).length > 0) return { ...state, progress, phase: { kind: 'present', step: 0, part } };
  return { ...state, progress, phase: { kind: 'answer', part, helped: false } };
}

/** The steps of the presentation the runner is in: before the question, or before a later part. */
function stepsOf(state: RunnerState, question: QuestionSpec, part: number | undefined): readonly PresentStep[] {
  return part === undefined ? state.presentSteps(question) : state.partSteps(question, part);
}

/** The presentation step the runner is on, or null when it is not presenting. */
export function currentPresentStep(state: RunnerState): PresentStep | null {
  const st = state.step;
  if (state.phase.kind !== 'present' || st?.type !== 'question') return null;
  return stepsOf(state, st.question, state.phase.part)[state.phase.step] ?? null;
}

export function startSession(plan: SessionPlan, now: number, presentSteps: PresentSteps = NO_STEPS, partSteps: PartSteps = NO_PART_STEPS): RunnerState {
  return enter(plan, 0, now, presentSteps, partSteps);
}

const same = (state: RunnerState): StepResult => ({ state, answer: null });

function answerFor(st: QuestionStep, p: Progress): Answer | null {
  if (!st.meta.scored) return null;
  const q = st.question;
  return {
    skill: q.skill,
    stage: q.stage,
    itemKey: q.itemKey,
    firstTryCorrect: p.firstTryCorrect,
    ...(p.firstTryCorrect || p.secondTryCorrect === null ? {} : { secondTryCorrect: p.secondTryCorrect }),
    kind: st.meta.kind,
    muted: p.muted,
    responseMs: p.responseMs ?? 0,
  };
}

/** The question is over: produce its answer and show the ending phase. */
function endQuestion(state: RunnerState, st: QuestionStep, progress: Progress, phase: Phase): StepResult {
  return { state: { ...state, progress, phase }, answer: answerFor(st, progress) };
}

function afterPart(state: RunnerState, st: QuestionStep, progress: Progress, part: number): StepResult {
  // Each part gets its own first try (and, on a helped question, its own fix).
  if (part + 1 < st.question.expected.length) return same(toPart({ ...state, progress }, st, part + 1));
  const right = progress.firstTryCorrect || progress.secondTryCorrect === true;
  return endQuestion(state, st, progress, right ? { kind: 'celebrate' } : { kind: 'moveOn' });
}

function onTap(state: RunnerState, st: QuestionStep, value: number, now: number): StepResult {
  const { phase } = state;
  if (phase.kind !== 'answer') return same(state);
  let progress = state.progress;
  if (progress.responseMs === null && progress.askedAt !== null) {
    progress = { ...progress, responseMs: Math.max(0, now - progress.askedAt) };
  }
  const right = value === st.question.expected[phase.part];
  if (phase.helped) {
    if (right) return afterPart(state, st, { ...progress, secondTryCorrect: progress.secondTryCorrect ?? true }, phase.part);
    progress = { ...progress, secondTryCorrect: false };
    const last = phase.part + 1 >= st.question.expected.length;
    const shown: Phase = { kind: 'showAnswer', part: phase.part };
    return last ? endQuestion(state, st, progress, shown) : same({ ...state, progress, phase: shown });
  }
  if (right) return afterPart(state, st, progress, phase.part);
  progress = { ...progress, firstTryCorrect: false };
  if (!st.meta.hints) return endQuestion(state, st, progress, { kind: 'moveOn' });
  return same({ ...state, progress, phase: { kind: 'answer', part: phase.part, helped: true } });
}

export function step(state: RunnerState, event: RunnerEvent): StepResult {
  const st = state.step;
  const { phase } = state;
  switch (event.type) {
    case 'presented': {
      if (phase.kind !== 'present' || st?.type !== 'question') return same(state);
      const { part } = phase;
      const nextStep = phase.step + 1;
      if (nextStep < stepsOf(state, st.question, part).length) {
        return same({ ...state, phase: part === undefined ? { kind: 'present', step: nextStep } : { kind: 'present', step: nextStep, part } });
      }
      if (part !== undefined) return same({ ...state, phase: { kind: 'answer', part, helped: false } });
      return same(afterPresenting(state, st, event.now));
    }
    case 'show':
      return phase.kind === 'ready' ? same({ ...state, phase: { kind: 'flash' } }) : same(state);
    case 'flashEnded':
      if (phase.kind !== 'flash') return same(state);
      return same({
        ...state,
        phase: { kind: 'answer', part: 0, helped: false },
        progress: { ...state.progress, askedAt: event.now },
      });
    case 'tap':
      return st?.type === 'question' ? onTap(state, st, event.value, event.now) : same(state);
    case 'speechFailed':
      return st?.type === 'question' && !state.progress.muted
        ? same({ ...state, progress: { ...state.progress, muted: true } })
        : same(state);
    case 'speechHeard':
      return st?.type === 'question' && state.progress.muted
        ? same({ ...state, progress: { ...state.progress, muted: false } })
        : same(state);
    case 'interrupted': {
      if (st?.type !== 'question' || st.question.flashMs === null) return same(state);
      const untouched = state.progress.responseMs === null;
      const early = phase.kind === 'ready' || phase.kind === 'flash' || (phase.kind === 'answer' && phase.part === 0 && !phase.helped);
      return untouched && early && phase.kind !== 'ready'
        ? same({ ...state, phase: { kind: 'ready' }, progress: { ...FRESH, muted: state.progress.muted } })
        : same(state);
    }
    case 'next': {
      if (phase.kind === 'showAnswer' && st?.type === 'question') {
        const last = phase.part + 1 >= st.question.expected.length;
        if (!last) return same(toPart(state, st, phase.part + 1));
        return same(enter(state.plan, state.index + 1, event.now, state.presentSteps, state.partSteps));
      }
      if (phase.kind === 'celebrate' || phase.kind === 'moveOn' || phase.kind === 'playBreak') {
        return same(enter(state.plan, state.index + 1, event.now, state.presentSteps, state.partSteps));
      }
      return same(state);
    }
  }
}
