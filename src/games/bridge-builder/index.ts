/**
 * Bridge builder: the child picks number planks that add up to a gap, checks, watches the bridge being crossed, then
 * finds another way with different planks. See docs/teaching/bridge-builder.md.
 */
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { attachBuilding } from './building';
import { canPresent, partSteps, present } from './present';
import { renderBridgeBuilder } from './view';

const asked = (runner: RunnerState) => runner.step?.type === 'question' && runner.phase.kind !== 'playBreak' && runner.phase.kind !== 'finished';

export const bridgeBuilder: GameModule = {
  id: 'bridge-builder',
  name: [LINES.gameName('bridge-builder')],
  // For now: the owner has not confirmed it.
  colour: { sky: '#a8ccfc', ink: '#274b82' },
  canPresent,
  partSteps,
  prompt: (runner) => (asked(runner) ? present(runner).prompt : null),
  // Both ways are written out at the end.
  mathsShown: (runner) => (asked(runner) && present(runner).ways === 2 ? 2 : 1),
  render: (doc, runner, decor) => (asked(runner) ? renderBridgeBuilder(doc, present(runner), decor) : doc.createElement('div')),
  attach: attachBuilding,
};

export { canPresent, partSteps, present, type Presentation } from './present';
