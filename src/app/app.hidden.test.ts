// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorage, type KeyValueStorage } from '../engine';
import { applyEvents, emptyCollection, serializeCollection } from '../rewards';
import { dinosaurs } from '../theme/themes';
import { rosterFor } from './profiles';
import { HATCH_MS } from './rest';
import type { Speaker } from '../voice';
import { click, hidingSpeaker, mountApp, planOf, questionStep, rexOneCheckFromMastery, seeQuestion, setHidden } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();
const LINE_MS = 300;

/** Open Rex's hub, then start a session that finishes at once, so the rest card begins now. */
async function openRestCard(storage: KeyValueStorage = createMemoryStorage(), speaker?: Speaker) {
  const app = mountApp({ storage, lineMs: LINE_MS, plan: () => planOf(), ...(speaker ? { speaker } : {}) });
  click(app.root.querySelector('.card.rex'));
  await vi.advanceTimersByTimeAsync(2000);
  const before = app.speech.log.length;
  click(app.root.querySelector('.tile'));
  const lines = () => app.speech.log.slice(before).map((l) => `${l.text.split('!')[0]}:${l.outcome}`);
  return { ...app, lines };
}

const egg = (root: HTMLElement) => root.querySelector('.art.egg') !== null;
const buttonsShown = (root: HTMLElement) => root.querySelector('.rest-actions.hidden') === null;

describe('nothing on a speaking screen moves on while the page is hidden', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  it('hidden between rest-card lines, with the hatch timer pending: the card waits, then resumes where it stopped', async () => {
    const { root, lines } = await openRestCard();
    await vi.advanceTimersByTimeAsync(500); // the first line has ended; the egg is still wobbling
    expect(lines()).toEqual(['You finished:ended']);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(egg(root)).toBe(true);
    expect(buttonsShown(root)).toBe(false);
    expect(lines()).toEqual(['You finished:ended']);
    setHidden(false);
    // The hatch timer resumes with what was left of it.
    await vi.advanceTimersByTimeAsync(HATCH_MS - 500 - 20);
    expect(egg(root)).toBe(true);
    await vi.advanceTimersByTimeAsync(40);
    expect(egg(root)).toBe(false);
    await vi.advanceTimersByTimeAsync(5000);
    // The first line, which was heard, is not said again. Hatch and off-screen prompt happen once each.
    expect(lines()).toEqual(['You finished:ended', expect.stringMatching(/:ended$/), expect.stringMatching(/^Show|^Build|^Tell/)]);
    expect(lines()[2]).toMatch(/:ended$/);
    expect(buttonsShown(root)).toBe(true);
  });

  it('hidden during a rest-card line: it is said again on return, and the card carries on once', async () => {
    const { root, lines } = await openRestCard();
    await vi.advanceTimersByTimeAsync(HATCH_MS + 100); // the meet line is speaking
    setHidden(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(buttonsShown(root)).toBe(false);
    const whileHidden = lines();
    expect(whileHidden.at(-1)).toMatch(/:cancelled$/);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(5000);
    const after = lines().slice(whileHidden.length);
    expect(after).toHaveLength(2);
    expect(after[0]).toBe(whileHidden.at(-1)!.replace(':cancelled', ':ended'));
    expect(after[1]).toMatch(/:ended$/);
    expect(buttonsShown(root)).toBe(true);
  });

  it('hidden before the mastery reveal: the creature is not shown or marked shown until the page is back', async () => {
    const storage = createMemoryStorage();
    const raw = JSON.parse(rexOneCheckFromMastery(NOW));
    raw.skills['k-see-to-5'].stages.fast.status = 'mastered';
    raw.skills['k-see-to-5'].masteryAwarded = true;
    storage.setItem('funtimemath:profile:rex', JSON.stringify(raw));
    const earned = applyEvents(emptyCollection('rex'), [{ type: 'skillMastered', skill: 'k-see-to-5', day: 1 }], rosterFor(dinosaurs));
    storage.setItem('funtimemath:collection:rex', serializeCollection(earned.collection));
    const shown = () => JSON.parse(storage.getItem('funtimemath:collection:rex')!).mastery[0].shown;

    const { root, lines } = await openRestCard(storage);
    await vi.advanceTimersByTimeAsync(HATCH_MS + 100); // the meet line is speaking
    setHidden(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(root.querySelector('.friend')).toBeNull();
    expect(shown()).toBe(false);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(5000);
    expect(root.querySelectorAll('.friend')).toHaveLength(1);
    expect(shown()).toBe(true);
    expect(lines().filter((l) => l.startsWith('A special friend'))).toEqual(['A special friend has come to stay Thunderfoot the Great:ended']);
  });

  it('a line that ends "unheard" because the page was hidden is said again on return', async () => {
    const fake = hidingSpeaker(LINE_MS, 'unheard-at-hide');
    const { root } = await openRestCard(createMemoryStorage(), fake.speaker);
    const restLines = () => fake.said.filter((l) => !l.text.startsWith('Hi Rex'));
    await vi.advanceTimersByTimeAsync(100);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(restLines().map((l) => l.outcome)).toEqual(['unheard']);
    expect(egg(root)).toBe(true);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(5000);
    const rest = restLines();
    expect(rest.map((l) => l.outcome)).toEqual(['unheard', 'heard', 'heard', 'heard']);
    expect(rest[1]!.text).toBe(rest[0]!.text);
    expect(buttonsShown(root)).toBe(true);
  });

  it('a line whose "unheard" result arrives after the page is back is still said again', async () => {
    // The page is hidden and shown again while the line is in flight; its result comes later.
    const fake = hidingSpeaker(LINE_MS, 'unheard-at-end');
    const { root } = await openRestCard(createMemoryStorage(), fake.speaker);
    const restLines = () => fake.said.filter((l) => !l.text.startsWith('Hi Rex'));
    await vi.advanceTimersByTimeAsync(100);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(50);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(5000);
    const rest = restLines();
    expect(rest.map((l) => l.outcome)).toEqual(['unheard', 'heard', 'heard', 'heard']);
    expect(rest[1]!.text).toBe(rest[0]!.text);
    expect(buttonsShown(root)).toBe(true);
  });

  it('the buttons wait for the page even when the last line was heard while it was hidden', async () => {
    const fake = hidingSpeaker(LINE_MS, 'heard-anyway');
    const { root } = await openRestCard(createMemoryStorage(), fake.speaker);
    const restLines = () => fake.said.filter((l) => !l.text.startsWith('Hi Rex'));
    await vi.advanceTimersByTimeAsync(HATCH_MS + 100); // the meet line is speaking, and will end heard
    setHidden(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(restLines().map((l) => l.outcome)).toEqual(['heard', 'heard']);
    expect(buttonsShown(root)).toBe(false);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(2000);
    expect(buttonsShown(root)).toBe(true);
    expect(restLines()).toHaveLength(3);
  });
});

describe('what is said again on return', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  it('a hub line that was fully heard is not said again (the repeat button is there)', async () => {
    const { root, speech } = mountApp({ lineMs: LINE_MS });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(1000);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(1000);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(2000);
    expect(speech.texts()).toEqual(['Hi Rex! Pick a game!']);
  });

  it('a second visibilitychange does not restart a prompt already being said again', async () => {
    const numerals = seeQuestion({ count: 2, stage: 'numerals', frame: null, showCounters: false, flashMs: null, equation: 'numerals', expected: [3] });
    const { root, speech } = mountApp({ lineMs: 1000, plan: () => planOf(questionStep(numerals)) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(3000);
    const before = speech.log.length;
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(300);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(1000);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(300);
    setHidden(false); // another visible event, as some browsers send: it must not run the effects again
    await vi.advanceTimersByTimeAsync(3000);
    const prompts = speech.log.slice(before).filter((l) => l.text.startsWith('You have 2'));
    expect(prompts.map((l) => l.outcome)).toEqual(['cancelled', 'ended']);
  });
});

describe('an app opened while the page is hidden', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  it('waits, then speaks when the page first becomes visible', async () => {
    setHidden(true); // before the app exists: it must start out knowing the page is hidden
    const { root, speech } = mountApp({ lineMs: LINE_MS });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    expect(speech.texts()).toEqual([]);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(2000);
    expect(speech.texts()).toEqual(['Hi Rex! Pick a game!']);
  });
});

describe('a collection from a newer app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('gets nothing restored into it and shows nothing from it, and is left alone', async () => {
    const storage = createMemoryStorage();
    const raw = JSON.parse(rexOneCheckFromMastery(NOW));
    raw.skills['k-see-to-5'].stages.fast.status = 'mastered';
    raw.skills['k-see-to-5'].masteryAwarded = true;
    storage.setItem('funtimemath:profile:rex', JSON.stringify(raw));
    const newer = JSON.stringify({ version: 99, profileId: 'rex' });
    storage.setItem('funtimemath:collection:rex', newer);
    const { root } = await openRestCard(storage);
    for (let round = 0; round < 2; round++) {
      await vi.advanceTimersByTimeAsync(10_000);
      expect(root.querySelector('.rest')).not.toBeNull();
      expect(root.querySelector('.friend')).toBeNull();
      click(root.querySelector('.rest-actions .big-btn'));
    }
    expect(storage.getItem('funtimemath:collection:rex')).toBe(newer);
  });
});

