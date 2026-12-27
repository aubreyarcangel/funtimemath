// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adultSummary, createChildState, dayNumber, deserialize, serialize, skillsForGrade, type ChildState, type KeyValueStorage, type ProfileId } from '../engine';
import { BUILT_GAMES, gameModule } from '../games/registry';
import { GRADE_CONFIRM_HOLD_MS, gradeChange } from './grown-up';
import { PROGRESS_GUIDE, STANDING_WORDS, progressView } from './progress';
import { hubGames } from './hub';
import { click, mountApp, passCounters, rexMidway, setHidden, sparkleReadyForMakeTen } from './test-support';
import { stagesAt } from '../test-support';
import { GROWN_UP_HOLD_MS } from './tryout';

const NOW = new Date(2026, 10, 11, 10).getTime();
const key = (id: ProfileId) => `funtimemath:profile:${id}`;
const colKey = (id: ProfileId) => `funtimemath:collection:${id}`;
const gameName = (g: Parameters<typeof gameModule>[0]) => gameModule(g)!.name.map((l) => l.pieces.map((p) => p.text).join(' ')).join(' ');
/** A collection with an egg hatched and a mastery creature, saved as the rewards module saves it. */
const COLLECTION = (id: ProfileId) =>
  JSON.stringify({ version: 1, profileId: id, hatchlings: [{ creatureId: 'x-1', day: dayNumber(NOW) - 3, game: 'flash-frame' }], mastery: [{ skill: 'k-see-to-5', creatureId: 'm-1', day: dayNumber(NOW) - 2, shown: true }] });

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

function open(id: ProfileId, save: string | null, collection: string | null = null) {
  const rec = recordingStorage();
  if (save !== null) rec.data.set(key(id), save);
  if (collection !== null) rec.data.set(colKey(id), collection);
  const app = mountApp({ storage: rec.storage, lineMs: 50 });
  click(app.root.querySelector(`.card.${id}`));
  const saved = () => deserialize(rec.data.get(key(id))!);
  return { ...app, ...rec, saved };
}

const pointer = (el: Element, type: string, id = 1) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, bubbles: true, cancelable: true }));
async function openMenu(root: HTMLElement) {
  pointer(root.querySelector('.hub .topbar .who')!, 'pointerdown');
  await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS);
  expect(root.querySelector('.grown-ups.gu-menu')).not.toBeNull();
}
const go = (root: HTMLElement, which: 'progress' | 'grade' | 'tryout') => click(root.querySelector(`.gu-menu [data-go="${which}"]`));
/** To the other of kindergarten and grade 1: Grade, then the grade, which opens the panel. */
const chooseGrade = (root: HTMLElement) => {
  if (!root.querySelector('.gu-grade-choice')) go(root, 'grade');
  click(root.querySelector('[data-grade="1"]') ?? root.querySelector('[data-grade="K"]'));
};
const back = (root: HTMLElement) => click(root.querySelector('.screen > .topbar .icon-btn'));
const tiles = (root: HTMLElement) => [...root.querySelectorAll('.tile')].map((t) => t.getAttribute('data-game'));
const text = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const holdButton = (root: HTMLElement) => root.querySelector<HTMLElement>('.gu-panel .gu-hold')!;

