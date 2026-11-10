import { describe, expect, it } from 'vitest';
import {
  createChildState,
  createLocalStorageAdapter,
  createMemoryStorage,
  serialize,
  type ChildState,
  type KeyValueStorage,
} from '../engine';
import { createCollectionStore, emptyCollection, serializeCollection } from '../rewards';
import { openCollection, openProfile, saveQuietly } from './store';

const NOW = new Date(2026, 10, 10, 10).getTime();
const setup = () => {
  const storage = createMemoryStorage();
  return { storage, adapter: createLocalStorageAdapter(storage) };
};

describe('opening a profile', () => {
  it('starts a fresh skill model when there is no save', () => {
    const { adapter } = setup();
    const r = openProfile('rex', adapter, NOW);
    expect(r).toEqual({ kind: 'ready', state: createChildState('rex'), canSave: true });
  });

  it('loads an existing save and settles a future-dated clock', () => {
    const { storage, adapter } = setup();
    const future: ChildState = { ...createChildState('sparkle'), lastSessionDay: 999_999 };
    storage.setItem('funtimemath:profile:sparkle', serialize(future));
    const r = openProfile('sparkle', adapter, NOW);
    expect(r.kind).toBe('ready');
    if (r.kind === 'ready') expect(r.state.lastSessionDay).toBeLessThan(999_999);
  });

  it('quarantines an unreadable, corrupt or wrong-profile save, then starts fresh', () => {
    for (const bad of ['{nope', JSON.stringify({ version: 1 }), serialize(createChildState('sparkle'))]) {
      const { storage, adapter } = setup();
      storage.setItem('funtimemath:profile:rex', bad);
      const r = openProfile('rex', adapter, NOW);
      expect(r).toEqual({ kind: 'ready', state: createChildState('rex'), canSave: true });
      expect(storage.getItem('funtimemath:profile:rex.corrupt.1')).toBe(bad);
      expect(storage.getItem('funtimemath:profile:rex')).toBeNull();
    }
  });

  it('leaves a save from a newer app completely alone', () => {
    const { storage, adapter } = setup();
    const newer = JSON.stringify({ ...JSON.parse(serialize(createChildState('rex'))), version: 99 });
    storage.setItem('funtimemath:profile:rex', newer);
    expect(openProfile('rex', adapter, NOW)).toEqual({ kind: 'newer-version' });
    expect(storage.getItem('funtimemath:profile:rex')).toBe(newer);
    expect(storage.getItem('funtimemath:profile:rex.corrupt.1')).toBeNull();
  });

  it('plays from memory, without saving, when storage cannot be reached', () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
      removeItem: () => {},
    };
    expect(openProfile('rex', createLocalStorageAdapter(broken), NOW)).toEqual({
      kind: 'ready',
      state: createChildState('rex'),
      canSave: false,
    });
  });
});

describe('saving', () => {
  it('keeps playing when a save throws (storage full or blocked)', () => {
    const full: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {},
    };
    expect(saveQuietly(() => createLocalStorageAdapter(full).save(createChildState('rex')))).toBe(false);
    const { adapter } = setup();
    expect(saveQuietly(() => adapter.save(createChildState('rex')))).toBe(true);
  });
});

describe('opening a collection', () => {
  it('starts empty, loads a save, and quarantines a corrupt one', () => {
    const storage = createMemoryStorage();
    const store = createCollectionStore(() => storage);
    expect(openCollection('rex', store)).toEqual({ collection: emptyCollection('rex'), canSave: true });
    const c = { ...emptyCollection('rex'), hatchlings: [{ creatureId: 'pip', day: 1, game: 'flash-frame' as const }] };
    storage.setItem('funtimemath:collection:rex', serializeCollection(c));
    expect(openCollection('rex', store).collection).toEqual(c);
    storage.setItem('funtimemath:collection:rex', '{nope');
    expect(openCollection('rex', store)).toEqual({ collection: emptyCollection('rex'), canSave: true });
    expect(storage.getItem('funtimemath:collection:rex.corrupt.1')).toBe('{nope');
  });

  it('quarantines a malformed collection under the next free key, then starts fresh', () => {
    const storage = createMemoryStorage();
    const store = createCollectionStore(() => storage);
    const malformed = JSON.stringify({ version: 1, profileId: 'rex', hatchlings: 'junk', mastery: [] });
    storage.setItem('funtimemath:collection:rex.corrupt.1', 'earlier');
    storage.setItem('funtimemath:collection:rex', malformed);
    expect(openCollection('rex', store)).toEqual({ collection: emptyCollection('rex'), canSave: true });
    expect(storage.getItem('funtimemath:collection:rex.corrupt.1')).toBe('earlier');
    expect(storage.getItem('funtimemath:collection:rex.corrupt.2')).toBe(malformed);
    expect(storage.getItem('funtimemath:collection:rex')).toBeNull();
  });

  it('never overwrites a collection from a newer app', () => {
    const storage = createMemoryStorage();
    const store = createCollectionStore(() => storage);
    storage.setItem('funtimemath:collection:rex', JSON.stringify({ version: 99, profileId: 'rex' }));
    expect(openCollection('rex', store)).toEqual({ collection: emptyCollection('rex'), canSave: false });
  });
});
