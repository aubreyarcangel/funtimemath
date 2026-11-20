/**
 * Many ways: counters on a frame in two parts, and three cards that each show a number bond or an
 * equation. Tap the card with the counters' parts, then fill in its blank. See docs/teaching/many-ways.md.
 */
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, present } from './present';
import { renderManyWays } from './view';

const asked = (runner: RunnerState) => runner.step?.type === 'question' && runner.phase.kind !== 'playBreak' && runner.phase.kind !== 'finished';

export const manyWays: GameModule = {
  id: 'many-ways',
  name: [LINES.gameName('many-ways')],
  // A placeholder the owner has not chosen (docs/teaching/many-ways.md, open decision 7). No sixth colour
  // passes every colour test beside the five before it: this pale pink is 24 degrees of hue from Bond
  // builder's sky where src/games/registry.test.ts asks 45, and passes every other colour test.
  colour: { sky: '#fcdaf8', ink: '#9e1588' },
  canPresent,
  prompt: (runner: RunnerState) => (asked(runner) ? present(runner).prompt : null),
  render: (doc, runner, decor) => (asked(runner) ? renderManyWays(doc, present(runner), decor) : doc.createElement('div')),
};

export { canPresent, padFor, present, type Presentation } from './present';
