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

/** How many drawings with ids have been made in each document since its app started. */
const copies = new WeakMap<Document, number>();

/**
 * Start numbering drawings for a new app in this document. Called once, when
 * the app mounts (it replaces everything in its root). Numbers then only grow,
 * so no two drawings the app makes ever share one, on any screen, and the same
 * app run always numbers its drawings the same way.
 *
 * Known and accepted: two renders of the same state within one app run carry
 * different gradient ids (the second question's character is a later copy than
 * the first's). So never compare rendered markup across questions or screens
 * of one run; compare two fresh app runs at the same point instead.
 */
export function startDrawing(doc: Document): void {
  copies.set(doc, 0);
}

/**
 * Parse one element of trusted, theme-authored markup. Its ids (gradients) are
 * made unique for this copy, so the same drawing can appear many times on one
 * screen, in different colours, without one copy borrowing another's gradient.
 */
export function fromMarkup(doc: Document, markup: string): Element {
  let text = markup.trim();
  if (/\bid="/.test(text)) {
    const n = (copies.get(doc) ?? 0) + 1;
    copies.set(doc, n);
    text = text.replace(/\bid="([^"]+)"/g, (_, id: string) => `id="${id}-${n}"`).replace(/url\(#([^)]+)\)/g, (_, id: string) => `url(#${id}-${n})`);
  }
  const t = doc.createElement('template');
  t.innerHTML = text;
  return t.content.firstElementChild!;
}

type SceneWorld = Pick<World, 'sky' | 'heavens' | 'ground'> & Partial<Pick<World, 'far' | 'farBase' | 'left' | 'right'>>;

/** The full-bleed backdrop: sky, then far land, hills and the plants at the edges. */
export function renderScene(doc: Document, world: SceneWorld): HTMLElement {
  const layer = (cls: string, markup: string | undefined) => (markup ? h(doc, 'div', { class: `layer ${cls}` }, fromMarkup(doc, markup)) : null);
  return h(
    doc,
    'div',
    { class: 'scene', 'aria-hidden': 'true', style: `--sky-top:${world.sky[0]};--sky-low:${world.sky[1]}` },
    layer('heavens', world.heavens),
    layer('far', world.far),
    // The far land's foot: its base colour, from where the far layer ends down behind the hills.
    world.farBase ? h(doc, 'div', { class: 'layer far-foot', style: `background:${world.farBase}` }) : null,
    layer('ground', world.ground),
    layer('edge left', world.left),
    layer('edge right', world.right),
  );
}

/** How each character on screen is drawn, so setMood can redraw it in another pose. */
const drawers = new WeakMap<Element, (pose: Pose) => string>();

const posed = (doc: Document, pose: Pose, markup: string) => h(doc, 'div', { class: `pose ${pose}` }, fromMarkup(doc, markup));

/** The character, drawn in one pose (calm to start); setMood changes it. */
export function renderCharacter(doc: Document, world: World, colours?: Colours, cls = 'character'): HTMLElement {
  const draw = (pose: Pose) => world.character(pose, colours);
  const el = h(doc, 'div', { class: cls, 'aria-hidden': 'true', 'data-pose': 'calm' }, posed(doc, 'calm', draw('calm')));
  drawers.set(el, draw);
  return el;
}

/** Set a screen's mood: every character on it is drawn in that pose, and only in that pose. */
export function setMood(screen: HTMLElement, pose: Pose): void {
  screen.dataset.mood = pose;
  for (const el of screen.querySelectorAll<HTMLElement>('.character')) {
    const draw = drawers.get(el);
    if (!draw || el.dataset.pose === pose) continue;
    el.dataset.pose = pose;
    el.replaceChildren(posed(el.ownerDocument, pose, draw(pose)));
  }
}

/** One creature, drawn once, in one pose. */
export function renderCreature(doc: Document, world: World, colours: Colours | undefined, pose: Pose = 'happy'): Element {
  return fromMarkup(doc, world.character(pose, colours));
}

/** The burst's own colours: candy and sherbet tones, all well clear of the tens and ones colours. */
export const CONFETTI = ['#ff7eb9', '#f9c80e', '#7fb2ff', '#ff9a62', '#ffffff', '#b5e48c', '#ffc6a8', '#ffb3e0'];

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
