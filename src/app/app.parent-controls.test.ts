// @vitest-environment happy-dom
/** Marking one skill known, bringing it back, and the faster pace, in the app (Interpretation 83). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adultSummary, createChildState, createMemoryStorage, deserialize, markKnown, recordAnswer, serialize, type ChildState, type ProfileId, type SkillId } from '../engine';
import SAVES from './fixtures/saves-before-made-profiles.json';
import { click, mountApp } from './test-support';
import { GROWN_UP_HOLD_MS } from './tryout';

const NOW = new Date(2026, 11, 28, 10).getTime();
const key = (id: ProfileId) => `funtimemath:profile:${id}`;
const colKey = (id: ProfileId) => `funtimemath:collection:${id}`;
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** Both children's saves on a device from before these controls, or `state` for Rex. */
function device(state?: ChildState) {
  const storage = createMemoryStorage();
  for (const id of ['rex', 'sparkle'] as const) {
    storage.setItem(key(id), SAVES[id].profile);
    storage.setItem(colKey(id), SAVES[id].collection);
  }
  if (state) storage.setItem(key('rex'), serialize(state));
  const { root } = mountApp({ storage });
  const saved = (id: ProfileId) => deserialize(storage.getItem(key(id))!);
  return { root, storage, saved };
}
async function menu(root: HTMLElement, id: ProfileId, go: string) {
  click(root.querySelector(`.card.${id}`));
  await vi.advanceTimersByTimeAsync(1000);
  root.querySelector('.hub .topbar .who')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
  await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS);
  click(root.querySelector(`.gu-menu [data-go="${go}"]`));
}
const summaryOf = (id: 'rex' | 'sparkle') => adultSummary(deserialize(SAVES[id].profile), NOW).skills;
/** A started skill the saved child does not know yet, so a grown-up can mark it. */
const markable = (id: 'rex' | 'sparkle'): SkillId => summaryOf(id).find((s) => s.canMark && s.rating === 'shaky')!.skill;
const back = (root: HTMLElement) => click(root.querySelector('.screen > .topbar .icon-btn'));
function openSkill(root: HTMLElement, skill: string) {
  click(root.querySelector('.gu-all'));
  click(root.querySelector(`.gu-row[data-skill="${skill}"]`));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => void vi.useRealTimers());

