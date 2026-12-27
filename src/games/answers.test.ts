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
 * drawn here); Match maker's and Many ways' first parts and Story boxes' first three, a row, a card or a box chosen rather than a number said, and Equal cuts' and Bridge builder's two (held in their own tests); and Flash frame's
 * "It's X." line, which reads `expected` itself, so only its restatement and celebration are independent.
 */
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill, type QuestionSpec } from '../engine';
import { type RunnerState } from '../session';
import { LINES, lineText, type Line, type Utterance } from '../voice';
import { BUILT_GAMES, gameModule, type GameModule } from './registry';
import { begin, walk, wrongAt } from '../test-support';

const T0 = 7_000_000;

interface Walked {
  readonly state: RunnerState;
  readonly said: Utterance | null;
  /** The parts asked as a question, in order, the first time each was asked. */
  readonly asked: readonly number[];
}

/** Walks a question, answering each part right until part `wrongAt`, which is missed twice; stops at the first showAnswer or celebrate. */
function walkOne(mod: GameModule, q: QuestionSpec, wrong: number | null): Walked {
  const states = walk(begin(q, { game: mod.id, now: T0, presentSteps: mod.presentSteps, partSteps: mod.partSteps }), wrongAt(wrong), { now: T0 });
  const asked = states.flatMap((s) => (s.phase.kind === 'answer' && !s.phase.helped && mod.prompt(s)?.some((l) => l.end === '?') ? [s.phase.part] : []));
  const state = states.at(-1)!;
  return { state, said: mod.prompt(state), asked };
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
  [/^(\d+) plus (\d+) plus (\d+) is (\d+)\.$/, ([a, b, c, d]) => a! + b! + c! === d],
  [/^(\d+) tens? and (\d+) tens? make (\d+) tens\.$/, ([a, b, c]) => a! + b! === c],
  [/^(\d+) tens? take away (\d+) tens? is (\d+) tens?\.$/, ([a, b, c]) => a! - b! === c],
  [/^An? 10 and an? (\d+) is called (\d+)\.$/, ([a, c]) => 10 + a! === c],
  [/^(\d+) is (\d+) and (\d+)\.$/, ([a, b, c]) => a === b! + c!],
  [/^(\d+) and (\d+) is the same as (\d+) and (\d+)\.$/, ([a, b, c, d]) => a! + b! === c! + d!],
  [/^(\d+) is (\d+) more than (\d+)\.$/, ([a, b, c]) => a === b! + c!],
  [/^(\d+) is (\d+) fewer than (\d+)\.$/, ([a, b, c]) => a! + b! === c],
  // A statement read with "is the same as" (Steady scale), each side one number or two added; and one said not to hold.
  [/^(\d+)(?: plus (\d+))? is the same as (\d+)(?: plus (\d+))?\.$/, ([a, b, c, d]) => a! + (b || 0) === c! + (d || 0)],
  [/^(\d+) is not the same as (\d+)\.$/, ([a, b]) => a !== b],
];
/** A statement read inside a question ("True, or false? 3 plus 2 is the same as 4.") is asked about, not stated. */
const ASKED_ABOUT = 'True, or false?';

/** Every line that states maths and is false. */
function falseMaths(u: Utterance): string[] {
  return u
    .map(lineText)
    .filter((t, i, all) => all[i - 1] !== ASKED_ABOUT && STATED.some(([re, holds]) => {
      const m = re.exec(t);
      return m !== null && !holds(m.slice(1).map(Number));
    }));
}

/**
 * Answer parts that are a choice, not a number said: Match maker's first part (which row has more, or the same) and
 * Many ways' first part (which card has the counters' parts), and Story boxes' first three (a part, or the total), and
 * both of Equal cuts' (the cuts made, and the name of a part) and of Bridge builder's (the planks laid).
 */
const isChoice = (q: QuestionSpec, part: number) => ((q.fact.kind === 'compare' || q.fact.kind === 'forms') && part === 0) || (q.fact.kind === 'add-three' && q.stage === 'counters' && part === 0) || (q.fact.kind === 'story' && part < 3) || q.fact.kind === 'cut' || q.fact.kind === 'bridge';
/** Steady scale's verdict, a key chosen rather than a number said: its last part at the counters and numerals stages. */
const isVerdict = (q: QuestionSpec, part: number) => q.fact.kind === 'balance' && q.stage !== 'missing' && part === q.expected.length - 1;

