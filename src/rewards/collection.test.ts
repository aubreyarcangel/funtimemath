import { describe, expect, it } from 'vitest';
import { SKILLS, createMemoryStorage, seededRng, type EngineEvent, type SkillId } from '../engine';
import {
  CollectionLoadError,
  applyEvents,
  createCollectionStore,
  emptyCollection,
  markMasteryShown,
  parseCollection,
  unshownMastery,
  serializeCollection,
  type Roster,
} from './collection';
import { CONSTELLATION_ORDER } from './constellations';

const roster: Roster = { hatchlings: ['a', 'b', 'c'], mastery: ['m1', 'm2'], constellations: ['s1', 's2', 's3'] };
const finished = (day = 100): EngineEvent => ({ type: 'sessionFinished', game: 'flash-frame', day });
const mastered = (skill: 'k-see-to-5' | 'k-teens', day = 100): EngineEvent => ({ type: 'skillMastered', skill, day });

describe('the collection', () => {
  it('every finished session hatches an egg into the next hatchling, in order', () => {
    let c = emptyCollection('rex');
    const names: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = applyEvents(c, [finished(100 + i)], roster);
      c = r.collection;
      names.push(...r.earned.hatchlings.map((h) => h.creatureId));
    }
    expect(names).toEqual(['a', 'b', 'c', 'a']);
    expect(c.hatchlings).toHaveLength(4);
  });

  it('creatures added to the end of the roster hatch next, in order, even for a save whose eggs had already gone round once', () => {
    // Saved before d and e existed: a, b, c, then a again.
    let c = emptyCollection('rex');
    for (let i = 0; i < 4; i++) c = applyEvents(c, [finished(100 + i)], roster).collection;
    expect(c.hatchlings.map((h) => h.creatureId)).toEqual(['a', 'b', 'c', 'a']);
    const grown: Roster = { hatchlings: ['a', 'b', 'c', 'd', 'e'], mastery: roster.mastery };
    const names: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = applyEvents(c, [finished(200 + i)], grown);
      c = r.collection;
      names.push(...r.earned.hatchlings.map((h) => h.creatureId));
    }
    // The new ones first, in their order; then the roster goes round as before. Nothing earned changes.
    expect(names).toEqual(['d', 'e', 'b', 'c']);
    expect(c.hatchlings.slice(0, 4).map((h) => h.creatureId)).toEqual(['a', 'b', 'c', 'a']);
  });

  it('with nothing new in the roster, hatches exactly as before: the next one by how many have hatched', () => {
    const r5: Roster = { hatchlings: ['a', 'b', 'c', 'd', 'e'], mastery: [] };
    let c = emptyCollection('rex');
    const names: string[] = [];
    for (let i = 0; i < 12; i++) {
      const r = applyEvents(c, [finished(100 + i)], r5);
      c = r.collection;
      names.push(r.earned.hatchlings[0]!.creatureId);
    }
    expect(names).toEqual(['a', 'b', 'c', 'd', 'e', 'a', 'b', 'c', 'd', 'e', 'a', 'b']);
  });

  it('a mastered skill brings a mastery creature, once per skill', () => {
    let r = applyEvents(emptyCollection('rex'), [finished(), mastered('k-see-to-5')], roster);
    expect(r.earned.mastery).toEqual([{ skill: 'k-see-to-5', creatureId: 'm1', day: 100, shown: false }]);
    r = applyEvents(r.collection, [mastered('k-see-to-5'), mastered('k-teens', 101)], roster);
    expect(r.earned.mastery).toEqual([{ skill: 'k-teens', creatureId: 'm2', day: 101, shown: false }]);
    expect(r.collection.mastery).toHaveLength(2);
  });

  it('a mastery creature stays "not yet shown" until a rest card shows it, and is never dropped', () => {
    let c = applyEvents(emptyCollection('rex'), [mastered('k-see-to-5'), mastered('k-teens')], roster).collection;
    expect(unshownMastery(c).map((m) => m.skill)).toEqual(['k-see-to-5', 'k-teens']);
    c = markMasteryShown(c, ['k-see-to-5']);
    expect(unshownMastery(c).map((m) => m.skill)).toEqual(['k-teens']);
    expect(c.mastery).toHaveLength(2);
    // Survives a save and reload.
    const reloaded = parseCollection(serializeCollection(c), 'rex');
    expect(unshownMastery(reloaded).map((m) => m.skill)).toEqual(['k-teens']);
  });

  it('only ever grows, whatever events arrive', () => {
    const rng = seededRng(4);
    let c = emptyCollection('sparkle');
    for (let i = 0; i < 200; i++) {
      const events = rng() < 0.7 ? [finished(i)] : [mastered(rng() < 0.5 ? 'k-see-to-5' : 'k-teens', i)];
      const next = applyEvents(c, events, roster).collection;
      expect(next.hatchlings.slice(0, c.hatchlings.length)).toEqual(c.hatchlings);
      expect(next.mastery.slice(0, c.mastery.length)).toEqual(c.mastery);
      expect(markMasteryShown(next, ['k-teens']).mastery).toHaveLength(next.mastery.length);
      c = next;
    }
  });

  it('which hatchling comes next depends only on how many have hatched', () => {
    // Events carry no score; the same number of eggs always gives the same next hatchling.
    const a = applyEvents(emptyCollection('rex'), [finished(1), finished(2)], roster).collection;
    const b = applyEvents(emptyCollection('rex'), [finished(50), mastered('k-teens'), finished(90)], roster).collection;
    expect(applyEvents(a, [finished(3)], roster).earned).toEqual({
      hatchlings: [{ creatureId: 'c', day: 3, game: 'flash-frame' }],
      mastery: [],
      constellations: ['s3'],
    });
    expect(applyEvents(b, [finished(3)], roster).earned.hatchlings[0]!.creatureId).toBe('c');
  });
});

