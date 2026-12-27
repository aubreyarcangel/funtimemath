import { describe, expect, it } from 'vitest';
import { createChildState, createMemoryStorage, serialize, type KeyValueStorage, type ProfileId } from '../engine';
import { emptyCollection, serializeCollection } from '../rewards';
import { ROSTER_KEY, cleanNickname, createRoster } from './roster';
import { nicknameProblem } from './profile-view';

const listed = (s: KeyValueStorage) => createRoster(() => s).list().map((p) => p.nickname);
const withKeys = (...entries: [string, string][]) => {
  const s = createMemoryStorage();
  for (const [k, v] of entries) s.setItem(k, v);
  return s;
};
const BLUE = { nickname: 'Blue', world: 'unicorns', grade: '1' } as const;

describe('which profiles a device has', () => {
  it('a new device has none', () => {
    expect(listed(createMemoryStorage())).toEqual([]);
  });

  it.each<[string, [string, string]]>([
    ['only Rex’s progress', ['funtimemath:profile:rex', serialize(createChildState('rex'))]],
    ['only Sparkle’s progress', ['funtimemath:profile:sparkle', serialize(createChildState('sparkle'))]],
    ['only a collection', ['funtimemath:collection:sparkle', serializeCollection(emptyCollection('sparkle'))]],
    ['progress that cannot be read', ['funtimemath:profile:rex', '{not json']],
    ['only progress set aside earlier', ['funtimemath:profile:rex.corrupt.1', '{not json']],
    ['only a collection set aside earlier', ['funtimemath:collection:rex.corrupt.1', '???']],
    ['an empty text', ['funtimemath:profile:rex', '']],
  ])('a device with %s keeps both, and still does after a profile is made', (_what, entry) => {
    const s = withKeys(entry);
    expect(listed(s)).toEqual(['Rex', 'Sparkle']);
    expect(createRoster(() => s).create(BLUE)).toBe('saved');
    expect(listed(s)).toEqual(['Rex', 'Sparkle', 'Blue']);
    expect(s.getItem(entry[0])).toBe(entry[1]);
  });

  it('storage out of reach keeps both, and says a new profile was not saved', () => {
    const blocked = createRoster(() => {
      throw new Error('SecurityError');
    });
    expect(blocked.list().map((p) => p.nickname)).toEqual(['Rex', 'Sparkle']);
    expect(blocked.create(BLUE)).toBe('not-saved');
    const unreadable = { ...createMemoryStorage(), getItem: () => { throw new Error('no'); } };
    expect(listed(unreadable)).toEqual(['Rex', 'Sparkle']);
  });

  it('a made profile alone never brings Rex or Sparkle', () => {
    const s = createMemoryStorage();
    createRoster(() => s).create(BLUE);
    s.setItem('funtimemath:profile:p1', serialize(createChildState('p1', '1')));
    expect(createRoster(() => s).list()).toEqual([{ id: 'p1', nickname: 'Blue', made: { id: 'p1', ...BLUE }, renamed: false }]);
  });
});

describe('deleting', () => {
  const full = () => {
    const s = createMemoryStorage();
    for (const id of ['rex', 'sparkle', 'p1', 'p2'] as ProfileId[]) {
      s.setItem(`funtimemath:profile:${id}`, serialize(createChildState(id)));
      s.setItem(`funtimemath:collection:${id}`, serializeCollection(emptyCollection(id)));
      s.setItem(`funtimemath:profile:${id}.corrupt.1`, 'old');
    }
    s.setItem(ROSTER_KEY, JSON.stringify({ version: 1, next: 3, made: [{ id: 'p1', nickname: 'Blue', world: 'unicorns', grade: 'K' }, { id: 'p2', nickname: 'Green', world: 'dinosaurs', grade: 'K' }], kept: true, deleted: [], names: {} }));
    return s;
  };
  const left = (s: KeyValueStorage, id: string) => [`profile:${id}`, `collection:${id}`, `profile:${id}.corrupt.1`].filter((k) => s.getItem(`funtimemath:${k}`) !== null).length;

  it.each(['rex', 'sparkle', 'p1', 'p2'] as ProfileId[])('%s goes with all that is saved for it, and every other one stays', (id) => {
    const s = full();
    expect(createRoster(() => s).remove(id)).toBe('saved');
    expect(createRoster(() => s).list().map((p) => p.id)).toEqual((['rex', 'sparkle', 'p1', 'p2'] as ProfileId[]).filter((x) => x !== id));
    for (const x of ['rex', 'sparkle', 'p1', 'p2']) expect(left(s, x), x).toBe(x === id ? 0 : 3);
  });

  it('Rex deleted stays deleted, and Sparkle stays even with nothing saved for either', () => {
    const s = withKeys(['funtimemath:profile:rex', serialize(createChildState('rex'))]);
    createRoster(() => s).remove('rex');
    expect(listed(s)).toEqual(['Sparkle']);
    createRoster(() => s).create(BLUE);
    s.setItem('funtimemath:profile:sparkle', serialize(createChildState('sparkle')));
    expect(listed(s)).toEqual(['Sparkle', 'Blue']);
    createRoster(() => s).remove('sparkle');
    createRoster(() => s).remove('p1');
    expect(listed(s)).toEqual([]);
  });

  it('removes nothing when the record cannot be written', () => {
    const s = full();
    const refusing = { ...s, getItem: (k: string) => s.getItem(k), removeItem: (k: string) => s.removeItem(k), setItem: () => { throw new Error('QuotaExceededError'); } };
    expect(createRoster(() => refusing).remove('p1')).toBe('not-saved');
    expect(left(s, 'p1')).toBe(3);
  });

  it('a deleted profile’s number is never given to another child', () => {
    const s = createMemoryStorage();
    const r = createRoster(() => s);
    r.create(BLUE);
    r.remove('p1');
    r.create(BLUE);
    expect(r.list().map((p) => p.id)).toEqual(['p2']);
  });
});

