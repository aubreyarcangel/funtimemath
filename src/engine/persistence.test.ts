import { describe, expect, it } from 'vitest';
import {
  createLocalStorageAdapter,
  createMemoryAdapter,
  deserialize,
  migrate,
  runMigrations,
  serialize,
  type KeyValueStorage,
} from './persistence';
import { createChildState, CURRENT_VERSION } from './state';
import { at, ok, passGate, play } from './test-helpers';

function fakeStorage(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const NOW = at(2026, 11, 10);
const played = () => {
  let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
  s = play(s, 'k-see-to-5', 'blank', [true, false, true], NOW).state;
  return s;
};

describe('save and load', () => {
  it('round-trips through JSON unchanged', () => {
    const s = played();
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('saves carry a version field', () => {
    expect(JSON.parse(serialize(played())).version).toBe(CURRENT_VERSION);
  });

  it('the localStorage adapter keys saves per profile', () => {
    const storage = fakeStorage();
    const adapter = createLocalStorageAdapter(storage);
    const rex = played();
    const sparkle = play(createChildState('sparkle'), 'k-see-to-5', 'counters', ok(2), NOW, 'placement').state;
    adapter.save(rex);
    adapter.save(sparkle);
    expect([...storage.data.keys()].sort()).toEqual(['funtimemath:profile:rex', 'funtimemath:profile:sparkle']);
    expect(adapter.load('rex')).toEqual(rex);
    expect(adapter.load('sparkle')).toEqual(sparkle);
  });

  it('returns null for a profile with no save', () => {
    expect(createLocalStorageAdapter(fakeStorage()).load('rex')).toBeNull();
    expect(createMemoryAdapter().load('sparkle')).toBeNull();
  });

  it('refuses to load a save under the wrong profile key', () => {
    const storage = fakeStorage();
    storage.setItem('funtimemath:profile:sparkle', serialize(played()));
    expect(() => createLocalStorageAdapter(storage).load('sparkle')).toThrow(/profile/);
  });
});

describe('migration', () => {
  it('applies each migration in turn up to the target version', () => {
    const migrations = {
      1: (s: Record<string, unknown>) => ({ ...s, version: 2, added: 'x' }),
      2: (s: Record<string, unknown>) => ({ ...s, version: 3, added: `${String(s.added)}y` }),
    };
    expect(runMigrations({ version: 1, a: 1 }, migrations, 3)).toEqual({ version: 3, a: 1, added: 'xy' });
  });

  it('rejects a save from a newer version', () => {
    expect(() => migrate({ ...JSON.parse(serialize(played())), version: CURRENT_VERSION + 1 })).toThrow(/newer/);
  });

  it('rejects a save with no version, or that is not an object', () => {
    expect(() => migrate({ profileId: 'rex' })).toThrow(/version/);
    expect(() => migrate('nope')).toThrow();
    expect(() => deserialize('{broken')).toThrow();
  });

  it('rejects an unknown profile', () => {
    expect(() => migrate({ ...JSON.parse(serialize(played())), profileId: 'someone' })).toThrow(/profile/);
  });

  it('fills in skills added to the skill map since the save was written', () => {
    const raw = JSON.parse(serialize(played()));
    delete raw.skills['k-teens'];
    const loaded = migrate(raw);
    expect(loaded.skills['k-teens']).toEqual(createChildState('rex').skills['k-teens']);
  });

  it('drops unknown skill ids rather than failing', () => {
    const raw = JSON.parse(serialize(played()));
    raw.skills['retired-skill'] = raw.skills['k-teens'];
    expect(migrate(raw).skills).not.toHaveProperty('retired-skill');
  });
});
