// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SKILLS, deserialize, planSession, type ChildState, type GameId, type KeyValueStorage, type SkillId, type Stage } from '../engine';
import { BUILT_GAMES } from '../games/registry';
import { click, mountApp, sparkleReadyForMakeTen, sparkleWithMakeTen } from './test-support';
import { GROWN_UP_HOLD_MS } from './tryout';

const NOW = new Date(2026, 10, 11, 10).getTime();
const PROFILE_KEY = 'funtimemath:profile:sparkle';
const COLLECTION_KEY = 'funtimemath:collection:sparkle';

/** A storage that records every write, and whose whole contents can be compared byte for byte. */
function recordingStorage() {
  const data = new Map<string, string>();
  const writes: string[] = [];
  const storage: KeyValueStorage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      writes.push(`set ${k}`);
      data.set(k, v);
    },
    removeItem: (k) => {
      writes.push(`remove ${k}`);
      data.delete(k);
    },
  };
  const snapshot = () => JSON.stringify([...data.entries()].sort(([a], [b]) => a.localeCompare(b)));
  return { storage, data, writes, snapshot };
}

/** Every plan the app asks for goes through the real planner; the test sees what it was asked. */
function spyPlanner() {
  const asked: { child: ChildState; game: GameId; skills: SkillId[]; stages: Stage[] }[] = [];
  const planner = (child: ChildState, game: GameId, now: number, rng: () => number) => {
    const plan = planSession(child, game, now, rng);
    const qs = plan.steps.flatMap((s) => (s.type === 'question' ? [s.question] : []));
    asked.push({ child, game, skills: qs.map((q) => q.skill), stages: qs.map((q) => q.stage) });
    return plan;
  };
  return { asked, planner };
}

function open(save: string | null, collection: string | null = null) {
  const rec = recordingStorage();
  if (save !== null) rec.data.set(PROFILE_KEY, save);
  if (collection !== null) rec.data.set(COLLECTION_KEY, collection);
  const spy = spyPlanner();
  const app = mountApp({ storage: rec.storage, lineMs: 50, planner: spy.planner });
  click(app.root.querySelector('.card.sparkle'));
  return { ...app, ...rec, spy };
}

const tag = (root: HTMLElement) => root.querySelector<HTMLElement>('.hub .topbar .who')!;
const pointer = (el: Element, type: string, id = 1) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, bubbles: true, cancelable: true }));
/** The way in: hold the name tag for the hold time (the grown-up menu), then "Try a game". */
async function hold(root: HTMLElement, ms = GROWN_UP_HOLD_MS) {
  pointer(tag(root), 'pointerdown');
  await vi.advanceTimersByTimeAsync(ms);
  click(root.querySelector('.gu-menu [data-go="tryout"]'));
}
/** From the try-out list: back to the grown-up menu, then back to the hub. */
function listToHub(root: HTMLElement) {
  click(root.querySelector('.tryouts .topbar .icon-btn'));
  expect(root.querySelector('.gu-menu')).not.toBeNull();
  click(root.querySelector('.gu-menu .topbar .icon-btn'));
}
const tiles = (root: HTMLElement) => [...root.querySelectorAll('.tile')].map((t) => t.getAttribute('data-game'));
const stageButton = (root: HTMLElement, skill: SkillId, stage: Stage) => root.querySelector<HTMLElement>(`.tryouts button[data-skill="${skill}"][data-stage="${stage}"]`);

/** Play on: tap the first key, any tap target and the play break's button, until the rest card or `steps` run out. */
async function playOn(root: HTMLElement, steps: number) {
  for (let i = 0; i < steps && !root.querySelector('.rest'); i++) {
    await vi.advanceTimersByTimeAsync(400);
    const target = root.querySelector('[data-present]');
    if (target) click(target);
    const keys = [...root.querySelectorAll<HTMLElement>('.num-btn')];
    // Some right, some wrong: the last key now and then.
    const key = i % 3 === 2 ? keys[keys.length - 1] : keys[0];
    if (key) click(key);
    const go = root.querySelector('.continue');
    if (go) click(go);
  }
}