describe('collection saves', () => {
  it('round-trip, separately from the engine save, one key per profile', () => {
    const storage = createMemoryStorage();
    const store = createCollectionStore(() => storage);
    const c = applyEvents(emptyCollection('rex'), [finished(), mastered('k-teens')], roster).collection;
    store.save(c);
    expect(storage.getItem('funtimemath:collection:rex')).not.toBeNull();
    expect(storage.getItem('funtimemath:profile:rex')).toBeNull();
    expect(store.load('rex')).toEqual(c);
    expect(store.load('sparkle')).toBeNull();
  });

  it('refuses unusable saves with a reason, and quarantines without overwriting', () => {
    const reason = (json: string) => {
      try {
        parseCollection(json, 'rex');
        return null;
      } catch (e) {
        return e instanceof CollectionLoadError ? e.reason : 'other';
      }
    };
    const good = JSON.parse(serializeCollection(emptyCollection('rex')));
    expect(reason('{nope')).toBe('unreadable');
    expect(reason('[]')).toBe('corrupt');
    expect(reason(JSON.stringify({ ...good, version: 99 }))).toBe('newer-version');
    expect(reason(JSON.stringify({ ...good, profileId: 'sparkle' }))).toBe('wrong-profile');
    const storage = createMemoryStorage();
    const store = createCollectionStore(() => storage);
    storage.setItem('funtimemath:collection:rex', '{nope');
    expect(store.quarantine('rex')).toBe('funtimemath:collection:rex.corrupt.1');
    storage.setItem('funtimemath:collection:rex', '{nope again');
    expect(store.quarantine('rex')).toBe('funtimemath:collection:rex.corrupt.2');
    expect(storage.getItem('funtimemath:collection:rex.corrupt.1')).toBe('{nope');
  });

  it('treats a present but malformed collection as corrupt, rather than emptying it', () => {
    const c = applyEvents(emptyCollection('rex'), [finished(), mastered('k-teens')], roster).collection;
    const breakages: ((raw: Record<string, unknown>) => void)[] = [
      (raw) => void (raw.hatchlings = 'junk'),
      (raw) => void (raw.mastery = { a: 1 }),
      (raw) => void (raw.hatchlings as unknown[]).push('junk'),
      (raw) => void (raw.hatchlings as unknown[]).push({ creatureId: 7, day: 1, game: 'flash-frame' }),
      (raw) => void (raw.mastery as unknown[]).push({ skill: 'k-teens', creatureId: 'x' }),
      (raw) => void ((raw.mastery as { shown: unknown }[])[0]!.shown = 'yes'),
    ];
    for (const breakIt of breakages) {
      const raw = JSON.parse(serializeCollection(c));
      breakIt(raw);
      expect(() => parseCollection(JSON.stringify(raw), 'rex')).toThrow(
        expect.objectContaining({ reason: 'corrupt' }) as unknown as Error,
      );
    }
  });

  it('fills in lists missing from a save', () => {
    expect(parseCollection(JSON.stringify({ version: 1, profileId: 'rex' }), 'rex')).toEqual(emptyCollection('rex'));
    expect(parseCollection(JSON.stringify({ version: 2, profileId: 'rex' }), 'rex')).toEqual(emptyCollection('rex'));
  });
});

