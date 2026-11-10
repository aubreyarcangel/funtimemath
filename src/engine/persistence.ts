/**
 * Saving progress on the device (docs/adr/0004): versioned JSON, a migrate
 * step, and a small storage-adapter interface. One save per profile.
 */
import { isSkillId, type SkillId } from './skills';
import { CURRENT_VERSION, ensureSkills, isProfileId, type ChildState, type ProfileId, type SkillRecord } from './state';

type Json = Record<string, unknown>;
export type Migration = (save: Json) => Json;

/**
 * Migrations keyed by the version they upgrade *from*. Each must return a save
 * whose `version` is one higher. Empty while only version 1 exists.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {};

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Upgrade a raw save to `target`, one migration at a time. */
export function runMigrations(
  raw: unknown,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  target: number = CURRENT_VERSION,
): Json {
  if (!isObject(raw)) throw new Error('save is not an object');
  let save = raw;
  if (typeof save.version !== 'number' || !Number.isInteger(save.version)) {
    throw new Error('save has no version');
  }
  if (save.version > target) {
    throw new Error(`save version ${save.version} is newer than this app (${target})`);
  }
  while ((save.version as number) < target) {
    const from = save.version as number;
    const step = migrations[from];
    if (!step) throw new Error(`no migration from version ${from}`);
    save = step(save);
    if (save.version !== from + 1) throw new Error(`migration from ${from} did not reach ${from + 1}`);
  }
  return save;
}

/** Turn any stored save into a current ChildState, or throw. */
export function migrate(raw: unknown): ChildState {
  const save = runMigrations(raw);
  if (!isProfileId(save.profileId)) throw new Error('save has an unknown profile');
  if (save.grade !== 'K' && save.grade !== '1') throw new Error('save has an unknown grade');
  if (!isObject(save.skills)) throw new Error('save has no skills');
  const skills: Partial<Record<SkillId, SkillRecord>> = {};
  for (const [id, rec] of Object.entries(save.skills)) {
    if (isSkillId(id)) skills[id] = rec as SkillRecord;
  }
  const state: ChildState = {
    version: CURRENT_VERSION,
    profileId: save.profileId,
    grade: save.grade,
    skills,
    itemDrops: Array.isArray(save.itemDrops) ? (save.itemDrops as ChildState['itemDrops']) : [],
    sessionsFinished: typeof save.sessionsFinished === 'number' ? save.sessionsFinished : 0,
    lastSessionDay: typeof save.lastSessionDay === 'number' ? save.lastSessionDay : null,
  };
  // Fill in skills and stages added to the skill map since the save was written.
  return ensureSkills(state);
}

export function serialize(state: ChildState): string {
  return JSON.stringify(state);
}

export function deserialize(json: string): ChildState {
  return migrate(JSON.parse(json) as unknown);
}

export interface StorageAdapter {
  load(profileId: ProfileId): ChildState | null;
  save(state: ChildState): void;
}

/** The part of the Web Storage API the adapter uses. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function profileKey(profileId: ProfileId, prefix = 'funtimemath'): string {
  return `${prefix}:profile:${profileId}`;
}

/** Saves to localStorage (or any Storage-like object), one key per profile. */
export function createLocalStorageAdapter(
  storage: KeyValueStorage = globalThis.localStorage,
  prefix = 'funtimemath',
): StorageAdapter {
  return {
    load(profileId) {
      const json = storage.getItem(profileKey(profileId, prefix));
      if (json === null) return null;
      const state = deserialize(json);
      if (state.profileId !== profileId) throw new Error(`save under ${profileId} belongs to profile ${state.profileId}`);
      return state;
    },
    save(state) {
      storage.setItem(profileKey(state.profileId, prefix), serialize(state));
    },
  };
}

/** In-memory adapter, for tests and previews. */
export function createMemoryAdapter(): StorageAdapter {
  const saves = new Map<ProfileId, string>();
  return {
    load: (profileId) => {
      const json = saves.get(profileId);
      return json === undefined ? null : deserialize(json);
    },
    save: (state) => void saves.set(state.profileId, serialize(state)),
  };
}
