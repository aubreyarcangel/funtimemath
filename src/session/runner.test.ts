import { describe, expect, it } from 'vitest';
import type { AnswerKind, PlanStep, QuestionSpec, SessionPlan } from '../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from './runner';

const T0 = 1_000_000;

/** A two-part flashed question: 7 on a ten frame, then how many more make 10. */
const flashed: QuestionSpec = {
  skill: 'k-see-6-to-10',
  stage: 'counters',
  itemKey: 'see:7/10',
  fact: { kind: 'see', count: 7, target: 10 },
  frame: 'ten-frame',
  showCounters: true,
  flashMs: 3000,
  equation: 'none',
  expected: [7, 3],
  needsHearing: false,
  makeTen: null,
};

/** A one-part question with nothing flashed: the blank stage. */
const blank: QuestionSpec = {
  ...flashed,
  stage: 'blank',
  showCounters: false,
  flashMs: null,
  expected: [3],
  needsHearing: true,
};

function q(question: QuestionSpec, kind: AnswerKind = 'practice'): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}

function plan(...steps: PlanStep[]): SessionPlan {
  return { game: 'flash-frame', steps };
}

/** Feed events in order; collect every answer produced. */
function run(state: RunnerState, events: RunnerEvent[]) {
  const answers = [];
  let s = state;
  for (const e of events) {
    const r = step(s, e);
    s = r.state;
    if (r.answer) answers.push(r.answer);
  }
  return { state: s, answers };
}

const tap = (value: number, now = T0 + 2000): RunnerEvent => ({ type: 'tap', value, now });
const next: RunnerEvent = { type: 'next', now: T0 + 5000 };
const show: RunnerEvent = { type: 'show' };
const flashEnded: RunnerEvent = { type: 'flashEnded', now: T0 + 1000 };

describe('session runner: presenting a question', () => {
  it('a flashed question waits for its picture, then asks the first part', () => {
    let s = startSession(plan(q(flashed)), T0);
    expect(s.phase).toEqual({ kind: 'ready' });
    s = step(s, show).state;
    expect(s.phase).toEqual({ kind: 'flash' });
    s = step(s, flashEnded).state;
    expect(s.phase).toEqual({ kind: 'answer', part: 0, helped: false });
  });

  it('a question with nothing flashed is asked straight away', () => {
    expect(startSession(plan(q(blank)), T0).phase).toEqual({ kind: 'answer', part: 0, helped: false });
  });

  it('ignores taps before the question is asked', () => {
    const s = startSession(plan(q(flashed)), T0);
    expect(step(s, tap(7)).state).toBe(s);
    const flashing = step(s, show).state;
    expect(step(flashing, tap(7)).state).toBe(flashing);
  });

  it('an interruption before the first answer presents the question again', () => {
    let s = run(startSession(plan(q(flashed)), T0), [show]).state;
    s = step(s, { type: 'interrupted' }).state;
    expect(s.phase).toEqual({ kind: 'ready' });
    s = run(s, [show, flashEnded]).state;
    expect(step(s, { type: 'interrupted' }).state.phase).toEqual({ kind: 'ready' });
  });
});

