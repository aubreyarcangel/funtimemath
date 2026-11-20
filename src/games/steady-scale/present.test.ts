// Rule book (docs/teaching/rules.md), held in this file: R20: every line that reads a statement says "is the same as";
// R127: the scale is held until the verdict; R16: a side is shown by its highlight, never named.
import { describe, expect, it } from 'vitest';
import { BALANCE_CHOICE, buildQuestion, factsForSkill, type AnswerKind, type Fact, type QuestionSpec, type SkillId, type Stage } from '../../engine';
import { step, type RunnerEvent, type RunnerState } from '../../session';
import { allSampleUtterances, utteranceText } from '../../voice';
import { canPresent, padFor, partsOf, present, type Presentation } from './present';
import { begin, drive, walk, along, wrongAt } from '../../test-support';

const T0 = 5_000_000;
const { true: TRUE, false: FALSE } = BALANCE_CHOICE;
const SKILLS = ['k-balance-to-5', 'k-balance-to-10', 'g1-balance-to-20'] as const;
const STAGES = ['counters', 'numerals', 'missing'] as const;

type BalanceFact = Extract<Fact, { kind: 'balance' }>;
const fact = (left: number[], right: number[], place: number, instead: number | null = null): BalanceFact => ({ kind: 'balance', left, right, place, instead });
const q = (skill: SkillId, stage: Stage, f: BalanceFact): QuestionSpec => buildQuestion({ skill, stage, fact: f, flashMs: 3000 });
const runner = (question: QuestionSpec, kind: AnswerKind = 'practice') => begin(question, { kind, now: T0 });
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const next: RunnerEvent = { type: 'next', now: T0 + 2 };
const at = (question: QuestionSpec, taps: number[], kind: AnswerKind = 'practice') => drive(runner(question, kind), taps.map(tap));
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const tokens = (t: Presentation['statement']['first']) => t.map((x) => (x.kind === 'num' ? String(x.value) : x.kind === 'op' ? x.text : '☐')).join(' ');
const written = (p: Presentation) => `${tokens(p.statement.first)} = ${tokens(p.statement.second)}`;
const pans = (p: Presentation) => [p.first, p.second].map((s) => `${s.count}${s.covered ? ' covered' : ''}${s.total === null ? '' : ` [${s.total}]`}`);

// 3 + 2 = 5, true, within 5; 3 + 1 = 5, false (the 2 written as 1).
const SUM_TRUE = fact([3, 2], [5], 0);
const SUM_FALSE = fact([3, 2], [5], 1, 1);
// 3 + 2 = 4 + 1, marked on the 4: true, and the trap 3 + 2 = 5 + 1.
const BOTH_TRUE = fact([3, 2], [4, 1], 2);
const BOTH_TRAP = fact([3, 2], [4, 1], 2, 5);

describe('Steady scale presents every statement question', () => {
  it('can present every fact of its three skills at every one of their stages, and nothing else', () => {
    for (const skill of SKILLS) {
      for (const stage of STAGES) for (const f of factsForSkill(skill)) expect(canPresent(buildQuestion({ skill, stage, fact: f, flashMs: 1500 })), `${skill} ${stage}`).toBe(true);
    }
    expect(canPresent(buildQuestion({ skill: 'k-compare-to-10', stage: 'counters', fact: { kind: 'compare', top: 4, bottom: 7, ask: 'more' }, flashMs: 1500 }))).toBe(false);
    // A statement on another skill, at a stage it does not ask, or with answers other than the ones it says.
    expect(canPresent(buildQuestion({ skill: 'k-join-to-5', stage: 'counters', fact: SUM_TRUE, flashMs: 1500 }))).toBe(false);
    expect(canPresent(buildQuestion({ skill: 'k-balance-to-5', stage: 'blank', fact: SUM_TRUE, flashMs: 1500 }))).toBe(false);
    expect(canPresent({ ...q('k-balance-to-5', 'counters', SUM_TRUE), expected: [5, FALSE] })).toBe(false);
    expect(canPresent({ ...q('k-balance-to-5', 'counters', SUM_TRUE), flashMs: 1500 })).toBe(false);
  });

  it('asks each side that adds, then the verdict; at the missing stage the whole side, if it adds, then the missing number', () => {
    expect(partsOf(q('k-balance-to-5', 'counters', SUM_TRUE))).toEqual([{ kind: 'sum', side: 'first' }, { kind: 'verdict' }]);
    expect(partsOf(q('k-balance-to-5', 'numerals', fact([5], [4, 1], 1)))).toEqual([{ kind: 'sum', side: 'second' }, { kind: 'verdict' }]);
    expect(partsOf(q('k-balance-to-10', 'counters', BOTH_TRUE))).toEqual([{ kind: 'sum', side: 'first' }, { kind: 'sum', side: 'second' }, { kind: 'verdict' }]);
    expect(partsOf(q('k-balance-to-10', 'missing', BOTH_TRUE))).toEqual([{ kind: 'sum', side: 'first' }, { kind: 'missing' }]);
    expect(partsOf(q('k-balance-to-5', 'missing', fact([5], [4, 1], 2)))).toEqual([{ kind: 'missing' }]);
  });

  it('answers totals and missing numbers on a pad from 0 to as many as a pan holds', () => {
    expect(padFor(q('k-balance-to-5', 'counters', SUM_TRUE))).toEqual({ min: 0, max: 5 });
    expect(padFor(q('k-balance-to-10', 'missing', BOTH_TRUE))).toEqual({ min: 0, max: 10 });
    expect(padFor(q('g1-balance-to-20', 'numerals', fact([14], [10, 4], 1)))).toEqual({ min: 0, max: 20 });
  });
});

