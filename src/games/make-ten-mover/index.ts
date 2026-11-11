/**
 * Make-ten mover: part of the second number moves, as one group, to fill a ten,
 * and the child names the total; within 100 the same on the working frame; and
 * subtracting across 10 three ways, the taken groups leaving as one. See
 * docs/teaching/make-ten-mover.md.
 */
import { layoutMakeTen, renderMakeTen } from '../../pictures';
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, partSteps, present, presentSteps } from './present';
import { renderMakeTenMover } from './view';

export const makeTenMover: GameModule = {
  id: 'make-ten-mover',
  name: [LINES.gameName('make-ten-mover')],
  tile: (doc) => renderMakeTen(doc, layoutMakeTen(8, 6), { kind: 'made' }),
  canPresent,
  presentSteps,
  partSteps,
  prompt: (runner: RunnerState) => present(runner).prompt,
  render: (doc, runner, decor) => renderMakeTenMover(doc, present(runner), decor),
};

export { GROUP_MOVE_MS, canPresent, padFor, partSteps, present, presentSteps, type Presentation } from './present';