describe('session runner: answers', () => {
  it('right on every first try: asks each part in order, celebrates, and produces a first-try-correct answer', () => {
    const start = startSession(plan(q(flashed), q(blank)), T0);
    let r = run(start, [show, flashEnded, tap(7, T0 + 2500)]);
    expect(r.state.phase).toEqual({ kind: 'answer', part: 1, helped: false });
    r = run(r.state, [tap(3)]);
    expect(r.state.phase).toEqual({ kind: 'celebrate' });
    expect(r.answers).toEqual([
      {
        skill: 'k-see-6-to-10',
        stage: 'counters',
        itemKey: 'see:7/10',
        firstTryCorrect: true,
        kind: 'practice',
        muted: false,
        responseMs: 1500,
      },
    ]);
  });

  it('a multi-part question is first-try correct only if every part was right first time', () => {
    const r = run(startSession(plan(q(flashed)), T0), [show, flashEnded, tap(7), tap(4), tap(3)]);
    expect(r.answers[0]).toMatchObject({ firstTryCorrect: false, secondTryCorrect: true });
  });

  it('a wrong first try on a helped question reveals the model and lets the child fix it', () => {
    let r = run(startSession(plan(q(flashed)), T0), [show, flashEnded, tap(6)]);
    expect(r.state.phase).toEqual({ kind: 'answer', part: 0, helped: true });
    expect(r.answers).toEqual([]);
    r = run(r.state, [tap(7)]);
    // The next part gets its own first try.
    expect(r.state.phase).toEqual({ kind: 'answer', part: 1, helped: false });
    r = run(r.state, [tap(3)]);
    expect(r.state.phase).toEqual({ kind: 'celebrate' });
    expect(r.answers).toEqual([expect.objectContaining({ firstTryCorrect: false, secondTryCorrect: true })]);
  });

  it('a wrong fix is a second miss: the answer is shown with the model, then the question goes on', () => {
    let r = run(startSession(plan(q(flashed)), T0), [show, flashEnded, tap(6), tap(5)]);
    expect(r.state.phase).toEqual({ kind: 'showAnswer', part: 0 });
    r = run(r.state, [next]);
    expect(r.state.phase).toEqual({ kind: 'answer', part: 1, helped: false });
    r = run(r.state, [tap(3)]);
    expect(r.answers).toEqual([expect.objectContaining({ firstTryCorrect: false, secondTryCorrect: false })]);
    expect(r.state.phase).toEqual({ kind: 'moveOn' });
  });

  it('each part gets its own first try and its own fix', () => {
    // Part 0 wrong then fixed; part 1 wrong then fixed: not first-try correct, but every fix was right.
    let r = run(startSession(plan(q(flashed)), T0), [show, flashEnded, tap(6), tap(7)]);
    expect(r.state.phase).toEqual({ kind: 'answer', part: 1, helped: false });
    r = run(r.state, [tap(4)]);
    expect(r.state.phase).toEqual({ kind: 'answer', part: 1, helped: true });
    r = run(r.state, [tap(3)]);
    expect(r.state.phase).toEqual({ kind: 'celebrate' });
    expect(r.answers).toEqual([expect.objectContaining({ firstTryCorrect: false, secondTryCorrect: true })]);
  });

  it('a wrong fix on any part is a second miss', () => {
    const r = run(startSession(plan(q(flashed)), T0), [show, flashEnded, tap(6), tap(7), tap(4), tap(5)]);
    expect(r.state.phase).toEqual({ kind: 'showAnswer', part: 1 });
    expect(r.answers).toEqual([expect.objectContaining({ firstTryCorrect: false, secondTryCorrect: false })]);
  });

  it('a second miss on the last part ends the question when the answer has been shown', () => {
    const r = run(startSession(plan(q(blank)), T0), [tap(1), tap(2)]);
    expect(r.state.phase).toEqual({ kind: 'showAnswer', part: 0 });
    expect(r.answers).toEqual([expect.objectContaining({ firstTryCorrect: false, secondTryCorrect: false })]);
  });

  it('an unhelped question (check or placement) gets no reveal: a wrong first try moves on neutrally', () => {
    for (const kind of ['check', 'placement'] as const) {
      const r = run(startSession(plan(q(flashed, kind)), T0), [show, flashEnded, tap(6)]);
      expect(r.state.phase).toEqual({ kind: 'moveOn' });
      expect(r.answers).toEqual([expect.objectContaining({ kind, firstTryCorrect: false })]);
      expect(r.answers[0]).not.toHaveProperty('secondTryCorrect');
    }
  });

  it('a right check answer is played exactly like a right practice answer', () => {
    const events = [show, flashEnded, tap(7), tap(3)];
    const practice = run(startSession(plan(q(flashed)), T0), events);
    const check = run(startSession(plan(q(flashed, 'check')), T0), events);
    expect(check.state.phase).toEqual(practice.state.phase);
    expect(check.answers).toEqual([{ ...practice.answers[0], kind: 'check' }]);
  });

  it('produces nothing for an unscored warm-up, but plays it the same', () => {
    const r = run(startSession(plan(q(flashed, 'warmup')), T0), [show, flashEnded, tap(6)]);
    expect(r.state.phase).toEqual({ kind: 'answer', part: 0, helped: true });
    expect(run(r.state, [tap(7), tap(3)]).answers).toEqual([]);
  });

  it('marks the answer muted when speech failed for that question, and only that question', () => {
    let r = run(startSession(plan(q(blank), q(blank)), T0), [{ type: 'speechFailed' }, tap(3), next]);
    expect(r.answers[0]!.muted).toBe(true);
    r = run(r.state, [tap(3)]);
    expect(r.answers[0]!.muted).toBe(false);
  });

  it('clears muted when the prompt is heard later, before the answer', () => {
    const r = run(startSession(plan(q(blank)), T0), [{ type: 'speechFailed' }, { type: 'speechHeard' }, tap(3)]);
    expect(r.answers[0]!.muted).toBe(false);
  });

  it('records the time to the first tap, and never uses it', () => {
    const fast = run(startSession(plan(q(blank)), T0), [tap(3, T0 + 100)]);
    const slow = run(startSession(plan(q(blank)), T0), [tap(3, T0 + 60_000)]);
    expect(fast.answers[0]!.responseMs).toBe(100);
    expect(slow.answers[0]!.responseMs).toBe(60_000);
    expect(slow.state.phase).toEqual(fast.state.phase);
  });
});

