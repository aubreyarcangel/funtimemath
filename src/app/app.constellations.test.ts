// @vitest-environment happy-dom
// A constellation from each flight, kept in My sky (docs/app/65-a-constellation-from-each-flight.md), with a fake
// flight: happy-dom draws no 3D, and the app reaches the flight only through AppDeps.flight.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage, type KeyValueStorage, type PlanStep } from '../engine';
import { CONSTELLATION_ORDER } from '../rewards';
import { click, fakeFlight, mountApp, padButton, planOf, questionStep, seeQuestion } from './test-support';

const NOW = new Date(2026, 10, 16, 10).getTime();
const BREAK: PlanStep = { type: 'playBreak' };
/** Two questions with the play break between them; nothing is flashed. */
const plan = () => planOf(questionStep(seeQuestion({ count: 3, flashMs: null })), BREAK, questionStep(seeQuestion({ count: 1, flashMs: null })));

const until = async (cond: () => boolean, limit = 30_000) => {
  for (let t = 0; t < limit; t += 20) {
    if (cond()) return;
    await vi.advanceTimersByTimeAsync(20);
  }
  throw new Error('never happened');
};
async function answer(root: HTMLElement, values: readonly number[]) {
  for (const v of values) {
    await until(() => padButton(root, v) !== null);
    click(padButton(root, v));
  }
}
const isShown = (el: Element | null) => el !== null && !el.classList.contains('hidden');
const keepPlaying = (root: HTMLElement) => root.querySelector<HTMLElement>('.play-break .continue');
const saved = (storage: KeyValueStorage, who = 'rex') => JSON.parse(storage.getItem(`funtimemath:collection:${who}`) ?? 'null') as {
  version: number;
  hatchlings: unknown[];
  mastery: unknown[];
  constellations: string[];
} | null;

async function pick(root: HTMLElement, who: 'rex' | 'sparkle' = 'rex') {
  click(root.querySelector(`.card.${who}`));
  await vi.advanceTimersByTimeAsync(3000);
}

/**
 * One session from the hub's first tile to its rest card's buttons. With a fake flight, each part is ended as it
 * plays; `whole` says what to do with the whole flight once it plays (default: glide, then end).
 */
async function playSession(root: HTMLElement, f: ReturnType<typeof fakeFlight> | null, whole?: (run: ReturnType<typeof fakeFlight>['runs'][number]) => Promise<void> | void) {
  await answer(root, [3, 2]);
  await until(() => root.querySelector('.play-break') !== null);
  if (f && root.querySelector('.play-break .flight-view')) {
    f.runs.at(-1)!.end();
    await until(() => isShown(keepPlaying(root)));
  }
  click(keepPlaying(root));
  await answer(root, [1, 4]);
  if (f && whole !== undefined) {
    await until(() => root.querySelector('.screen.flight') !== null);
    await whole(f.runs.at(-1)!);
  } else if (f) {
    await until(() => root.querySelector('.screen.flight') !== null);
    const run = f.runs.at(-1)!;
    const frame = run.hooks!.gliding!({ x: 0.5, y: 0.6 })!;
    for (let s = 0; s <= 6; s += 0.25) frame(s);
    run.end();
  }
  await until(() => isShown(root.querySelector('.rest-actions')));
}

const openMySky = (root: HTMLElement) => click(root.querySelector('.hub .topbar .my-sky-btn'));
const inSky = (root: HTMLElement) => [...root.querySelectorAll('.my-sky .sky-shape')].map((e) => e.getAttribute('data-constellation'));

