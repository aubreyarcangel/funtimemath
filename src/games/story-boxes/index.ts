/**
 * Story boxes: a story told a sentence at a time. Each number goes in the total box or a part box, then the child
 * works out the number the story does not give. See docs/teaching/story-boxes.md.
 */
import type { RunnerState } from '../../session';
import { LINES } from '../../voice';
import type { GameModule } from '../registry';
import { canPresent, present } from './present';
import { renderStoryBoxes } from './view';

const asked = (runner: RunnerState) => runner.step?.type === 'question' && runner.phase.kind !== 'playBreak' && runner.phase.kind !== 'finished';

export const storyBoxes: GameModule = {
  id: 'story-boxes',
  name: [LINES.gameName('story-boxes')],
  // Provisional: the owner has not chosen the tile's colour (docs/teaching/story-boxes.md, "Open decisions").
  colour: { sky: '#1c2c5a', ink: '#1c2c5a' },
  canPresent,
  prompt: (runner: RunnerState) => (asked(runner) ? present(runner).prompt : null),
  // The two equations at the end, or the one where the total was asked.
  mathsShown: (runner: RunnerState) => (asked(runner) ? Math.max(1, present(runner).equations.length) : 1),
  render: (doc, runner, decor) => (asked(runner) ? renderStoryBoxes(doc, present(runner), decor) : doc.createElement('div')),
};

export { canPresent, padFor, present, type Presentation } from './present';