describe('session runner: the walk through a session', () => {
  it('goes question, play break, question, finished', () => {
    let s = startSession(plan(q(blank), { type: 'playBreak' }, q(blank)), T0);
    s = run(s, [tap(3), next]).state;
    expect(s.phase).toEqual({ kind: 'playBreak' });
    expect(s.index).toBe(1);
    s = run(s, [tap(3)]).state;
    expect(s.phase).toEqual({ kind: 'playBreak' });
    s = run(s, [next]).state;
    expect(s.phase).toEqual({ kind: 'answer', part: 0, helped: false });
    s = run(s, [tap(3), next]).state;
    expect(s.phase).toEqual({ kind: 'finished' });
    expect(step(s, next).state).toBe(s);
  });

  it('an empty plan is finished at once', () => {
    expect(startSession(plan(), T0).phase).toEqual({ kind: 'finished' });
  });

  it('exposes the current step to the view', () => {
    const s = startSession(plan(q(blank, 'check')), T0);
    expect(s.step).toEqual(q(blank, 'check'));
  });
});

describe('session runner: presentation steps a game declares', () => {
  const bond: QuestionSpec = {
    skill: 'k-split-to-5',
    stage: 'counters',
    itemKey: 'bond:5=2+?',
    fact: { kind: 'bond', total: 5, part: 2 },
    frame: 'five-frame',
    showCounters: true,
    flashMs: null,
    equation: 'none',
    expected: [3],
    needsHearing: false,
    makeTen: null,
  };
  const steps = (question: QuestionSpec) => (question.stage === 'counters' && question.flashMs === null ? [{ kind: 'tap' } as const, { kind: 'wait', ms: 500 } as const] : []);
  const presented = (now: number): RunnerEvent => ({ type: 'presented', now });

  it('walks each presentation step before anything is asked; answer time starts when the question is asked', () => {
    let s = startSession(plan(q(bond)), T0, steps);
    expect(s.phase).toEqual({ kind: 'present', step: 0 });
    // Nothing is asked yet: a tap on a number does nothing.
    expect(step(s, tap(3)).state).toBe(s);
    s = step(s, presented(T0 + 4000)).state;
    expect(s.phase).toEqual({ kind: 'present', step: 1 });
    s = step(s, presented(T0 + 4500)).state;
    expect(s.phase).toEqual({ kind: 'answer', part: 0, helped: false });
    const r = step(s, tap(3, T0 + 6000));
    expect(r.state.phase).toEqual({ kind: 'celebrate' });
    expect(r.answer).toMatchObject({ skill: 'k-split-to-5', stage: 'counters', itemKey: 'bond:5=2+?', firstTryCorrect: true, responseMs: 1500, kind: 'practice' });
  });

  it('a question with no presentation steps goes straight on, as before', () => {
    const s = startSession(plan(q({ ...bond, stage: 'blank', showCounters: false, needsHearing: true })), T0, steps);
    expect(s.phase).toEqual({ kind: 'answer', part: 0, helped: false });
    expect(startSession(plan(q(flashed)), T0, steps).phase).toEqual({ kind: 'ready' });
  });

  it('presentation steps come before a flash, and each next question gets its own', () => {
    const one = () => [{ kind: 'tap' } as const];
    let s = startSession(plan(q(flashed), q(bond)), T0, one);
    expect(s.phase).toEqual({ kind: 'present', step: 0 });
    s = run(s, [presented(T0), show, flashEnded, tap(7), tap(3), next]).state;
    expect(s.index).toBe(1);
    expect(s.phase).toEqual({ kind: 'present', step: 0 });
  });

  it('presented outside a presentation step is ignored', () => {
    const s = startSession(plan(q({ ...bond, stage: 'blank' })), T0, steps);
    expect(step(s, presented(T0)).state).toBe(s);
  });

  it('a check walks the same steps as practice', () => {
    const practice = run(startSession(plan(q(bond)), T0, steps), [presented(T0)]).state;
    const check = run(startSession(plan(q(bond, 'check')), T0, steps), [presented(T0)]).state;
    expect(check.phase).toEqual(practice.phase);
    expect(check.phase).toEqual({ kind: 'present', step: 1 });
  });

  it('names the presentation step the runner is on, and nothing outside one', () => {
    let s = startSession(plan(q(bond)), T0, steps);
    expect(currentPresentStep(s)).toEqual({ kind: 'tap' });
    s = step(s, presented(T0)).state;
    expect(currentPresentStep(s)).toEqual({ kind: 'wait', ms: 500 });
    s = step(s, presented(T0)).state;
    expect(currentPresentStep(s)).toBeNull();
    expect(currentPresentStep(startSession(plan(q(flashed)), T0, steps))).toBeNull();
    expect(currentPresentStep(startSession(plan(), T0, steps))).toBeNull();
  });
});