describe('the grown-up menu', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('the 3-second hold on the name tag opens it (the only way in); it has Progress, Grade, Pace, Try a game and Profile', async () => {
    const { root } = open('sparkle', null);
    pointer(root.querySelector('.hub .topbar .who')!, 'pointerdown');
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS - 1);
    expect(root.querySelector('.hub')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    const menu = root.querySelector('.grown-ups.gu-menu')!;
    expect(menu).not.toBeNull();
    expect(GROWN_UP_HOLD_MS).toBe(3000);
    expect(text(menu.querySelector('h1'))).toBe('For grown-ups');
    expect(text(menu.querySelector('.gu-sub'))).toBe('Sparkle · Grade 1');
    expect([...menu.querySelectorAll('[data-go]')].map((b) => b.getAttribute('data-go'))).toEqual(['progress', 'grade', 'pace', 'tryout', 'profile']);
    expect([...menu.querySelectorAll('[data-go] b')].map(text)).toEqual(['Progress', 'Grade', 'Pace', 'Try a game', 'Profile']);
    expect(text(menu.querySelector('[data-go="grade"]'))).toContain('Sparkle is in grade 1. Change it here.');
    expect(text(menu.querySelector('.topbar .gu-mark'))).toBe('Grown-ups');
    // The name tag on a grown-up screen is only a label.
    expect(menu.querySelector('.topbar .who')!.hasAttribute('data-hold')).toBe(false);
    back(root);
    expect(root.querySelector('.hub')).not.toBeNull();
  });

  it('a short press on the name tag does nothing, and no button or word on the hub leads in', async () => {
    const { root } = open('rex', null);
    pointer(root.querySelector('.hub .topbar .who')!, 'pointerdown');
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS - 200);
    pointer(root.querySelector('.hub .topbar .who')!, 'pointerup');
    await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS * 2);
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(root.querySelector('.hub')!.textContent).not.toMatch(/grown|progress|grade/i);
  });

  it('Try a game opens the try-out list, whose back button returns to the menu', async () => {
    const { root } = open('sparkle', null);
    await openMenu(root);
    go(root, 'tryout');
    expect(root.querySelector('.tryouts')).not.toBeNull();
    back(root);
    expect(root.querySelector('.gu-menu')).not.toBeNull();
    back(root);
    expect(root.querySelector('.hub')).not.toBeNull();
  });
});

