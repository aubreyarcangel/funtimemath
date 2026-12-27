// @vitest-environment happy-dom
// The flight at the play break and after the last question (docs/app/64-the-rainbow-flight.md), with a fake flight:
// happy-dom draws no 3D, and the app reaches the flight only through AppDeps.flight.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChildState, createMemoryStorage, deserialize, serialize, type PlanStep } from '../engine';
import { click, fakeFlight, mountApp, padButton, planOf, questionStep, seeQuestion, setHidden } from './test-support';
import { wayFor } from '../flight/api';

const courseFor = (n: number) => wayFor(n).course;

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

/** Answer each value in turn as its key appears. */
async function answer(root: HTMLElement, values: readonly number[]) {
  for (const v of values) {
    await until(() => padButton(root, v) !== null);
    click(padButton(root, v));
  }
}

async function start(options: Parameters<typeof mountApp>[0] = {}) {
  const app = mountApp({ plan, ...options });
  click(app.root.querySelector('.card.rex'));
  await vi.advanceTimersByTimeAsync(3000);
  click(app.root.querySelector('.tile'));
  return app;
}

/** Plays to the play break: the first question answered right. */
async function toBreak(options: Parameters<typeof mountApp>[0] = {}) {
  const app = await start(options);
  await answer(app.root, [3, 2]);
  await until(() => app.root.querySelector('.play-break') !== null);
  return app;
}

const keepPlaying = (root: HTMLElement) => root.querySelector<HTMLElement>('.play-break .continue');
const isShown = (el: Element | null) => el !== null && !el.classList.contains('hidden');

describe('the run-up at the play break', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('plays the run-up in place of the creatures; when the tiger stops, the line to take off, then "Keep playing"', async () => {
    const f = fakeFlight();
    const { root, speech } = await toBreak({ flight: f.load });
    expect(f.loads()).toBe(1);
    expect(f.runs.map((r) => r.part)).toEqual(['runUp']);
    expect(root.querySelector('.play-break .flight-view .fake-flight')).not.toBeNull();
    expect(root.querySelector('.floater')).toBeNull();
    expect(root.querySelector('.session')?.getAttribute('data-flight')).toBe('run-up');
    // While the tiger gallops: no button, and neither the creatures' line nor the take-off line yet.
    await vi.advanceTimersByTimeAsync(5000);
    expect(isShown(keepPlaying(root))).toBe(false);
    expect(speech.texts().filter((t) => /Play time|take off/.test(t))).toEqual([]);

    f.runs[0]!.end();
    await until(() => speech.texts().includes('Finish the questions to take off!'));
    expect(isShown(keepPlaying(root))).toBe(false);
    await until(() => isShown(keepPlaying(root)));
    expect(f.runs[0]!.state).toBe('playing'); // the tiger stays standing at the edge

    click(keepPlaying(root));
    await until(() => padButton(root, 1) !== null);
    expect(f.runs[0]!.state).toBe('stopped');
    expect(root.querySelector('.flight-view')).toBeNull();
    expect(root.querySelector('.session')?.hasAttribute('data-flight')).toBe(false);
    expect(speech.texts()).toContain('Back to the game!');
  });

  it('the repeat button says the take-off line', async () => {
    const f = fakeFlight();
    const { root, speech } = await toBreak({ flight: f.load });
    click(root.querySelector('.topbar .repeat'));
    await vi.advanceTimersByTimeAsync(0);
    expect(speech.texts().at(-1)).toBe('Finish the questions to take off!');
  });

  it('a run-up that loses its drawing gives way to the creatures to tap, with their line, and there is no flight after it', async () => {
    const f = fakeFlight();
    const { root, speech } = await toBreak({ flight: f.load });
    f.runs[0]!.end('failed');
    await until(() => root.querySelector('.floater') !== null);
    expect(root.querySelector('.flight-view')).toBeNull();
    expect(isShown(keepPlaying(root))).toBe(true);
    await until(() => speech.texts().some((t) => t.startsWith('Play time!')));
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.rest') !== null);
    expect(f.runs.length).toBe(1);
  });

  it('a flight that cannot draw at all is never shown: the creatures, then the rest card', async () => {
    const f = fakeFlight({ failsToDraw: true });
    const { root } = await toBreak({ flight: f.load });
    expect(root.querySelector('.floater')).not.toBeNull();
    expect(root.querySelector('.flight-view')).toBeNull();
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.rest') !== null);
  });

  it('pauses with the page hidden and carries on when it is seen again', async () => {
    const f = fakeFlight();
    await toBreak({ flight: f.load });
    setHidden(true);
    expect(f.runs[0]!.state).toBe('paused');
    setHidden(false);
    expect(f.runs[0]!.state).toBe('playing');
    expect(f.runs.length).toBe(1);
  });

  it('leaving from the run-up stops it', async () => {
    const f = fakeFlight();
    const { root } = await toBreak({ flight: f.load });
    click(root.querySelector('.session .topbar .icon-btn'));
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(f.runs[0]!.state).toBe('stopped');
  });

  it('a flight not loaded yet is not waited for: the creatures at once', async () => {
    let release!: () => void;
    const f = fakeFlight();
    const slow = () => new Promise<void>((r) => (release = r)).then(f.load);
    const { root } = await toBreak({ flight: slow });
    expect(root.querySelector('.floater')).not.toBeNull();
    release();
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    // Ready by the end of the session: the flight plays then.
    await until(() => root.querySelector('.screen.flight') !== null);
  });
});