describe('the record itself', () => {
  it('a new profile never takes a number that has saves left under it', () => {
    const s = withKeys(['funtimemath:profile:p1', serialize(createChildState('p1'))]);
    createRoster(() => s).create(BLUE);
    expect(createRoster(() => s).list().map((p) => p.id)).toEqual(['p2']);
  });

  it('is found again however often it is damaged', () => {
    const s = createMemoryStorage();
    for (const n of [1, 2, 3]) {
      s.setItem(ROSTER_KEY, '{broken');
      createRoster(() => s).create({ ...BLUE, nickname: `Blue ${n}` });
      s.setItem(`funtimemath:profile:p${n}`, serialize(createChildState(`p${n}`)));
    }
    s.setItem(ROSTER_KEY, '{broken');
    expect(createRoster(() => s).list().map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
  });

  it('a newer app’s record in a shape this one cannot read is left alone', () => {
    const s = withKeys([ROSTER_KEY, '{"version":2,"profiles":{}}']);
    expect(createRoster(() => s).create(BLUE)).toBe('not-saved');
    expect(s.getItem(ROSTER_KEY)).toBe('{"version":2,"profiles":{}}');
  });

  it('an entry with no nickname is still shown', () => {
    expect(listed(withKeys([ROSTER_KEY, JSON.stringify({ version: 1, made: [{ id: 'p4' }] })]))).toEqual(['Player 4']);
  });

  it('a record that cannot be read is kept aside, and made profiles are found again by their saves, in their own world', () => {
    const s = withKeys(
      [ROSTER_KEY, '{broken'],
      ['funtimemath:profile:p2', serialize(createChildState('p2'))],
      ['funtimemath:collection:p3', JSON.stringify({ version: 2, profileId: 'p3', hatchlings: [{ creatureId: 'glimmer', day: 1, game: 'flash-frame' }], mastery: [], constellations: [] })],
    );
    const r = createRoster(() => s);
    expect(r.list().map((p) => [p.nickname, p.made!.world])).toEqual([['Player 2', 'dinosaurs'], ['Player 3', 'unicorns']]);
    expect(r.rename('p2', 'Blue')).toBe('saved');
    expect(listed(s)).toEqual(['Blue', 'Player 3']);
    expect(s.getItem(`${ROSTER_KEY}.corrupt.1`)).toBe('{broken');
  });

  it('a newer app’s record is shown and never written over', () => {
    const text = JSON.stringify({ version: 2, next: 2, made: [{ id: 'p1', nickname: 'Blue', world: 'unicorns', grade: '2' }], kept: false });
    const s = withKeys([ROSTER_KEY, text]);
    expect(listed(s)).toEqual(['Blue']);
    expect(createRoster(() => s).rename('p1', 'Green')).toBe('not-saved');
    expect(createRoster(() => s).remove('p1')).toBe('not-saved');
    expect(s.getItem(ROSTER_KEY)).toBe(text);
  });
});

it('nicknames: trimmed, at most 12 letters, not empty and not one already used', () => {
  expect(cleanNickname('  Big   Blue ')).toBe('Big Blue');
  expect(cleanNickname('abcdefghijklmnop')).toBe('abcdefghijkl');
  expect(nicknameProblem('   ', [])).toBe('Type a nickname first.');
  expect(nicknameProblem(' rex', ['Rex'])).toMatch(/already a profile called Rex/);
  expect(nicknameProblem('Blue', ['Rex'])).toBeNull();
});
