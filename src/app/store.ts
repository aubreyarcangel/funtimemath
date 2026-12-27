/**
 * Opening and saving a profile's skill model and collection, following the
 * engine's throw contract (docs/engine.md, Persistence).
 */
import {
  SaveLoadError,
  createChildState,
  settleClock,
  type ChildState,
  type Grade,
  type ProfileId,
  type StorageAdapter,
} from '../engine';
import { CollectionLoadError, emptyCollection, type Collection, type CollectionStore } from '../rewards';

export type OpenResult =
  /** `canSave` is false when storage could not be read: playing from memory must not overwrite what is there. */
  | { readonly kind: 'ready'; readonly state: ChildState; readonly canSave: boolean }
  /** A save from a newer app: leave it alone and do not play this profile. */
  | { readonly kind: 'newer-version' };

/** `startGrade`: the grade of a profile with nothing saved yet. */
export function openProfile(profileId: ProfileId, adapter: StorageAdapter, now: number, startGrade?: Grade): OpenResult {
  let loaded: ChildState | null;
  try {
    loaded = adapter.load(profileId);
  } catch (e) {
    if (e instanceof SaveLoadError) {
      if (e.reason === 'newer-version') return { kind: 'newer-version' };
      // unreadable, corrupt, wrong-profile: keep the text aside and start fresh.
      try {
        adapter.quarantine(profileId);
      } catch {
        return { kind: 'ready', state: settleClock(createChildState(profileId, startGrade), now), canSave: false };
      }
      return { kind: 'ready', state: settleClock(createChildState(profileId, startGrade), now), canSave: true };
    }
    // Storage cannot be reached at all.
    return { kind: 'ready', state: settleClock(createChildState(profileId, startGrade), now), canSave: false };
  }
  return { kind: 'ready', state: settleClock(loaded ?? createChildState(profileId, startGrade), now), canSave: true };
}

/** Run a save; a throw (quota, blocked storage) is swallowed so play carries on from memory. */
export function saveQuietly(save: () => void): boolean {
  try {
    save();
    return true;
  } catch {
    return false;
  }
}

export interface OpenCollection {
  readonly collection: Collection;
  readonly canSave: boolean;
}

export function openCollection(profileId: ProfileId, store: CollectionStore): OpenCollection {
  try {
    return { collection: store.load(profileId) ?? emptyCollection(profileId), canSave: true };
  } catch (e) {
    if (e instanceof CollectionLoadError && e.reason !== 'newer-version') {
      const moved = saveQuietly(() => store.quarantine(profileId));
      return { collection: emptyCollection(profileId), canSave: moved };
    }
    // A newer app's collection, or storage out of reach: never overwrite it.
    return { collection: emptyCollection(profileId), canSave: false };
  }
}