describe('counters and numerals: each side’s total, then true or false, then the scale let go', () => {
  it('first, what the side that adds is worth: the statement along the beam, the scale held, that side highlighted, the pad', () => {
    const p = present(runner(q('k-balance-to-5', 'counters', SUM_FALSE)));
    expect(written(p)).toBe('3 + 1 = 5');
    expect(p.kind).toBe('five-frame');
    expect(pans(p)).toEqual(['4', '5 [5]']);
    expect(p.beam).toBe('held');
    expect(p.highlight).toBe('first');
    expect(p.pad).toEqual({ min: 0, max: 5 });
    expect(p.verdict).toBe(false);
    expect(said(p)).toBe("What's 3 plus 1?");
  });

  it('then the verdict: the total written under its pan, the two keys, no pad, the question asked before the statement is read', () => {
    const p = present(at(q('k-balance-to-5', 'counters', SUM_FALSE), [4]));
    expect(pans(p)).toEqual(['4 [4]', '5 [5]']);
    expect(p.beam).toBe('held');
    expect(p.highlight).toBeNull();
    expect(p.verdict).toBe(true);
    expect(p.pad).toBeNull();
    expect(said(p)).toBe('True, or false? 3 plus 1 is the same as 5.');
  });

  it('a right verdict lets the scale go: balanced for a true statement, tipped toward the side worth more for a false one', () => {
    const t = present(at(q('k-balance-to-5', 'counters', SUM_TRUE), [5, TRUE]));
    expect(t.beam).toBe('balanced');
    expect(said(t)).toBe('True. 3 plus 2 is the same as 5.');
    expect(t.celebration?.map(tokens)).toEqual(['3 + 2 = 5']);
    const f = present(at(q('k-balance-to-5', 'counters', SUM_FALSE), [4, FALSE]));
    expect(f.beam).toBe('second');
    expect(said(f)).toBe('False. 3 plus 1 is 4. 4 is not the same as 5.');
    // The card restates only true maths: what the side that adds is worth.
    expect(f.celebration?.map(tokens)).toEqual(['3 + 1 = 4']);
  });

  it('both sides: each total in reading order, then the verdict; the trap is false, and its card has both sides worked out', () => {
    const question = q('k-balance-to-10', 'counters', BOTH_TRAP);
    expect(written(present(runner(question)))).toBe('3 + 2 = 5 + 1');
    const second = present(at(question, [5]));
    expect(second.highlight).toBe('second');
    expect(said(second)).toBe("What's 5 plus 1?");
    expect(said(present(at(question, [5, 6])))).toBe('True, or false? 3 plus 2 is the same as 5 plus 1.');
    const end = present(at(question, [5, 6, FALSE]));
    expect(end.beam).toBe('second');
    expect(said(end)).toBe('False. 3 plus 2 is 5. 5 plus 1 is 6. 5 is not the same as 6.');
    expect(end.celebration?.map(tokens)).toEqual(['3 + 2 = 5', '5 + 1 = 6']);
    const right = present(at(q('k-balance-to-10', 'counters', BOTH_TRUE), [5, 5, TRUE]));
    expect(said(right)).toBe('True. 3 plus 2 is 5. 4 plus 1 is 5. 3 plus 2 is the same as 4 plus 1.');
    expect(right.celebration?.map(tokens)).toEqual(['3 + 2 = 4 + 1']);
  });

  it('the total first: the side of one number is written under its pan from the start and never asked', () => {
    const p = present(runner(q('k-balance-to-10', 'counters', fact([8], [5, 3], 2, 2))));
    expect(written(p)).toBe('8 = 5 + 2');
    expect(pans(p)).toEqual(['8 [8]', '7']);
    expect(p.highlight).toBe('second');
    expect(said(present(at(q('k-balance-to-10', 'counters', fact([8], [5, 3], 2, 2)), [7, FALSE])))).toBe('False. 5 plus 2 is 7. 8 is not the same as 7.');
  });

  it('the numerals stage: each pan under its cover until the scale is let go', () => {
    const question = q('k-balance-to-5', 'numerals', SUM_FALSE);
    expect(pans(present(runner(question)))).toEqual(['4 covered', '5 covered [5]']);
    expect(pans(present(at(question, [4])))).toEqual(['4 covered [4]', '5 covered [5]']);
    const end = present(at(question, [4, FALSE]));
    expect(pans(end)).toEqual(['4 [4]', '5 [5]']);
    expect(end.beam).toBe('second');
  });
});

