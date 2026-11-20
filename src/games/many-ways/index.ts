/**
 * Many ways: counters on a frame in two parts, and three cards that each show a number bond or an
 * equation. Tap the card with the counters' parts, then fill in its blank. See docs/teaching/many-ways.md.
 *
 * Still being built: listed in IN_PROGRESS_GAMES, it presents no question yet, so no child reaches it.
 * Its game builder fills in `canPresent`, `prompt` and `render` (with present.ts and view.ts, as Match
 * maker has them) and then takes it out of that list.
 */
import { LINES } from '../../voice';
import type { GameModule } from '../registry';

export const manyWays: GameModule = {
  id: 'many-ways',
  name: [LINES.gameName('many-ways')],
  // A placeholder the owner has not chosen (docs/teaching/many-ways.md, open decision 7). No sixth colour
  // passes every colour test beside the five before it: this pale pink is 24 degrees of hue from Bond
  // builder's sky where src/games/registry.test.ts asks 45, and passes every other colour test.
  colour: { sky: '#fcdaf8', ink: '#9e1588' },
  canPresent: () => false,
  prompt: () => null,
  render: (doc) => doc.createElement('div'),
};
