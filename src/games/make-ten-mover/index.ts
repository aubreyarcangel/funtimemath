/**
 * Make-ten mover: part of the second number moves, as one group, to fill a ten,
 * and the child names the total; within 100 the same on the working frame; and
 * subtracting across 10 three ways, the taken groups leaving as one. See
 * docs/teaching/make-ten-mover.md.
 */
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, mathsShown, partSteps, present, presentSteps } from './present';
import { renderMakeTenMover } from './view';

export const makeTenMover: GameModule = {
  id: 'make-ten-mover',
  name: [LINES.gameName('make-ten-mover')],
  colour: { sky: '#3b86ea', ink: '#18498f' },
  canPresent,
  presentSteps,
  partSteps,
  prompt: (runner: RunnerState) => present(runner).prompt,
  mathsShown: (runner: RunnerState) => mathsShown(present(runner)),
  render: (doc, runner, decor) => renderMakeTenMover(doc, present(runner), decor),
};

export { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS, canPresent, mathsShown, padFor, partSteps, present, presentSteps, type Presentation } from './present';
