/**
 * The Story boxes view: draws a Presentation as DOM. Nothing moves: every sentence has its room from the start, the
 * boxes keep one size whatever is in them, and the number being placed and the finished equations share one kept
 * place, above the pad's.
 *
 * A number is placed by tapping a box. While a box answers it is a pad key (`.num-btn`) with its fixed STORY_BOX
 * value, so the app's answer handling and pad guard serve it as they serve the pad. The two part boxes are one key:
 * a part is a part, and the story's first part goes in the first of them.
 */
import { STORY_BOX } from '../../engine';
import { renderStoryCounters } from '../../pictures';
import { h } from '../../ui/dom';
import { renderCelebration, renderPad, renderTokens, type Decor } from '../shared/view';
import type { BoxFace, Presentation, Sentence } from './present';

/** A sentence, its numbers picked out. */
function sentence(doc: Document, s: Sentence): HTMLElement {
  const words = s.line.pieces.flatMap((p, i) => [i > 0 ? ' ' : null, p.key.startsWith('n:') ? h(doc, 'b', {}, p.text) : p.text]);
  return h(doc, 'p', { class: `sb-line ${s.state}`, 'aria-hidden': s.state === 'later' ? 'true' : undefined }, ...(s.state === 'later' ? ['\u00a0'] : [...words, s.line.end]));
}

/** What a box holds: its label, its number and its counters, each with room of its own. */
function face(doc: Document, label: 'total' | 'part', b: BoxFace, holds: 5 | 10 | 20): HTMLElement {
  const n = b.kind === 'unknown' ? '?' : b.value === null ? '' : String(b.value);
  return h(
    doc,
    'span',
    { class: `sb-box ${label} ${b.kind}${b.shown ? ' shown' : ''}` },
    h(doc, 'span', { class: 'sb-label' }, label),
    h(doc, 'span', { class: 'sb-num' }, n),
    // A part is under ten in every story within 20.
    h(doc, 'span', { class: 'sb-count' }, renderStoryCounters(doc, b.counters ? b.value! : 0, label === 'part' && holds === 20 ? 10 : holds, b.outlined)),
  );
}

function boxKey(doc: Document, value: number, name: string, answers: boolean, ...faces: HTMLElement[]): HTMLElement {
  const b = h(doc, 'button', { class: answers ? 'sb-key num-btn' : 'sb-key', type: 'button', 'aria-label': name, 'data-value': answers ? value : undefined }, ...faces);
  b.disabled = !answers;
  return b;
}

export function renderStoryBoxes(doc: Document, p: Presentation, decor: Decor): HTMLElement {
  const { chip, holds } = p;
  return h(
    doc,
    'div',
    { class: 'story-boxes' },
    h(
      doc,
      'div',
      { class: 'sb-stage', 'data-holds': holds },
      h(doc, 'div', { class: 'sb-story', 'data-lines': p.sentences.length }, ...p.sentences.map((s) => sentence(doc, s))),
      h(
        doc,
        'div',
        { class: 'sb-diagram' },
        boxKey(doc, STORY_BOX.total, 'The total', p.answering, face(doc, 'total', p.total, holds)),
        boxKey(doc, STORY_BOX.part, 'A part', p.answering, ...p.parts.map((b) => face(doc, 'part', b, holds))),
      ),
      h(
        doc,
        'div',
        { class: 'sb-slot' },
        chip
          ? h(
              doc,
              'div',
              { class: `sb-chip${chip.value === null ? ' unknown' : ''}` },
              h(doc, 'span', { class: 'sb-num' }, chip.value === null ? '?' : String(chip.value)),
              chip.counters ? renderStoryCounters(doc, chip.value!, chip.value! > 10 ? 20 : chip.value! > 5 ? 10 : 5) : null,
            )
          : null,
        // The celebration card stands in the slot and writes the first equation itself.
        p.celebration ? renderCelebration(doc, p.celebration, decor) : null,
        ...(p.celebration ? p.equations.slice(1) : p.equations).map((e) => renderTokens(doc, e, 'sb-eq')),
      ),
    ),
    renderPad(doc, p.pad, p.room),
  );
}