describe('constellations (issue #117)', () => {
  it('every finished session earns one, in roster order, round again after the last; a mastered skill earns none', () => {
    let c = emptyCollection('rex');
    const got: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = applyEvents(c, [finished(100 + i), ...(i === 1 ? [mastered('k-teens')] : [])], roster);
      c = r.collection;
      got.push(...r.earned.constellations);
    }
    expect(got).toEqual(['s1', 's2', 's3', 's1']);
    expect(c.constellations).toEqual(['s1', 's2', 's3', 's1']);
    expect(applyEvents(c, [mastered('k-see-to-5')], roster).earned.constellations).toEqual([]);
  });

  it('only ever grow: nothing earned is removed or changed', () => {
    let c = emptyCollection('sparkle');
    for (let i = 0; i < 60; i++) {
      const next = applyEvents(c, [finished(i)], roster).collection;
      expect(next.constellations.slice(0, c.constellations.length)).toEqual(c.constellations);
      expect(next.constellations).toHaveLength(c.constellations.length + 1);
      c = markMasteryShown(next, ['k-teens']);
    }
  });

  it("the app's roster is the constellations' own roster", () => {
    const r = applyEvents(emptyCollection('rex'), [finished(), finished()], { hatchlings: ['a'], mastery: [] });
    expect(r.earned.constellations).toEqual(CONSTELLATION_ORDER.slice(0, 2));
  });

  it('round-trip with the rest of the collection, holding only their ids in order', () => {
    const storage = createMemoryStorage();
    const store = createCollectionStore(() => storage);
    const c = applyEvents(emptyCollection('rex'), [finished(), finished()], roster).collection;
    store.save(c);
    const raw = JSON.parse(storage.getItem('funtimemath:collection:rex')!);
    expect(raw.version).toBe(2);
    expect(raw.constellations).toEqual(['s1', 's2']);
    expect(store.load('rex')).toEqual(c);
  });

  // A collection as the app before this change saved it (version 1): the shape `serializeCollection` wrote then.
  const VERSION_1 = JSON.stringify({
    version: 1,
    profileId: 'rex',
    hatchlings: [
      { creatureId: 'pip', day: 20400, game: 'flash-frame' },
      { creatureId: 'boulder', day: 20401, game: 'bond-builder' },
      { creatureId: 'reed', day: 20405, game: 'make-ten-mover' },
    ],
    mastery: [
      { skill: 'k-see-to-5', creatureId: 'm-thunderfoot', day: 20403, shown: true },
      { skill: 'k-teens', creatureId: 'm-skysail', day: 20405, shown: false },
    ],
  });

  it('a version 1 save opens with every hatchling and mastery creature it had, and no constellations; it saves as version 2', () => {
    const storage = createMemoryStorage();
    storage.setItem('funtimemath:collection:rex', VERSION_1);
    const store = createCollectionStore(() => storage);
    const c = store.load('rex')!;
    const before = JSON.parse(VERSION_1);
    expect(c.hatchlings).toEqual(before.hatchlings);
    expect(c.mastery).toEqual(before.mastery);
    expect(c.constellations).toEqual([]);
    // Nothing is set aside: a version 1 save is not damaged.
    expect(storage.getItem('funtimemath:collection:rex.corrupt.1')).toBeNull();
    // The next session finished: its egg and its constellation, everything before kept.
    const next = applyEvents(c, [finished(20406)], roster).collection;
    store.save(next);
    const saved = JSON.parse(storage.getItem('funtimemath:collection:rex')!);
    expect(saved).toEqual({ ...before, version: 2, hatchlings: [...before.hatchlings, { creatureId: 'a', day: 20406, game: 'flash-frame' }], constellations: ['s1'] });
  });

  it('a save from a newer app (version 3) is refused as newer, never read as damaged', () => {
    expect(() => parseCollection(JSON.stringify({ version: 3, profileId: 'rex', hatchlings: [], mastery: [], constellations: [] }), 'rex')).toThrow(
      expect.objectContaining({ reason: 'newer-version' }) as unknown as Error,
    );
  });

  it('an id not in the roster (a later roster) is kept and saved again as it was', () => {
    const json = JSON.stringify({ version: 2, profileId: 'rex', hatchlings: [], mastery: [], constellations: ['crown', 'a-later-shape'] });
    const c = parseCollection(json, 'rex');
    expect(c.constellations).toEqual(['crown', 'a-later-shape']);
    expect(JSON.parse(serializeCollection(c)).constellations).toEqual(['crown', 'a-later-shape']);
  });

  it('damaged constellations do not lose the collection: the text is set aside, the damaged entries left out, everything else kept', () => {
    const good = JSON.parse(VERSION_1);
    const damages: [unknown, string[]][] = [
      ['junk', []],
      [{ crown: 1 }, []],
      [['crown', 7, null, { id: 'rocket' }, 'kite'], ['crown', 'kite']],
    ];
    for (const [constellations, kept] of damages) {
      const storage = createMemoryStorage();
      const text = JSON.stringify({ ...good, version: 2, constellations });
      storage.setItem('funtimemath:collection:rex', text);
      const store = createCollectionStore(() => storage);
      const c = store.load('rex')!;
      expect(c.hatchlings, JSON.stringify(constellations)).toEqual(good.hatchlings);
      expect(c.mastery).toEqual(good.mastery);
      expect(c.constellations).toEqual(kept);
      expect(storage.getItem('funtimemath:collection:rex.corrupt.1')).toBe(text);
      // The mended collection is saved in its place, so the next load finds nothing damaged and sets nothing aside again.
      expect(store.load('rex')).toEqual(c);
      expect(storage.getItem('funtimemath:collection:rex.corrupt.2')).toBeNull();
    }
  });

  it('a damaged collection whose text cannot be set aside (storage full) still opens with everything else', () => {
    const storage = createMemoryStorage();
    const text = JSON.stringify({ ...JSON.parse(VERSION_1), version: 2, constellations: 'junk' });
    storage.setItem('funtimemath:collection:rex', text);
    const full = { ...storage, setItem: () => { throw new Error('quota'); } };
    const c = createCollectionStore(() => full).load('rex')!;
    expect(c.hatchlings).toHaveLength(3);
    expect(c.constellations).toEqual([]);
  });
});