describe('a constellation at the end of the flight', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('snaps together over the glide and its name is said; the rest card does not show it again; it is kept, and is in My sky after the app is closed and opened again', async () => {
    const f = fakeFlight();
    const storage = createMemoryStorage();
    const { root, speech } = mountApp({ plan, flight: f.load, storage });
    await pick(root);
    click(root.querySelector('.tile'));
    await playSession(root, f, async (run) => {
      // Earned with the egg, before the flight: already saved.
      expect(saved(storage)?.constellations).toEqual(['crown']);
      expect(root.querySelector('.flight-constellation')).toBeNull();
      const frame = run.hooks!.gliding!({ x: 0.5, y: 0.7 })!;
      const overlay = root.querySelector('.screen.flight .flight-view .flight-constellation');
      expect(overlay).not.toBeNull();
      // At first every star is at the tiger, and nothing is said.
      frame(0);
      expect(speech.texts()).not.toContain('Your stars made a crown!');
      for (let s = 0; s <= 3; s += 0.1) frame(s);
      await vi.advanceTimersByTimeAsync(0);
      expect(speech.texts().filter((t) => t === 'Your stars made a crown!')).toHaveLength(1);
      // No number on the flight's screen while it shows.
      expect(root.querySelector('.screen.flight')!.textContent?.replace(/\s/g, '')).toBe('Rex');
      run.end();
    });
    expect(root.querySelector('.rest .rest-star')).toBeNull();
    expect(speech.texts().filter((t) => t === 'Your stars made a crown!')).toHaveLength(1);

    // Closed and opened again: the same storage, a new app.
    const again = mountApp({ plan, flight: null, storage });
    await pick(again.root);
    openMySky(again.root);
    expect(again.root.querySelector('.my-sky')).not.toBeNull();
    expect(inSky(again.root)).toEqual(['crown']);
    expect(again.root.querySelector('.sky-shape.newest')?.getAttribute('data-constellation')).toBe('crown');
  });

  it('one for every finished session, in roster order, whatever was caught or how the session went', async () => {
    const f = fakeFlight();
    const storage = createMemoryStorage();
    const { root } = mountApp({ plan, flight: f.load, storage });
    await pick(root);
    click(root.querySelector('.tile'));
    await playSession(root, f);
    click(root.querySelector('.rest-actions .big-btn'));
    // Wrong first tries this time: it changes nothing.
    await answer(root, [4, 3, 2]);
    await until(() => root.querySelector('.play-break') !== null);
    f.runs.at(-1)!.end();
    await until(() => isShown(keepPlaying(root)));
    click(keepPlaying(root));
    await answer(root, [2, 1, 4]);
    await until(() => root.querySelector('.screen.flight') !== null);
    f.runs.at(-1)!.end();
    await until(() => isShown(root.querySelector('.rest-actions')));
    expect(saved(storage)?.constellations).toEqual(CONSTELLATION_ORDER.slice(0, 2));
  });

  it('a flight that could not be drawn still earns it: the rest card shows it and says it, after the hatchling', async () => {
    const storage = createMemoryStorage();
    const { root, speech } = mountApp({ plan, flight: null, storage });
    await pick(root);
    click(root.querySelector('.tile'));
    await playSession(root, null);
    expect(root.querySelector('.rest .rest-star:not(.hidden)')?.getAttribute('data-constellation')).toBe('crown');
    const texts = speech.texts();
    const meet = texts.findIndex((t) => t.includes('Meet '));
    expect(meet).toBeGreaterThanOrEqual(0);
    expect(texts.indexOf('Your stars made a crown!')).toBeGreaterThan(meet);
    expect(saved(storage)?.constellations).toEqual(['crown']);
  });

  it('with reduced motion: on the rest card', async () => {
    const f = fakeFlight();
    const { root } = mountApp({ plan, flight: f.load, reducedMotion: true });
    await pick(root);
    click(root.querySelector('.tile'));
    await playSession(root, null);
    expect(root.querySelector('.rest .rest-star:not(.hidden)')).not.toBeNull();
  });

  it('a flight that loses its drawing, even after the glide began: on the rest card', async () => {
    const f = fakeFlight();
    const { root } = mountApp({ plan, flight: f.load });
    await pick(root);
    click(root.querySelector('.tile'));
    await playSession(root, f, (run) => {
      const frame = run.hooks!.gliding!({ x: 0.5, y: 0.5 })!;
      frame(1);
      run.end('failed');
    });
    expect(root.querySelector('.rest .rest-star:not(.hidden)')?.getAttribute('data-constellation')).toBe('crown');
  });

  it('a flight left half way: kept, shown nowhere but My sky, where it is the newest', async () => {
    const f = fakeFlight();
    const storage = createMemoryStorage();
    const { root } = mountApp({ plan, flight: f.load, storage });
    await pick(root);
    click(root.querySelector('.tile'));
    await answer(root, [3, 2]);
    await until(() => root.querySelector('.play-break') !== null);
    f.runs.at(-1)!.end();
    await until(() => isShown(keepPlaying(root)));
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.screen.flight') !== null);
    click(root.querySelector('.screen.flight .topbar .icon-btn'));
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(saved(storage)?.constellations).toEqual(['crown']);
    openMySky(root);
    expect(inSky(root)).toEqual(['crown']);
  });

  it('a try-out shows one, from the first in the roster, and saves nothing', async () => {
    const storage = createMemoryStorage();
    const { root } = mountApp({ plan, flight: null, storage });
    await pick(root);
    root.querySelector('.hub .who')!.dispatchEvent(new Event('pointerdown'));
    await vi.advanceTimersByTimeAsync(3100);
    click(root.querySelector('[data-go="tryout"]'));
    click(root.querySelector('.tryout-stage[data-skill="k-see-to-5"][data-stage="counters"]'));
    await playSession(root, null);
    expect(root.querySelector('.rest .rest-star')?.getAttribute('data-constellation')).toBe('crown');
    expect(storage.getItem('funtimemath:collection:rex')).toBeNull();
    // Back to the hub: My sky is empty.
    click(root.querySelector('.rest-actions .icon-btn'));
    click(root.querySelector('.tryouts .topbar .icon-btn'));
    click(root.querySelector('.gu-menu button[aria-label="Back to the games"]'));
    await until(() => root.querySelector('.hub') !== null);
    openMySky(root);
    expect(inSky(root)).toEqual([]);
  });
});