describe('Rex’s and Sparkle’s saves from before these controls', () => {
  it('looking at every new screen writes nothing, and neither has a mark or the faster pace', async () => {
    for (const id of ['rex', 'sparkle'] as const) {
      const { root, storage, saved } = device();
      await menu(root, id, 'progress');
      openSkill(root, markable(id));
      expect(root.querySelector('.gu-mark-known')).not.toBeNull();
      back(root);
      back(root);
      back(root);
      click(root.querySelector('[data-go="pace"]'));
      expect(root.querySelector('.gu-pace[aria-pressed="true"]')!.getAttribute('data-pace')).toBe('usual');
      for (const k of ['rex', 'sparkle'] as const) {
        expect(storage.getItem(key(k)), k).toBe(SAVES[k].profile);
        expect(storage.getItem(colKey(k)), k).toBe(SAVES[k].collection);
        expect(saved(k).marks, k).toBeUndefined();
        expect(saved(k).pace, k).toBeUndefined();
      }
    }
  });

  it('a mark and the pace, given and taken back, leave every record and reward as it was, and the other child’s saves alone', async () => {
    const { root, storage, saved } = device();
    const before = deserialize(SAVES.sparkle.profile);
    await menu(root, 'sparkle', 'pace');
    click(root.querySelector('[data-pace="faster"]'));
    expect(saved('sparkle').pace).toBe('faster');
    expect(saved('sparkle').skills).toEqual(before.skills);
    click(root.querySelector('[data-pace="usual"]'));
    expect(saved('sparkle')).toEqual(before);
    back(root);
    click(root.querySelector('[data-go="progress"]'));
    const skill = markable('sparkle');
    openSkill(root, skill);
    click(root.querySelector('.gu-mark-known'));
    expect(saved('sparkle').marks).toEqual({ [skill]: 'skill' });
    click(root.querySelector('.gu-bring-back'));
    expect(saved('sparkle').skills[skill]).toEqual(before.skills[skill]);
    expect(storage.getItem(colKey('sparkle'))).toBe(SAVES.sparkle.collection);
    expect(storage.getItem(key('rex'))).toBe(SAVES.rex.profile);
    expect(storage.getItem(colKey('rex'))).toBe(SAVES.rex.collection);
  });

  it('a save that cannot be read is kept aside, and both children stay, with the new controls in place', async () => {
    const storage = createMemoryStorage();
    storage.setItem(key('rex'), '{broken');
    const { root } = mountApp({ storage });
    expect([...root.querySelectorAll('.picker .card .nick')].map(text)).toEqual(['Rex', 'Sparkle']);
    await menu(root, 'rex', 'pace');
    expect(storage.getItem(`${key('rex')}.corrupt.1`)).toBe('{broken');
  });

  it('with storage out of reach, the controls work from memory and nothing is written', async () => {
    const storage = createMemoryStorage();
    const { root } = mountApp({ storage });
    const setItem = vi.spyOn(storage, 'setItem');
    vi.spyOn(storage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    await menu(root, 'rex', 'pace');
    click(root.querySelector('[data-pace="faster"]'));
    expect(root.querySelector('.gu-pace[aria-pressed="true"]')!.getAttribute('data-pace')).toBe('faster');
    expect(setItem.mock.calls.filter(([k]) => String(k).startsWith('funtimemath:profile:'))).toEqual([]);
  });
});

describe('a skill’s page', () => {
  it('marks it known and brings it back in place, and the list and summary follow', async () => {
    const { root, saved } = device(createChildState('rex'));
    await menu(root, 'rex', 'progress');
    openSkill(root, 'k-see-to-5');
    expect(text(root.querySelector('.gu-mark-known'))).toBe('Rex already knows this');
    click(root.querySelector('.gu-mark-known'));
    expect(text(root.querySelector('.gu-standing'))).toBe('You said they know it');
    expect(document.activeElement).toBe(root.querySelector('.gu-bring-back'));
    back(root);
    expect(root.querySelector('.gu-row[data-skill="k-see-to-5"] .gu-standing')!.getAttribute('data-standing')).toBe('marked');
    back(root);
    expect(root.querySelector('.gu-tally[data-standing="marked"]')).not.toBeNull();
    back(root);
    back(root);
    // The child's own screen: more to play, and no word of the mark.
    expect(root.querySelectorAll('.tile').length).toBeGreaterThan(1);
    expect(root.innerHTML).not.toMatch(/marked|know it/i);
    expect(saved('rex').marks).toEqual({ 'k-see-to-5': 'skill' });
  });

  it('a mastered skill has no such button', async () => {
    const { root } = device();
    await menu(root, 'sparkle', 'progress');
    openSkill(root, summaryOf('sparkle').find((s) => s.rating === 'solid')!.skill);
    expect(root.querySelector('.gu-skill')).not.toBeNull();
    expect(root.querySelector('.gu-mark-known, .gu-bring-back')).toBeNull();
  });

  it('the summary suggests bringing back a mark when what builds on it goes badly, and changes nothing itself', async () => {
    let s = markKnown(createChildState('rex'), 'k-see-to-5');
    for (let i = 0; i < 10; i++) s = recordAnswer(s, { skill: 'k-join-to-5', stage: 'counters', itemKey: 'x', firstTryCorrect: i < 5, kind: 'practice', muted: false, responseMs: 1 }, NOW).state;
    const { root, saved } = device(s);
    await menu(root, 'rex', 'progress');
    const card = root.querySelector('.gu-suggest')!;
    expect(text(card)).toMatch(/^Bring this back\? See 1 to 5 at a glance Rex is getting many answers wrong in “.+”, which builds on this\./);
    expect(saved('rex')).toEqual(s);
    click(card);
    click(root.querySelector('.gu-bring-back'));
    back(root);
    expect(root.querySelector('.gu-suggest')).toBeNull();
  });
});

describe('the pace', () => {
  it('says what it changes and what it does not, and the menu says which is on', async () => {
    const { root, saved } = device(createChildState('rex'));
    await menu(root, 'rex', 'pace');
    expect(text(root.querySelector('.gu-pace-panel'))).toContain('This changes how fast new skills open, not what counts as knowing them.');
    click(root.querySelector('[data-pace="faster"]'));
    expect(root.querySelector('.gu-pace[aria-pressed="true"]')!.getAttribute('data-pace')).toBe('faster');
    expect(saved('rex').pace).toBe('faster');
    back(root);
    expect(text(root.querySelector('[data-go="pace"]'))).toContain('Faster pace.');
    click(root.querySelector('[data-go="progress"]'));
    expect(text(root.querySelector('.gu-coming'))).toContain('Starts with 4 quick questions');
  });
});
