/**
 * The engine names a question's answer parts once (`expected`); each game says them, and Make-ten mover and
 * Bond builder refuse a question whose `expected` they disagree with (issue #69, docs/adr/0011). This sweep
 * holds every game to them, for every skill, every fact and every stage the engine builds, through what the
 * game says (its spoken lines), part by part:
 *
 * - the game the skill belongs to can present the question (each game's `canPresent` also refuses an answer
 *   key of the wrong length; Make-ten mover's refuses any key other than the answers it says);
 * - answered right, the game asks as many parts as `expected` has, each as a question, and celebrates;
 * - after a second miss on each part, the line it says first is exactly "It's X." for that part's X, and the
 *   maths it restates with it holds X;
 * - the celebration's maths holds every answer part;
 * - every sum, difference and bond said with the answer or in the celebration is true ("8 plus 6 is 14").
 *
 * What it does not check: the drawn maths (the equation, the work and the pictures; the markup is not
 * drawn here); Match maker's first part, a row chosen rather than a number said; and Flash frame's
 * "It's X." line, which reads `expected` itself, so only its restatement and celebration are independent.
 */
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill, type PlanStep, type QuestionSpec } from '../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../session';
import { LINES, lineText, type Line, type Utterance } from '../voice';
import { gameModule, type GameModule } from './registry';

const T0 = 7_000_000;

interface Walked {
  readonly state: RunnerState;
  readonly said: Utterance | null;
  /** The parts asked as a question, in order, the first time each was asked. */
  readonly asked: readonly number[];
}

/** Walks a question, answering each part right until part `wrongAt`, which is missed twice; stops at the first showAnswer or celebrate. */
function walk(mod: GameModule, q: QuestionSpec, wrongAt: number | null): Walked {
  const st: PlanStep = { type: 'question', question: q, meta: { kind: 'practice', hints: true, scored: true, droppedFrom: null } };
  let s: RunnerState = startSession({ game: mod.id, steps: [st] }, T0, mod.presentSteps, mod.partSteps);
  const asked: number[] = [];
  for (let n = 0; n < 60; n++) {
    const ph = s.phase;
    if (ph.kind === 'showAnswer' || ph.kind === 'celebrate' || ph.kind === 'moveOn' || ph.kind === 'finished') break;
    let e: RunnerEvent;
    if (ph.kind === 'present') e = { type: 'presented', now: T0 };
    else if (ph.kind === 'ready') e = { type: 'show' };
    else if (ph.kind === 'flash') e = { type: 'flashEnded', now: T0 };
    else if (ph.kind === 'answer') {
      if (!ph.helped && mod.prompt(s)?.some((l) => l.end === '?')) asked.push(ph.part);
      const right = q.expected[ph.part]!;
      e = { type: 'tap', value: ph.part === wrongAt ? (right === 0 ? 1 : right - 1) : right, now: T0 };
    } else e = { type: 'next', now: T0 };
    s = step(s, e).state;
  }
  return { state: s, said: mod.prompt(s), asked };
}

/** "You have 10 already." (and no more): it says that none more are needed, 0. */
const ALREADY = /^You have \d+ already\.$/;

/** The numbers a line says. */
const numbersOf = (l: Line): number[] => [...(lineText(l).match(/\d+/g) ?? []).map(Number), ...(ALREADY.test(lineText(l)) ? [0] : [])];
const numbersIn = (u: Utterance) => new Set(u.flatMap(numbersOf));

/** Each sentence shape that states maths, with what makes it true. */
const STATED: readonly (readonly [RegExp, (n: number[]) => boolean])[] = [
  [/^(\d+) and (\d+) make (\d+)\.$/, ([a, b, c]) => a! + b! === c],
  [/^(?:Then )?(\d+) plus (\d+) is (\d+)\.$/, ([a, b, c]) => a! + b! === c],
  [/^(?:Then )?(\d+) take away (\d+) is (\d+)\.$/, ([a, b, c]) => a! - b! === c],
  [/^An? 10 and an? (\d+) is called (\d+)\.$/, ([a, c]) => 10 + a! === c],
  [/^(\d+) is (\d+) and (\d+)\.$/, ([a, b, c]) => a === b! + c!],
  [/^(\d+) and (\d+) is the same as (\d+) and (\d+)\.$/, ([a, b, c, d]) => a! + b! === c! + d!],
  [/^(\d+) is (\d+) more than (\d+)\.$/, ([a, b, c]) => a === b! + c!],
  [/^(\d+) is (\d+) fewer than (\d+)\.$/, ([a, b, c]) => a! + b! === c],
];

