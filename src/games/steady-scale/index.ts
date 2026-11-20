/**
 * Steady scale: a written statement and a two-pan scale that stands for its equal sign. Each side's total,
 * then true or false; at the last stage the missing number that keeps the scale balanced. See
 * docs/teaching/steady-scale.md.
 */
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, present } from './present';
import { renderSteadyScale } from './view';

const asked = (runner: RunnerState) => runner.step?.type === 'question' && runner.phase.kind !== 'playBreak' && runner.phase.kind !== 'finished';

export const steadyScale: GameModule = {
  id: 'steady-scale',
  name: [LINES.gameName('steady-scale')],
  // A placeholder the owner has not chosen (docs/teaching/steady-scale.md, open decision 8). It passes every
  // colour test beside the four games before it.
  colour: { sky: '#cafe00', ink: '#4d5e00' },
  canPresent,
  prompt: (runner: RunnerState) => (asked(runner) ? present(runner).prompt : null),
  render: (doc, runner, decor) => (asked(runner) ? renderSteadyScale(doc, present(runner), decor) : doc.createElement('div')),
};

export { canPresent, padFor, partsOf, present, type Presentation, type ScalePart } from './present';
