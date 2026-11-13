// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage, deserialize, type KeyValueStorage, type SessionPlan } from '../engine';
import {
  click,
  fastChecks,
  mountApp,
  padButton,
  planOf,
  questionStep,
  rexOneCheckFromMastery,
  seeQuestion,
} from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

const savedCollection = (storage: ReturnType<typeof createMemoryStorage>) =>
  JSON.parse(storage.getItem('funtimemath:collection:rex') ?? 'null') as { mastery: { skill: string; shown: boolean }[]; hatchlings: unknown[] } | null;

/** Plans the six mastering checks first, then a one-question session. */
function planner() {
  let n = 0;
  return (): SessionPlan => (n++ === 0 ? planOf(...fastChecks()) : planOf(questionStep(seeQuestion({ count: 2, flashMs: 500 }))));
}

/** Answer every part right, in order, as the pad appears; stop after `taps` taps. */
async function answerRight(root: HTMLElement, values: number[]) {
  const queue = [...values];
  for (let i = 0; i < 2000 && queue.length > 0; i++) {
    await vi.advanceTimersByTimeAsync(50);
    const b = padButton(root, queue[0]!);
    if (b) {
      click(b);
      queue.shift();
    }
  }
  if (queue.length > 0) throw new Error('could not answer every part');
}

const CHECK_ANSWERS = [1, 2, 3, 4, 2, 3].flatMap((c) => [c, 5 - c]);

async function playUntilRest(root: HTMLElement) {
  for (let i = 0; i < 400 && !root.querySelector('.rest'); i++) {
    await vi.advanceTimersByTimeAsync(250);
    const pad = root.querySelector('.num-btn');
    if (pad) click(pad);
  }
  expect(root.querySelector('.rest')).not.toBeNull();
  await vi.advanceTimersByTimeAsync(20_000);
}

describe('a mastery creature is never lost', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  function setup() {
    const storage = createMemoryStorage();
    storage.setItem('funtimemath:profile:rex', rexOneCheckFromMastery(NOW));
    return storage;
  }

  it('is saved the moment it is earned, and shown on the next rest card after leaving mid-session', async () => {
    const storage = setup();
    const plan = planner();
    const first = mountApp({ storage, plan });
    click(first.root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(first.root.querySelector('.tile'));
    await answerRight(first.root, CHECK_ANSWERS);
    expect(deserialize(storage.getItem('funtimemath:profile:rex')!).skills['k-see-to-5']!.masteryAwarded).toBe(true);
    // Leave straight away, before any rest card.
    click(first.root.querySelector('.session .topbar .icon-btn'));
    expect(savedCollection(storage)?.mastery).toEqual([expect.objectContaining({ skill: 'k-see-to-5', shown: false })]);

    click(first.root.querySelector('.tile'));
    await playUntilRest(first.root);
    expect(first.root.querySelector('.friend .name')?.textContent).toBe('Thunderfoot the Great');
    expect(savedCollection(storage)?.mastery).toEqual([expect.objectContaining({ skill: 'k-see-to-5', shown: true })]);
  });

  it('survives a reload before the rest card', async () => {
    const storage = setup();
    const first = mountApp({ storage, plan: planner() });
    click(first.root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(first.root.querySelector('.tile'));
    await answerRight(first.root, CHECK_ANSWERS);
    expect(savedCollection(storage)?.mastery).toEqual([expect.objectContaining({ shown: false })]);

    // Reload: a fresh app on the same storage. The engine will never emit skillMastered again.
    const plan = planner();
    plan(); // the reloaded app's first session is the short one
    const second = mountApp({ storage, plan });
    click(second.root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(second.root.querySelector('.tile'));
    await playUntilRest(second.root);
    expect(second.root.querySelector('.friend .name')?.textContent).toBe('Thunderfoot the Great');
    expect(savedCollection(storage)?.mastery).toEqual([expect.objectContaining({ shown: true })]);
  });

  it('the rest card after the mastering session shows it too, once', async () => {
    const storage = setup();
    const { root } = mountApp({ storage, plan: planner() });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    await answerRight(root, CHECK_ANSWERS);
    await playUntilRest(root);
    expect(root.querySelectorAll('.friend')).toHaveLength(1);
    expect(savedCollection(storage)?.mastery).toEqual([expect.objectContaining({ shown: true })]);
    // The next rest card does not show it again.
    click(root.querySelector('.rest-actions .big-btn'));
    await playUntilRest(root);
    expect(root.querySelectorAll('.friend')).toHaveLength(0);
  });

  /** A storage whose writes to keys containing `failing` throw, as when storage is full. */
  function throwingOn(base: KeyValueStorage, failing: string): KeyValueStorage {
    return {
      getItem: (k) => base.getItem(k),
      removeItem: (k) => base.removeItem(k),
      setItem: (k, v) => {
        if (k.includes(failing)) throw new Error('QuotaExceededError');
        base.setItem(k, v);
      },
    };
  }

  it('a collection save that fails loses nothing: the creature is restored from the skill model on reload', async () => {
    const base = setup();
    const first = mountApp({ storage: throwingOn(base, ':collection:'), plan: planner() });
    click(first.root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(first.root.querySelector('.tile'));
    await answerRight(first.root, CHECK_ANSWERS);
    expect(deserialize(base.getItem('funtimemath:profile:rex')!).skills['k-see-to-5']!.masteryAwarded).toBe(true);
    expect(base.getItem('funtimemath:collection:rex')).toBeNull();

    // Reload with working storage. The engine will never emit skillMastered again.
    const plan = planner();
    plan();
    const second = mountApp({ storage: base, plan });
    click(second.root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(second.root.querySelector('.tile'));
    await playUntilRest(second.root);
    expect(second.root.querySelector('.friend .name')?.textContent).toBe('Thunderfoot the Great');
    expect(savedCollection(base)?.mastery).toEqual([expect.objectContaining({ skill: 'k-see-to-5', shown: true })]);
  });

  it('a skill-model save that fails keeps the creature, and earning it again does not add a second', async () => {
    const base = setup();
    const storage = throwingOn(base, ':profile:');
    for (let round = 0; round < 2; round++) {
      // Each round reloads: the skill model is still the saved one, one check from mastery.
      const { root } = mountApp({ storage, plan: planner() });
      click(root.querySelector('.card.rex'));
      await vi.advanceTimersByTimeAsync(2000);
      click(root.querySelector('.tile'));
      await answerRight(root, CHECK_ANSWERS);
      expect(savedCollection(base)?.mastery).toEqual([expect.objectContaining({ skill: 'k-see-to-5' })]);
    }
    expect(deserialize(base.getItem('funtimemath:profile:rex')!).skills['k-see-to-5']!.masteryAwarded).toBe(false);
  });
});
