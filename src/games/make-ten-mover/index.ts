/**
 * Make-ten mover: part of the second number moves, as one group, to fill a ten;
 * the child names the total. Only adding across 10 is built, so the game is not
 * yet in the hub (see registry.ts). See docs/teaching/make-ten-mover.md.
 */
import { layoutMakeTen, renderMakeTen } from '../../pictures';
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, partSteps, present } from './present';
import { renderMakeTenMover } from './view';

export const makeTenMover: GameModule = {
  id: 'make-ten-mover',
  name: [LINES.gameName('make-ten-mover')],
  tile: (doc) => renderMakeTen(doc, layoutMakeTen(8, 6), { kind: 'made' }),
  canPresent,
  partSteps,
  prompt: (runner: RunnerState) => present(runner).prompt,
  render: (doc, runner, decor) => renderMakeTenMover(doc, present(runner), decor),
};

export { GROUP_MOVE_MS, canPresent, padFor, partSteps, present, type Presentation } from './present';
