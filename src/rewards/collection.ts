/**
 * The collection: eggs, hatchlings, mastery creatures and constellations (docs/adr/0008, docs/adr/0012).
 *
 * Fed only by engine events: every `sessionFinished` hatches an egg into the
 * next hatchling and earns the next constellation (constellations.ts), and every
 * `skillMastered` brings a mastery creature (once per skill). It only ever grows. It takes no score, speed or volume input, and
 * nothing escalates: which hatchling comes next depends only on which have
 * hatched (the first in the roster not yet hatched, else by how many have).
 * Creature ids come from the theme as a plain roster, so this module
 * imports no theme.
 *
 * Saved separately from the engine save, one versioned key per profile.
 */
import type { EngineEvent, GameId, KeyValueStorage, ProfileId, SkillId } from '../engine';
import { CONSTELLATION_ORDER, nextConstellation } from './constellations';

/** 2 since issue #117 (constellations); a version 1 save is read as one with none. */
export const COLLECTION_VERSION = 2;

export interface Hatched {
  readonly creatureId: string;
  readonly day: number;
  readonly game: GameId;
}

export interface MasteryReward {
  readonly skill: SkillId;
  readonly creatureId: string;
  readonly day: number;
  /**
   * The creature has been shown on a rest card. It is earned (and saved) the
   * moment the engine says so; if the child leaves before a rest card, it waits
   * here and appears on the profile's next rest card.
   */
  readonly shown: boolean;
}

export interface Collection {
  readonly version: typeof COLLECTION_VERSION;
  readonly profileId: ProfileId;
  /** One per finished session, oldest first. */
  readonly hatchlings: readonly Hatched[];
  /** One per mastered skill, oldest first. */
  readonly mastery: readonly MasteryReward[];
  /** One constellation id per finished session, oldest first; nothing else about it is kept. */
  readonly constellations: readonly string[];
}

/** Creature ids in the order they are earned, from the theme; and the constellations' (the roster's own by default). */
export interface Roster {
  readonly hatchlings: readonly string[];
  readonly mastery: readonly string[];
  readonly constellations?: readonly string[];
}

export interface Earned {
  readonly hatchlings: readonly Hatched[];
  readonly mastery: readonly MasteryReward[];
  readonly constellations: readonly string[];
}

export function emptyCollection(profileId: ProfileId): Collection {
  return { version: COLLECTION_VERSION, profileId, hatchlings: [], mastery: [], constellations: [] };
}

const pickInOrder = (ids: readonly string[], i: number): string => ids[i % ids.length] ?? 'unknown';

/**
 * The next hatchling: the first in the roster not yet hatched, so creatures added
 * to the end of a roster hatch next, in order, even for a save whose eggs had
 * already gone round (issue #19). Once every one has hatched, the roster goes round
 * by how many have hatched. For a collection hatched in roster order with none
 * added since, that is the same creature as going by count alone.
 */
function nextHatchling(ids: readonly string[], hatched: readonly Hatched[]): string {
  const have = new Set(hatched.map((h) => h.creatureId));
  return ids.find((id) => !have.has(id)) ?? pickInOrder(ids, hatched.length);
}

export function applyEvents(
  collection: Collection,
  events: readonly EngineEvent[],
  roster: Roster,
): { readonly collection: Collection; readonly earned: Earned } {
  const hatchlings = [...collection.hatchlings];
  const mastery = [...collection.mastery];
  const constellations = [...collection.constellations];
  const earned: { hatchlings: Hatched[]; mastery: MasteryReward[]; constellations: string[] } = { hatchlings: [], mastery: [], constellations: [] };
  for (const e of events) {
    if (e.type === 'sessionFinished') {
      const h: Hatched = { creatureId: nextHatchling(roster.hatchlings, hatchlings), day: e.day, game: e.game };
      hatchlings.push(h);
      earned.hatchlings.push(h);
      const star = nextConstellation(roster.constellations ?? CONSTELLATION_ORDER, constellations);
      constellations.push(star);
      earned.constellations.push(star);
    } else if (e.type === 'skillMastered' && !mastery.some((m) => m.skill === e.skill)) {
      const m: MasteryReward = { skill: e.skill, creatureId: pickInOrder(roster.mastery, mastery.length), day: e.day, shown: false };
      mastery.push(m);
      earned.mastery.push(m);
    }
  }
  return { collection: { ...collection, hatchlings, mastery, constellations }, earned };
}

/** Mastery creatures earned but not yet shown on a rest card, oldest first. */
export function unshownMastery(collection: Collection): readonly MasteryReward[] {
  return collection.mastery.filter((m) => !m.shown);
}

/** Record that these skills' mastery creatures have been shown. Nothing is removed. */
export function markMasteryShown(collection: Collection, skills: readonly SkillId[]): Collection {
  return { ...collection, mastery: collection.mastery.map((m) => (skills.includes(m.skill) ? { ...m, shown: true } : m)) };
}

// ---- Saves

export type CollectionErrorReason = 'unreadable' | 'corrupt' | 'newer-version' | 'wrong-profile';

