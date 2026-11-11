/** Flash frame: a frame of counters flashes; say how many, then how many more. See docs/teaching/flash-frame.md. */
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, present } from './present';
import { renderFlashFrame } from './view';

export const flashFrame: GameModule = {
  id: 'flash-frame',
  name: [LINES.gameName('flash-frame')],
  colour: { sky: '#f5732b', ink: '#8f3505' },
  canPresent,
  prompt: (runner: RunnerState) => present(runner).prompt,
  render: (doc, runner, decor) => renderFlashFrame(doc, present(runner), decor),
};

export { canPresent, present, type Presentation } from './present';
