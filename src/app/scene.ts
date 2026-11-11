/**
 * The world behind each screen and the character standing in it, built from a
 * theme's World (the app is the only place a concrete theme is chosen). The
 * scene is still; the stylesheet decides what may move and when (only outside
 * a question: see styles.css and scene.test.ts).
 */
import type { RunnerState } from '../session';
import type { Colours, Pose, World } from '../theme';
import { h } from '../ui/dom';

/** The character cheers only for a right answer and in the play break; it is calm for every part of a question. */
export function poseFor(phase: RunnerState['phase']['kind']): Pose {
  return phase === 'celebrate' || phase === 'playBreak' ? 'happy' : 'calm';
}

/** Parse one element of trusted, theme-authored markup. */
export function fromMarkup(doc: Document, markup: string): Element {
  const t = doc.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild!;
}

type SceneWorld = Pick<World, 'sky' | 'heavens' | 'ground'> & Partial<Pick<World, 'far' | 'left' | 'right'>>;

/** The full-bleed backdrop: sky, then far land, hills and the plants at the edges. */
export function renderScene(doc: Document, world: SceneWorld): HTMLElement {
  const layer = (cls: string, markup: string | undefined) => (markup ? h(doc, 'div', { class: `layer ${cls}` }, fromMarkup(doc, markup)) : null);
  return h(
    doc,
    'div',
    { class: 'scene', 'aria-hidden': 'true', style: `--sky-top:${world.sky[0]};--sky-low:${world.sky[1]}` },
    layer('heavens', world.heavens),
    layer('far', world.far),
    layer('ground', world.ground),
    layer('edge left', world.left),
    layer('edge right', world.right),
  );
}

/** The character in both poses; the screen's data-mood shows one of them. */
export function renderCharacter(doc: Document, world: World, colours?: Colours, cls = 'character'): HTMLElement {
  const pose = (p: Pose) => h(doc, 'div', { class: `pose ${p}` }, fromMarkup(doc, world.character(p, colours)));
  return h(doc, 'div', { class: cls, 'aria-hidden': 'true' }, pose('calm'), pose('happy'));
}

/** One creature, drawn once, in one pose. */
export function renderCreature(doc: Document, world: World, colours: Colours | undefined, pose: Pose = 'happy'): Element {
  return fromMarkup(doc, world.character(pose, colours));
}

const CONFETTI = ['#ff6f91', '#ffb347', '#ffe259', '#6ee07a', '#5bc0eb', '#ff8fd8', '#ffffff'];

/**
 * A burst of confetti and sparkles for a right answer or a hatch. It is drawn
 * behind the picture's panel, and only after the answer: never on a question.
 */
export function renderBurst(doc: Document, pieces = 28): HTMLElement {
  const burst = h(doc, 'div', { class: 'burst', 'aria-hidden': 'true' });
  for (let i = 0; i < pieces; i++) {
    // Spread evenly round a circle, with fixed variety: the same burst every time.
    const angle = (i / pieces) * 360 + (i % 3) * 7;
    const reach = 34 + ((i * 29) % 30);
    const piece = h(doc, 'i', {
      class: i % 4 === 0 ? 'spark' : 'bit',
      style: `--a:${angle.toFixed(0)}deg;--r:${reach}vmin;--c:${CONFETTI[i % CONFETTI.length]};--d:${(i % 5) * 40}ms;--s:${0.7 + ((i * 7) % 6) / 10}`,
    });
    burst.append(piece);
  }
  return burst;
}
