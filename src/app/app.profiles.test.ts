// @vitest-environment happy-dom
/** Making, renaming and deleting a profile in the app (Interpretation 77), and Rex's and Sparkle's saves through all of it. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createKeyValueAdapter, createMemoryStorage, serialize, type KeyValueStorage } from '../engine';
import { createCollectionStore } from '../rewards';
import SAVES from './fixtures/saves-before-made-profiles.json';
import { GRADE_CONFIRM_HOLD_MS } from './grown-up';
import { click, mountApp, planOf, questionStep, seeQuestion } from './test-support';
import { GROWN_UP_HOLD_MS } from './tryout';

const NOW = new Date(2026, 11, 28, 10).getTime();
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const press = (el: Element, type: string) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1 }));
const nicks = (root: HTMLElement) => [...root.querySelectorAll('.picker .card .nick')].map(text);
const back = (root: HTMLElement) => click(root.querySelector('.screen > .topbar .icon-btn'));

function submit(root: HTMLElement, nickname: string, picks: readonly string[] = []) {
  root.querySelector<HTMLInputElement>('.gu-input')!.value = nickname;
  for (const p of picks) click(root.querySelector(`.gu-pick[data-value="${p}"]`));
  root.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}
async function settings(root: HTMLElement, id: string) {
  click(root.querySelector(`.card.${id}`));
  await vi.advanceTimersByTimeAsync(1000);
  press(root.querySelector('.hub .topbar .who')!, 'pointerdown');
  await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS);
  click(root.querySelector('.gu-menu [data-go="profile"]'));
}
/** A device used before profiles could be made: both children's two saves, as the app before this wrote them. */
function oldDevice() {
  const storage = createMemoryStorage();
  for (const id of ['rex', 'sparkle'] as const) {
    storage.setItem(`funtimemath:profile:${id}`, SAVES[id].profile);
    storage.setItem(`funtimemath:collection:${id}`, SAVES[id].collection);
  }
  return storage;
}
const unchanged = (s: KeyValueStorage, id: 'rex' | 'sparkle') => {
  expect(s.getItem(`funtimemath:profile:${id}`), id).toBe(SAVES[id].profile);
  expect(s.getItem(`funtimemath:collection:${id}`), id).toBe(SAVES[id].collection);
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => void vi.useRealTimers());