describe('help after a wrong first try: "Let’s look together.", the model, and the same part again', () => {
  it('a wrong total: at the counters stage that side stays highlighted with its counters in view; at the numerals stage its cover lifts and stays lifted', () => {
    const c = present(at(q('k-balance-to-5', 'counters', SUM_TRUE), [4]));
    expect(c.highlight).toBe('first');
    expect(pans(c)).toEqual(['5', '5 [5]']);
    expect(said(c)).toBe("Let's look together. What's 3 plus 2?");
    const n = q('k-balance-to-5', 'numerals', SUM_TRUE);
    expect(pans(present(at(n, [4])))).toEqual(['5', '5 covered [5]']);
    expect(present(at(n, [4])).beam).toBe('held');
    expect(pans(present(at(n, [4, 5])))).toEqual(['5 [5]', '5 covered [5]']);
    expect(pans(present(at(n, [4, 4])))).toEqual(['5 [5]', '5 covered [5]']);
    expect(said(present(at(n, [4, 4])))).toBe("It's 5. 3 plus 2 is 5.");
  });

  it('a wrong verdict: the scale is let go and shows the truth, every cover lifted, and the two keys still answer', () => {
    const question = q('k-balance-to-5', 'numerals', SUM_FALSE);
    const p = present(at(question, [4, TRUE]));
    expect(p.beam).toBe('second');
    expect(pans(p)).toEqual(['4 [4]', '5 [5]']);
    expect(p.verdict).toBe(true);
    expect(said(p)).toBe("Let's look together. True, or false? 3 plus 1 is the same as 5.");
    const shown = present(at(question, [4, TRUE, TRUE]));
    expect(said(shown)).toBe("It's false. 3 plus 1 is 4. 4 is not the same as 5.");
    expect(shown.beam).toBe('second');
    expect(shown.verdict).toBe(false);
    expect(said(present(at(q('k-balance-to-5', 'numerals', SUM_TRUE), [5, FALSE, FALSE])))).toBe("It's true. 3 plus 2 is the same as 5.");
  });

  it('a right fix of the verdict celebrates, as after a right first try', () => {
    const p = present(at(q('k-balance-to-5', 'counters', SUM_FALSE), [4, TRUE, FALSE]));
    expect(p.celebration).not.toBeNull();
    expect(said(p)).toBe('False. 3 plus 1 is 4. 4 is not the same as 5.');
  });
});

