/**
 * Steady scale: a written equation and a two-pan scale that stands for its equal sign. Each side's
 * total, then true or false; at the last stage the missing number that keeps the scale balanced. See
 * docs/teaching/steady-scale.md.
 *
 * Still being built: listed in IN_PROGRESS_GAMES, it presents no question yet, so no child reaches it.
 * Its game builder fills in `canPresent`, `prompt` and `render` (with present.ts and view.ts, as Match
 * maker has them) and then takes it out of that list.
 */
import { LINES } from '../../voice';
import type { GameModule } from '../registry';

export const steadyScale: GameModule = {
  id: 'steady-scale',
  name: [LINES.gameName('steady-scale')],
  // A placeholder the owner has not chosen (docs/teaching/steady-scale.md, open decision 8). It passes every
  // colour test beside the four games before it.
  colour: { sky: '#cafe00', ink: '#4d5e00' },
  canPresent: () => false,
  prompt: () => null,
  render: (doc) => doc.createElement('div'),
};
