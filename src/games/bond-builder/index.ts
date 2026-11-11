/** Bond builder: a total split into two parts; say the missing part. See docs/teaching/bond-builder.md. */
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, present, presentSteps } from './present';
import { renderBondBuilder } from './view';

export const bondBuilder: GameModule = {
  id: 'bond-builder',
  name: [LINES.gameName('bond-builder')],
  colour: { sky: '#e8559c', ink: '#9b1f58' },
  presentSteps,
  canPresent,
  prompt: (runner: RunnerState) => present(runner).prompt,
  render: (doc, runner, decor) => renderBondBuilder(doc, present(runner), decor),
};

export { SPLIT_MOVE_MS, canPresent, padFor, present, presentSteps, type Presentation } from './present';