describe('missing: the number that keeps the scale balanced', () => {
  const question = q('k-balance-to-10', 'missing', BOTH_TRUE);

  it('the blank where the marked number is, the scale held, the pans covered; first what the whole side is worth', () => {
    const p = present(runner(question));
    expect(written(p)).toBe('3 + 2 = ☐ + 1');
    expect(p.beam).toBe('held');
    expect(pans(p)).toEqual(['5 covered', '1 covered']);
    expect(p.highlight).toBe('first');
    expect(said(p)).toBe("What's 3 plus 2?");
  });

  it('then the missing number, asked as the statement reads, its side highlighted', () => {
    const p = present(at(question, [5]));
    expect(pans(p)).toEqual(['5 covered [5]', '1 covered']);
    expect(p.highlight).toBe('second');
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(said(p)).toBe('3 plus 2 is the same as what, plus 1?');
  });

  it('a right number: the covers lift, every counter in place, the scale let go and balanced', () => {
    const p = present(at(question, [5, 4]));
    expect(pans(p)).toEqual(['5 [5]', '5 [5]']);
    expect(p.beam).toBe('balanced');
    expect(said(p)).toBe('3 plus 2 is 5. 4 plus 1 is 5. 3 plus 2 is the same as 4 plus 1.');
    expect(p.celebration?.map(tokens)).toEqual(['3 + 2 = 4 + 1']);
  });

  it('a wrong number: the covers lift, the whole side on its pan and only the number written on the other, the scale tipped toward the whole side', () => {
    const p = present(at(question, [5, 3]));
    expect(pans(p)).toEqual(['5 [5]', '1']);
    expect(p.beam).toBe('first');
    expect(said(p)).toBe("Let's look together. 3 plus 2 is the same as what, plus 1?");
    const shown = present(at(question, [5, 3, 3]));
    expect(said(shown)).toBe("It's 4. 3 plus 2 is the same as 4 plus 1.");
    expect(pans(shown)).toEqual(['5 [5]', '5 [5]']);
    expect(shown.beam).toBe('balanced');
  });

  it('a missing number second in its side is asked as his missing part, never "4 plus what" (R8)', () => {
    const p = present(runner(q('k-balance-to-5', 'missing', fact([5], [4, 1], 2))));
    expect(written(p)).toBe('5 = 4 + ☐');
    expect(said(p)).toBe("The total is 5. One part is 4. What's the other part?");
    expect(said(present(runner(q('k-balance-to-5', 'missing', fact([3, 2], [5], 0)))))).toBe('What, plus 2 is the same as 5?');
    expect(said(present(at(q('k-balance-to-5', 'missing', fact([3, 2], [5], 0)), [3])))).toBe('3 plus 2 is the same as 5.');
  });
});

describe('a delayed check or placement question looks and sounds like practice, and a miss reveals nothing', () => {
  it('asked the same way in every kind, part by part', () => {
    for (const stage of STAGES) {
      const question = q('k-balance-to-10', stage, BOTH_TRAP);
      for (const kind of ['check', 'placement', 'warmup'] as const) {
        const practice = walk(runner(question), along('right')).filter((s) => s.phase.kind === 'answer').map(present);
        const other = walk(runner(question, kind), along('right')).filter((s) => s.phase.kind === 'answer').map(present);
        expect(other, `${stage} ${kind}`).toEqual(practice);
      }
    }
  });

  it('a wrong part on a check moves on with "Next one.", the scale still held and the covers down', () => {
    const verdict = present(at(q('k-balance-to-5', 'numerals', SUM_FALSE), [4, TRUE], 'check'));
    expect(said(verdict)).toBe('Next one.');
    expect(verdict.beam).toBe('held');
    expect(pans(verdict)).toEqual(['4 covered [4]', '5 covered [5]']);
    const missing = present(at(q('k-balance-to-10', 'missing', BOTH_TRUE), [5, 3], 'check'));
    expect(missing.beam).toBe('held');
    expect(pans(missing)).toEqual(['5 covered [5]', '1 covered']);
  });

  it('a practice question that ends without a celebration (a total shown, the rest right) shows the scale let go', () => {
    const p = present(at(q('k-balance-to-10', 'numerals', BOTH_TRUE), [4, 4], 'practice'));
    expect(p.prompt && utteranceText(p.prompt)).toBe("It's 5. 3 plus 2 is 5.");
    let s = step(at(q('k-balance-to-10', 'numerals', BOTH_TRUE), [4, 4]), next).state;
    s = drive(s, [tap(5), tap(TRUE)]);
    expect(s.phase.kind).toBe('moveOn');
    expect(present(s).beam).toBe('balanced');
    expect(said(present(s))).toBe('Next one.');
  });
});