describe('the grown-up’s way in: hold the name tag on the hub', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('is held for the whole hold time, then opens the grown-up menu, whose fourth button is the try-out list', async () => {
    const { root } = open(null);
    pointer(tag(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS - 1);
    expect(root.querySelector('.hub')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    expect(root.querySelector('.hub')).toBeNull();
    expect(root.querySelector('.gu-menu')).not.toBeNull();
    expect([...root.querySelectorAll('.gu-menu [data-go]')].map((b) => b.getAttribute('data-go'))).toEqual(['progress', 'grade', 'pace', 'tryout', 'profile']);
    click(root.querySelector('.gu-menu [data-go="tryout"]'));
    expect(root.querySelector('.tryouts')).not.toBeNull();
    expect(GROWN_UP_HOLD_MS).toBe(3000);
  });

  it.each(['pointerup', 'pointercancel', 'pointerleave'])('a short tap, or a hold ended early by %s, does nothing', async (end) => {
    const { root } = open(null);
    pointer(tag(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(200);
    pointer(tag(root), end);
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS * 2);
    expect(root.querySelector('.hub')).not.toBeNull();
    pointer(tag(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS - 100);
    pointer(tag(root), end);
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS * 2);
    expect(root.querySelector('.hub')).not.toBeNull();
    // A plain click (a tap) does nothing either.
    click(tag(root));
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS * 2);
    expect(root.querySelector('.hub')).not.toBeNull();
  });

  it('leaving the hub during a hold does nothing later', async () => {
    const { root } = open(null);
    pointer(tag(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(1000);
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS);
    expect(root.querySelector('.gu-menu')).toBeNull();
    expect(root.querySelector('.tryouts')).toBeNull();
    expect(root.querySelector('.session')).not.toBeNull();
  });

  it('the hub shows no hint: the name tag is only the nickname, and a long press opens no callout', async () => {
    const { root } = open(null);
    expect(tag(root).textContent).toBe('Sparkle');
    expect(tag(root).children).toHaveLength(0);
    expect(root.querySelector('.hub')!.textContent).not.toMatch(/try|grown/i);
    const menu = new Event('contextmenu', { bubbles: true, cancelable: true });
    tag(root).dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
  });
});

describe('the try-out list', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('lists every built game, every skill of it and a button per stage, whatever the child’s grade or progress', async () => {
    const { root } = open(null);
    await hold(root);
    const list = root.querySelector('.tryouts')!;
    expect(list.querySelector('h1')!.textContent).toBe('Grown-up: try a game');
    expect(list.textContent).toContain('Progress is not saved in a try-out.');
    const games = [...list.querySelectorAll('[data-game]')].map((g) => g.getAttribute('data-game'));
    expect(games).toEqual([...BUILT_GAMES]);
    for (const def of SKILLS.filter((d) => BUILT_GAMES.includes(d.game))) {
      for (const stage of def.stages) expect(stageButton(root, def.id, stage), `${def.id} ${stage}`).not.toBeNull();
    }
    const all = SKILLS.filter((d) => BUILT_GAMES.includes(d.game)).reduce((n, d) => n + d.stages.length, 0);
    expect(list.querySelectorAll('button[data-stage]')).toHaveLength(all);
    // Back goes to the grown-up menu, and from there to the hub.
    listToHub(root);
    expect(root.querySelector('.hub')).not.toBeNull();
  });
});

describe('a try-out never changes the child’s saved progress or collection', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('a whole Make-ten mover session to the rest card, with answers and an egg, then “Keep going”, then home: storage is byte for byte the same', async () => {
    const { root, snapshot, writes, spy } = open(null);
    expect(tiles(root)).not.toContain('make-ten-mover');
    const before = snapshot();
    const writesBefore = writes.length;
    await hold(root);
    click(stageButton(root, 'g1-add-across-10', 'counters'));
    expect(root.querySelector('.session .make-ten-mover')).not.toBeNull();
    expect(root.querySelector('.session .topbar .tryout-mark')!.textContent).toBe('Try-out');
    // The real planner, on a throwaway state focused on the chosen skill stage.
    const first = spy.asked.at(-1)!;
    expect(first.game).toBe('make-ten-mover');
    expect(first.skills[0]).toBe('g1-add-across-10');
    expect(first.stages[0]).toBe('counters');
    await playOn(root, 600);
    expect(root.querySelector('.rest')).not.toBeNull();
    expect(root.querySelector('.rest .topbar .tryout-mark, .rest .tryout-mark')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(8000);
    // The egg hatched, in the throwaway collection.
    expect(root.querySelector('.rest .art.hatched')).not.toBeNull();
    expect(writes.length).toBe(writesBefore);
    expect(snapshot()).toBe(before);
    // Keep going: still a try-out, the same skill and stage, still unsaved.
    click(root.querySelector('.rest-actions .big-btn'));
    expect(root.querySelector('.session .make-ten-mover')).not.toBeNull();
    expect(root.querySelector('.session .tryout-mark')).not.toBeNull();
    const again = spy.asked.at(-1)!;
    expect(again.skills[0]).toBe('g1-add-across-10');
    expect(again.stages[0]).toBe('counters');
    expect(again.child.skills['g1-add-across-10']!.stages.counters!.window).toEqual([]);
    await playOn(root, 20);
    expect(writes.length).toBe(writesBefore);
    // Home, then back to the hub: the child's real state, from storage.
    click(root.querySelector('.session .topbar .icon-btn'));
    expect(root.querySelector('.tryouts')).not.toBeNull();
    listToHub(root);
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(tiles(root)).not.toContain('make-ten-mover');
    expect(writes.length).toBe(writesBefore);
    expect(snapshot()).toBe(before);
  });

  it('the rest card’s home button returns to the list, unsaved', async () => {
    const { root, snapshot, writes } = open(sparkleWithMakeTen());
    const before = snapshot();
    const n = writes.length;
    await hold(root);
    click(stageButton(root, 'g1-next-ten', 'numerals'));
    await playOn(root, 600);
    await vi.advanceTimersByTimeAsync(8000);
    click(root.querySelector('.rest-actions .icon-btn'));
    expect(root.querySelector('.tryouts')).not.toBeNull();
    expect(writes.length).toBe(n);
    expect(snapshot()).toBe(before);
  });

  it('leaving midway, after answers, changes nothing; a later skill stage is planned as chosen', async () => {
    const save = sparkleReadyForMakeTen(NOW);
    const { root, snapshot, writes, spy } = open(save, '{"version":1,"profileId":"sparkle","hatchlings":[],"mastery":[]}');
    const before = snapshot();
    const n = writes.length;
    await hold(root);
    click(stageButton(root, 'g1-subtract-missing-part', 'missing'));
    const asked = spy.asked.at(-1)!;
    expect(asked.skills[0]).toBe('g1-subtract-missing-part');
    expect(asked.stages[0]).toBe('missing');
    expect(asked.child.grade).toBe('1');
    await playOn(root, 6);
    expect(root.querySelector('.session')).not.toBeNull();
    click(root.querySelector('.session .topbar .icon-btn'));
    expect(root.querySelector('.tryouts')).not.toBeNull();
    expect(writes.length).toBe(n);
    expect(snapshot()).toBe(before);
    expect(root.querySelector('.tryouts .tryout-mark')).not.toBeNull();
  });

  it('on leaving, the profile is opened again from storage, and real play saves as before', async () => {
    const { root, data, writes, spy } = open(null);
    await hold(root);
    click(stageButton(root, 'g1-add-across-10', 'blank'));
    await playOn(root, 4);
    // Something else changed the stored progress meanwhile: the app must read it, not an in-memory copy.
    data.set(PROFILE_KEY, sparkleWithMakeTen());
    click(root.querySelector('.session .topbar .icon-btn'));
    listToHub(root);
    expect(tiles(root)).toContain('make-ten-mover');
    // Real play is saved as usual, from the stored state.
    const n = writes.length;
    click(root.querySelector('.tile[data-game="flash-frame"]'));
    expect(root.querySelector('.session .tryout-mark')).toBeNull();
    expect(spy.asked.at(-1)!.child.skills['g1-add-across-10']!.stages.counters!.status).toBe('practice');
    await playOn(root, 30);
    expect(writes.length).toBeGreaterThan(n);
    expect(deserialize(data.get(PROFILE_KEY)!).skills['g1-add-across-10']!.stages.counters!.status).toBe('practice');
  });
});