describe('the flight after the last question', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  const toFlight = toBreak;

  it('plays the whole flight before the rest card; when it ends, the rest card hatches the egg as before', async () => {
    const f = fakeFlight();
    const storage = createMemoryStorage();
    const { root, speech } = await toFlight({ flight: f.load, storage });
    f.runs[0]!.end();
    await until(() => isShown(keepPlaying(root)));
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.screen.flight') !== null);
    expect(f.runs.map((r) => r.part)).toEqual(['runUp', 'whole']);
    const flight = root.querySelector('.screen.flight')!;
    expect(flight.querySelector('.flight-view .fake-flight')).not.toBeNull();
    // The session is already saved and rewarded: the egg is in the collection before the flight ends.
    expect(JSON.parse(storage.getItem('funtimemath:collection:rex') ?? '{}').hatchlings).toHaveLength(1);
    // No number on the flight's screen: only its buttons and the name tag.
    expect(flight.textContent?.replace(/\s/g, '')).toBe('Rex');
    // No rest card while it plays, however long.
    await vi.advanceTimersByTimeAsync(120_000);
    expect(root.querySelector('.rest')).toBeNull();
    // The flying begins: how to steer.
    f.runs[1]!.hooks!.flying!();
    await vi.advanceTimersByTimeAsync(0);
    expect(speech.texts().at(-1)).toBe('Drag your finger to fly!');

    f.runs[1]!.end();
    await until(() => root.querySelector('.rest') !== null);
    expect(f.runs[1]!.state).toBe('stopped');
    expect(root.querySelector('.flight-view')).toBeNull();
    await until(() => speech.texts().includes('Your egg is hatching!'), 5000).catch(() => undefined);
    expect(speech.texts().some((t) => t.includes('Your egg is hatching'))).toBe(true);
    await until(() => root.querySelector('.rest .art.hatched') !== null);
    // It cannot be played again: nothing on the rest card starts it, and keep going starts a session.
    expect(f.runs.length).toBe(2);
  });

  it('leaving mid-flight goes to the hub; what the session earned is kept', async () => {
    const f = fakeFlight();
    const storage = createMemoryStorage();
    const { root } = await toFlight({ flight: f.load, storage });
    f.runs[0]!.end();
    await until(() => isShown(keepPlaying(root)));
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.screen.flight') !== null);
    click(root.querySelector('.screen.flight .topbar .icon-btn'));
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(f.runs[1]!.state).toBe('stopped');
    expect(JSON.parse(storage.getItem('funtimemath:collection:rex') ?? '{}').hatchlings).toHaveLength(1);
    // The flight ending later changes nothing.
    f.runs[1]!.end();
    await vi.advanceTimersByTimeAsync(1000);
    expect(root.querySelector('.hub')).not.toBeNull();
  });

  it('pauses with the page hidden, and the rest card waits for its end', async () => {
    const f = fakeFlight();
    const { root } = await toFlight({ flight: f.load });
    click(root.querySelector('.session .topbar .icon-btn')); // leave the break; play a fresh session through
    click(root.querySelector('.tile'));
    await answer(root, [3, 2]);
    await until(() => root.querySelector('.play-break') !== null);
    const runUp = f.runs.at(-1)!;
    runUp.end();
    await until(() => isShown(keepPlaying(root)));
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.screen.flight') !== null);
    const whole = f.runs.at(-1)!;
    setHidden(true);
    expect(whole.state).toBe('paused');
    setHidden(false);
    expect(whole.state).toBe('playing');
    expect(root.querySelector('.screen.flight')).not.toBeNull();
  });

  it('a flight that loses its drawing goes straight on to the rest card, and is not tried again in this visit', async () => {
    const f = fakeFlight();
    const { root } = await toFlight({ flight: f.load });
    f.runs[0]!.end();
    await until(() => isShown(keepPlaying(root)));
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.screen.flight') !== null);
    f.runs[1]!.end('failed');
    await until(() => root.querySelector('.rest') !== null);
    // Keep going: the next session's play break is the creatures.
    await until(() => isShown(root.querySelector('.rest-actions')));
    click(root.querySelector('.rest-actions .big-btn'));
    await answer(root, [3, 2]);
    await until(() => root.querySelector('.play-break') !== null);
    expect(root.querySelector('.floater')).not.toBeNull();
    expect(f.runs.length).toBe(2);
    expect(f.loads()).toBe(1);
  });

  it('is loaded once, for every session after it', async () => {
    const f = fakeFlight();
    const { root } = await toFlight({ flight: f.load });
    click(root.querySelector('.session .topbar .icon-btn'));
    click(root.querySelector('.tile'));
    await answer(root, [3, 2]);
    await until(() => root.querySelector('.play-break') !== null);
    expect(f.runs.map((r) => r.part)).toEqual(['runUp', 'runUp']);
    expect(f.loads()).toBe(1);
  });

  it('motion reduced after it loaded: no flight from then on', async () => {
    const f = fakeFlight();
    const options: Parameters<typeof mountApp>[0] = { plan, flight: f.load, reducedMotion: false };
    const { root } = mountApp(options);
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(3000);
    click(root.querySelector('.tile'));
    await answer(root, [3, 2]);
    await until(() => root.querySelector('.play-break') !== null);
    expect(f.runs.length).toBe(1);
    options.reducedMotion = true;
    click(root.querySelector('.session .topbar .icon-btn'));
    click(root.querySelector('.tile'));
    await answer(root, [3, 2]);
    await until(() => root.querySelector('.play-break') !== null);
    expect(root.querySelector('.floater')).not.toBeNull();
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.rest') !== null);
    expect(f.runs.length).toBe(1);
  });

  it('a try-out plays it too, and saves nothing', async () => {
    const f = fakeFlight();
    const storage = createMemoryStorage();
    const { root } = mountApp({ plan, flight: f.load, storage });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(3000);
    // The grown-up menu: hold the name tag, then Try a game, then a stage.
    const tag = root.querySelector('.hub .who')!;
    tag.dispatchEvent(new Event('pointerdown'));
    await vi.advanceTimersByTimeAsync(3100);
    click(root.querySelector('[data-go="tryout"]'));
    click(root.querySelector('.tryout-stage[data-skill="k-see-to-5"][data-stage="counters"]'));
    const saved = () => [storage.getItem('funtimemath:profile:rex'), storage.getItem('funtimemath:collection:rex')];
    const savedBefore = saved();
    await answer(root, [3, 2]);
    await until(() => root.querySelector('.play-break') !== null);
    f.runs[0]!.end();
    await until(() => isShown(keepPlaying(root)));
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.screen.flight') !== null);
    expect(root.querySelector('.screen.flight .tryout-mark')).not.toBeNull();
    f.runs[1]!.end();
    await until(() => root.querySelector('.rest') !== null);
    expect(saved()).toEqual(savedBefore);
  });
});