describe('My sky', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  /** A stored collection with these constellations. */
  function stored(constellations: string[], who = 'rex') {
    const storage = createMemoryStorage();
    storage.setItem(`funtimemath:collection:${who}`, JSON.stringify({ version: 2, profileId: who, hatchlings: [], mastery: [], constellations }));
    return storage;
  }

  it('opens from a moon button on the hub, for both profiles, and goes back to the hub', async () => {
    for (const who of ['rex', 'sparkle'] as const) {
      const { root } = mountApp({ plan });
      await pick(root, who);
      const moon = root.querySelector('.hub .topbar .my-sky-btn');
      expect(moon?.getAttribute('aria-label')).toBe('My sky');
      openMySky(root);
      expect(root.querySelector('.screen.my-sky')).not.toBeNull();
      click(root.querySelector('.my-sky .topbar .icon-btn'));
      expect(root.querySelector('.hub')).not.toBeNull();
    }
  });

  it('empty: the Sky Tiger alone, and what fills it is said', async () => {
    const { root, speech } = mountApp({ plan });
    await pick(root);
    openMySky(root);
    await vi.advanceTimersByTimeAsync(5000);
    expect(inSky(root)).toEqual([]);
    expect(root.querySelector('.my-sky .sky-tiger svg')).not.toBeNull();
    expect(speech.texts().at(-1)).toBe('Your night sky! Finish a game, and your stars will shine here!');
  });

  it('every one earned, each kind once, in its place; one earned again shows one small star, however many times; the newest marked; no number anywhere', async () => {
    const all = [...CONSTELLATION_ORDER, 'rocket', 'a-later-shape', ...Array.from({ length: 12 }, () => 'crown')];
    const { root, speech } = mountApp({ plan, storage: stored(all) });
    await pick(root);
    openMySky(root);
    await vi.advanceTimersByTimeAsync(5000);
    expect(inSky(root).sort()).toEqual([...CONSTELLATION_ORDER].sort());
    const stars = (id: string) => root.querySelectorAll(`.sky-shape[data-constellation="${id}"] i`).length;
    expect(all.filter((id) => id === 'crown')).toHaveLength(13);
    expect(stars('crown')).toBe(1);
    expect(stars('rocket')).toBe(1);
    expect(stars('kite')).toBe(0);
    expect([...root.querySelectorAll('.sky-shape.newest')].map((e) => e.getAttribute('data-constellation'))).toEqual(['crown']);
    expect(root.querySelector('.my-sky')!.textContent?.replace(/\s/g, '')).toBe('Rex');
    expect(root.querySelector('.my-sky')!.outerHTML).not.toMatch(/aria-label="[^"]*\d/);
    expect(speech.texts().at(-1)).toBe('Your night sky!');
  });

  it('cannot start or replay a flight, or change what was earned, whatever is tapped', async () => {
    const f = fakeFlight();
    const storage = stored(['crown', 'rocket']);
    const before = storage.getItem('funtimemath:collection:rex');
    const { root } = mountApp({ plan, flight: f.load, storage });
    await pick(root);
    openMySky(root);
    expect([...root.querySelectorAll('.my-sky button')].map((b) => b.getAttribute('aria-label'))).toEqual(['Back to the games', 'Say it again', 'crown', 'rocket', 'Fly left', 'Fly right']);
    for (const el of root.querySelectorAll('.my-sky .sky-body *')) el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(root.querySelector('.my-sky')).not.toBeNull();
    expect(f.loads()).toBe(0);
    expect(f.runs).toEqual([]);
    expect(storage.getItem('funtimemath:collection:rex')).toBe(before);
  });

  it('opens at the newest one; a place with something earned is lit, the rest are asleep, and the arrows stop at the ends', async () => {
    const { root, speech } = mountApp({ plan, storage: stored(['crown', 'sailing-boat']) });
    await pick(root);
    openMySky(root);
    const lit = [...root.querySelectorAll('.sky-place.lit')].map((p) => p.getAttribute('data-place'));
    expect(lit).toEqual(['sea', 'town']);
    const left = root.querySelector<HTMLElement>('.sky-arrow.left')!;
    const right = root.querySelector<HTMLElement>('.sky-arrow.right')!;
    // The sailing boat is the newest, and the sea is the first place.
    expect([left.hidden, right.hidden]).toEqual([true, false]);
    for (let i = 0; i < 5; i++) click(right);
    expect([left.hidden, right.hidden]).toEqual([false, true]);
    expect(speech.texts().at(-1)).toBe('Far, far space!');
  });

  it('a tapped picture says its name, and the repeat button says it again', async () => {
    const { root, speech } = mountApp({ plan, storage: stored(['crown', 'paw-print']) });
    await pick(root);
    openMySky(root);
    await vi.advanceTimersByTimeAsync(3000);
    click(root.querySelector('.sky-shape[data-constellation="paw-print"]'));
    await vi.advanceTimersByTimeAsync(3000);
    expect(speech.texts().at(-1)).toBe('paw print!');
    const said = speech.texts().length;
    click(root.querySelector('.my-sky .repeat'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(speech.texts().slice(said)).toEqual(['paw print!']);
  });

  const shapeIn = (root: HTMLElement, id: string) => root.querySelector<HTMLElement>(`.sky-shape[data-constellation="${id}"]`)!;
  const spot = (e: HTMLElement) => [e.style.left, e.style.top];
  /** happy-dom lays nothing out, so each picture's box is read from its style. */
  function layOut(root: HTMLElement) {
    for (const s of root.querySelectorAll<HTMLElement>('.sky-shape')) {
      const from = (side: 'left' | 'top' | 'width' | 'height') => ({ configurable: true, get: () => parseFloat(s.style[side]) });
      Object.defineProperties(s, { offsetLeft: from('left'), offsetTop: from('top'), offsetWidth: from('width'), offsetHeight: from('height') });
      Object.defineProperties(s.parentElement!, { clientWidth: { configurable: true, value: 1024 }, clientHeight: { configurable: true, value: 640 } });
    }
  }
  /** Picks a picture up, moves it by (dx, dy) and lets go `ms` later; the browser's click follows. */
  function drag(shape: HTMLElement, dx: number, dy: number, ms: number) {
    const at = (type: string, x: number, y: number, t: number) => {
      const e = new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: x, clientY: y });
      Object.defineProperty(e, 'timeStamp', { value: t });
      shape.dispatchEvent(e);
    };
    at('pointerdown', 0, 0, 0);
    at('pointermove', dx, dy, ms);
    at('pointerup', dx, dy, ms);
    click(shape);
  }
  function dropOn(root: HTMLElement, a: string, b: string) {
    layOut(root);
    const [from, to] = [shapeIn(root, a), shapeIn(root, b)];
    const home = [...spot(from), ...spot(to)];
    drag(from, to.offsetLeft - from.offsetLeft, to.offsetTop - from.offsetTop, 900);
    return { home, now: () => [...spot(from), ...spot(to)] };
  }
  /** Which pictures move, by what the browser is asked to animate. */
  function watchMoves() {
    const moved = new Set<string>();
    const real = Element.prototype.animate;
    const spy = vi.spyOn(Element.prototype, 'animate').mockImplementation(function (this: Element, ...args) {
      const id = this.classList.contains('sky-picture') ? this.parentElement!.getAttribute('data-constellation') : null;
      if (id) moved.add(id);
      return real.apply(this, args);
    });
    return { moved, stop: () => spy.mockRestore() };
  }
  async function openWith(constellations: string[], options: { reducedMotion?: boolean } = {}) {
    const mounted = mountApp({ plan, storage: stored(constellations), ...options });
    await pick(mounted.root);
    openMySky(mounted.root);
    await vi.advanceTimersByTimeAsync(3000);
    return { ...mounted, before: mounted.speech.texts().length };
  }

  it('opens at the newest one, wherever it lives', async () => {
    const { root } = await openWith(['sailing-boat', 'rocket']);
    // Space is the last place.
    expect([root.querySelector<HTMLElement>('.sky-arrow.left')!.hidden, root.querySelector<HTMLElement>('.sky-arrow.right')!.hidden]).toEqual([false, true]);
  });

  it('a picture keeps its spot when others come to live beside it', async () => {
    const alone = await openWith(['cat']);
    const full = await openWith([...CONSTELLATION_ORDER]);
    expect(spot(shapeIn(full.root, 'cat'))).toEqual(spot(shapeIn(alone.root, 'cat')));
  });

  it('a tap moves the picture, and it can be woken again; with motion turned off nothing moves and its name is still said', async () => {
    const moves = watchMoves();
    try {
      const { root, speech, before } = await openWith(['cat']);
      for (let i = 0; i < 2; i++) {
        click(shapeIn(root, 'cat'));
        await vi.advanceTimersByTimeAsync(6000);
      }
      expect([...moves.moved]).toEqual(['cat']);
      expect(speech.texts().slice(before)).toEqual(['cat!', 'cat!']);
      moves.moved.clear();
      const still = await openWith(['cat'], { reducedMotion: true });
      click(shapeIn(still.root, 'cat'));
      await vi.advanceTimersByTimeAsync(6000);
      expect([...moves.moved]).toEqual([]);
      expect(still.speech.texts().at(-1)).toBe('cat!');
    } finally {
      moves.stop();
    }
  });

  const pointer = (type: string, pointerId: number, x = 0) => new PointerEvent(type, { bubbles: true, pointerId, clientX: x, clientY: 0 });

  it('another finger taken away does not end a drag, and the tiger goes back to the foot of the sky after a tap', async () => {
    const { root } = await openWith(['cat']);
    layOut(root);
    const cat = shapeIn(root, 'cat');
    const home = spot(cat);
    for (const e of [pointer('pointerdown', 1), pointer('pointermove', 1, 60), pointer('pointercancel', 2)]) cat.dispatchEvent(e);
    const held = spot(cat);
    cat.dispatchEvent(pointer('pointermove', 1, 90));
    expect(spot(cat)).not.toEqual(held);
    cat.dispatchEvent(pointer('pointercancel', 1));
    await vi.advanceTimersByTimeAsync(3000);
    expect(spot(cat)).toEqual(home);
    // No layout here: widths make the tap send the tiger sideways.
    const track = root.querySelector('.sky-places')!;
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: 1024 });
    const tiger = root.querySelector<HTMLElement>('.sky-tiger')!;
    click(cat);
    expect(tiger.style.getPropertyValue('--fly-x')).not.toBe('0px');
    await vi.advanceTimersByTimeAsync(6000);
    expect(tiger.style.getPropertyValue('--fly-x')).toBe('0px');
  });

  it('an unsteady tap still wakes; a quick sideways flick flies on, even when it ends on a neighbour; both leave the picture on its spot', async () => {
    const { root, speech, before } = await openWith(['crown', 'cat']);
    layOut(root);
    const [cat, crown] = [shapeIn(root, 'cat'), shapeIn(root, 'crown')];
    const home = spot(cat);
    drag(cat, 12, 5, 200);
    await vi.advanceTimersByTimeAsync(6000);
    expect(speech.texts().slice(before)).toEqual(['cat!']);
    expect(spot(cat)).toEqual(home);
    // The crown put just where the finger lifts.
    crown.style.left = `${cat.offsetLeft - 200}px`;
    crown.style.top = cat.style.top;
    drag(cat, -200, 0, 150);
    await vi.advanceTimersByTimeAsync(6000);
    expect(speech.texts().slice(before + 1)).toEqual(['The star party!']);
    expect(spot(cat)).toEqual(home);
  });

  it.each([
    ['awake', (cat: HTMLElement) => click(cat)],
    ['sliding home after it was let go', (cat: HTMLElement) => drag(cat, 40, 40, 900)],
    ['sliding home after the system took the touch away', (cat: HTMLElement) => [pointer('pointerdown', 1), pointer('pointermove', 1, 60), pointer('pointercancel', 1)].forEach((e) => cat.dispatchEvent(e))],
  ])('a picture %s while the screen is turned ends on its new spot, and the tiger at the foot of the sky', async (_what, start) => {
    const { root } = await openWith(['cat']);
    layOut(root);
    const cat = shapeIn(root, 'cat');
    const home = spot(cat);
    start(cat);
    const track = root.querySelector('.sky-places')!;
    Object.defineProperties(track, { clientWidth: { configurable: true, value: 500 }, clientHeight: { configurable: true, value: 900 } });
    window.dispatchEvent(new Event('resize'));
    await vi.advanceTimersByTimeAsync(6000);
    const turned = spot(cat);
    expect(turned).not.toEqual(home);
    const tiger = root.querySelector<HTMLElement>('.sky-tiger')!;
    expect(tiger.style.getPropertyValue('--fly-x')).toBe('0px');
    window.dispatchEvent(new Event('resize'));
    expect(spot(cat)).toEqual(turned);
  });

  it('laid out again at the same width, the sky stays where the child has flown it; at a new width it goes to its place', async () => {
    const { root } = await openWith(['rocket']);
    const track = root.querySelector<HTMLElement>('.sky-places')!;
    const wide = (px: number) => Object.defineProperty(track, 'clientWidth', { configurable: true, value: px });
    wide(1024);
    window.dispatchEvent(new Event('resize'));
    const opened = track.scrollLeft;
    expect(opened).toBeGreaterThan(0);
    // On its way to the first place: it has not settled there yet.
    track.scrollLeft = 0;
    window.dispatchEvent(new Event('resize'));
    expect(track.scrollLeft).toBe(0);
    wide(500);
    window.dispatchEvent(new Event('resize'));
    expect(track.scrollLeft % 500).toBe(0);
    expect(track.scrollLeft).toBeGreaterThan(0);
  });

  it.each([
    ['crown', 'cat', 'The cat is the king!'],
    ['cat', 'crown', 'The cat is the king!'],
    ['cat', 'house', 'Hello there!'],
  ])('%s dropped on %s: "%s", then both go back to their own spots', async (a, b, line) => {
    const { root, speech } = mountApp({ plan, storage: stored(['crown', 'cat', 'house']) });
    await pick(root);
    openMySky(root);
    await vi.advanceTimersByTimeAsync(3000);
    const before = speech.texts().length;
    const moves = watchMoves();
    const { home, now } = dropOn(root, a, b);
    await vi.advanceTimersByTimeAsync(10_000);
    moves.stop();
    // Both play.
    expect([...moves.moved].sort()).toEqual([a, b].sort());
    // Said once: the click that ends the drag says no name.
    expect(speech.texts().slice(before)).toEqual([line]);
    expect(now()).toEqual(home);
    expect(root.querySelector('.sky-shape.lifted')).toBeNull();
  });

  it('each profile sees only its own', async () => {
    const storage = stored(['kite']);
    storage.setItem('funtimemath:collection:sparkle', JSON.stringify({ version: 2, profileId: 'sparkle', hatchlings: [], mastery: [], constellations: ['crown', 'rocket'] }));
    const { root } = mountApp({ plan, storage });
    await pick(root, 'sparkle');
    openMySky(root);
    expect(inSky(root).sort()).toEqual(['crown', 'rocket']);
    click(root.querySelector('.my-sky .topbar .icon-btn'));
    click(root.querySelector('.hub .topbar .icon-btn'));
    await pick(root, 'rex');
    openMySky(root);
    expect(inSky(root)).toEqual(['kite']);
  });

  it('a collection saved before constellations (version 1) opens with everything it had; the next session adds an egg and a constellation', async () => {
    const storage = createMemoryStorage();
    const v1 = {
      version: 1,
      profileId: 'rex',
      hatchlings: [
        { creatureId: 'pip', day: 20400, game: 'flash-frame' },
        { creatureId: 'boulder', day: 20401, game: 'bond-builder' },
      ],
      mastery: [{ skill: 'k-see-to-5', creatureId: 'm-thunderfoot', day: 20403, shown: true }],
    };
    storage.setItem('funtimemath:collection:rex', JSON.stringify(v1));
    const { root } = mountApp({ plan, flight: null, storage });
    await pick(root);
    openMySky(root);
    expect(inSky(root)).toEqual([]);
    click(root.querySelector('.my-sky .topbar .icon-btn'));
    click(root.querySelector('.tile'));
    await playSession(root, null);
    // The hatchling after the two already hatched: the third in the roster.
    expect(root.querySelector('.rest .hatch .name')?.textContent).not.toBe('');
    const after = saved(storage)!;
    expect(after.version).toBe(2);
    expect(after.hatchlings.slice(0, 2)).toEqual(v1.hatchlings);
    expect(after.hatchlings).toHaveLength(3);
    expect(after.mastery).toEqual(v1.mastery);
    expect(after.constellations).toEqual(['crown']);
    expect(storage.getItem('funtimemath:collection:rex.corrupt.1')).toBeNull();
  });
});
