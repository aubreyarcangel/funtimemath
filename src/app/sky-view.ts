/**
 * My sky on the screen (docs/app/80-the-sky-places.md): six places side by side, the child's constellations at home in
 * them, and the Sky Tiger flying along. A tap wakes a picture; one dropped on another makes the two play, and then it
 * goes home. Nothing here is saved, counted or earned.
 */
import { constellationById, type InSky } from '../rewards';
import { h } from '../ui/dom';
import { LINES, constellationName, type Utterance } from '../voice';
import { ICONS } from './icons';
import { SKY_TIGER, skyShapeMarkup } from './my-sky';
import { SKY_PLACES, openingPlace, pairOf, placeOf, skySpots } from './sky-places';
import { TOGETHER, greet, played, wake, type Stage } from './sky-play';
import type { SkySound } from './sky-sound';
import { fromMarkup } from './scene';

export interface SkyViewDeps {
  readonly doc: Document;
  /** The foot of the top bar, px from the top of the screen: the pictures stand below it. */
  readonly top: () => number;
  /** What the child has earned; at least one. */
  readonly sky: readonly InSky[];
  /** Motion is turned off. */
  readonly still: boolean;
  readonly sound: SkySound;
  readonly say: (u: Utterance) => void;
}

export interface SkyView {
  readonly el: HTMLElement;
  /** Lays the sky out for the size it has now, at the place the child is looking at. */
  fit(): void;
}

/** A picture follows a finger that has moved this far (px)... */
const TAP_PX = 10;
/** ...but let go nearer than this to where it was picked up, it was a tap by an unsteady finger. */
const WOBBLE_PX = 24;
/** Dropped with centres nearer than this, two pictures meet (in pictures). */
const MEET = 0.62;
/** A quick sideways flick that starts on a picture flies on, as it does on open sky. */
const FLICK_MS = 300;
const FLICK_PX = 60;