describe('something different at the end of each session', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  /** Plays one session through from its first question to its rest card, each part of the flight ended as it plays. */
  async function playSession(root: HTMLElement, f: ReturnType<typeof fakeFlight>) {
    const before = f.runs.length;
    await answer(root, [3, 2]);
    await until(() => f.runs.length === before + 1);
    f.runs.at(-1)!.end();
    await until(() => isShown(keepPlaying(root)));
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => f.runs.length === before + 2);
    const [runUp, whole] = f.runs.slice(before);
    // What the app put on the page for the sky, while it plays.
    const shown = root.querySelector('.screen.flight .flight-view')?.getAttribute('data-sky');
    whole!.end();
    await until(() => isShown(root.querySelector('.rest-actions')));
    return { runUp: runUp!.sky, whole: whole!.sky, act: whole!.act, shown, courses: [runUp!.course, whole!.course] };
  }
  const keepGoing = (root: HTMLElement) => click(root.querySelector('.rest-actions .big-btn'));

  /** A stored Rex who has finished this many sessions. */
  function rexWith(finished: number) {
    const storage = createMemoryStorage();
    storage.setItem('funtimemath:profile:rex', serialize({ ...createChildState('rex', 'K'), sessionsFinished: finished }));
    return storage;
  }

  it("the flight and the three other acts take turns on one profile, then the flight comes again in the next sky; the run-up shows its session's sky", async () => {
    const f = fakeFlight();
    const storage = createMemoryStorage();
    const { root } = await start({ flight: f.load, storage });
    const skies: string[] = [];
    const acts: string[] = [];
    for (let n = 0; n < 6; n++) {
      if (n === 3) {
        // Leaving and coming back changes nothing: the count is the profile's, kept with its progress.
        click(root.querySelector('.rest-actions .icon-btn'));
        click(root.querySelector('.tile'));
      } else if (n > 0) keepGoing(root);
      const s = await playSession(root, f);
      expect(s.runUp, `session ${n + 1}: the run-up's sky is its flight's`).toBe(s.whole);
      expect(s.shown).toBe(s.whole);
      skies.push(s.whole!);
      acts.push(s.act);
      expect(deserialize(storage.getItem('funtimemath:profile:rex')!).sessionsFinished).toBe(n + 1);
    }
    expect(acts).toEqual(['flight', 'starTracks', 'cloudPounce', 'moonDance', 'flight', 'starTracks']);
    expect(skies).toEqual(['cloudCanyon', 'aurora', 'cloudCanyon', 'ringedPlanet', 'aurora', 'aurora']);
  });

  it("every session flies a new course, its run-up's the same as its flight's, even when the sky comes round again", async () => {
    const f = fakeFlight();
    const { root } = await start({ flight: f.load, storage: rexWith(19) });
    const first = await playSession(root, f);
    keepGoing(root);
    const second = await playSession(root, f);
    expect(first.courses).toEqual([courseFor(19), courseFor(19)]);
    expect(second.courses).toEqual([courseFor(20), courseFor(20)]);
    // The flight after the star whale's is in the cloud canyon again, the first sky; its course is not the first course.
    expect(second.whole).toBe('cloudCanyon');
    expect(second.courses[0]).not.toBe(courseFor(0));
  });

  it("comes from the profile's stored count of finished sessions", async () => {
    const f = fakeFlight();
    const { root } = await start({ flight: f.load, storage: rexWith(7) });
    expect(await playSession(root, f)).toMatchObject({ act: 'moonDance', whole: 'ringedPlanet' });
    keepGoing(root);
    expect(await playSession(root, f)).toMatchObject({ act: 'flight', whole: 'cometShower' });
  });

  it("a try-out takes the skies in order from the first, saves nothing, and does not move the profile's sky on", async () => {
    const f = fakeFlight();
    const storage = rexWith(3);
    const { root } = mountApp({ plan, flight: f.load, storage });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(3000);
    const toTryOuts = async () => {
      root.querySelector('.hub .who')!.dispatchEvent(new Event('pointerdown'));
      await vi.advanceTimersByTimeAsync(3100);
      click(root.querySelector('[data-go="tryout"]'));
    };
    await toTryOuts();
    const tryOut = () => click(root.querySelector('.tryout-stage[data-skill="k-see-to-5"][data-stage="counters"]'));
    const saved = storage.getItem('funtimemath:profile:rex');
    tryOut();
    const seen = [await playSession(root, f)];
    keepGoing(root);
    seen.push(await playSession(root, f));
    expect(seen.map((s) => [s.runUp, s.whole])).toEqual([
      ['cloudCanyon', 'cloudCanyon'],
      ['aurora', 'aurora'],
    ]);
    expect(seen.map((s) => s.courses[1])).toEqual([courseFor(0), courseFor(1)]);
    expect(storage.getItem('funtimemath:profile:rex')).toBe(saved);
    // Back to the list and in again: from the first sky again.
    click(root.querySelector('.rest-actions .icon-btn'));
    tryOut();
    expect((await playSession(root, f)).whole).toBe('cloudCanyon');
    // The child's own next session: the sky after their three finished sessions, as if no try-out had been.
    click(root.querySelector('.rest-actions .icon-btn'));
    click(root.querySelector('.tryouts .topbar .icon-btn'));
    click(root.querySelector('.gu-menu .topbar .icon-btn, .gu-menu button[aria-label="Back to the games"]'));
    await until(() => root.querySelector('.hub .tile') !== null);
    click(root.querySelector('.hub .tile'));
    expect((await playSession(root, f)).whole).toBe('ringedPlanet');
  });
});

describe('no flight', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  /** The whole session with no flight: the creatures at the play break, the rest card after the last question. */
  async function asBefore(options: Parameters<typeof mountApp>[0]) {
    const { root } = await toBreak(options);
    expect(root.querySelector('.floater')).not.toBeNull();
    expect(root.querySelector('.flight-view')).toBeNull();
    click(keepPlaying(root));
    await answer(root, [1, 4]);
    await until(() => root.querySelector('.rest') !== null);
    expect(root.querySelector('.screen.flight')).toBeNull();
  }

  it('with reduced motion: the flight is not even loaded', async () => {
    const f = fakeFlight();
    await asBefore({ flight: f.load, reducedMotion: true });
    expect(f.loads()).toBe(0);
    expect(f.runs).toEqual([]);
  });

  it('where it cannot be drawn or did not load (the loader gives nothing)', async () => {
    await asBefore({ flight: () => Promise.resolve(null) });
  });

  it('where loading it fails', async () => {
    await asBefore({ flight: () => Promise.reject(new Error('offline')) });
  });

  it('by default in a browser without WebGL (happy-dom has none)', async () => {
    await asBefore({ flight: undefined });
  });
});