describe('the progress screen is read only', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  const saves: [string, ProfileId, () => string | null][] = [
    ['a brand-new grade 1 child (nothing saved)', 'sparkle', () => null],
    ['Rex part-way through kindergarten', 'rex', () => serialize(rexMidway(NOW))],
    ['Sparkle part-way through grade 1', 'sparkle', () => serialize(passCounters(deserialize(sparkleReadyForMakeTen(NOW)), 'g1-add-across-10', NOW))],
  ];

  it.each(saves)('opening and leaving it leaves storage byte for byte the same: %s', async (_, id, save) => {
    const { root, snapshot, writes } = open(id, save(), COLLECTION(id));
    const before = snapshot();
    const n = writes.length;
    await openMenu(root);
    go(root, 'progress');
    expect(root.querySelector('.grown-ups.gu-progress')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(5000);
    back(root);
    expect(root.querySelector('.gu-menu')).not.toBeNull();
    go(root, 'progress');
    back(root);
    back(root);
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(writes.length).toBe(n);
    expect(snapshot()).toBe(before);
  });

  const heading = (root: HTMLElement) => text(root.querySelector('.gu-progress-panel h1'));
  const tapText = (root: HTMLElement, sel: string) => click(root.querySelector(`.gu-progress ${sel}`));

  it('opens on the summary: the headline, a count for each standing, what is next, and the ways on', async () => {
    const state = passCounters(deserialize(sparkleReadyForMakeTen(NOW)), 'g1-add-across-10', NOW);
    const { root } = open('sparkle', serialize(state));
    await openMenu(root);
    go(root, 'progress');
    const view = progressView(adultSummary(state, NOW), '1', 'Sparkle', gameName);
    expect(text(root.querySelector('.gu-progress .topbar .gu-title'))).toBe('Sparkle’s progress');
    expect(heading(root)).toBe(view.headline);
    const tallies = [...root.querySelectorAll('.gu-tally')];
    expect(tallies.map((t) => [t.getAttribute('data-standing'), Number(text(t.querySelector('.gu-count')))])).toEqual(view.tallies.map((t) => [t.standing, t.count]));
    for (const t of tallies) {
      expect(t.querySelector('svg')).not.toBeNull(); // never the colour alone: an icon
      expect(text(t.querySelector('b'))).toBe(STANDING_WORDS[t.getAttribute('data-standing') as 'knows'].name); // and the word
    }
    expect(view.tallies.reduce((n, t) => n + t.count, 0)).toBe(skillsForGrade('1').length);
    expect(text(root.querySelector('.gu-coming'))).toContain(view.next!.name);
    expect(text(root.querySelector('.gu-all'))).toBe(`See all ${skillsForGrade('1').length} skills`);
    expect(root.querySelector('.gu-banner')).toBeNull();
  });

  it('lists every skill, or one standing; a skill opens its steps, and back returns to where the grown-up was', async () => {
    const state = passCounters(deserialize(sparkleReadyForMakeTen(NOW)), 'g1-add-across-10', NOW);
    const { root } = open('sparkle', serialize(state));
    await openMenu(root);
    go(root, 'progress');
    const view = progressView(adultSummary(state, NOW), '1', 'Sparkle', gameName);
    const all = view.groups.flatMap((g) => g.rows);
    const listed = () => [...root.querySelectorAll('.gu-row')].map((r) => r.getAttribute('data-skill'));
    tapText(root, '.gu-all');
    expect([...root.querySelectorAll('.gu-group h2')].map(text)).toEqual(['Grade 1 skills', 'Kindergarten skills']);
    expect(listed()).toEqual(all.map((r) => r.skill));
    for (const r of all) expect(text(root.querySelector(`.gu-row[data-skill="${r.skill}"] .gu-standing`)), r.skill).toBe(STANDING_WORDS[r.standing].name);
    // One standing only, chosen in the list or from the summary.
    tapText(root, '.gu-pick[data-filter="learning"]');
    const learning = all.filter((r) => r.standing === 'learning').map((r) => r.skill);
    expect(learning).toContain('g1-add-across-10');
    expect(listed()).toEqual(learning);
    expect([...root.querySelectorAll('.gu-pick[aria-pressed="true"]')].map(text)).toEqual(['Learning']);
    // A skill, its steps, and back to the same list.
    tapText(root, '.gu-row[data-skill="g1-add-across-10"]');
    const line = all.find((r) => r.skill === 'g1-add-across-10')!;
    expect(heading(root)).toBe(line.name);
    expect(text(root.querySelector('.gu-left'))).toBe(line.left);
    expect([...root.querySelectorAll('.gu-stages li')].map((li) => [text(li.querySelector('b')), text(li.querySelector('.gu-stage-state'))])).toEqual(line.stages.map((t) => [t.name, t.state]));
    back(root);
    expect(listed()).toEqual(learning);
    back(root);
    expect(heading(root)).toBe(view.headline);
    tapText(root, '.gu-tally[data-standing="learning"]');
    expect(listed()).toEqual(learning);
    back(root);
    // How this works: every standing explained, and back.
    tapText(root, '.gu-how');
    expect(heading(root)).toBe('How this works');
    const guide = text(root.querySelector('.gu-guide'));
    for (const w of Object.values(STANDING_WORDS)) expect(guide).toContain(`${w.name}${w.long}`);
    for (const g of PROGRESS_GUIDE) expect(guide).toContain(g.text);
    back(root);
    back(root);
    expect(root.querySelector('.gu-menu')).not.toBeNull();
  });

  it('no screen of it says the old words, a speed or a number of milliseconds, and looking at all of them writes nothing', async () => {
    const state = passCounters(deserialize(sparkleReadyForMakeTen(NOW)), 'g1-add-across-10', NOW);
    const { root, snapshot, writes } = open('sparkle', serialize(state), COLLECTION('sparkle'));
    const before = snapshot();
    const n = writes.length;
    await openMenu(root);
    go(root, 'progress');
    const seen = [text(root.querySelector('.gu-progress'))];
    tapText(root, '.gu-how');
    seen.push(text(root.querySelector('.gu-progress')));
    back(root);
    tapText(root, '.gu-all');
    seen.push(text(root.querySelector('.gu-progress')));
    for (const def of skillsForGrade('1')) {
      tapText(root, `.gu-row[data-skill="${def.id}"]`);
      seen.push(text(root.querySelector('.gu-progress')));
      back(root);
    }
    for (const t of seen) {
      expect(t).not.toMatch(/shaky|solid|untouched|\bms\b|%|\bflash(?! frame)|speed|\bfast\b|slip|window|score|seconds/i);
      // Nor the earlier project's words (built from parts, as in boundaries.test.ts).
      expect(t).not.toMatch(new RegExp(`\\b(${['lev' + 'el', 'stre' + 'ak'].join('|')})s?\\b`, 'i'));
    }
    expect(writes.length).toBe(n);
    expect(snapshot()).toBe(before);
  });

  it('shows plainly when the grade is complete, and a note for a child who has not played', async () => {
    const rex = skillsForGrade('K').reduce((s, def) => stagesAt(s, def.id, { kind: 'mastered', daysAgo: 1 }, NOW), createChildState('rex'));
    const { root } = open('rex', serialize(rex));
    await openMenu(root);
    go(root, 'progress');
    expect(text(root.querySelector('.gu-banner'))).toBe('Kindergarten complete: Rex knows every skill. You can move Rex up to grade 1 from the grown-up menu.');
    expect(root.querySelector('.gu-coming')).toBeNull();
    const fresh = open('sparkle', null);
    await openMenu(fresh.root);
    go(fresh.root, 'progress');
    expect(fresh.root.querySelector('.gu-banner')).toBeNull();
    expect(heading(fresh.root)).toBe('Sparkle is ready to start');
    expect(text(fresh.root.querySelector('.gu-note'))).toBe(`Nothing played yet. Grade 1 starts with 4 quick questions on ${skillsForGrade('K').length} kindergarten skills, to see what is known already.`);
  });
});