export function createSkyView({ doc, top, sky, still, sound, say }: SkyViewDeps): SkyView {
  // A scene cut off by leaving My sky starts no more sounds on the next screen (screen() hushes those begun).
  const here: SkySound = {
    play: (...notes) => void (el.isConnected && sound.play(...notes)),
    chime: (...steps) => void (el.isConnected && sound.chime(...steps)),
    hush: () => sound.hush(),
  };
  const stage: Stage = { sound: here, still };
  let at = openingPlace(sky);
  const busy = new Set<HTMLElement>();
  /** Each picture's own spot, set by fit. */
  const home = new Map<HTMLElement, { left: number; top: number }>();
  const goHome = (el: HTMLElement) => {
    const p = home.get(el);
    if (!p) return;
    el.style.left = `${p.left}px`;
    el.style.top = `${p.top}px`;
  };

  const places = SKY_PLACES.map((p) => {
    const shapes = sky.filter((s) => p.homes.includes(s.id)).map((s) => fromMarkup(doc, skyShapeMarkup(constellationById(s.id)!, s)) as HTMLElement);
    const land = `<svg class="sky-land" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true" focusable="false">${p.land}</svg>`;
    return { shapes, homes: p.homes, el: h(doc, 'div', { class: `sky-place${shapes.length > 0 ? ' lit' : ''}`, 'data-place': p.id, style: `--glow:${p.glow}` }, h(doc, 'div', { class: 'sky-glow' }), fromMarkup(doc, land), ...shapes) };
  });
  const track = h(doc, 'div', { class: 'sky-places' }, ...places.map((p) => p.el));
  const tiger = h(doc, 'div', { class: 'sky-tiger', 'aria-hidden': 'true' }, fromMarkup(doc, SKY_TIGER));
  const arrow = (side: 'left' | 'right', label: string, icon: string, by: number) => {
    const b = h(doc, 'button', { class: `icon-btn sky-arrow ${side}`, type: 'button', 'aria-label': label }, fromMarkup(doc, icon));
    b.addEventListener('click', () => flyBy(by));
    return b;
  };
  const left = arrow('left', 'Fly left', ICONS.flyLeft, -1);
  const right = arrow('right', 'Fly right', ICONS.flyRight, 1);
  const el = h(doc, 'div', { class: 'sky-body' }, track, tiger, left, right);

  const tigerTo = (x: number, y: number, lean = 0) => {
    tiger.style.setProperty('--fly-x', `${x}px`);
    tiger.style.setProperty('--fly-y', `${y}px`);
    tiger.style.setProperty('--lean', `${lean}deg`);
  };
  const showArrows = () => {
    left.hidden = at === 0;
    right.hidden = at === SKY_PLACES.length - 1;
  };
  /** The child is looking at place `i` now. */
  const arrive = (i: number) => {
    if (i === at || !places[i]) return;
    at = i;
    showArrows();
    say([LINES.skyPlace(SKY_PLACES[i]!.id)]);
  };
  function flyBy(by: number) {
    const to = at + by;
    if (!places[to]) return;
    sound.chime(...(by > 0 ? [0, 5] : [5, 0]));
    tigerTo(0, 0);
    track.scrollTo({ left: to * track.clientWidth, behavior: still ? 'auto' : 'smooth' });
    arrive(to);
  }

  // The tiger leans into the flight, and the place is named once the sky has settled on it.
  let last = 0;
  let settle: ReturnType<typeof setTimeout> | undefined;
  track.addEventListener('scroll', () => {
    const x = track.scrollLeft;
    const by = x - last;
    last = x;
    if (!still && Math.abs(by) > 1) tigerTo(0, -tiger.offsetHeight * 0.14, Math.max(-16, Math.min(16, by * 0.8)));
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (!el.isConnected || track.clientWidth === 0) return;
      tigerTo(0, 0);
      arrive(Math.round(x / track.clientWidth));
    }, 150);
  });

  const sparkle = (shape: HTMLElement) => {
    if (still || typeof shape.animate !== 'function') return;
    for (let i = 0; i < 10; i++) {
      const s = h(doc, 'span', { class: 'sky-spark', 'aria-hidden': 'true', style: `left:${shape.offsetLeft + shape.offsetWidth / 2}px;top:${shape.offsetTop + shape.offsetHeight / 2}px` });
      shape.parentElement!.append(s);
      const far = shape.offsetWidth * (0.6 + (i % 3) * 0.15);
      const turn = (i / 10) * 2 * Math.PI;
      const gone = s.animate([{ transform: 'scale(1.3)' }, { transform: `translate(${Math.cos(turn) * far}px, ${Math.sin(turn) * far}px) rotate(120deg) scale(0)` }], { duration: 900, easing: 'ease-out' });
      gone.onfinish = gone.oncancel = () => s.remove();
    }
  };

  let taps = 0;
  const tap = async (shape: HTMLElement) => {
    if (busy.has(shape)) return;
    const mine = ++taps;
    busy.add(shape);
    shape.classList.add('lifted');
    const c = constellationById(shape.dataset.constellation!)!;
    say([LINES.thisIs(constellationName(c.id, c.name))]);
    sparkle(shape);
    // The tiger flies over to stand just under it.
    const reach = Math.max(0, (track.clientWidth - tiger.offsetWidth) / 2);
    const x = shape.offsetLeft + shape.offsetWidth / 2 - track.clientWidth / 2;
    if (!still) tigerTo(Math.max(-reach, Math.min(reach, x)), Math.min(0, shape.offsetTop + shape.offsetHeight * 0.85 - tiger.offsetTop));
    await wake(stage, shape);
    // The screen may have been turned meanwhile: its spot is where fit now says. The tiger goes back to the foot of
    // the sky, clear of every picture, unless another tap has called it.
    goHome(shape);
    if (mine === taps) tigerTo(0, 0);
    shape.classList.remove('lifted');
    busy.delete(shape);
  };

  /** Slides back to its own spot. */
  const slideHome = async (shape: HTMLElement) => {
    const from = { left: shape.offsetLeft, top: shape.offsetTop };
    goHome(shape);
    if (still) return;
    await played(shape, [{ transform: `translate(${from.left - shape.offsetLeft}px, ${from.top - shape.offsetTop}px)` }, { transform: 'none' }], 500, 'ease-in-out');
  };
  /** A picture let go: home, then free to be picked up again. */
  const putBack = async (shape: HTMLElement) => {
    busy.add(shape);
    await slideHome(shape);
    // As after a wake: the screen may have been turned meanwhile.
    goHome(shape);
    shape.classList.remove('lifted');
    busy.delete(shape);
  };
  /** The nearest picture in the same place that `shape` was dropped on, if any. */
  const metBy = (shape: HTMLElement) => {
    let near: HTMLElement | null = null;
    let best = shape.offsetWidth * MEET;
    for (const o of places[placeOf(shape.dataset.constellation!)]!.shapes) {
      if (o === shape || busy.has(o)) continue;
      const d = Math.hypot(o.offsetLeft - shape.offsetLeft, o.offsetTop - shape.offsetTop);
      if (d < best) [near, best] = [o, d];
    }
    return near;
  };
  const drop = async (shape: HTMLElement) => {
    const other = metBy(shape);
    busy.add(shape);
    if (other) {
      busy.add(other);
      other.classList.add('lifted');
      const pair = pairOf(shape.dataset.constellation!, other.dataset.constellation!);
      say(LINES.skyPair(pair?.id ?? null));
      sparkle(other);
      if (pair) {
        // The one that was waiting keeps its place, whichever of the two moves in the play.
        const [first, second] = pair.aFirst ? [shape, other] : [other, shape];
        if (!pair.aFirst) standAt(shape, other);
        await TOGETHER[pair.id](stage, first, second);
      } else await greet(stage, shape, other);
      goHome(other);
      other.classList.remove('lifted');
      busy.delete(other);
    }
    await putBack(shape);
  };
  /** Stands `shape` exactly where `other` is. */
  function standAt(shape: HTMLElement, other: HTMLElement) {
    shape.style.left = other.style.left;
    shape.style.top = other.style.top;
  }

  for (const shape of places.flatMap((p) => p.shapes)) {
    let held: { id: number; x: number; y: number; left: number; top: number; since: number; moved: boolean } | null = null;
    // The click that ends a drag wakes nothing.
    let dragged = false;
    shape.addEventListener('pointerdown', (e) => {
      dragged = false;
      if (busy.has(shape) || held || e.button > 0) return;
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, left: shape.offsetLeft, top: shape.offsetTop, since: e.timeStamp, moved: false };
      shape.setPointerCapture?.(e.pointerId);
    });
    shape.addEventListener('pointermove', (e) => {
      if (!held || e.pointerId !== held.id) return;
      const dx = e.clientX - held.x;
      const dy = e.clientY - held.y;
      if (!held.moved && Math.hypot(dx, dy) < TAP_PX) return;
      held.moved = dragged = true;
      shape.classList.add('lifted');
      const place = shape.parentElement!;
      shape.style.left = `${Math.max(0, Math.min(place.clientWidth - shape.offsetWidth, held.left + dx))}px`;
      shape.style.top = `${Math.max(top(), Math.min(place.clientHeight - shape.offsetHeight, held.top + dy))}px`;
    });
    shape.addEventListener('pointerup', (e) => {
      if (!held || e.pointerId !== held.id) return;
      const { moved, x, y, since } = held;
      held = null;
      if (!moved) return;
      const dx = e.clientX - x;
      const dy = e.clientY - y;
      if (Math.hypot(dx, dy) < WOBBLE_PX) {
        goHome(shape);
        void tap(shape);
      } else if (e.timeStamp - since < FLICK_MS && Math.abs(dx) > FLICK_PX && Math.abs(dx) > 2 * Math.abs(dy)) {
        flyBy(dx < 0 ? 1 : -1);
        void putBack(shape);
      } else void drop(shape);
    });
    shape.addEventListener('pointercancel', (e) => {
      if (!held || e.pointerId !== held.id) return;
      if (held.moved) void putBack(shape);
      held = null;
      // No click follows a cancelled touch.
      dragged = false;
    });
    shape.addEventListener('click', () => {
      if (!dragged) void tap(shape);
    });
  }

  /** The width the sky was last laid out for. */
  let laidOut = -1;
  const fit = () => {
    tigerTo(0, 0);
    const w = track.clientWidth || 1024;
    const height = track.clientHeight || 640;
    // Beside the arrows where they stand at the sides, edge to edge where they stand at the foot; always above the tiger.
    const sideways = w > height;
    const shown = left.hidden ? right : left;
    const edge = left.hidden ? w - right.offsetLeft : left.offsetLeft + left.offsetWidth;
    const side = sideways && shown.offsetWidth > 0 ? edge + 6 : 14;
    const foot = tiger.offsetHeight > 0 ? tiger.offsetTop : height * 0.76;
    for (const p of places) {
      const spots = skySpots(p.homes.length, { x: side, y: top() + 6, w: w - side * 2, h: Math.max(1, foot - top() - 10) });
      for (const shape of p.shapes) {
        const s = spots[p.homes.indexOf(shape.dataset.constellation!)]!;
        home.set(shape, { left: s.x - s.size / 2, top: s.y - s.size / 2 });
        shape.style.width = shape.style.height = `${s.size}px`;
        if (!busy.has(shape)) goHome(shape);
      }
    }
    // Only a new width moves the sky: a child may be flying it already, to a place not yet arrived at.
    if (track.clientWidth === laidOut) return;
    laidOut = track.clientWidth;
    track.scrollLeft = last = at * laidOut;
  };
  showArrows();
  return { el, fit };
}
