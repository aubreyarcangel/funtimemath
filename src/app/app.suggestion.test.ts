// @vitest-environment happy-dom
/** The hub's highlight through the real app: it moves after a finished session, not after one left part-way (issue #31). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChildState, createMemoryStorage, deserialize, serialize } from '../engine';
import { click, mountApp, passCounters } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const KEY = 'funtimemath:profile:rex';

/** Rex with Flash frame, Bond builder and Match maker open, none played: the highlight starts on Flash frame (game order). */
function open() {
  const storage = createMemoryStorage();
  storage.setItem(KEY, serialize(passCounters(createChildState('rex'), 'k-see-to-5', NOW)));
  // The real hub and planner: no `games` and no `plan`.
  const app = mountApp({ storage, lineMs: 50 });
  click(app.root.querySelector('.card.rex'));
  return { ...app, storage };
}

const highlighted = (root: HTMLElement) => [...root.querySelectorAll('.hub .tile.highlighted')].map((t) => t.getAttribute('data-game'));
const tile = (root: HTMLElement, game: string) => root.querySelector<HTMLElement>(`.hub .tile[data-game="${game}"]`);

/** Tap through a session: any tap target, a pad key, the play break's button, until the rest card or `steps` run out. */
async function playOn(root: HTMLElement, steps: number) {
  for (let i = 0; i < steps && !root.querySelector('.rest'); i++) {
    await vi.advanceTimersByTimeAsync(400);
    const target = root.querySelector('[data-present]');
    if (target) click(target);
    const key = root.querySelector('.num-btn');
    if (key) click(key);
    const go = root.querySelector('.continue');
    if (go) click(go);
  }
}

/** A whole session of `game` from the hub, then home from the rest card. */
async function wholeSession(root: HTMLElement, game: string) {
  click(tile(root, game));
  expect(root.querySelector('.session')).not.toBeNull();
  await playOn(root, 800);
  expect(root.querySelector('.rest')).not.toBeNull();
  await vi.advanceTimersByTimeAsync(8000);
  click(root.querySelector('.rest-actions .icon-btn'));
  expect(root.querySelector('.hub')).not.toBeNull();
}

describe('the hub highlight through real sessions', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('moves to the next game after each finished session', async () => {
    const { root, storage } = open();
    expect(highlighted(root)).toEqual(['flash-frame']);
    await wholeSession(root, 'flash-frame');
    expect(deserialize(storage.getItem(KEY)!).lastPlayedDay).toHaveProperty('flash-frame');
    expect(highlighted(root)).toEqual(['bond-builder']);
    await wholeSession(root, 'bond-builder');
    // Match maker opened with Bond builder and has never been played.
    expect(highlighted(root)).toEqual(['match-maker']);
    await wholeSession(root, 'match-maker');
    // All played today: a tie goes to game order.
    expect(highlighted(root)).toEqual(['flash-frame']);
  });

  it('does not move after a session left part-way', async () => {
    const { root, storage } = open();
    expect(highlighted(root)).toEqual(['flash-frame']);
    click(tile(root, 'flash-frame'));
    // Far enough that answers are recorded (and saved), not far enough to finish: so a played day
    // wrongly recorded on an answer, not on a finished session, would show here.
    await playOn(root, 40);
    expect(root.querySelector('.session')).not.toBeNull();
    expect(deserialize(storage.getItem(KEY)!).skills['k-see-to-5']!.stages.counters!.scoredAnswers).toBeGreaterThan(0);
    click(root.querySelector('.session .topbar .icon-btn'));
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(deserialize(storage.getItem(KEY)!).lastPlayedDay).toEqual({});
    expect(highlighted(root)).toEqual(['flash-frame']);
  });
});