describe('the grade setting', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  /** The panel's lines, as shown. */
  const shown = (root: HTMLElement) => ({
    title: text(root.querySelector('.gu-panel h2')),
    lead: text(root.querySelector('.gu-panel .gu-lead')),
    stays: [...root.querySelectorAll('.gu-panel .gu-stays li')].map(text),
    changes: [...root.querySelectorAll('.gu-panel .gu-changes li')].map(text),
    after: root.querySelector('.gu-panel .gu-after') ? text(root.querySelector('.gu-panel .gu-after')) : null,
    confirm: text(holdButton(root).querySelector('.gu-hold-label')),
  });
  const expected = (state: ChildState, nick: string) => {
    const c = gradeChange(state, nick, BUILT_GAMES, gameName, state.grade === 'K' ? '1' : 'K');
    return { title: c.title, lead: c.lead, stays: [...c.stays], changes: [...c.changes], after: c.after, confirm: c.confirm };
  };

  it('a tap, a short press, an early release or Cancel changes nothing; the panel says what stays and what changes', async () => {
    const state = rexMidway(NOW);
    const { root, snapshot, writes } = open('rex', serialize(state), COLLECTION('rex'));
    const before = snapshot();
    const n = writes.length;
    await openMenu(root);
    chooseGrade(root);
    expect(root.querySelector('.gu-panel[role="dialog"]')).not.toBeNull();
    expect(shown(root)).toEqual(expected(state, 'Rex'));
    expect(shown(root).changes[1]).toContain('(Split numbers 6 to 10, See 21 to 50 as tens and ones, See 51 to 100 as tens and ones, Comparing two amounts up to 5, Comparing two amounts up to 10, True or false equations up to 5, True or false equations up to 10, Story problems up to 5, Story problems from 6 to 10, Equal parts of a bar, Equal parts of a square, Two ways to make each number from 5 to 10, Match two parts to their bond up to 5, Match two parts to a bond or equation from 6 to 10, Match a teen number to its bond of 10 and more)');
    expect(text(root.querySelector('.gu-hold-cap'))).toBe('Press and hold for 2 seconds');

    holdButton(root).click();
    pointer(holdButton(root), 'pointerdown');
    pointer(holdButton(root), 'pointerup');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS * 2);
    // Mid-hold: the bar fills and the words change; letting go empties it.
    pointer(holdButton(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS / 2);
    expect(holdButton(root).dataset.state).toBe('holding');
    expect(Number(holdButton(root).style.getPropertyValue('--p'))).toBeCloseTo(0.5, 1);
    expect(text(holdButton(root).querySelector('.gu-hold-label'))).toBe('Keep holding…');
    expect(text(root.querySelector('.gu-hold-cap'))).toBe('Let go to stop. Nothing changes until the bar is full.');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS / 2 - 100);
    pointer(holdButton(root), 'pointerup');
    expect(holdButton(root).dataset.state).toBe('idle');
    expect(Number(holdButton(root).style.getPropertyValue('--p'))).toBe(0);
    expect(text(holdButton(root).querySelector('.gu-hold-label'))).toBe('Yes, move up');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS * 2);
    expect(root.querySelector('.gu-panel')).not.toBeNull();
    // A hold cut short by the page being hidden does nothing either.
    pointer(holdButton(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(1000);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS * 2);
    setHidden(false);
    expect(root.querySelector('.gu-panel')).not.toBeNull();
    // Cancel is an ordinary tap.
    click(root.querySelector('.gu-panel .gu-cancel'));
    expect(root.querySelector('.gu-panel')).toBeNull();
    expect(root.querySelector('.gu-menu')).not.toBeNull();
    expect(writes.length).toBe(n);
    expect(snapshot()).toBe(before);
  });

  it('moving Rex up: saved, every answered record kept, only the untried skills marked known, their records too, rewards untouched, the hub shows the right games', async () => {
    const state = rexMidway(NOW);
    const { root, data, saved } = open('rex', serialize(state), COLLECTION('rex'));
    // Steady scale is not open yet: part-way Rex has not passed the joins' equation stage it builds on.
    expect(tiles(root)).toEqual(['flash-frame', 'bond-builder', 'match-maker', 'many-ways', 'story-boxes', 'equal-cuts']);
    await openMenu(root);
    chooseGrade(root);
    pointer(holdButton(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS);
    // Saved, and the hub is back.
    expect(root.querySelector('.hub')).not.toBeNull();
    const up = saved();
    expect(up.grade).toBe('1');
    // Untried: Split 6 to 10, the two quantities-to-100 skills after the teens (issue #13), the two comparing skills
    // (issue #14), and the scale's two and the forms' three (issue #122; the forms within 5 open, never tried), and the two kinds of story.
    const untried = ['k-split-to-10', 'k-see-21-to-50', 'k-see-51-to-100', 'k-compare-to-5', 'k-compare-to-10', 'k-balance-to-5', 'k-balance-to-10', 'k-story-to-5', 'k-story-to-10', 'k-cut-bars', 'k-cut-squares', 'k-bridge-to-10', 'k-forms-to-5', 'k-forms-to-10', 'k-forms-teens'] as const;
    for (const def of skillsForGrade('K')) {
      expect(up.skills[def.id], def.id).toEqual(state.skills[def.id]);
    }
    expect(Object.keys(up.marks ?? {}).sort()).toEqual([...untried].sort());
    expect(up.sessionsFinished).toBe(state.sessionsFinished);
    expect(data.get(colKey('rex'))).toBe(COLLECTION('rex'));
    expect(tiles(root)).toEqual(hubGames(up, NOW, BUILT_GAMES).games);
    expect(tiles(root)).not.toContain('make-ten-mover');
    // The menu now says grade 1, and the progress screen lists every grade 1 skill, kindergarten ones included.
    await openMenu(root);
    expect(text(root.querySelector('.gu-sub'))).toBe('Rex · Grade 1');
    go(root, 'progress');
    click(root.querySelector('.gu-all'));
    expect([...root.querySelectorAll('.gu-row')].map((r) => r.getAttribute('data-skill')).sort()).toEqual(adultSummary(up, NOW).skills.map((s) => s.skill).sort());
    back(root);
    back(root);

    // Back again: nothing deleted, grade 1 put away.
    chooseGrade(root);
    expect(shown(root)).toEqual(expected(up, 'Rex'));
    pointer(holdButton(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS);
    const down = saved();
    expect(down.grade).toBe('K');
    expect(down.skills).toEqual(up.skills);
    expect(tiles(root)).toEqual(hubGames(down, NOW, BUILT_GAMES).games);
    expect(data.get(colKey('rex'))).toBe(COLLECTION('rex'));

    // And up again: identical records.
    await openMenu(root);
    chooseGrade(root);
    pointer(holdButton(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS);
    expect(saved()).toEqual(up);
    expect(data.get(colKey('rex'))).toBe(COLLECTION('rex'));
  });

  it('moving Sparkle back: every record kept, Make-ten mover leaves the hub, rewards untouched', async () => {
    const state = passCounters(deserialize(sparkleReadyForMakeTen(NOW)), 'g1-add-across-10', NOW);
    const { root, data, saved } = open('sparkle', serialize(state), COLLECTION('sparkle'));
    expect(tiles(root)).toContain('make-ten-mover');
    await openMenu(root);
    chooseGrade(root);
    expect(shown(root)).toEqual(expected(state, 'Sparkle'));
    expect(shown(root).changes).toContain('Make-ten mover leaves the games.');
    pointer(holdButton(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS);
    const down = saved();
    expect(down.grade).toBe('K');
    expect(down.skills).toEqual(state.skills);
    expect(down.itemDrops).toEqual(state.itemDrops);
    expect(data.get(colKey('sparkle'))).toBe(COLLECTION('sparkle'));
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(tiles(root)).toEqual(['flash-frame', 'bond-builder', 'match-maker', 'steady-scale', 'many-ways', 'story-boxes', 'equal-cuts', 'bridge-builder']);
  });
});

describe('the grade panel’s guards: nothing but a whole hold on this panel changes the grade', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    vi.useRealTimers();
  });

  async function holding(root: HTMLElement) {
    await openMenu(root);
    chooseGrade(root);
    pointer(holdButton(root), 'pointerdown', 1);
    await vi.advanceTimersByTimeAsync(500);
  }

  it('Cancel tapped by another finger while "Yes" is held: the grade does not change', async () => {
    const { root, snapshot, writes } = open('rex', serialize(rexMidway(NOW)));
    const before = snapshot();
    const n = writes.length;
    await holding(root);
    click(root.querySelector('.gu-panel .gu-cancel'));
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS * 2);
    expect(root.querySelector('.gu-menu')).not.toBeNull();
    expect(text(root.querySelector('.gu-sub'))).toContain('Rex is in kindergarten.');
    expect(writes.length).toBe(n);
    expect(snapshot()).toBe(before);
  });

  it('the page hidden mid-hold and shown again before the hold would end: the hold is over, nothing changes', async () => {
    const { root, snapshot } = open('rex', serialize(rexMidway(NOW)));
    const before = snapshot();
    await holding(root);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(300);
    setHidden(false);
    expect(holdButton(root).dataset.state).toBe('idle');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS * 2);
    expect(root.querySelector('.gu-panel')).not.toBeNull();
    expect(snapshot()).toBe(before);
  });

  it('a hold that ends while the page is hidden does nothing, even if the hidden event never came; the button is ready again', async () => {
    const { root, snapshot } = open('rex', serialize(rexMidway(NOW)));
    const before = snapshot();
    await holding(root);
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); // no visibilitychange
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS * 2);
    expect(snapshot()).toBe(before);
    expect(root.querySelector('.gu-panel')).not.toBeNull();
    expect(holdButton(root).dataset.state).toBe('idle');
    expect(text(holdButton(root).querySelector('.gu-hold-label'))).toBe('Yes, move up');
  });

  it('a hold that ends after the screen has changed does nothing', async () => {
    const { root, snapshot } = open('rex', serialize(rexMidway(NOW)));
    const before = snapshot();
    await holding(root);
    // Something behind the panel activated anyway (dispatchEvent is not stopped by inert).
    root.querySelector('.screen > .topbar .icon-btn')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(root.querySelector('.gu-menu')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS * 2);
    expect(root.querySelector('.gu-menu')).not.toBeNull();
    expect(snapshot()).toBe(before);
  });
});

