/**
 * The page shell every throwaway prototype shares: the picture, the line (shown large and spoken, with a
 * speaker key to hear it again), a row of keys, a Start card (the first tap, which lets iOS speak), the
 * Next key, and a plain "All done." card with an Again key. Nothing is timed: the child moves on with Next.
 * No count of questions or of right answers is ever shown to the child.
 */
import { h } from '../../ui/dom';
import type { PrototypeVoice } from './voice';

export interface Page {
  readonly root: HTMLElement;
  /** Where the picture goes. */
  readonly stage: HTMLElement;
  /** Show a line large and say it. */
  setLine(text: string): void;
  /** Replace the keys under the line. */
  setKeys(...keys: HTMLElement[]): void;
  /** Cover the play area with a card (Start, All done); null removes it. */
  setCard(card: HTMLElement | null): void;
}

const SPEAKER_ICON =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18h8l11-9v30l-11-9H8z" fill="currentColor"/><path d="M33 16c3 2.5 4.5 5 4.5 8s-1.5 5.5-4.5 8M37.5 10.5c4.5 3.7 7 8.2 7 13.5s-2.5 9.8-7 13.5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';

export function createPage(doc: Document, mount: HTMLElement, voice: PrototypeVoice): Page {
  const stage = h(doc, 'div', { class: 'stage' });
  const line = h(doc, 'p', { class: 'line', 'aria-live': 'polite' });
  const speak = h(doc, 'button', { class: 'speak', type: 'button', 'aria-label': 'Say it again' });
  speak.innerHTML = SPEAKER_ICON;
  speak.addEventListener('click', () => voice.repeat());
  const keys = h(doc, 'div', { class: 'keys' });
  const cardLayer = h(doc, 'div', { class: 'card-layer', hidden: true });
  const play = h(doc, 'main', { class: 'play' }, stage, h(doc, 'div', { class: 'line-row' }, line, speak), keys);
  const root = h(doc, 'div', { class: 'proto' }, play, cardLayer);
  mount.append(root);
  return {
    root,
    stage,
    setLine(text) {
      line.textContent = text;
      voice.say(text);
    },
    setKeys(...ks) {
      keys.replaceChildren(...ks);
      keys.dataset['count'] = String(ks.length);
    },
    setCard(card) {
      cardLayer.replaceChildren(...(card ? [card] : []));
      cardLayer.hidden = card === null;
    },
  };
}

/** A plain key. `kind` picks its look: `number` (square), `word` (wide), `go` (the large Start, Next, Again). */
export function key(doc: Document, label: string, kind: 'number' | 'word' | 'go', onTap: () => void): HTMLButtonElement {
  const b = h(doc, 'button', { class: `key ${kind}`, type: 'button' }, label);
  b.addEventListener('click', onTap);
  return b;
}

export interface Flow {
  /** Show the Start card; its tap unlocks speech and opens the first question. */
  begin(): void;
  /** Back to the first question (after a grown-up's change, or Again). */
  restart(): void;
  /** Put the Next key in the key row (after a right answer). */
  offerNext(): void;
  /** Which question is showing, from 0. */
  index(): number;
}

export interface FlowOptions {
  readonly page: Page;
  readonly voice: PrototypeVoice;
  /** How many questions the current list has. */
  count(): number;
  /** Draw question `index` (and say its line). */
  show(index: number): void;
  /** Told whenever the question shown changes (for the grown-up bar's count). */
  onIndex?(index: number, count: number): void;
}

export function createFlow(o: FlowOptions): Flow {
  const doc = o.page.root.ownerDocument;
  let at = 0;
  let started = false;
  const open = (i: number) => {
    at = i;
    o.page.setCard(null);
    o.show(i);
    o.onIndex?.(i, o.count());
  };
  const done = () => {
    o.voice.say('All done.');
    o.page.setCard(h(doc, 'div', { class: 'card' }, h(doc, 'p', { class: 'card-line' }, 'All done.'), key(doc, 'Again', 'go', () => open(0))));
    o.onIndex?.(o.count(), o.count());
  };
  return {
    begin() {
      o.page.setCard(
        h(
          doc,
          'div',
          { class: 'card' },
          key(doc, 'Start', 'go', () => {
            o.voice.unlock();
            started = true;
            open(0);
          }),
        ),
      );
      o.onIndex?.(0, o.count());
    },
    restart() {
      if (started) open(0);
      else this.begin();
    },
    offerNext() {
      o.page.setKeys(key(doc, 'Next', 'go', () => (at + 1 < o.count() ? open(at + 1) : done())));
    },
    index: () => at,
  };
}
