// Rule book (docs/teaching/rules.md), held in this file: R48: both numbers stay in view; R97: the words more and fewer are asked.
import { describe, expect, it } from 'vitest';
import { COMPARE_CHOICE, buildQuestion, factsForSkill, type AnswerKind, type CompareAsk, type PlanStep, type QuestionSpec, type SkillId } from '../../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { allSampleUtterances, utteranceText } from '../../voice';
import { canPresent, padFor, present, type Presentation } from './present';

const T0 = 5_000_000;
const { same: SAME, top: TOP, bottom: BOTTOM } = COMPARE_CHOICE;
const ASK_MORE = 'Are they the same? Or does one have more?';
const ASK_FEWER = 'Are they the same? Or does one have fewer?';

const q = (skill: SkillId, top: number, bottom: number, ask: CompareAsk = 'more'): QuestionSpec =>
  buildQuestion({ skill, stage: 'counters', fact: { kind: 'compare', top, bottom, ask }, flashMs: 3000 });
const k10 = (top: number, bottom: number, ask: CompareAsk = 'more') => q('k-compare-to-10', top, bottom, ask);

function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}
const runner = (question: QuestionSpec, kind: AnswerKind = 'practice') => startSession({ game: 'match-maker', steps: [stepOf(question, kind)] }, T0);
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const next: RunnerEvent = { type: 'next', now: T0 + 2 };
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const at = (question: QuestionSpec, taps: number[], kind: AnswerKind = 'practice') => drive(runner(question, kind), taps.map(tap));

describe('Match maker presents every comparing question', () => {
  it('can present every fact of every comparing skill, and nothing else', () => {
    for (const skill of ['k-compare-to-5', 'k-compare-to-10', 'g1-compare-to-20'] as const) {
      for (const fact of factsForSkill(skill)) expect(canPresent(buildQuestion({ skill, stage: 'counters', fact, flashMs: 3000 })), skill).toBe(true);
    }
    expect(canPresent(buildQuestion({ skill: 'k-see-to-5', stage: 'counters', fact: { kind: 'see', count: 3, target: 5 }, flashMs: 3000 }))).toBe(false);
  });

  it('draws each number on the skill’s frame: five frames within 5, ten frames within 10, two ten frames each within 20', () => {
    expect(present(runner(q('k-compare-to-5', 3, 5))).picture.layout.kind).toBe('five-frame');
    expect(present(runner(k10(4, 7))).picture.layout.kind).toBe('ten-frame');
    expect(present(runner(q('g1-compare-to-20', 12, 15))).picture.layout.kind).toBe('two-ten-frames');
  });

  it('answers "how many" on a pad from 0 to as many as the frame holds', () => {
    expect(padFor(q('k-compare-to-5', 3, 5))).toEqual({ min: 0, max: 5 });
    expect(padFor(k10(4, 7))).toEqual({ min: 0, max: 10 });
    expect(padFor(q('g1-compare-to-20', 12, 15))).toEqual({ min: 0, max: 20 });
  });
});

describe('first part, in his order: are they the same, or does one have more (or fewer) (R90)', () => {
  it('both numbers in view at once, nothing matched, the frames and the same key to tap, no pad yet but its place kept', () => {
    const p = present(runner(k10(4, 7)));
    expect(p.picture).toMatchObject({ layout: { top: { count: 4 }, bottom: { count: 7 } }, matched: false });
    expect(p.choices).toBe(true);
    expect(said(p)).toBe(ASK_MORE);
    expect(p.pad).toBeNull();
    expect(p.room).toEqual({ min: 0, max: 10 });
  });

  it('asks "same" first, then "more" or "fewer", with the word the question was drawn with', () => {
    expect(said(present(runner(k10(4, 7, 'fewer'))))).toBe(ASK_FEWER);
  });

  it('asks the same words whichever row has more, and when they are the same, so the question gives nothing away', () => {
    for (const ask of ['more', 'fewer'] as const) {
      expect(new Set([k10(4, 7, ask), k10(7, 4, ask), k10(6, 6, ask)].map((x) => said(present(runner(x)))))).toEqual(new Set([ask === 'more' ? ASK_MORE : ASK_FEWER]));
    }
  });
});

