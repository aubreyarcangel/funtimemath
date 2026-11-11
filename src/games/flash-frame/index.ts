/** Flash frame: a frame of counters flashes; say how many, then how many more. See docs/teaching/flash-frame.md. */
import { layoutFrame, renderFrames } from '../../pictures';
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, present } from './present';
import { renderFlashFrame } from './view';

export const flashFrame: GameModule = {
  id: 'flash-frame',
  name: [LINES.gameName('flash-frame')],
  tile: (doc) => renderFrames(doc, layoutFrame('ten-frame', 7), { counters: 'shown' }),
  canPresent,
  prompt: (runner: RunnerState) => present(runner).prompt,
  render: (doc, runner, decor) => renderFlashFrame(doc, present(runner), decor),
};

export { canPresent, present, type Presentation } from './present';
