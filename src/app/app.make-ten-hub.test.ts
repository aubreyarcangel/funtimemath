// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChildState, createMemoryStorage, dayNumber, deserialize, planSession, seededRng, serialize, suggestedGame } from '../engine';
import { click, mountApp, sparkleReadyForMakeTen, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 11, 10).getTime();
const GAME = 'make-ten-mover';
const MAKE_TEN_SKILLS = ['g1-add-across-10', 'g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-subtract-missing-part', 'g1-next-ten', 'g1-add-across-next-ten'];

function open(profile: 'rex' | 'sparkle', save: string | null) {
  const storage = createMemoryStorage();
  if (save !== null) storage.setItem(`funtimemath:profile:${profile}`, save);
  // The real hub: no `games` and no `plan`, so the app shows what is built and plans with the engine.
  const app = mountApp({ storage, lineMs: 50 });
  click(app.root.querySelector(`.card.${profile}`));
  return { ...app, storage };
}
const tile = (root: HTMLElement) => root.querySelector<HTMLElement>(`.tile[data-game="${GAME}"]`);
const tiles = (root: HTMLElement) => [...root.querySelectorAll('.tile')].map((t) => t.getAttribute('data-game'));

describe('Make-ten mover in the hub', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('a grade 1 profile with it unlocked sees its tile: its name, and its place in her world in the hub’s look', () => {
    const { root } = open('sparkle', sparkleWithMakeTen());
    expect(tiles(root)).toEqual(['flash-frame', 'bond-builder', GAME, 'match-maker', 'steady-scale', 'many-ways', 'story-boxes', 'equal-cuts', 'bridge-builder']);
    const t = tile(root)!;
    expect(t.getAttribute('aria-label')).toBe('Make-ten mover');
    expect(t.querySelectorAll('.tile-place > svg[data-place="balloon-ride"]')).toHaveLength(1);
    // Its name is written on it, as on the other two, and hidden from a screen reader, which hears the label.
    expect(t.textContent).toBe('Make-ten mover');
    expect(t.querySelector('.tile-name')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('a grade 1 profile before it is unlocked does not see it', () => {
    const { root } = open('sparkle', null);
    expect(tile(root)).toBeNull();
  });

  it('a kindergarten profile never sees it, even from a save that claims its skills are open', () => {
    const raw = JSON.parse(serialize(createChildState('rex')));
    const open1 = JSON.parse(sparkleWithMakeTen()).skills;
    for (const id of MAKE_TEN_SKILLS) raw.skills[id] = open1[id];
    for (const stage of Object.keys(raw.skills['k-see-to-5'].stages)) raw.skills['k-see-to-5'].stages[stage].status = 'mastered';
    const { root } = open('rex', JSON.stringify(raw));
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(tile(root)).toBeNull();
    expect(tiles(root)).not.toContain(GAME);
  });

  it('the planner suggests it when it has gone longest without a session, and the hub highlights it', () => {
    // Flash frame and Bond builder were played yesterday; Make-ten mover, just opened, never.
    const raw = JSON.parse(sparkleReadyForMakeTen(NOW));
    raw.lastPlayedDay = { 'flash-frame': dayNumber(NOW) - 1, 'bond-builder': dayNumber(NOW) - 1 };
    const save = JSON.stringify(raw);
    expect(suggestedGame(deserialize(save), NOW)).toBe(GAME);
    const { root } = open('sparkle', save);
    expect(tile(root)!.classList.contains('highlighted')).toBe(true);
  });

  it('the planner plans its sessions from its own skills', () => {
    const plan = planSession(deserialize(sparkleReadyForMakeTen(NOW)), GAME, NOW, seededRng(3));
    const skills = new Set(plan.steps.flatMap((s) => (s.type === 'question' ? [s.question.skill] : [])));
    expect(plan.steps.length).toBeGreaterThan(0);
    for (const s of skills) expect(MAKE_TEN_SKILLS).toContain(s);
  });

  it('a whole planned session from the hub reaches the rest card, and "Keep going" starts another of the same game', async () => {
    const { root, storage } = open('sparkle', sparkleReadyForMakeTen(NOW));
    click(tile(root));
    expect(root.querySelector('.session .make-ten-mover')).not.toBeNull();
    for (let i = 0; i < 600 && !root.querySelector('.rest'); i++) {
      await vi.advanceTimersByTimeAsync(400);
      const target = root.querySelector('[data-present]');
      if (target) click(target);
      const key = root.querySelector('.num-btn');
      if (key) click(key);
      const go = root.querySelector('.continue');
      if (go) click(go);
    }
    expect(root.querySelector('.rest')).not.toBeNull();
    expect(deserialize(storage.getItem('funtimemath:profile:sparkle')!).sessionsFinished).toBe(1);
    await vi.advanceTimersByTimeAsync(6000);
    expect(root.querySelector('.rest-actions.hidden')).toBeNull();
    click(root.querySelector('.rest-actions .big-btn'));
    expect(root.querySelector('.session .make-ten-mover')).not.toBeNull();
  });

  it('progress stored before this game existed loads cleanly: nothing quarantined, its skills filled in, locked', () => {
    const raw = JSON.parse(serialize(createChildState('sparkle')));
    for (const id of MAKE_TEN_SKILLS) delete raw.skills[id];
    const old = JSON.stringify(raw);
    const { root, storage } = open('sparkle', old);
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(root.querySelector('.grown-up')).toBeNull();
    expect(tiles(root)).toEqual(['flash-frame', 'bond-builder', 'match-maker', 'steady-scale', 'many-ways', 'story-boxes', 'equal-cuts', 'bridge-builder']);
    expect(storage.getItem('funtimemath:profile:sparkle.corrupt.1')).toBeNull();
    const loaded = deserialize(old);
    for (const id of MAKE_TEN_SKILLS) expect(loaded.skills[id as keyof typeof loaded.skills]?.stages.counters?.status, id).toBe('locked');
  });
});
