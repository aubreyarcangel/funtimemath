import { describe, expect, it } from 'vitest';
import {
  SaveLoadError,
  createLocalStorageAdapter,
  createMemoryAdapter,
  createMemoryStorage,
  LAST_DAY,
  deserialize,
  migrate,
  runMigrations,
  serialize,
  type KeyValueStorage,
  type StorageAdapter,
} from './persistence';
import { dayNumber } from './calendar';
import SAVE_BEFORE_31 from './fixtures/save-before-31.json?raw';
import { finishSession, settleClock } from './record';
import { createChildState, CURRENT_VERSION, newStageRecord, type ChildState } from './state';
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
const played = (): ChildState => {
  let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
  s = play(s, 'k-see-to-5', 'blank', [true, false, true], NOW).state;
  return play(s, 'k-see-to-5', 'blank', [false], NOW, 'practice', { secondTryCorrect: false }).state;
};
const rawSave = () => JSON.parse(serialize(played()));

function reasonOf(fn: () => unknown): string | null {
  try {
    fn();
    return null;
  } catch (e) {
    return e instanceof SaveLoadError ? e.reason : `not a SaveLoadError: ${String(e)}`;
  }
}

describe('save and load', () => {
  it('round-trips through JSON unchanged', () => {
    const s = played();
    expect(s.itemDrops).toHaveLength(1);
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('saves carry a version field', () => {
    expect(JSON.parse(serialize(played())).version).toBe(CURRENT_VERSION);
  });

  it('returns null for a profile with no save', () => {
    expect(createLocalStorageAdapter(fakeStorage()).load('rex')).toBeNull();
    expect(createMemoryAdapter().load('sparkle')).toBeNull();
  });
});

describe('adapters', () => {
  const adapters: [string, () => { adapter: StorageAdapter; storage: KeyValueStorage }][] = [
    [
      'localStorage',
      () => {
        const storage = fakeStorage();
        return { adapter: createLocalStorageAdapter(storage), storage };
      },
    ],
    [
      'memory',
      () => {
        const storage = createMemoryStorage();
        return { adapter: createMemoryAdapter(storage), storage };
      },
    ],
  ];

  for (const [name, make] of adapters) {
    describe(name, () => {
      it('keys saves per profile', () => {
        const { adapter, storage } = make();
        const rex = played();
        const sparkle = play(createChildState('sparkle'), 'k-see-to-5', 'counters', ok(2), NOW, 'placement').state;
        adapter.save(rex);
        adapter.save(sparkle);
        expect(storage.getItem('funtimemath:profile:rex')).not.toBeNull();
        expect(storage.getItem('funtimemath:profile:sparkle')).not.toBeNull();
        expect(adapter.load('rex')).toEqual(rex);
        expect(adapter.load('sparkle')).toEqual(sparkle);
      });

      it('refuses a save stored under another profile’s key', () => {
        const { adapter, storage } = make();
        storage.setItem('funtimemath:profile:sparkle', serialize(played()));
        expect(reasonOf(() => adapter.load('sparkle'))).toBe('wrong-profile');
      });

      it('throws a typed error for an unusable save, and quarantine keeps the raw string', () => {
        const { adapter, storage } = make();
        storage.setItem('funtimemath:profile:rex', '{broken');
        let err: unknown;
        try {
          adapter.load('rex');
        } catch (e) {
          err = e;
        }
        expect(err).toBeInstanceOf(SaveLoadError);
        expect((err as SaveLoadError).reason).toBe('unreadable');
        expect((err as SaveLoadError).raw).toBe('{broken');
        expect(adapter.quarantine('rex')).toBe('funtimemath:profile:rex.corrupt.1');
        expect(storage.getItem('funtimemath:profile:rex.corrupt.1')).toBe('{broken');
        expect(adapter.load('rex')).toBeNull();
      });

      it('never overwrites an earlier quarantined save', () => {
        const { adapter, storage } = make();
        storage.setItem('funtimemath:profile:rex', 'first bad save');
        adapter.quarantine('rex');
        storage.setItem('funtimemath:profile:rex', 'second bad save');
        adapter.quarantine('rex');
        expect(storage.getItem('funtimemath:profile:rex.corrupt.1')).toBe('first bad save');
        expect(storage.getItem('funtimemath:profile:rex.corrupt.2')).toBe('second bad save');
        expect(storage.getItem('funtimemath:profile:rex')).toBeNull();
      });

      it('quarantine with nothing stored does nothing', () => {
        const { adapter, storage } = make();
        expect(adapter.quarantine('rex')).toBeNull();
        expect(storage.getItem('funtimemath:profile:rex.corrupt.1')).toBeNull();
      });
    });
  }
});

describe('migration and validation', () => {
  it('applies each migration in turn up to the target version', () => {
    const migrations = {
      1: (s: Record<string, unknown>) => ({ ...s, version: 2, added: 'x' }),
      2: (s: Record<string, unknown>) => ({ ...s, version: 3, added: `${String(s.added)}y` }),
    };
    expect(runMigrations({ version: 1, a: 1 }, migrations, 3)).toEqual({ version: 3, a: 1, added: 'xy' });
  });

  it('rejects a save from a newer version with its own reason', () => {
    expect(reasonOf(() => migrate({ ...rawSave(), version: CURRENT_VERSION + 1 }))).toBe('newer-version');
  });

  it('rejects garbage JSON as unreadable, keeping the raw text on the error', () => {
    expect(reasonOf(() => deserialize('{broken'))).toBe('unreadable');
    expect(reasonOf(() => deserialize('null'))).toBe('corrupt');
    expect(reasonOf(() => deserialize('[1,2]'))).toBe('corrupt');
  });

  it('rejects a save with no version, unknown profile or grade, or no skills', () => {
    expect(reasonOf(() => migrate({ profileId: 'rex' }))).toBe('corrupt');
    expect(reasonOf(() => migrate('nope'))).toBe('corrupt');
    expect(reasonOf(() => migrate({ ...rawSave(), profileId: 'someone' }))).toBe('corrupt');
    expect(reasonOf(() => migrate({ ...rawSave(), grade: '5' }))).toBe('corrupt');
    expect(reasonOf(() => migrate({ ...rawSave(), skills: 'x' }))).toBe('corrupt');
  });

  it('fills a partial stage record from the shape of a new record, keeping valid fields', () => {
    const raw = rawSave();
    const blank = raw.skills['k-see-to-5'].stages.blank;
    delete blank.flashIndex;
    delete blank.recentResponseMs;
    blank.window = 'not a list';
    blank.slips = -3;
    const loaded = migrate(raw).skills['k-see-to-5']!.stages.blank!;
    const fresh = newStageRecord('locked');
    expect(loaded.flashIndex).toBe(fresh.flashIndex);
    expect(loaded.recentResponseMs).toEqual([]);
    expect(loaded.window).toEqual([]);
    expect(loaded.slips).toBe(0);
    expect(loaded.status).toBe('practice');
    expect(loaded.scoredAnswers).toBe(4);
    expect(Object.keys(loaded).sort()).toEqual(Object.keys(fresh).sort());
  });

  it('treats an unknown or missing stage status as corrupt rather than dropping progress', () => {
    const unknown = rawSave();
    unknown.skills['k-see-to-5'].stages.blank.status = 'levelled-up';
    expect(reasonOf(() => migrate(unknown))).toBe('corrupt');
    const missing = rawSave();
    delete missing.skills['k-see-to-5'].stages.counters.status;
    expect(reasonOf(() => migrate(missing))).toBe('corrupt');
  });

  it('degrades awaitingChecks with no valid gate day to practice, keeping gatePassedEver', () => {
    const raw = rawSave();
    expect(raw.skills['k-see-to-5'].stages.counters.status).toBe('awaitingChecks');
    raw.skills['k-see-to-5'].stages.counters.gatePassedDay = 'yesterday';
    const c = migrate(raw).skills['k-see-to-5']!.stages.counters!;
    expect(c.status).toBe('practice');
    expect(c.gatePassedEver).toBe(true);
    expect(c.gatePassedDay).toBeNull();
  });

  it('keeps the null gate days a passed placement legitimately has, except on its check track', () => {
    const placed = play(createChildState('sparkle'), 'k-see-6-to-10', 'counters', ok(4), NOW, 'placement').state;
    const raw = JSON.parse(serialize(placed));
    expect(migrate(raw)).toEqual(placed);
    raw.skills['k-see-6-to-10'].stages.missing.gatePassedDay = null;
    const loaded = migrate(raw).skills['k-see-6-to-10']!;
    expect(loaded.stages.counters!.status).toBe('awaitingChecks');
    expect(loaded.stages.missing!.status).toBe('practice');
  });

  it('settles a pending placement that already holds a full set of answers', () => {
    const pending = play(createChildState('sparkle'), 'k-see-to-5', 'counters', ok(2), NOW, 'placement').state;
    const raw = JSON.parse(serialize(pending));
    raw.skills['k-see-to-5'].placement.results = [true, true, false, true, false];
    const passed = migrate(raw).skills['k-see-to-5']!;
    expect(passed.placement).toMatchObject({ status: 'passed', track: 'checks', results: [true, true, false, true] });
    expect(passed.stages.missing!.status).toBe('awaitingChecks');
    raw.skills['k-see-to-5'].placement.results = [false, false, true, true, true];
    const failed = migrate(raw).skills['k-see-to-5']!;
    expect(failed.placement?.status).toBe('failed');
    expect(failed.stages.counters!.status).toBe('practice');
  });

  it('treats a stage record that is present but not an object as corrupt', () => {
    for (const bad of [7, 'practice', null, [], true]) {
      const raw = rawSave();
      raw.skills['k-see-to-5'].stages.numerals = bad;
      expect(reasonOf(() => migrate(raw)), JSON.stringify(bad)).toBe('corrupt');
    }
  });

  it('treats a skill’s stages that are present but not an object as corrupt', () => {
    for (const bad of [7, 'stages', null, [], true]) {
      const raw = rawSave();
      raw.skills['k-see-to-5'].stages = bad;
      expect(reasonOf(() => migrate(raw)), JSON.stringify(bad)).toBe('corrupt');
    }
  });

  it('fills in a skill’s missing stages as fresh locked records', () => {
    const raw = rawSave();
    delete raw.skills['k-teens'].stages;
    expect(migrate(raw).skills['k-teens']).toEqual(createChildState('rex').skills['k-teens']);
  });

  it('fills in a missing stage record (a stage added since the save) as a fresh locked record', () => {
    const raw = rawSave();
    delete raw.skills['k-see-to-5'].stages.numerals;
    expect(migrate(raw).skills['k-see-to-5']!.stages.numerals).toEqual(newStageRecord('locked'));
  });

  it('drops unknown fields from a stage record', () => {
    const raw = rawSave();
    raw.skills['k-see-to-5'].stages.counters.extra = 'junk';
    const loaded = migrate(raw).skills['k-see-to-5']!;
    expect(loaded.stages.counters).not.toHaveProperty('extra');
    expect(loaded.stages.counters!.status).toBe('awaitingChecks');
  });

  it('drops corrupt itemDrops entries and keeps valid ones', () => {
    const raw = rawSave();
    const good = raw.itemDrops[0];
    raw.itemDrops = [
      good,
      'junk',
      { ...good, skill: 'no-such-skill' },
      { ...good, itemKey: 'see:99/5' },
      { ...good, shownAt: 'missing' },
      { ...good, fact: { kind: 'see', count: 500, target: 5 } },
    ];
    const drops = migrate(raw).itemDrops;
    // The last entry keeps its valid key, so its fact is rebuilt from the key; it duplicates `good`.
    expect(drops).toEqual([good]);
    expect(migrate({ ...rawSave(), itemDrops: 'nope' }).itemDrops).toEqual([]);
  });

  it('fills in skills added to the skill map since the save was written', () => {
    const raw = rawSave();
    delete raw.skills['k-teens'];
    expect(migrate(raw).skills['k-teens']).toEqual(createChildState('rex').skills['k-teens']);
  });

  it('drops unknown skill ids rather than failing', () => {
    const raw = rawSave();
    raw.skills['retired-skill'] = raw.skills['k-teens'];
    expect(migrate(raw).skills).not.toHaveProperty('retired-skill');
  });
});

describe('the day each game was last played (issue #31)', () => {
  it('a save from before it, as the app wrote it then, loads with every game never played and nothing else changed', () => {
    // fixtures/save-before-31.json: a kindergarten child after four sessions, saved by the app before #31.
    const old = JSON.parse(SAVE_BEFORE_31);
    expect(old).not.toHaveProperty('lastPlayedDay');
    expect(old.sessionsFinished).toBe(4);
    const loaded = deserialize(SAVE_BEFORE_31);
    expect(loaded.lastPlayedDay).toEqual({});
    const { lastPlayedDay, ...rest } = JSON.parse(serialize(loaded));
    expect(lastPlayedDay).toEqual({});
    // Everything the old save held is kept as it was (skills added to the map since are filled in, as for any save).
    expect(rest).toMatchObject(old);
    expect(Object.keys(rest).sort()).toEqual(Object.keys(old).sort());
  });

  it('round-trips, and drops an unknown game or a day that is not a whole number', () => {
    const s = finishSession(played(), 'bond-builder', NOW).state;
    expect(deserialize(serialize(s))).toEqual(s);
    const raw = JSON.parse(serialize(s));
    raw.lastPlayedDay = { 'bond-builder': raw.lastPlayedDay['bond-builder'], 'flash-frame': 'today', 'no-such-game': 3 };
    expect(migrate(raw).lastPlayedDay).toEqual({ 'bond-builder': dayNumber(NOW) });
    for (const bad of ['x', 7, null, [1, 2]]) expect(migrate({ ...rawSave(), lastPlayedDay: bad }).lastPlayedDay).toEqual({});
  });

  it('keeps only a whole day from day 0 to the last day of year 9999; a negative, huge, fractional or string day, or an unknown game, is dropped', () => {
    const today = dayNumber(NOW);
    const load = (days: Record<string, unknown>) => migrate({ ...rawSave(), lastPlayedDay: days }).lastPlayedDay;
    expect(load({ 'flash-frame': today, 'bond-builder': 0 })).toEqual({ 'flash-frame': today, 'bond-builder': 0 });
    expect(load({ 'flash-frame': LAST_DAY })).toEqual({ 'flash-frame': LAST_DAY });
    for (const bad of [-1, -today, LAST_DAY + 1, Number.MAX_SAFE_INTEGER, 1e300, today + 0.5, String(today), Infinity, NaN, true]) {
      expect(load({ 'flash-frame': bad }), String(bad)).toEqual({});
    }
    expect(load({ 'no-such-game': today })).toEqual({});
  });

  it('a day in range but later than today loads as stored, and is written back as today when the profile opens', () => {
    const today = dayNumber(NOW);
    const loaded = migrate({ ...rawSave(), lastPlayedDay: { 'flash-frame': today + 1000 } });
    expect(loaded.lastPlayedDay).toEqual({ 'flash-frame': today + 1000 });
    expect(settleClock(loaded, NOW).lastPlayedDay).toEqual({ 'flash-frame': today });
  });
});