describe('the grade panel is a real modal dialog', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());
  const keydown = (el: Element, key: string, shiftKey = false) => {
    const e = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    return e;
  };

  it('focus moves to Cancel, Tab stays inside, what is behind is inert, Escape cancels and focus returns to the grade', async () => {
    const { root, snapshot } = open('rex', serialize(rexMidway(NOW)));
    const before = snapshot();
    await openMenu(root);
    go(root, 'grade');
    const gradeButton = root.querySelector<HTMLElement>('.gu-menu [data-grade="1"]')!;
    gradeButton.focus();
    click(gradeButton);
    const dialog = root.querySelector('.gu-panel')!;
    const cancel = dialog.querySelector<HTMLElement>('.gu-cancel')!;
    expect(document.activeElement).toBe(cancel);
    // Everything on the screen but the panel's veil is inert.
    const section = root.querySelector('.screen')!;
    for (const child of section.children) {
      if (child.classList.contains('gu-veil')) expect(child.hasAttribute('inert')).toBe(false);
      else expect(child.hasAttribute('inert'), child.className).toBe(true);
    }
    // Tab and Shift+Tab go round the panel's two buttons.
    expect(keydown(cancel, 'Tab').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(holdButton(root));
    expect(keydown(holdButton(root), 'Tab').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(cancel);
    keydown(cancel, 'Tab', true);
    expect(document.activeElement).toBe(holdButton(root));
    // Escape is Cancel.
    keydown(holdButton(root), 'Escape');
    expect(root.querySelector('.gu-panel')).toBeNull();
    expect(document.activeElement).toBe(gradeButton);
    for (const child of section.children) expect(child.hasAttribute('inert')).toBe(false);
    expect(snapshot()).toBe(before);
  });

  it('Cancel also returns focus to the grade; Escape during a hold cancels the hold', async () => {
    const { root, snapshot } = open('rex', serialize(rexMidway(NOW)));
    const before = snapshot();
    await openMenu(root);
    go(root, 'grade');
    const gradeButton = root.querySelector<HTMLElement>('.gu-menu [data-grade="1"]')!;
    click(gradeButton);
    click(root.querySelector('.gu-panel .gu-cancel'));
    expect(document.activeElement).toBe(gradeButton);
    click(gradeButton);
    pointer(holdButton(root), 'pointerdown');
    await vi.advanceTimersByTimeAsync(500);
    keydown(root.querySelector('.gu-panel')!, 'Escape');
    await vi.advanceTimersByTimeAsync(GRADE_CONFIRM_HOLD_MS * 2);
    expect(snapshot()).toBe(before);
  });

  it('the held button has a stable name and is described by "Press and hold for 2 seconds"', async () => {
    const { root } = open('rex', serialize(rexMidway(NOW)));
    await openMenu(root);
    chooseGrade(root);
    const b = holdButton(root);
    const described = () => b.getAttribute('aria-describedby')!.split(' ').map((id) => text(document.getElementById(id))).join(' ');
    expect(b.getAttribute('aria-label')).toBe('Yes, move up');
    expect(described()).toBe('Press and hold for 2 seconds');
    pointer(b, 'pointerdown');
    await vi.advanceTimersByTimeAsync(1000);
    expect(b.getAttribute('aria-label')).toBe('Yes, move up');
    expect(described()).toBe('Press and hold for 2 seconds');
    expect(root.querySelector('.gu-panel [aria-live]')).toBeNull();
    pointer(b, 'pointerup');
  });
});

