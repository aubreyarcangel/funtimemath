// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChildState, createMemoryStorage, deserialize, seededRng, serialize, type KeyValueStorage } from '../engine';
import { createSilentSpeaker } from '../voice';
import { createApp, offScreenArt } from './app';
import { ROSTER_KEY } from './roster';
import { KEEPS_BOTH } from './test-support';

function mount(storage: KeyValueStorage = createMemoryStorage()) {
  if (storage.getItem(ROSTER_KEY) === null) storage.setItem(ROSTER_KEY, KEEPS_BOTH);
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.querySelector<HTMLElement>('#app')!;
  createApp({ doc: document, root, storage: () => storage, speaker: createSilentSpeaker(), now: () => Date.now(), rng: seededRng(7) });
  return { root, storage };
}

const click = (el: Element | null) => {
  if (!el) throw new Error('nothing to click');
  (el as HTMLElement).click();
};

describe('the app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 10, 10));
  });
  afterEach(() => void vi.useRealTimers());

  it('picker shows the two profiles; the hub shows only Flash frame, highlighted', () => {
    const { root } = mount();
    expect([...root.querySelectorAll('.card')].map((c) => c.textContent)).toEqual(['Rex', 'Sparkle']);
    click(root.querySelector('.card.rex'));
    const tiles = root.querySelectorAll('.tile');
    expect(tiles).toHaveLength(1);
    expect(tiles[0]!.getAttribute('data-game')).toBe('flash-frame');
    expect(tiles[0]!.classList.contains('highlighted')).toBe(true);
    click(root.querySelector('.topbar .icon-btn'));
    expect(root.querySelector('.picker')).not.toBeNull();
  });

  it('plays a whole session to the rest card, saving the skill model and the collection', async () => {
    const { root, storage } = mount();
    click(root.querySelector('.card.rex'));
    click(root.querySelector('.tile'));
    for (let i = 0; i < 400 && !root.querySelector('.rest'); i++) {
      await vi.advanceTimersByTimeAsync(500);
      const pad = root.querySelector('.num-btn');
      if (pad) click(pad);
      const go = root.querySelector('.continue');
      if (go) click(go);
    }
    expect(root.querySelector('.rest')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(5000);
    expect(root.querySelector('.rest .name')!.textContent).toBe('Pip the Leafback');
    expect(deserialize(storage.getItem('funtimemath:profile:rex')!).sessionsFinished).toBe(1);
    expect(JSON.parse(storage.getItem('funtimemath:collection:rex')!).hatchlings).toHaveLength(1);
    // Keep going starts a new session.
    expect(root.querySelector('.rest-actions.hidden')).toBeNull();
    click(root.querySelector('.rest-actions .big-btn'));
    expect(root.querySelector('.session')).not.toBeNull();
  });

  it('a save from a newer app shows the ask-a-grown-up card and is left alone', () => {
    const storage = createMemoryStorage();
    const newer = JSON.stringify({ ...JSON.parse(serialize(createChildState('sparkle'))), version: 99 });
    storage.setItem('funtimemath:profile:sparkle', newer);
    const { root } = mount(storage);
    click(root.querySelector('.card.sparkle'));
    expect(root.querySelector('.grown-up')).not.toBeNull();
    expect(root.querySelector('.tile')).toBeNull();
    // Its big picture is a sticker drawing (a grown-up and a child, and a question), not an emoji.
    const art = root.querySelector('.grown-up .big-art')!;
    expect(art.textContent).toBe('');
    expect(art.querySelector('svg')!.outerHTML).toContain('stroke="#2b2340"');
    expect(storage.getItem('funtimemath:profile:sparkle')).toBe(newer);
  });
});

describe('the off-screen prompt\'s card', () => {
  it('shows the numbers of every kind of fact a prompt can name, the join included', () => {
    expect(offScreenArt('cubes', { kind: 'join', a: 2, b: 3 })).toBe('🧊 2 + 3 = ?');
    expect(offScreenArt('fingers', { kind: 'bond', total: 5, part: 2 })).toBe('🖐️ 5 = 2 + ?');
    expect(offScreenArt('grown-up', { kind: 'teen', ones: 4 })).toBe('🗣️ 10 + 4');
    expect(offScreenArt('cubes', { kind: 'quantity', n: 37 })).toBe('🧊 30 + 7');
    expect(offScreenArt('fingers', { kind: 'see', count: 7, target: 10 })).toBe('🖐️ 7 → 10');
  });
});