describe('second part: how many more, or how many fewer, on the pad', () => {
  it('after the right row: "How many more on the bottom?", the same picture, the frames no longer answer', () => {
    const p = present(at(k10(4, 7), [BOTTOM]));
    expect(said(p)).toBe('How many more on the bottom?');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.choices).toBe(false);
    expect(p.picture.matched).toBe(false);
  });

  it('names the row that has more, top or bottom, as the child just did (R16)', () => {
    expect(said(present(at(q('g1-compare-to-20', 15, 12), [TOP])))).toBe('How many more on the top?');
  });

  it('the fewer path end to end: tap the row with fewer, "How many fewer on the top?", the same number, and the celebration leads with fewer', () => {
    let s = at(k10(4, 7, 'fewer'), [TOP]);
    expect(said(present(s))).toBe('How many fewer on the top?');
    expect(present(s).pad).toEqual({ min: 0, max: 10 });
    s = step(s, tap(3)).state;
    expect(s.phase.kind).toBe('celebrate');
    expect(s.progress.firstTryCorrect).toBe(true);
    const p = present(s);
    expect(said(p)).toBe('4 is 3 fewer than 7. 7 is 3 more than 4.');
    expect(p.picture.matched).toBe(true);
    expect(p.celebration).toEqual({ top: 4, bottom: 7, extra: 3 });
  });

  it('asked "fewer", the row with more is a wrong first try, helped with "fewer" asked again', () => {
    const p = present(at(k10(4, 7, 'fewer'), [BOTTOM]));
    expect(p.picture.matched).toBe(true);
    expect(said(p)).toBe(`Let's look together. Match them up. ${ASK_FEWER}`);
    expect(said(present(at(k10(4, 7, 'fewer'), [BOTTOM, SAME])))).toBe('The top has fewer.');
    expect(said(present(at(k10(4, 7, 'fewer'), [TOP, 2])))).toBe(`Let's look together. Match them up. How many fewer on the top?`);
    expect(said(present(at(k10(4, 7, 'fewer'), [TOP, 2, 4])))).toBe(`It's 3. 4 is 3 fewer than 7.`);
  });

  it('a right answer celebrates: "7 is 3 more than 4. 4 is 3 fewer than 7.", with the matching drawn (R15, R51)', () => {
    const p = present(at(k10(4, 7), [BOTTOM, 3]));
    expect(said(p)).toBe('7 is 3 more than 4. 4 is 3 fewer than 7.');
    expect(p.picture.matched).toBe(true);
    expect(p.celebration).toEqual({ top: 4, bottom: 7, extra: 3 });
    expect(p.pad).toBeNull();
    expect(p.choices).toBe(false);
  });

  it('the same: the same key ends the question, with no second question, whichever word was asked', () => {
    for (const ask of ['more', 'fewer'] as const) {
      const s = at(k10(6, 6, ask), [SAME]);
      expect(s.phase.kind).toBe('celebrate');
      const p = present(s);
      expect(said(p)).toBe(`They're the same. 6 and 6 are the same.`);
      expect(p.celebration).toEqual({ top: 6, bottom: 6, extra: 0 });
      expect(p.picture.matched).toBe(true);
    }
  });
});