describe('a collection whose storage cannot be reached', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('gets no mastery creatures restored from the skill model, so none is shown again on every rest card', async () => {
    const inner = createMemoryStorage();
    const raw = JSON.parse(rexOneCheckFromMastery(NOW));
    raw.skills['k-see-to-5'].stages.fast.status = 'mastered';
    raw.skills['k-see-to-5'].masteryAwarded = true;
    inner.setItem('funtimemath:profile:rex', JSON.stringify(raw));
    const blocked = (key: string) => key.startsWith('funtimemath:collection:');
    const touched: string[] = [];
    const storage: KeyValueStorage = {
      getItem: (key) => {
        if (blocked(key)) throw new Error('SecurityError');
        return inner.getItem(key);
      },
      setItem: (key, value) => {
        if (blocked(key)) {
          touched.push(key);
          throw new Error('SecurityError');
        }
        inner.setItem(key, value);
      },
      removeItem: (key) => {
        if (blocked(key)) throw new Error('SecurityError');
        inner.removeItem(key);
      },
    };
    const { root } = await openRestCard(storage);
    for (let round = 0; round < 2; round++) {
      await vi.advanceTimersByTimeAsync(10_000);
      expect(root.querySelector('.rest')).not.toBeNull();
      expect(root.querySelector('.friend')).toBeNull();
      click(root.querySelector('.rest-actions .big-btn'));
    }
    expect(touched).toEqual([]);
  });
});
