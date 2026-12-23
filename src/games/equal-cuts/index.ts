/**
 * Equal cuts: the child cuts a fruit bar, a cake or a pizza into 2, 3 or 4 equal parts, then says what each part is
 * called: 1 half, 1 third or 1 fourth. See docs/teaching/equal-cuts.md.
 */
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { attachCutting } from './cutting';
import { canPresent, present } from './present';
import { renderEqualCuts } from './view';

const asked = (runner: RunnerState) => runner.step?.type === 'question' && runner.phase.kind !== 'playBreak' && runner.phase.kind !== 'finished';

export const equalCuts: GameModule = {
  id: 'equal-cuts',
  name: [LINES.gameName('equal-cuts')],
  colour: { sky: '#9c0c26', ink: '#9c0c26' },
  canPresent,
  prompt: (runner: RunnerState) => (asked(runner) ? present(runner).prompt : null),
  render: (doc, runner, decor) => (asked(runner) ? renderEqualCuts(doc, present(runner), decor) : doc.createElement('div')),
  attach: attachCutting,
};

export { canPresent, present, type Presentation } from './present';
