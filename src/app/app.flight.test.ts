// @vitest-environment happy-dom
// The flight at the play break and after the last question (docs/app/64-the-rainbow-flight.md), with a fake flight:
// happy-dom draws no 3D, and the app reaches the flight only through AppDeps.flight.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage, type PlanStep } from '../engine';
import { click, fakeFlight, mountApp, padButton, planOf, questionStep, seeQuestion, setHidden } from './test-support';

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