describe('help after a wrong first try: a line joins each counter to the one beneath it, a ring goes round each extra, and the question is asked again', () => {
  it('a wrong row: the matching appears and the first question is asked again; the frames still answer', () => {
    const p = present(at(k10(4, 7), [TOP]));
    expect(p.picture.matched).toBe(true);
    expect(said(p)).toBe(`Let's look together. Match them up. ${ASK_MORE}`);
    expect(p.choices).toBe(true);
    expect(p.pad).toBeNull();
  });

  it('the same key on an unequal pair is helped the same way; so is a row on a same pair', () => {
    expect(present(at(k10(4, 7), [SAME])).picture.matched).toBe(true);
    const same = present(at(k10(5, 5), [TOP]));
    expect(same.picture.matched).toBe(true);
    expect(said(same)).toBe(`Let's look together. Match them up. ${ASK_MORE}`);
  });

  it('a right fix goes on to "how many more", asked afresh with the picture as it was (the matching would give it away)', () => {
    const p = present(at(k10(4, 7), [TOP, BOTTOM]));
    expect(said(p)).toBe('How many more on the bottom?');
    expect(p.picture.matched).toBe(false);
    expect(p.pad).toEqual({ min: 0, max: 10 });
  });

  it('a wrong fix shows the answer with the matching, then goes on to "how many more"', () => {
    const shown = at(k10(4, 7), [TOP, SAME]);
    expect(shown.phase).toEqual({ kind: 'showAnswer', part: 0 });
    const p = present(shown);
    expect(said(p)).toBe('The bottom has more.');
    expect(p.picture.matched).toBe(true);
    expect(p.choices).toBe(false);
    expect(said(present(drive(shown, [next])))).toBe('How many more on the bottom?');
  });

  it('a wrong fix on a same pair: "They\'re the same.", and the question ends', () => {
    const s = at(k10(5, 5), [TOP, BOTTOM]);
    expect(s.phase).toEqual({ kind: 'showAnswer', part: 0 });
    expect(said(present(s))).toBe(`They're the same.`);
  });

  it('a wrong "how many more": the matching appears and it is asked again', () => {
    const p = present(at(k10(4, 7), [BOTTOM, 2]));
    expect(p.picture.matched).toBe(true);
    expect(said(p)).toBe(`Let's look together. Match them up. How many more on the bottom?`);
    expect(p.pad).toEqual({ min: 0, max: 10 });
  });

  it('a wrong fix of "how many more" shows it: "It\'s 3. 7 is 3 more than 4."', () => {
    const p = present(at(k10(4, 7), [BOTTOM, 2, 4]));
    expect(said(p)).toBe(`It's 3. 7 is 3 more than 4.`);
    expect(p.picture.matched).toBe(true);
  });

  it('after a fixed part the question still celebrates, though its first try did not count', () => {
    const s = at(k10(4, 7), [TOP, BOTTOM, 3]);
    expect(s.phase.kind).toBe('celebrate');
    expect(s.progress.firstTryCorrect).toBe(false);
  });
});

describe('a delayed check or placement question looks and sounds like practice, and an unhelped miss reveals nothing', () => {
  it('asked the same way in every kind', () => {
    for (const kind of ['check', 'placement', 'warmup'] as const) {
      for (const ask of ['more', 'fewer'] as const) {
        expect(present(runner(k10(4, 7, ask), kind))).toEqual(present(runner(k10(4, 7, ask))));
      }
      expect(present(at(k10(4, 7), [BOTTOM], kind))).toEqual(present(at(k10(4, 7), [BOTTOM])));
    }
  });

  it('a wrong first part on a check moves on with nothing matched, and "how many more" is never asked', () => {
    const s = at(k10(4, 7), [TOP], 'check');
    expect(s.phase.kind).toBe('moveOn');
    const p = present(s);
    expect(p.picture.matched).toBe(false);
    expect(said(p)).toBe('Next one.');
    expect(p.pad).toBeNull();
  });

  it('a wrong second part on a check moves on with nothing matched', () => {
    const p = present(at(k10(4, 7), [BOTTOM, 5], 'check'));
    expect(p.picture.matched).toBe(false);
    expect(said(p)).toBe('Next one.');
  });
});