/** Every line that states maths and is false. */
function falseMaths(u: Utterance): string[] {
  return u
    .map(lineText)
    .filter((t) => STATED.some(([re, holds]) => {
      const m = re.exec(t);
      return m !== null && !holds(m.slice(1).map(Number));
    }));
}

/** Answer parts that are a choice, not a number said: Match maker's first part (which row has more, or the same). */
const isChoice = (q: QuestionSpec, part: number) => q.fact.kind === 'compare' && part === 0;

describe('the sweep’s own checks catch what they are for', () => {
  it('a false sum, difference or bond is caught; a true one is not', () => {
    const t = (text: string) => falseMaths([{ pieces: [{ key: 'x', text: text.slice(0, -1) }], end: '.' }]);
    for (const ok of ['8 and 2 make 10.', 'Then 10 plus 4 is 14.', '25 take away 6 is 19.', 'A 10 and a 4 is called 14.', 'A 10 and an 8 is called 18.', '43 is 30 and 13.', '40 and 3 is the same as 30 and 13.', '8 is 3 more than 5.', '5 is 3 fewer than 8.'])
      expect(t(ok), ok).toEqual([]);
    for (const bad of ['8 and 2 make 11.', '8 plus 6 is 15.', 'Then 20 take away 1 is 18.', 'A 10 and a 4 is called 15.', '43 is 30 and 12.', '40 and 3 is the same as 30 and 12.', '8 is 2 more than 5.', '5 is 2 fewer than 8.'])
      expect(t(bad), bad).toEqual([bad]);
  });

  it('"already" says 0 only in "You have 10 already."', () => {
    expect(numbersIn([LINES.haveAlready(10)]).has(0)).toBe(true);
    expect(numbersIn([LINES.itIs(10)]).has(0)).toBe(false);
  });
});

describe('every game says the engine’s answer parts', () => {
  for (const skill of SKILLS) {
    it(`${skill.id}: every fact, every stage`, () => {
      const mod = gameModule(skill.game)!;
      const wrong: string[] = [];
      for (const stage of skill.stages) {
        for (const fact of factsForSkill(skill.id)) {
          const q = buildQuestion({ skill: skill.id, stage, fact, flashMs: 1500 });
          const at = `${stage} ${q.itemKey}`;
          if (!mod.canPresent(q)) {
            wrong.push(`${at}: cannot present ${JSON.stringify(q.expected)}`);
            continue;
          }
          const done = walk(mod, q, null);
          if (done.state.phase.kind !== 'celebrate' || !done.said) {
            wrong.push(`${at}: right answers ${JSON.stringify(q.expected)} reach ${done.state.phase.kind}`);
            continue;
          }
          if (JSON.stringify(done.asked) !== JSON.stringify(q.expected.map((_, i) => i))) wrong.push(`${at}: asks parts ${JSON.stringify(done.asked)}, expected ${q.expected.length}`);
          const celebrated = numbersIn(done.said);
          for (const f of falseMaths(done.said)) wrong.push(`${at}: the celebration says "${f}"`);
          q.expected.forEach((value, part) => {
            if (!isChoice(q, part) && !celebrated.has(value)) wrong.push(`${at}: part ${part} (${value}) not in the celebration "${done.said!.map(lineText).join(' ')}"`);
          });
          q.expected.forEach((value, part) => {
            if (isChoice(q, part)) return;
            const { state, said } = walk(mod, q, part);
            const ph = state.phase;
            if (ph.kind !== 'showAnswer' || ph.part !== part || !said) {
              wrong.push(`${at}: part ${part} missed twice reaches ${ph.kind}`);
              return;
            }
            const [first, ...rest] = said;
            if (!first || lineText(first) !== lineText(LINES.itIs(value))) wrong.push(`${at}: part ${part} shown as "${said.map(lineText).join(' ')}", expected ${value}`);
            // The maths restated with the answer, where the game restates any, holds it, and is true.
            if (rest.length > 0 && !numbersIn(rest).has(value)) wrong.push(`${at}: part ${part} (${value}) not in "${rest.map(lineText).join(' ')}"`);
            for (const f of falseMaths(rest)) wrong.push(`${at}: part ${part} restated as "${f}"`);
          });
        }
      }
      expect(wrong.slice(0, 20), `${wrong.length} wrong`).toEqual([]);
    }, 60_000);
  }
});