export class CollectionLoadError extends Error {
  override readonly name = 'CollectionLoadError';
  constructor(
    readonly reason: CollectionErrorReason,
    message: string,
  ) {
    super(message);
  }
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isDay = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

export function serializeCollection(c: Collection): string {
  return JSON.stringify(c);
}

/** Parse a stored collection. An unusable save throws CollectionLoadError; see readCollection for damaged constellations. */
export function parseCollection(json: string, profileId: ProfileId): Collection {
  return readCollection(json, profileId).collection;
}

/**
 * Read a stored collection. A malformed hatchling or mastery creature, or a list of them that is not a list, makes
 * it corrupt (it throws CollectionLoadError, and the app sets the whole text aside: Interpretation 18). Damaged
 * constellations do not: the damaged entries are left out, everything else is kept, and `damaged` says so, so the
 * store can keep the text aside first (Interpretation 65). A version 1 save has no constellations.
 */
export function readCollection(json: string, profileId: ProfileId): { readonly collection: Collection; readonly damaged: boolean } {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new CollectionLoadError('unreadable', 'collection is not valid JSON');
  }
  if (!isObject(raw) || typeof raw.version !== 'number') throw new CollectionLoadError('corrupt', 'collection has no version');
  if (raw.version > COLLECTION_VERSION) throw new CollectionLoadError('newer-version', 'collection is from a newer app');
  if (raw.version !== COLLECTION_VERSION && raw.version !== 1) throw new CollectionLoadError('corrupt', 'collection has an unknown version');
  if (raw.profileId !== profileId) throw new CollectionLoadError('wrong-profile', 'collection belongs to another profile');
  // A missing list is filled in. A present but malformed one is corrupt: never silently emptied.
  const list = (v: unknown, what: string): unknown[] => {
    if (v === undefined) return [];
    if (!Array.isArray(v)) throw new CollectionLoadError('corrupt', `collection ${what} is not a list`);
    return v;
  };
  const hatchlings = list(raw.hatchlings, 'hatchlings').map((h) => {
    if (isObject(h) && typeof h.creatureId === 'string' && isDay(h.day) && typeof h.game === 'string') return h as unknown as Hatched;
    throw new CollectionLoadError('corrupt', 'collection has a malformed hatchling');
  });
  const mastery = list(raw.mastery, 'mastery').map((m) => {
    const shownOk = !isObject(m) || m.shown === undefined || typeof m.shown === 'boolean';
    if (isObject(m) && typeof m.creatureId === 'string' && isDay(m.day) && typeof m.skill === 'string' && shownOk) {
      return m as unknown as MasteryReward;
    }
    throw new CollectionLoadError('corrupt', 'collection has a malformed mastery creature');
  });
  // Version 1 had no constellations: no flight had been flown. A missing list is filled in; a damaged one is mended.
  const stored = raw.version === 1 ? [] : (raw.constellations ?? []);
  const constellations = Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : [];
  const damaged = !Array.isArray(stored) || constellations.length !== stored.length;
  return {
    collection: {
      version: COLLECTION_VERSION,
      profileId,
      hatchlings: hatchlings.map(({ creatureId, day, game }) => ({ creatureId, day, game })),
      // A save from before `shown` existed was shown at the time.
      mastery: mastery.map(({ skill, creatureId, day, shown }) => ({ skill, creatureId, day, shown: shown ?? true })),
      constellations,
    },
    damaged,
  };
}

export interface CollectionStore {
  /**
   * Null when there is no save. Throws CollectionLoadError for an unusable one. Damaged constellations are mended:
   * the stored text is first kept under `<key>.corrupt.<n>`, then the mended collection is saved in its place
   * (either write may fail, quietly; the collection is still returned).
   */
  load(profileId: ProfileId): Collection | null;
  /** Throws whatever the storage throws (quota, blocked storage). */
  save(c: Collection): void;
  /** Copy the stored text to `<key>.corrupt.<n>` (next free n), clear the key, and return the key used. */
  quarantine(profileId: ProfileId): string | null;
}

export function collectionKey(profileId: ProfileId, prefix = 'funtimemath'): string {
  return `${prefix}:collection:${profileId}`;
}

export function createCollectionStore(getStorage: () => KeyValueStorage, prefix = 'funtimemath'): CollectionStore {
  return {
    load(profileId) {
      const storage = getStorage();
      const key = collectionKey(profileId, prefix);
      const json = storage.getItem(key);
      if (json === null) return null;
      const { collection, damaged } = readCollection(json, profileId);
      if (damaged) {
        try {
          storage.setItem(freeCorruptKey(storage, key), json);
          storage.setItem(key, serializeCollection(collection));
        } catch {
          // Storage full or blocked: the collection is still opened; its next save mends it.
        }
      }
      return collection;
    },
    save(c) {
      getStorage().setItem(collectionKey(c.profileId, prefix), serializeCollection(c));
    },
    quarantine(profileId) {
      const storage = getStorage();
      const key = collectionKey(profileId, prefix);
      const json = storage.getItem(key);
      if (json === null) return null;
      const aside = freeCorruptKey(storage, key);
      storage.setItem(aside, json);
      storage.removeItem(key);
      return aside;
    },
  };
}

/** `<key>.corrupt.<n>`, the first n not already used, so nothing set aside earlier is ever overwritten. */
function freeCorruptKey(storage: KeyValueStorage, key: string): string {
  let n = 1;
  while (storage.getItem(`${key}.corrupt.${n}`) !== null) n++;
  return `${key}.corrupt.${n}`;
}