describe('a new device', () => {
  it('opens on making the first profile, with no Rex or Sparkle and no way back', () => {
    const { root } = mountApp({ newDevice: true });
    expect(text(root.querySelector('h1'))).toBe('Who is going to play?');
    expect(root.querySelector('.topbar .icon-btn')).toBeNull();
    expect(root.textContent).not.toMatch(/Rex|Sparkle/);
    expect(text(root.querySelector('.gu-form'))).toContain('Please don’t use a real name.');
  });

  it('asks for what is missing, then makes the profile and opens it at its grade, in its world, greeted without its name', async () => {
    const { root, storage, speech } = mountApp({ newDevice: true });
    const problem = () => text(root.querySelector('.gu-problem'));
    submit(root, '  ');
    expect(problem()).toBe('Type a nickname first.');
    submit(root, 'Blue');
    expect(problem()).toBe('Pick a starting grade.');
    submit(root, 'Blue', ['1']);
    expect(problem()).toBe('Pick a world.');
    submit(root, 'Blue', ['1', 'unicorns']);
    expect(nicks(root)).toEqual(['Blue']);
    click(root.querySelector('.card.p1'));
    await vi.advanceTimersByTimeAsync(3000);
    expect(root.querySelector('.hub')!.getAttribute('data-theme')).toBe('unicorns');
    const said = speech.texts().join(' | ');
    expect(said).toMatch(/Hi!/);
    expect(said).not.toContain('Blue');
    expect([...root.querySelectorAll('.tile')].map((t) => t.getAttribute('data-game'))).toEqual(['flash-frame', 'bond-builder', 'equal-cuts']);
    press(root.querySelector('.hub .topbar .who')!, 'pointerdown');
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS);
    expect(text(root.querySelector('.gu-sub'))).toBe('Blue · Grade 1');
    expect(storage.getItem('funtimemath:profile:rex')).toBeNull();
  });

  it('two made profiles in one world keep their own progress and creatures', async () => {
    const plan = () => planOf(questionStep(seeQuestion({ count: 2, flashMs: 500 })));
    const { root, storage } = mountApp({ newDevice: true, plan });
    submit(root, 'Blue', ['K', 'dinosaurs']);
    click(root.querySelector('.add-profile'));
    submit(root, 'blue', ['K', 'dinosaurs']);
    expect(text(root.querySelector('.gu-problem'))).toMatch(/already a profile called Blue/);
    submit(root, 'Green', ['1', 'dinosaurs']);
    expect(nicks(root)).toEqual(['Blue', 'Green']);
    click(root.querySelector('.card.p2'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    for (let i = 0; i < 400 && !root.querySelector('.rest'); i++) {
      await vi.advanceTimersByTimeAsync(250);
      const key = root.querySelector('.num-btn');
      if (key) click(key);
    }
    const p2 = createKeyValueAdapter(() => storage).load('p2')!;
    expect([p2.profileId, p2.grade, p2.sessionsFinished]).toEqual(['p2', '1', 1]);
    expect(createCollectionStore(() => storage).load('p2')!.hatchlings).toHaveLength(1);
    expect(storage.getItem('funtimemath:profile:p1')).toBeNull();
    expect(storage.getItem('funtimemath:collection:p1')).toBeNull();
  });
});

describe('Rex’s and Sparkle’s saved data (ADR 0013)', () => {
  it('both profiles’ saves from before load with every record and reward as it was', () => {
    const storage = oldDevice();
    for (const id of ['rex', 'sparkle'] as const) {
      const state = createKeyValueAdapter(() => storage).load(id)!;
      // The skills listed since those saves were written come with nothing done; everything else is as it was.
      const loaded = JSON.parse(serialize(state));
      const added = Object.keys(loaded.skills).filter((s) => !(s in JSON.parse(SAVES[id].profile).skills));
      expect(added).toEqual(id === 'rex' ? ['k-bridge-to-10'] : ['k-bridge-to-10', 'g1-bridge-to-20']);
      for (const s of added) {
        expect(loaded.skills[s].masteryAwarded).toBe(false);
        for (const stage of Object.values<{ scoredAnswers: number; gatePassedEver: boolean }>(loaded.skills[s].stages)) expect([stage.scoredAnswers, stage.gatePassedEver]).toEqual([0, false]);
        delete loaded.skills[s];
      }
      expect(JSON.stringify(loaded)).toBe(SAVES[id].profile);
      expect(createCollectionStore(() => storage).load(id)).toEqual(JSON.parse(SAVES[id].collection));
      expect(JSON.parse(SAVES[id].collection).hatchlings.length).toBeGreaterThan(5);
    }
  });

  it('opening the app, looking at every progress screen, and making, renaming and deleting others writes none of their four saves', async () => {
    const storage = oldDevice();
    const { root } = mountApp({ storage, newDevice: true }); // no record of profiles yet, as on a real device
    expect(nicks(root)).toEqual(['Rex', 'Sparkle']);
    for (const id of ['rex', 'sparkle']) {
      await settings(root, id);
      back(root);
      click(root.querySelector('[data-go="progress"]'));
      click(root.querySelector('.gu-all'));
      for (let i = 0; i < 4; i++) back(root);
      expect(root.querySelector('.picker')).not.toBeNull();
    }
    click(root.querySelector('.add-profile'));
    submit(root, 'Blue', ['K', 'unicorns']);
    expect(nicks(root)).toEqual(['Rex', 'Sparkle', 'Blue']);
    await settings(root, 'rex');
    submit(root, 'Rexy');
    expect(text(root.querySelector('.gu-sub'))).toBe('Rexy · Kindergarten');
    back(root);
    back(root);
    expect(nicks(root)).toEqual(['Rexy', 'Sparkle', 'Blue']);
    await settings(root, 'p1');
    click(root.querySelector('.gu-delete'));
    press(root.querySelector('.gu-hold')!, 'pointerdown');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS);
    expect(nicks(root)).toEqual(['Rexy', 'Sparkle']);
    unchanged(storage, 'rex');
    unchanged(storage, 'sparkle');
  });

  it('a delete the device refuses changes nothing and says so', async () => {
    const storage = oldDevice();
    const refusing: KeyValueStorage = { getItem: (k) => storage.getItem(k), removeItem: (k) => storage.removeItem(k), setItem: () => { throw new Error('QuotaExceededError'); } };
    const { root } = mountApp({ storage: refusing, newDevice: true });
    await settings(root, 'rex');
    click(root.querySelector('.gu-delete'));
    press(root.querySelector('.gu-hold')!, 'pointerdown');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS);
    expect(text(root.querySelector('.gu-problem'))).toMatch(/^This device did not let the app save that/);
    unchanged(storage, 'rex');
  });

  it('Rex is greeted by name until he is renamed', async () => {
    const { root, speech } = mountApp({ storage: oldDevice(), newDevice: true });
    const heard = () => speech.texts().join(' | ');
    await settings(root, 'rex');
    expect(heard()).toContain('Rex');
    submit(root, 'Rusty');
    back(root);
    back(root);
    const before = speech.texts().length;
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(3000);
    const after = speech.texts().slice(before).join(' | ');
    expect(after).toMatch(/Hi!/);
    expect(after).not.toMatch(/Rex|Rusty/);
  });

  it('deleting takes a completed hold: a tap, letting go early or Cancel changes nothing; then only that profile goes, for good', async () => {
    const storage = oldDevice();
    const { root } = mountApp({ storage, newDevice: true });
    await settings(root, 'rex');
    const before = storage.getItem('funtimemath:profiles');
    click(root.querySelector('.gu-delete'));
    expect(text(root.querySelector('.gu-panel'))).toContain('This cannot be undone.');
    const hold = root.querySelector('.gu-hold')!;
    click(hold);
    press(hold, 'pointerdown');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS - 100);
    press(hold, 'pointerup');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS);
    click(root.querySelector('.gu-cancel'));
    expect(root.querySelector('.gu-veil')).toBeNull();
    expect(storage.getItem('funtimemath:profiles')).toBe(before);
    unchanged(storage, 'rex');
    click(root.querySelector('.gu-delete'));
    press(root.querySelector('.gu-hold')!, 'pointerdown');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS);
    expect(nicks(root)).toEqual(['Sparkle']);
    unchanged(storage, 'sparkle');
    expect(storage.getItem('funtimemath:profile:rex')).toBeNull();
    // The app opened again: still gone, and Sparkle still there.
    expect(nicks(mountApp({ storage, newDevice: true }).root)).toEqual(['Sparkle']);
  });
});