describe('the sweep’s own checks catch what they are for', () => {
  it('a false sum, difference or bond is caught; a true one is not', () => {
    const t = (text: string) => falseMaths([{ pieces: [{ key: 'x', text: text.slice(0, -1) }], end: '.' }]);
    for (const ok of ['8 and 2 make 10.', 'Then 10 plus 4 is 14.', '25 take away 6 is 19.', 'A 10 and a 4 is called 14.', 'A 10 and an 8 is called 18.', '43 is 30 and 13.', '40 and 3 is the same as 30 and 13.', '8 is 3 more than 5.', '5 is 3 fewer than 8.'])
      expect(t(ok), ok).toEqual([]);
    for (const bad of ['8 and 2 make 11.', '8 plus 6 is 15.', 'Then 20 take away 1 is 18.', 'A 10 and a 4 is called 15.', '43 is 30 and 12.', '40 and 3 is the same as 30 and 12.', '8 is 2 more than 5.', '5 is 2 fewer than 8.'])
      expect(t(bad), bad).toEqual([bad]);
  });

  it('a statement is checked as stated only when it is not read inside "True, or false?"', () => {
    const lines = (...texts: string[]) => texts.map((text) => ({ pieces: [{ key: 'x', text: text.slice(0, -1) }], end: text.slice(-1) as '.' | '?' }));
    for (const ok of ['3 plus 2 is the same as 5.', '5 is the same as 4 plus 1.', '2 plus 3 is the same as 4 plus 1.', '5 is not the same as 4.']) expect(falseMaths(lines(ok)), ok).toEqual([]);
    for (const bad of ['3 plus 2 is the same as 4.', '5 is the same as 4 plus 2.', '2 plus 3 is the same as 5 plus 1.', '5 is not the same as 5.']) expect(falseMaths(lines(bad)), bad).toEqual([bad]);
    expect(falseMaths(lines('True, or false?', '3 plus 2 is the same as 4.'))).toEqual([]);
    expect(falseMaths(lines('False.', '3 plus 2 is the same as 4.'))).toEqual(['3 plus 2 is the same as 4.']);
  });

  it('"already" says 0 only in "You have 10 already."', () => {
    expect(numbersIn([LINES.haveAlready(10)]).has(0)).toBe(true);
    expect(numbersIn([LINES.itIs(10)]).has(0)).toBe(false);
  });
});

/** The skills of the built games: a game still being built (IN_PROGRESS_GAMES) presents none yet, and joins the sweep when it is built. */
const SWEPT = SKILLS.filter((s) => BUILT_GAMES.includes(s.game));

describe('every game says the engine’s answer parts', () => {
  it('sweeps every skill of every built game', () => {
    expect(new Set(SWEPT.map((s) => s.game))).toEqual(new Set(BUILT_GAMES));
  });

  for (const skill of SWEPT) {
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
          const done = walkOne(mod, q, null);
          if (done.state.phase.kind !== 'celebrate' || !done.said) {
            wrong.push(`${at}: right answers ${JSON.stringify(q.expected)} reach ${done.state.phase.kind}`);
            continue;
          }
          if (JSON.stringify(done.asked) !== JSON.stringify(q.expected.map((_, i) => i))) wrong.push(`${at}: asks parts ${JSON.stringify(done.asked)}, expected ${q.expected.length}`);
          const celebrated = numbersIn(done.said);
          for (const f of falseMaths(done.said)) wrong.push(`${at}: the celebration says "${f}"`);
          q.expected.forEach((value, part) => {
            if (!isChoice(q, part) && !isVerdict(q, part) && !celebrated.has(value)) wrong.push(`${at}: part ${part} (${value}) not in the celebration "${done.said!.map(lineText).join(' ')}"`);
          });
          q.expected.forEach((value, part) => {
            if (isChoice(q, part) || isVerdict(q, part)) return;
            const { state, said } = walkOne(mod, q, part);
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