describe('the picture never moves within a question', () => {
  it('one frame kind and the same counts in every state, matched or not', () => {
    const states = [[], [TOP], [TOP, BOTTOM], [TOP, BOTTOM, 2], [TOP, BOTTOM, 2, 3], [BOTTOM, 3]].map((t) => present(at(k10(4, 7), t)).picture);
    expect(new Set(states.map((p) => `${p.layout.kind}:${p.layout.top.count}:${p.layout.bottom.count}`)).size).toBe(1);
  });

  it('the pad’s place is kept at the one size in every state', () => {
    const rooms = [[], [TOP], [BOTTOM], [BOTTOM, 2], [BOTTOM, 3]].map((t) => present(at(k10(4, 7), t)).room);
    expect(new Set(rooms.map((r) => JSON.stringify(r))).size).toBe(1);
  });
});

/** Every line Match maker says, at every fact, either word, on every path: right, wrong then right, wrong twice, in each part; and on a check. */
function everyLine(): Set<string> {
  const lines = new Set<string>();
  for (const skill of ['k-compare-to-5', 'k-compare-to-10', 'g1-compare-to-20'] as const) {
    for (const fact of factsForSkill(skill)) {
      if (fact.kind !== 'compare') continue;
      const question = q(skill, fact.top, fact.bottom, fact.ask);
      const [first, second] = question.expected;
      const wrongFirst = first === SAME ? TOP : SAME;
      const runs = [[first!, ...(second === undefined ? [] : [second])], [wrongFirst, first!], [wrongFirst, wrongFirst]];
      if (second !== undefined) runs.push([first!, second + 1, second], [first!, second + 1, second + 2], [wrongFirst, wrongFirst, second, second]);
      for (const kind of ['practice', 'check'] as const) {
        for (const taps of runs) {
          let s = runner(question, kind);
          const queue = [...taps];
          for (let i = 0; i < 12 && s.step !== null; i++) {
            const p = present(s);
            if (p.prompt) lines.add(utteranceText(p.prompt));
            if (s.phase.kind === 'answer') {
              const v = queue.shift();
              if (v === undefined) break;
              s = step(s, tap(v)).state;
            } else if (s.phase.kind === 'showAnswer') s = step(s, next).state;
            else break;
          }
        }
      }
    }
  }
  return lines;
}

describe('the voice catalogue’s sample covers every line Match maker says', () => {
  it('each spoken utterance, at every fact and on every path, is one of allSampleUtterances (so each has its clips checked)', () => {
    const sample = new Set(allSampleUtterances().map(utteranceText));
    const missing = [...everyLine()].filter((l) => !sample.has(l));
    expect(missing).toEqual([]);
  });
});

describe('spoken lines', () => {
  it('never say "less", "add", "plus" or "take away", at any fact, either word, as asked, helped, fixed or celebrated (R15, R142)', () => {
    const lines = new Set<string>();
    for (const skill of ['k-compare-to-5', 'k-compare-to-10', 'g1-compare-to-20'] as const) {
      for (const fact of factsForSkill(skill)) {
        if (fact.kind !== 'compare') continue;
        const question = q(skill, fact.top, fact.bottom, fact.ask);
        const [first, second] = question.expected;
        const wrongFirst = first === SAME ? TOP : SAME;
        const runs = [[first!, ...(second === undefined ? [] : [second])], [wrongFirst, first!], [wrongFirst, wrongFirst]];
        if (second !== undefined) runs.push([first!, second + 1, second], [first!, second + 1, second + 2]);
        for (const taps of runs) {
          let s = runner(question);
          const queue = [...taps];
          for (let i = 0; i < 12 && s.step !== null; i++) {
            const p = present(s);
            if (p.prompt) lines.add(utteranceText(p.prompt));
            if (s.phase.kind === 'answer') {
              const v = queue.shift();
              if (v === undefined) break;
              s = step(s, tap(v)).state;
            } else if (s.phase.kind === 'showAnswer') s = step(s, next).state;
            else break;
          }
        }
      }
    }
    expect(lines.size).toBeGreaterThan(30);
    for (const l of lines) expect(l).not.toMatch(/\b(less|add|adding|adds|plus|minus|take away|left|right)\b/i);
    expect([...lines].some((l) => /^How many fewer/.test(l))).toBe(true);
    expect([...lines].some((l) => /^How many more/.test(l))).toBe(true);
  });
});