/** Every state a question passes through on every path, in practice and on a check. */
function everyState(question: QuestionSpec): RunnerState[] {
  const out: RunnerState[] = [];
  for (const kind of ['practice', 'check'] as const) {
    for (const script of [along('right'), along('fixed'), along('wrong'), ...question.expected.map((_, i) => wrongAt(i))]) out.push(...walk(runner(question, kind), script, { stopAt: ['finished'] }));
  }
  return out;
}

describe('nothing moves while a question is open', () => {
  it('every fact, every stage: before the last part is answered or helped, the scale is held and never highlights a verdict', () => {
    for (const skill of SKILLS) {
      for (const stage of STAGES) {
        for (const f of factsForSkill(skill).filter((_, i) => i % 7 === 0)) {
          const question = q(skill, stage, f as BalanceFact);
          const last = question.expected.length - 1;
          for (const s of everyState(question)) {
            if (s.step?.type !== 'question' || (s.phase.kind !== 'answer' && s.phase.kind !== 'showAnswer')) continue;
            if (s.phase.part === last && (s.phase.kind === 'showAnswer' || s.phase.helped)) continue;
            expect(present(s).beam, `${skill} ${stage} ${question.itemKey} ${JSON.stringify(s.phase)}`).toBe('held');
          }
        }
      }
    }
  });

  it('one picture kind, one statement and one pad’s place in every state of a question', () => {
    for (const [skill, f] of [['k-balance-to-5', SUM_FALSE], ['k-balance-to-10', BOTH_TRAP], ['g1-balance-to-20', fact([8, 6], [10, 4], 2, 14)]] as const) {
      for (const stage of STAGES) {
        const states = everyState(q(skill, stage, f)).filter((s) => s.step?.type === 'question' && s.phase.kind !== 'finished').map(present);
        expect(new Set(states.map((p) => `${p.kind} ${written(p)} ${JSON.stringify(p.room)}`)).size, `${skill} ${stage}`).toBe(1);
      }
    }
  });
});

/** Every line Steady scale says, at every fact and stage, on every path, in practice and on a check. */
function everyLine(): Set<string> {
  const lines = new Set<string>();
  for (const skill of SKILLS) {
    for (const stage of STAGES) {
      for (const f of factsForSkill(skill)) {
        for (const s of everyState(q(skill, stage, f as BalanceFact))) {
          if (s.step?.type !== 'question' || s.phase.kind === 'finished') continue;
          const p = present(s);
          if (p.prompt) lines.add(utteranceText(p.prompt));
        }
      }
    }
  }
  return lines;
}

describe('spoken lines', () => {
  const lines = everyLine();

  it('each spoken utterance, at every fact, stage and path, is one of allSampleUtterances (so each has its clips checked)', () => {
    const sample = new Set(allSampleUtterances().map(utteranceText));
    expect([...lines].filter((l) => !sample.has(l))).toEqual([]);
  });

  it('every statement read aloud says "is the same as", never "equals", "makes" or "the answer is" (R20); no side is called left or right (R16)', () => {
    const all = [...lines].join(' ');
    expect(all).toContain('is the same as');
    expect(all).not.toMatch(/\bequals?\b|\bmakes?\b|\banswer\b|\bleft\b|\bright\b|\bwrong\b/i);
  });

  it('a statement is read only after "True, or false?" is asked, or once it holds; a false one is said only as "is not the same as"', () => {
    const value = (a?: string, b?: string) => Number(a) + (b === undefined ? 0 : Number(b));
    let read = 0;
    for (const l of lines) {
      const sentences = l.split(/(?<=[.?!]) /);
      sentences.forEach((t, i) => {
        const m = /^(\d+)(?: plus (\d+))? is the same as (\d+)(?: plus (\d+))?\.$/.exec(t);
        if (!m || value(m[1], m[2]) === value(m[3], m[4])) return;
        read++;
        expect(sentences[i - 1], l).toBe('True, or false?');
      });
      for (const m of l.matchAll(/(\d+) is not the same as (\d+)\./g)) expect(m[1], l).not.toBe(m[2]);
    }
    expect(read).toBeGreaterThan(0);
  });
});