describe('the grown-up stylesheet', () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(resolve(here, 'grown-up.css'), 'utf8');
  const shared = readFileSync(resolve(here, 'styles.css'), 'utf8');
  /** A custom property's value as #rrggbb: from grown-up.css, or the app's own (styles.css) that it reuses; var() followed. */
  const colour = (name: string, seen: string[] = []): string => {
    const find = (src: string) => new RegExp(`(?:^|[;{\\s])${name}\\s*:\\s*([^;}]+)`).exec(src)?.[1]?.trim();
    const raw = find(css) ?? find(shared);
    if (raw === undefined) throw new Error(`${name} is not defined in grown-up.css or styles.css`);
    const ref = /^var\((--[\w-]+)\)$/.exec(raw);
    if (ref) {
      if (seen.includes(ref[1]!)) throw new Error(`${name} refers to itself`);
      return colour(ref[1]!, [...seen, name]);
    }
    if (!/^#[0-9a-f]{6}$/i.test(raw)) throw new Error(`${name} is "${raw}": this test reads colours only as #rrggbb; update it with the stylesheet`);
    return raw.toLowerCase();
  };
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const luminance = (hex: string) => {
    const [r, g, b] = channels(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };

  it('every text colour reads at 7:1 or more on the background it stands on (the app’s tested limit for names)', () => {
    const pairs: [string, string][] = [
      ['--ink', '--gu-paper'],
      ['--gu-soft', '--gu-paper'],
      ...(['knows', 'marked', 'checking', 'learning', 'not-started'] as const).flatMap((st): [string, string][] => [
        [`--gu-${st}`, '--gu-paper'],
        [`--gu-${st}`, `--gu-${st}-bg`],
      ]),
      ['--ink', '--gu-look-bg'],
      ['--ink', '--gu-stays-bg'],
      ['--ink', '--gu-changes-bg'],
      ['--gu-soft', '--gu-stays-bg'],
      ['--gu-soft', '--gu-changes-bg'],
      ['--gu-banner-ink', '--gu-banner-bg'],
      ['--gu-paper', '--ink'], // the hold button: white words on ink
    ];
    for (const [fg, bg] of pairs) expect(contrast(colour(fg), colour(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(7);
  });

  it('nothing on a grown-up screen animates or transitions; the hold bar is moved by the app in steps', () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(rules).not.toMatch(/animation|transition|@keyframes/);
  });

  it('defines the secondary grey once: a skill not started reuses it', () => {
    expect(css.match(/#46536f/gi)).toHaveLength(1);
    expect(colour('--gu-not-started')).toBe(colour('--gu-soft'));
  });

  it('says clearly when a colour it checks is missing or not a plain hex', () => {
    expect(() => colour('--gu-nothing-here')).toThrow(/not defined/);
  });

  it('the progress screen scrolls inside its panel, however many skills there are', () => {
    const rule = (sel: string) => new RegExp(`(?:^|})\\s*${sel.replace(/[.]/g, '\\.')}\\s*{([^}]*)}`, 'm').exec(css)?.[1] ?? '';
    const panel = rule('.gu-progress-panel');
    expect(panel).toMatch(/overflow-y:\s*auto/);
    expect(panel).toMatch(/min-height:\s*0/); // a flex child that may shrink, so it scrolls instead of growing
  });

  it('relies on no hover', () => {
    expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/:hover/);
  });
});
