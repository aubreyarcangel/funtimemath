/**
 * One answer rule (issue #69): the engine alone computes a question's answer parts (`expected`). This sweep
 * holds every game to them, for every skill, every fact and every stage the engine builds:
 *
 * - the game the skill belongs to can present the question;
 * - after a second miss on each part, the answer it says ("It's 2.") is that part of `expected`, and the
 *   maths it restates with it, from its own picture, holds that number too;
 * - the celebration's maths holds every answer part.
 *
 * So a change to an answer rule in the engine that a game's picture does not follow, or a game that stops
 * saying the engine's answer, fails here. It reads only the games' presenters (no page is drawn).
 */
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill, type PlanStep, type QuestionSpec } from '../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../session';
import { LINES, lineText, utteranceText, type Utterance } from '../voice';
import { gameModule, type GameModule } from './registry';

const T0 = 7_000_000;

/** Walks a question, answering each part right until part `wrongAt`, which is missed twice; stops at the first showAnswer or celebrate. */
function walk(mod: GameModule, q: QuestionSpec, wrongAt: number | null): { state: RunnerState; said: Utterance | null } {
  const st: PlanStep = { type: 'question', question: q, meta: { kind: 'practice', hints: true, scored: true, droppedFrom: null } };
  let s: RunnerState = startSession({ game: mod.id, steps: [st] }, T0, mod.presentSteps, mod.partSteps);
  for (let n = 0; n < 60; n++) {
    const ph = s.phase;
    if (ph.kind === 'showAnswer' || ph.kind === 'celebrate' || ph.kind === 'moveOn' || ph.kind === 'finished') break;
    let e: RunnerEvent;
    if (ph.kind === 'present') e = { type: 'presented', now: T0 };
    else if (ph.kind === 'ready') e = { type: 'show' };
    else if (ph.kind === 'flash') e = { type: 'flashEnded', now: T0 };
    else if (ph.kind === 'answer') {
      const right = q.expected[ph.part]!;
      e = { type: 'tap', value: ph.part === wrongAt ? (right === 0 ? 1 : right - 1) : right, now: T0 };
    } else e = { type: 'next', now: T0 };
    s = step(s, e).state;
  }
  return { state: s, said: mod.prompt(s) };
}

/** The numbers a line says. "You have 10 already." says that none more are needed: 0. */
const numbersIn = (text: string) => new Set([...(text.match(/\d+/g) ?? []).map(Number), ...(/\balready\b/.test(text) ? [0] : [])]);

/** Answer parts that are a choice, not a number said: Match maker's first part (which row has more, or the same). */
const isChoice = (q: QuestionSpec, part: number) => q.fact.kind === 'compare' && part === 0;

describe('one answer rule: every game says and shows the engine’s answer parts', () => {
  for (const skill of SKILLS) {
    it(`${skill.id}: every fact, every stage`, () => {
      const mod = gameModule(skill.game)!;
      const wrong: string[] = [];
      for (const stage of skill.stages) {
        for (const fact of factsForSkill(skill.id)) {
          const q = buildQuestion({ skill: skill.id, stage, fact, flashMs: 1500 });
          const at = `${stage} ${q.itemKey}`;
          if (!mod.canPresent(q)) {
            wrong.push(`${at}: cannot present`);
            continue;
          }
          const done = walk(mod, q, null);
          if (done.state.phase.kind !== 'celebrate' || !done.said) {
            wrong.push(`${at}: right answers ${JSON.stringify(q.expected)} reach ${done.state.phase.kind}`);
            continue;
          }
          const celebrated = numbersIn(utteranceText(done.said));
          q.expected.forEach((value, part) => {
            if (!isChoice(q, part) && !celebrated.has(value)) wrong.push(`${at}: part ${part} (${value}) not in the celebration "${utteranceText(done.said!)}"`);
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
            if (!first || lineText(first) !== lineText(LINES.itIs(value))) wrong.push(`${at}: part ${part} shown as "${utteranceText(said)}", expected ${value}`);
            // The maths restated with the answer, where the game restates any, holds it too.
            if (rest.length > 0 && !numbersIn(utteranceText(rest)).has(value)) wrong.push(`${at}: part ${part} (${value}) not in "${utteranceText(rest)}"`);
          });
        }
      }
      expect(wrong.slice(0, 20), `${wrong.length} wrong`).toEqual([]);
    }, 60_000);
  }
});