describe('a new skill, wherever it sits in the skill list, changes no creature an existing skill earns', () => {
  // The skill list before adding across 10 the other way, in its order.
  const BEFORE = [
    'k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-join-to-5', 'k-split-to-5', 'k-join-to-10', 'k-split-to-10', 'k-teens',
    'g1-pairs-to-10', 'g1-see-to-20', 'g1-add-across-10', 'g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-subtract-missing-part',
    'g1-next-ten', 'g1-add-across-next-ten',
  ] as const;
  const twelve: Roster = { hatchlings: ['a'], mastery: Array.from({ length: 12 }, (_, i) => `c${i + 1}`) };
  const masterAll = (skills: readonly SkillId[], from = emptyCollection('sparkle')) =>
    applyEvents(from, skills.map((skill, i): EngineEvent => ({ type: 'skillMastered', skill, day: 100 + i })), twelve).collection;

  it('the existing skills keep their order in the list, with the new ones only added', () => {
    // Added since: the other way (issue #10), kindergarten quantities to 100 after the teens (issue #13),
    // comparing two quantities (issue #14), five and five (issue #18), subtracting within 100 (issue #12)
    // and shifting a ten (issue #11); the scale and the forms of a number (issue #122); story problems;
    // equal parts; two ways to a total; grade 2's first nine.
    const added: readonly string[] = ['g1-add-across-10-other-way', 'k-see-21-to-50', 'k-see-51-to-100', 'k-compare-to-5', 'k-compare-to-10', 'g1-compare-to-20', 'g1-add-across-10-five-and-five', 'g1-subtract-within-100', 'g1-shift-a-ten', 'k-balance-to-5', 'k-balance-to-10', 'g1-balance-to-20', 'k-forms-to-5', 'k-forms-to-10', 'k-forms-teens', 'k-story-to-5', 'k-story-to-10', 'g1-story-to-20', 'g1-story-change', 'g1-story-start', 'k-cut-bars', 'k-cut-squares', 'g1-cut-circles', 'k-bridge-to-10', 'g1-bridge-to-20', 'g2-forms-two-digit', 'g2-shift-a-ten-to-100', 'g2-three-addends', 'g2-add-tens', 'g2-subtract-tens', 'g2-add-two-digit', 'g2-add-two-digit-regroup', 'g2-add-three-two-digit', 'g2-subtract-two-digit'];
    expect(SKILLS.map((d) => d.id).filter((id) => !added.includes(id))).toEqual(BEFORE);
  });

  it('a creature is chosen by how many the child has earned, never by the skill\'s place in the list', () => {
    const before = masterAll(BEFORE).mastery.map((m) => `${m.skill}:${m.creatureId}`);
    expect(before).toEqual(BEFORE.map((skill, i) => `${skill}:c${(i % 12) + 1}`));
    // Mastering the new skill after them all: it takes the next creature, and nothing earned changes.
    const after = masterAll(['g1-add-across-10-other-way'], masterAll(BEFORE));
    expect(after.mastery.slice(0, BEFORE.length).map((m) => `${m.skill}:${m.creatureId}`)).toEqual(before);
    expect(after.mastery.at(-1)).toMatchObject({ skill: 'g1-add-across-10-other-way', creatureId: 'c5' });
    // Mastered first instead, it takes the first creature: the order earned decides, not the list.
    expect(masterAll(['g1-add-across-10-other-way']).mastery[0]!.creatureId).toBe('c1');
  });
});
