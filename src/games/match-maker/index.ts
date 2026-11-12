/**
 * Match maker: two numbers, one above the other, box over box. Which has more,
 * or are they the same; then how many more. See docs/teaching/match-maker.md.
 */
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, present } from './present';
import { renderMatchMaker } from './view';

const asked = (runner: RunnerState) => runner.step?.type === 'question' && runner.phase.kind !== 'playBreak' && runner.phase.kind !== 'finished';

export const matchMaker: GameModule = {
  id: 'match-maker',
  name: [LINES.gameName('match-maker')],
  colour: { sky: '#7cde8d', ink: '#17602b' },
  canPresent,
  prompt: (runner: RunnerState) => (asked(runner) ? present(runner).prompt : null),
  render: (doc, runner, decor) => (asked(runner) ? renderMatchMaker(doc, present(runner), decor) : doc.createElement('div')),
};

export { canPresent, padFor, present, type Presentation } from './present';
