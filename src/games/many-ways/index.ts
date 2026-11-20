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
  // Warm sand (owner's choice, 2026-11-20; docs/app/67), drawn as the nearest cream that passes every colour test
  // (the owner's #f6e5cb was too close to Match maker's green with a colour-vision difference). No sixth hue fits
  // 45 degrees from the five before it, so this one tile is pale, the one exception to the hue gap (registry.test.ts).
  colour: { sky: '#fff9f2', ink: '#775015' },
  canPresent,
  prompt: (runner: RunnerState) => (asked(runner) ? present(runner).prompt : null),
  render: (doc, runner, decor) => (asked(runner) ? renderManyWays(doc, present(runner), decor) : doc.createElement('div')),
};

export { canPresent, padFor, present, type Presentation } from './present';
