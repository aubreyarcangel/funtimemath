/**
 * The test kit: what tests share, so no test keeps its own copy. Not used by the app.
 *
 * - Plan steps built by the engine's own rule (steps.ts).
 * - One walk of a question through the session runner (walk.ts).
 * - A child's state at a named point: a skill stage open, mastered or waiting for checks, a placement
 *   passed, a mastery creature awarded. These live with the engine's test helpers, since engine tests
 *   import nothing outside the engine, and are re-exported here.
 * - For heavy tests: letting each task end, and their time limit (tasks.ts).
 * - Reading a stylesheet without a browser: its blocks and rules, and a length it computes (css.ts).
 *
 * See docs/agents/testing.md.
 */
export { planOf, questionStep } from './steps';
export { along, begin, drive, offBy, walk, walkTo, wrongAt, type Begin, type Path, type Script, type WalkOptions } from './walk';
export { HEAVY_MS, nextTask } from './tasks';
export { SETTLED, masteryCreatureAwarded, placementPassed, stagesAt, type StagePoint } from '../engine/test-helpers';
export { cssBlocks, cssLength, cssRules, declarationsOf, selectorsOf, uncommented, type CssBlock, type CssRule } from './css';
