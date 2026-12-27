/**
 * Which profiles this device has: the ones a grown-up made here, and Rex and Sparkle where they were already
 * (ADR 0013; docs/app/77-creating-renaming-and-deleting-profiles.md). One small record beside the saves, holding a
 * nickname, a world and a starting grade for each. Progress and rewards stay in each profile's own two saves.
 *
 * Rex and Sparkle came with the app before profiles could be made. A device with any save of either keeps both,
 * and a save that cannot be read, or storage out of reach, counts as a save: the app never takes it for a new
 * device. Only a grown-up's delete removes one, and the record remembers it.
 */
import { collectionKey } from '../rewards';
import { WORLDS, rosterFor } from './profiles';
import { GRADES, isBuiltInId, isProfileId, profileKey, type BuiltInId, type Grade, type KeyValueStorage, type ProfileId } from '../engine';

export const ROSTER_KEY = 'funtimemath:profiles';
const ROSTER_VERSION = 1;
export const NICKNAME_MAX = 12;
const BUILT_IN: readonly BuiltInId[] = ['rex', 'sparkle'];
const BUILT_IN_NAMES: Readonly<Record<BuiltInId, string>> = { rex: 'Rex', sparkle: 'Sparkle' };
/** How far to look for made profiles' saves when their record is lost. */
const RECOVER_UP_TO = 200;

export type WorldId = 'dinosaurs' | 'unicorns';
export const WORLD_IDS: readonly WorldId[] = ['dinosaurs', 'unicorns'];

export interface MadeProfile {
  readonly id: ProfileId;
  readonly nickname: string;
  readonly world: WorldId;
  /** The grade a grown-up picked. Once played, the grade in the profile's own save is the one that counts. */
  readonly grade: Grade;
}

/** A profile to show: `builtIn` for Rex and Sparkle; `renamed` when a grown-up changed one of those two names. */
export interface ListedProfile {
  readonly id: ProfileId;
  readonly nickname: string;
  readonly made: MadeProfile | null;
  readonly renamed: boolean;
}

interface Stored {
  readonly version: number;
  /** The number the next made profile gets. Never reused, so a deleted profile's id cannot come back as another child. */
  readonly next: number;
  readonly made: readonly MadeProfile[];
  /** Rex and Sparkle were on this device when the record was last written. */
  readonly kept: boolean;
  readonly deleted: readonly BuiltInId[];
  readonly names: Partial<Readonly<Record<BuiltInId, string>>>;
}

const EMPTY: Stored = { version: ROSTER_VERSION, next: 1, made: [], kept: false, deleted: [], names: {} };

/** Trimmed, with single spaces, and no longer than a name tag holds. */
export function cleanNickname(text: string): string {
  // By code point, so a plain emoji is never cut in half.
  return Array.from(text.replace(/\s+/g, ' ').trim()).slice(0, NICKNAME_MAX).join('').trim();
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const madeId = (n: number): ProfileId => `p${n}`;
const madeNumber = (id: ProfileId) => Number(id.slice(1));

function readMade(raw: unknown): MadeProfile | null {
  if (!isObject(raw) || !isProfileId(raw.id) || isBuiltInId(raw.id)) return null;
  // An entry with a part missing is still a child's profile: fill it in rather than hide their progress.
  const nickname = typeof raw.nickname === 'string' ? cleanNickname(raw.nickname) : '';
  return {
    id: raw.id,
    nickname: nickname || `Player ${madeNumber(raw.id)}`,
    world: WORLD_IDS.find((w) => w === raw.world) ?? 'dinosaurs',
    grade: GRADES.find((g) => g === raw.grade) ?? 'K',
  };
}

/** The record from its text, or null when it cannot be read. */
function parse(text: string): Stored | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw) || typeof raw.version !== 'number' || !Array.isArray(raw.made)) return null;
  const made = raw.made.map(readMade).filter((p): p is MadeProfile => p !== null);
  const unique = made.filter((p, i) => made.findIndex((q) => q.id === p.id) === i);
  const names = isObject(raw.names) ? raw.names : {};
  return {
    version: raw.version,
    next: Math.max(typeof raw.next === 'number' && Number.isInteger(raw.next) ? raw.next : 1, 1, ...unique.map((p) => madeNumber(p.id) + 1)),
    made: unique,
    kept: raw.kept === true,
    deleted: Array.isArray(raw.deleted) ? BUILT_IN.filter((id) => (raw.deleted as unknown[]).includes(id)) : [],
    names: Object.fromEntries(BUILT_IN.flatMap((id) => (typeof names[id] === 'string' && cleanNickname(names[id]) ? [[id, cleanNickname(names[id])]] : []))),
  };
}

/** Written by a newer app, whatever else it holds. */
function isNewer(text: string): boolean {
  try {
    const raw: unknown = JSON.parse(text);
    return isObject(raw) && typeof raw.version === 'number' && raw.version > ROSTER_VERSION;
  } catch {
    return false;
  }
}

