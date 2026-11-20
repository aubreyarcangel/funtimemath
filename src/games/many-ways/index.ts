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
  // Warm sand (owner's choice, 2026-11-20; docs/app/67): no sixth hue fits 45 degrees from the five before it,
  // so this one tile is pale, the one exception to the hue gap (src/games/registry.test.ts).
  colour: { sky: '#f6e5cb', ink: '#775015' },
  canPresent,
  prompt: (runner: RunnerState) => (asked(runner) ? present(runner).prompt : null),
  render: (doc, runner, decor) => (asked(runner) ? renderManyWays(doc, present(runner), decor) : doc.createElement('div')),
};

export { canPresent, padFor, present, type Presentation } from './present';
