import { describe, expect, it } from 'vitest';
import { createMemoryStorage, seededRng, type EngineEvent } from '../engine';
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

const roster: Roster = { hatchlings: ['a', 'b', 'c'], mastery: ['m1', 'm2'] };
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
    const breakages: ((raw: Record<string, unknown[] | unknown>) => void)[] = [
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
  });
});