/** Every key a profile's saves can be under, copies set aside included. */
function keysOf(storage: KeyValueStorage, id: ProfileId): string[] {
  return [profileKey(id), collectionKey(id)].flatMap((key) => {
    const keys = [key];
    for (let n = 1; storage.getItem(`${key}.corrupt.${n}`) !== null; n++) keys.push(`${key}.corrupt.${n}`);
    return keys;
  });
}
const hasSave = (storage: KeyValueStorage, id: ProfileId) => keysOf(storage, id).some((key) => storage.getItem(key) !== null);

/** The world a profile's saved creatures live in, or dinosaurs when it has none. */
function worldOf(storage: KeyValueStorage, id: ProfileId): WorldId {
  const text = storage.getItem(collectionKey(id)) ?? '';
  const lives = (w: WorldId) => Object.values(rosterFor(WORLDS[w].theme)).some((ids: readonly string[]) => ids.some((c) => text.includes(`"${c}"`)));
  return WORLD_IDS.find(lives) ?? 'dinosaurs';
}

/** The record is lost: find made profiles by their saves. Their nicknames are gone, so a grown-up can give new ones. */
function recover(storage: KeyValueStorage): Stored {
  const made: MadeProfile[] = [];
  for (let n = 1; n <= RECOVER_UP_TO; n++) {
    const id = madeId(n);
    if (hasSave(storage, id)) made.push({ id, nickname: `Player ${n}`, world: worldOf(storage, id), grade: 'K' });
  }
  return { ...EMPTY, made, next: Math.max(0, ...made.map((p) => madeNumber(p.id))) + 1 };
}

export type SaveProfile = 'saved' | 'not-saved';

export interface RosterStore {
  /** Every profile to show, Rex and Sparkle first. Empty only on a new device, or when all have been deleted. */
  list(): readonly ListedProfile[];
  create(p: { readonly nickname: string; readonly world: WorldId; readonly grade: Grade }): SaveProfile;
  rename(id: ProfileId, nickname: string): SaveProfile;
  /** Removes the profile and everything saved for it. Nothing is removed when the record cannot be written. */
  remove(id: ProfileId): SaveProfile;
}

export function createRoster(getStorage: () => KeyValueStorage): RosterStore {
  /** Throws what the storage throws. */
  const read = (storage: KeyValueStorage): Stored => {
    const text = storage.getItem(ROSTER_KEY);
    const stored = text === null ? EMPTY : (parse(text) ?? recover(storage));
    // Any save of either of the two, readable or not, keeps both.
    return stored.kept || !BUILT_IN.some((id) => hasSave(storage, id)) ? stored : { ...stored, kept: true };
  };
  /** Read, change and write in one go, so another tab's change is not lost. */
  const change = (f: (s: Stored, storage: KeyValueStorage) => Stored): SaveProfile => {
    try {
      const storage = getStorage();
      const text = storage.getItem(ROSTER_KEY);
      // A newer app's record is shown but never written over.
      if (text !== null && isNewer(text)) return 'not-saved';
      const now = read(storage);
      if (text !== null && parse(text) === null) {
        let n = 1;
        while (storage.getItem(`${ROSTER_KEY}.corrupt.${n}`) !== null) n++;
        storage.setItem(`${ROSTER_KEY}.corrupt.${n}`, text);
      }
      storage.setItem(ROSTER_KEY, JSON.stringify(f(now, storage)));
      return 'saved';
    } catch {
      return 'not-saved';
    }
  };
  return {
    list() {
      let s: Stored;
      try {
        s = read(getStorage());
      } catch {
        s = { ...EMPTY, kept: true };
      }
      const builtIn = s.kept ? BUILT_IN.filter((id) => !s.deleted.includes(id)) : [];
      return [
        ...builtIn.map((id) => ({ id, nickname: s.names[id] ?? BUILT_IN_NAMES[id], made: null, renamed: s.names[id] !== undefined && s.names[id] !== BUILT_IN_NAMES[id] })),
        ...s.made.map((made) => ({ id: made.id, nickname: made.nickname, made, renamed: false })),
      ];
    },
    create: ({ nickname, world, grade }) =>
      change((s, storage) => {
        let n = s.next;
        // Saves left under an unlisted number belong to someone else.
        while (hasSave(storage, madeId(n))) n++;
        return { ...s, next: n + 1, made: [...s.made, { id: madeId(n), nickname: cleanNickname(nickname), world, grade }] };
      }),
    rename: (id, nickname) =>
      change((s) =>
        isBuiltInId(id)
          ? { ...s, names: { ...s.names, [id]: cleanNickname(nickname) } }
          : { ...s, made: s.made.map((p) => (p.id === id ? { ...p, nickname: cleanNickname(nickname) } : p)) },
      ),
    remove(id) {
      // The record first: a profile that is no longer listed must never be one whose delete was refused.
      const done = change((s) => (isBuiltInId(id) ? { ...s, deleted: [...new Set([...s.deleted, id])] } : { ...s, made: s.made.filter((p) => p.id !== id) }));
      if (done === 'saved') {
        try {
          const storage = getStorage();
          for (const key of keysOf(storage, id)) storage.removeItem(key);
        } catch {
          // It is gone from the list; what is left is never shown, and its number is never given out again.
        }
      }
      return done;
    },
  };
}
