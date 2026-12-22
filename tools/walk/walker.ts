/**
 * The walker, for tools/walk/walk.js only: it walks one question through the
 * real session runner and draws each state with the game's own view on a small
 * page of its own (page.ts), or in happy-dom where a view needs more than that. walk.js loads it with Vite from the checkout being walked (and
 * copies it into a --base ref's temporary worktree), so it draws that
 * checkout's games. It is not part of the build and changes nothing in the app.
 *
 * It uses only what the app itself calls: the engine's skills, facts and
 * questions, the runner, and each game's `canPresent`, `prompt`, `mathsShown`
 * and `render` (src/app/app.ts calls them the same way).
 */
import { Window } from 'happy-dom';
import { SKILLS, buildQuestion, factsForSkill, type AnswerKind, type Fact, type GameId, type PlanStep, type QuestionSpec, type SkillId, type Stage } from '../../src/engine';
import { gameModule } from '../../src/games/registry';
import { startSession, step, type Phase, type RunnerEvent } from '../../src/session';
import { utteranceText } from '../../src/voice';
import { Page } from './page';

/** The clock passed to the runner: fixed, so nothing drawn depends on when the walk ran. */
const T0 = 7_000_000;
/** The flash time of a question that flashes. */
const FLASH_MS = 1500;

export interface Walk {
  readonly game: GameId;
  readonly skill: SkillId;
  readonly stage: Stage;
  readonly fact: Fact;
  readonly kind: AnswerKind;
  readonly path: string;
}

/**
 * One runner state as a child meets it: the page markup, the prompt (its pieces, as JSON), its words, the maths
 * shown; and the answer the runner recorded on the step into this state, which feeds mastery (JSON; '' for none).
 */
export interface Drawn {
  readonly name: string;
  readonly markup: string;
  readonly speech: string;
  readonly said: string;
  readonly maths: number;
  readonly answer: string;
}

export interface Walked {
  readonly itemKey: string;
  readonly states: readonly Drawn[];
  /** What the walk threw, if it did; the states before it are kept. */
  readonly error?: string;
  /** Drawn by happy-dom: a view used something page.ts does not have (said here), or threw. */
  readonly inFull?: string;
}

/** A plan step for a question, built by the planner's own rule: the test kit's `questionStep`. */
export type QuestionStepRule = (question: QuestionSpec, kind: AnswerKind) => PlanStep;

/**
 * This checkout's test kit's `questionStep`, or null in a tree from before the kit (src/test-support/).
 * A glob, not an import, so such a tree still loads; walk.js then gives its walks this checkout's rule.
 */
export const questionStep: QuestionStepRule | null =
  Object.values(import.meta.glob<{ questionStep: QuestionStepRule }>('../../src/test-support/index.ts', { eager: true }))[0]?.questionStep ?? null;

/**
 * What the walker is given by walk.js: the pure parts (tools/walk/lib.js), so a --base ref is walked by the same
 * rules, and the plan-step rule its walks are built by.
 */
export interface Rules {
  readonly questionStep: QuestionStepRule;
  nextEvent(phase: Phase, expected: readonly number[], path: string, now: number): RunnerEvent | null;
  stateName(phase: Phase): string;
}

/** Every skill: its game, stages and facts. */
export function catalogue() {
  return SKILLS.map((s) => ({ skill: s.id, game: s.game, stages: s.stages, facts: factsForSkill(s.id) }));
}

const window = new Window();
const doc = window.document as unknown as Document;
/** happy-dom's own writing of a markup set whole (innerHTML), so both pages give the same. */
const page = new Page(window, (markup) => {
  const e = doc.createElement('div');
  e.innerHTML = markup;
  return e.innerHTML;
}) as unknown as Document;
/** The celebration's character, which the app draws from the theme: a fixed stand-in, the same on both builds. */
const decor = { cheer: (d: Document) => d.createElement('span') };

/**
 * Walks one question by one path; stops after `upTo` states when given. Drawn on the walk's own page, and from the
 * start again in happy-dom when that throws, so what a walk throws is always what it throws in a whole DOM.
 */
export function walk(w: Walk, rules: Rules, upTo = Infinity): Walked {
  const drawn = walkOn(page, w, rules, upTo);
  return drawn.error === undefined ? drawn : { ...walkOn(doc, w, rules, upTo), inFull: drawn.error };
}

/** The same walk, always in happy-dom: what `walk` must give (walk.js, --check-page). */
export const walkInFull = (w: Walk, rules: Rules): Walked => walkOn(doc, w, rules, Infinity);

function walkOn(doc: Document, w: Walk, rules: Rules, upTo: number): Walked {
  const mod = gameModule(w.game);
  const states: Drawn[] = [];
  let itemKey = JSON.stringify(w.fact);
  try {
    const question = buildQuestion({ skill: w.skill, stage: w.stage, fact: w.fact, flashMs: FLASH_MS });
    itemKey = question.itemKey;
    if (!mod) throw new Error(`no game ${w.game}`);
    if (!mod.canPresent(question)) {
      states.push({ name: 'cannot present', markup: '', speech: '', said: '', maths: 0, answer: '' });
      return { itemKey, states };
    }
    let s = startSession({ game: w.game, steps: [rules.questionStep(question, w.kind)] }, T0, mod.presentSteps, mod.partSteps);
    let answer = '';
    for (let n = 0; states.length < upTo; n++) {
      if (n > 100) throw new Error('more than 100 states');
      const prompt = mod.prompt(s);
      states.push({
        name: rules.stateName(s.phase),
        markup: mod.render(doc, s, decor).outerHTML,
        speech: prompt ? JSON.stringify(prompt) : '',
        said: prompt ? utteranceText(prompt) : '(nothing said)',
        maths: mod.mathsShown?.(s) ?? 1,
        answer,
      });
      const e = rules.nextEvent(s.phase, question.expected, w.path, T0);
      if (!e) break;
      const next = step(s, e);
      s = next.state;
      answer = next.answer ? JSON.stringify(next.answer) : '';
    }
    return { itemKey, states };
  } catch (e) {
    return { itemKey, states, error: e instanceof Error ? e.message : String(e) };
  }
}