describe('session runner: presentation steps between the parts of a question', () => {
  /** 8 + 6 at the counters stage: how many fill the ten, then the total. */
  const add: QuestionSpec = {
    skill: 'g1-add-across-10',
    stage: 'counters',
    itemKey: 'add:8+6',
    fact: { kind: 'add', a: 8, b: 6 },
    frame: 'two-ten-frames',
    showCounters: true,
    flashMs: null,
    equation: 'none',
    expected: [2, 14],
    needsHearing: false,
    makeTen: { split: 'second', toTen: 2, rest: 4 },
  };
  /** Nothing before the question; the group moves before the second part. */
  const steps = (_question: QuestionSpec, part: number) => (part === 1 ? [{ kind: 'wait', ms: 600 } as const] : []);
  const presented = (now: number): RunnerEvent => ({ type: 'presented', now });

  it('a right first part walks the steps before the second part is asked; nothing can be answered meanwhile', () => {
    let s = startSession(plan(q(add)), T0, undefined, steps);
    expect(s.phase).toEqual({ kind: 'answer', part: 0, helped: false });
    s = step(s, tap(2, T0 + 1000)).state;
    expect(s.phase).toEqual({ kind: 'present', step: 0, part: 1 });
    expect(currentPresentStep(s)).toEqual({ kind: 'wait', ms: 600 });
    expect(step(s, tap(14)).state).toBe(s);
    s = step(s, presented(T0 + 1600)).state;
    expect(s.phase).toEqual({ kind: 'answer', part: 1, helped: false });
    expect(currentPresentStep(s)).toBeNull();
    const r = step(s, tap(14, T0 + 3000));
    expect(r.state.phase).toEqual({ kind: 'celebrate' });
    // Answer time is still from when the question was first asked to the first tap.
    expect(r.answer).toMatchObject({ firstTryCorrect: true, responseMs: 1000 });
  });

  it('after a right fix, and after a wrong fix once the answer is shown, the steps still come before the next part', () => {
    const fixed = run(startSession(plan(q(add)), T0, undefined, steps), [tap(3), tap(2)]).state;
    expect(fixed.phase).toEqual({ kind: 'present', step: 0, part: 1 });
    let s = run(startSession(plan(q(add)), T0, undefined, steps), [tap(3), tap(4)]).state;
    expect(s.phase).toEqual({ kind: 'showAnswer', part: 0 });
    s = step(s, next).state;
    expect(s.phase).toEqual({ kind: 'present', step: 0, part: 1 });
    s = step(s, presented(T0)).state;
    expect(s.phase).toEqual({ kind: 'answer', part: 1, helped: false });
    const r = run(s, [tap(14)]);
    expect(r.state.phase).toEqual({ kind: 'moveOn' });
    expect(r.answers[0]).toMatchObject({ firstTryCorrect: false, secondTryCorrect: false });
  });

  it('an unhelped question that misses its first part moves on: no steps, nothing moves', () => {
    const r = run(startSession(plan(q(add, 'check')), T0, undefined, steps), [tap(3)]);
    expect(r.state.phase).toEqual({ kind: 'moveOn' });
    expect(r.answers[0]).toMatchObject({ firstTryCorrect: false, kind: 'check' });
  });

  it('says which part the question had reached, so a view can keep showing what was asked', () => {
    const first = run(startSession(plan(q(add, 'check')), T0, undefined, steps), [tap(3)]).state;
    expect(first.progress.reached).toBe(0);
    const second = run(startSession(plan(q(add, 'check')), T0, undefined, steps), [tap(2)]).state;
    expect(second.progress.reached).toBe(1);
    const missed = run(second, [presented(T0), tap(13)]).state;
    expect(missed.phase).toEqual({ kind: 'moveOn' });
    expect(missed.progress.reached).toBe(1);
    // A new question starts again from its first part.
    expect(run(missed, [next]).state.progress.reached).toBe(0);
  });

  it('a check walks the same steps as practice after a right first part', () => {
    const practice = run(startSession(plan(q(add)), T0, undefined, steps), [tap(2)]).state;
    const check = run(startSession(plan(q(add, 'check')), T0, undefined, steps), [tap(2)]).state;
    expect(check.phase).toEqual(practice.phase);
  });

  it('steps before the question are not walked between parts, nor the other way round', () => {
    const before = () => [{ kind: 'tap' } as const];
    const s = run(startSession(plan(q(flashed)), T0, before), [presented(T0), show, flashEnded, tap(7)]).state;
    expect(s.phase).toEqual({ kind: 'answer', part: 1, helped: false });
    expect(startSession(plan(q(add)), T0, undefined, steps).phase).toEqual({ kind: 'answer', part: 0, helped: false });
  });
});
