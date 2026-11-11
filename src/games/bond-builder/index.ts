/** Bond builder: a total split into two parts; say the missing part. See docs/teaching/bond-builder.md. */
import { layoutSplit, renderSplit } from '../../pictures';
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { present, presentSteps } from './present';
import { renderBondBuilder } from './view';

export const bondBuilder: GameModule = {
  id: 'bond-builder',
  name: [LINES.gameName('bond-builder')],
  tile: (doc) => renderSplit(doc, layoutSplit('ten-frame', 8, 3), { arrangement: 'split', counters: 'shown', cover: 'off' }),
  presentSteps,
  prompt: (runner: RunnerState) => present(runner).prompt,
  render: (doc, runner, decor) => renderBondBuilder(doc, present(runner), decor),
};

export { SPLIT_MOVE_MS, canPresent, padFor, present, presentSteps, type Presentation } from './present';
