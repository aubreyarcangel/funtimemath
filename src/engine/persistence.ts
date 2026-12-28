/**
 * Saving progress on the device (docs/adr/0004): versioned JSON, a migrate
 * step that validates and normalises every record, and a small
 * storage-adapter interface. One save per profile.
 */
import { DEFAULTS } from './config';
import { factKey, factsForSkill } from './items';
import { GAMES, GRADES, SKILLS, STAGES, getSkill, isEarlierGrade, isSkillId, type GameId, type Grade, type SkillDef, type SkillId, type Stage } from './skills';
import { settlePlacement } from './record';
import {
  CURRENT_VERSION,
  placementTrackStage,
  ensureSkills,
  isProfileId,
  newStageRecord,
  withMarks,
  type ChildState,
  type ItemDrop,
  type PlacementRecord,
  type ProfileId,
  type SkillMark,
  type SkillMarks,
  type SkillRecord,
  type StageRecord,
  type StageStatus,
} from './state';

type Json = Record<string, unknown>;
export type Migration = (save: Json) => Json;

/**
 * Why a save could not be used.
 * - unreadable: not JSON.
 * - corrupt: JSON, but not a usable save (no version, unknown profile or grade, no skills).
 * - newer-version: written by a newer app; leave it alone and update the app.
 * - wrong-profile: a save for another profile stored under this profile's key.
 */
export type SaveErrorReason = 'unreadable' | 'corrupt' | 'newer-version' | 'wrong-profile';

/** Thrown for a save that cannot be loaded. `raw` holds the stored text when known, for quarantine. */
export class SaveLoadError extends Error {
  override readonly name = 'SaveLoadError';
  constructor(
    readonly reason: SaveErrorReason,
    message: string,
    readonly raw: string | null = null,
  ) {
    super(message);
  }
}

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
  if (!isObject(raw)) throw new SaveLoadError('corrupt', 'save is not an object');
  let save = raw;
  if (typeof save.version !== 'number' || !Number.isInteger(save.version)) {
    throw new SaveLoadError('corrupt', 'save has no version');
  }
  if (save.version > target) {
    throw new SaveLoadError('newer-version', `save version ${save.version} is newer than this app (${target})`);
  }
  while ((save.version as number) < target) {
    const from = save.version as number;
    const step = migrations[from];
    if (!step) throw new SaveLoadError('corrupt', `no migration from version ${from}`);
    save = step(save);
    if (save.version !== from + 1) throw new SaveLoadError('corrupt', `migration from ${from} did not reach ${from + 1}`);
  }
  return save;
}

// ---- Field normalisers: keep a valid value, otherwise the new-record default.

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const intOr = (v: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number =>
  isInt(v) && v >= min && v <= max ? v : fallback;
const dayOrNull = (v: unknown): number | null => (isInt(v) ? v : null);
const bools = (v: unknown, max: number): boolean[] =>
  Array.isArray(v) ? v.filter((x): x is boolean => typeof x === 'boolean').slice(-max) : [];
const STATUSES: readonly StageStatus[] = ['locked', 'practice', 'awaitingChecks', 'mastered'];

function normaliseStage(raw: unknown, where: string): StageRecord {
  const d = newStageRecord('locked');
  // A stage added to the skill map since the save was written: fill it in.
  if (raw === undefined) return d;
  // Present but malformed would mean guessing at the child's progress: treat the save as corrupt.
  if (!isObject(raw)) throw new SaveLoadError('corrupt', `stage ${where} is not a record`);
  // An unknown status would mean guessing at the child's progress: treat the save as corrupt.
  if (!STATUSES.includes(raw.status as StageStatus)) {
    throw new SaveLoadError('corrupt', `stage ${where} has an unknown status`);
  }
  const progress = raw.checkProgress;
  return {
    status: raw.status as StageStatus,
    window: bools(raw.window, DEFAULTS.windowSize),
    gatePassedEver: typeof raw.gatePassedEver === 'boolean' ? raw.gatePassedEver : d.gatePassedEver,
    gatePassedDay: dayOrNull(raw.gatePassedDay),
    checksPassed: intOr(raw.checksPassed, d.checksPassed, 0, DEFAULTS.checkOffsetsDays.length),
    lastCheckDay: dayOrNull(raw.lastCheckDay),
    checkProgress:
      isObject(progress) && isInt(progress.day) && Array.isArray(progress.results)
        ? { day: progress.day, results: bools(progress.results, DEFAULTS.checkLength - 1) }
        : null,
    masteredDay: dayOrNull(raw.masteredDay),
    slips: intOr(raw.slips, d.slips),
    lastSlipDay: dayOrNull(raw.lastSlipDay),
    flashIndex: intOr(raw.flashIndex, d.flashIndex, 0, DEFAULTS.flashDurationsMs.length - 1),
    flashRecent: bools(raw.flashRecent, Math.max(DEFAULTS.flashStepDown.of, DEFAULTS.flashStepUp.of)),
    scoredAnswers: intOr(raw.scoredAnswers, d.scoredAnswers),
    recentResponseMs: Array.isArray(raw.recentResponseMs)
      ? raw.recentResponseMs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)).slice(-10)
      : [],
  };
}

function normalisePlacement(raw: unknown): PlacementRecord | null {
  if (!isObject(raw)) return null;
  const status = raw.status;
  if (status !== 'pending' && status !== 'passed' && status !== 'failed') return null;
  const track = raw.track;
  return {
    status,
    // Keep every result: a pending set holding a full set is settled after normalising.
    results: status === 'pending' ? bools(raw.results, Infinity) : bools(raw.results, DEFAULTS.placementLength),
    day: dayOrNull(raw.day),
    track: status === 'passed' && (track === 'checks' || track === 'mastered' || track === 'slipped') ? track : null,
  };
}

function normaliseSkill(id: SkillId, raw: unknown): SkillRecord | null {
  if (!isObject(raw)) return null;
  // Missing stages (a skill saved before it had any) are filled in; present but malformed is corrupt.
  if (raw.stages !== undefined && !isObject(raw.stages)) {
    throw new SaveLoadError('corrupt', `skill ${id} has malformed stages`);
  }
  const rawStages = raw.stages ?? {};
  const placement = normalisePlacement(raw.placement);
  const onTrack = placement?.status === 'passed' && placement.track === 'checks';
  const stages: Partial<Record<Stage, StageRecord>> = {};
  for (const stage of getSkill(id).stages) {
    const rec = normaliseStage(rawStages[stage], `${id}/${stage}`);
    // awaitingChecks needs a gate day to schedule checks from. The support stages
    // that follow a placement's check track legitimately have none.
    const followsTrack = onTrack && stage !== placementTrackStage(getSkill(id)) && stage !== 'fast';
    stages[stage] =
      rec.status === 'awaitingChecks' && rec.gatePassedDay === null && !followsTrack
        ? { ...rec, status: 'practice', checksPassed: 0, checkProgress: null }
        : rec;
  }
  return { stages, placement, masteryAwarded: raw.masteryAwarded === true };
}

function normaliseDrops(raw: unknown): ItemDrop[] {
  if (!Array.isArray(raw)) return [];
  const out: ItemDrop[] = [];
  for (const d of raw) {
    if (!isObject(d) || !isSkillId(d.skill) || typeof d.itemKey !== 'string') continue;
    const def = getSkill(d.skill);
    const home = d.homeStage as Stage;
    const shown = d.shownAt as Stage;
    if (!def.stages.includes(home) || !def.stages.includes(shown)) continue;
    if (STAGES.indexOf(shown) >= STAGES.indexOf(home)) continue;
    // The fact is rebuilt from the key, never trusted from the save.
    const fact = factsForSkill(d.skill).find((f) => factKey(f) === d.itemKey);
    if (!fact) continue;
    if (out.some((o) => o.skill === d.skill && o.itemKey === d.itemKey && o.homeStage === home)) continue;
    out.push({ skill: d.skill, itemKey: d.itemKey, fact, homeStage: home, shownAt: shown });
  }
  return out;
}

/** The day number of 9999-12-31, the last day a calendar date can show with a four-digit year. */
export const LAST_DAY = Date.UTC(9999, 11, 31) / 86_400_000;

/**
 * The day each game was last played. A save from before issue #31 has none,
 * so every game loads as never played. Kept: a whole day from 0 (1970-01-01) to
 * LAST_DAY. Dropped (that game loads as never played): an unknown game, or any
 * other value. Load cannot know today; a kept day later than today is written
 * back as today when the profile opens (settleClock, which the app calls on
 * opening a profile in src/app/store.ts), as every other stored day is.
 */
function normaliseLastPlayed(raw: unknown): Partial<Record<GameId, number>> {
  if (!isObject(raw)) return {};
  const out: Partial<Record<GameId, number>> = {};
  for (const game of GAMES) {
    const day = raw[game];
    if (isInt(day) && day >= 0 && day <= LAST_DAY) out[game] = day;
  }
  return out;
}

/**
 * A `grade` mark counts only on a skill of an earlier grade than the profile's; the others on any skill. Anything else
 * is dropped: that skill is then asked again.
 */
function normaliseMarks(raw: unknown, grade: Grade): SkillMarks {
  if (!isObject(raw)) return {};
  const keep = (d: SkillDef) => raw[d.id] === 'skill' || raw[d.id] === 'back' || (raw[d.id] === 'grade' && isEarlierGrade(d.grade, grade));
  return Object.fromEntries(SKILLS.filter(keep).map((d) => [d.id, raw[d.id] as SkillMark]));
}

/** Turn any stored save into a current, well-formed ChildState, or throw SaveLoadError. */
export function migrate(raw: unknown): ChildState {
  const save = runMigrations(raw);
  if (!isProfileId(save.profileId)) throw new SaveLoadError('corrupt', 'save has an unknown profile');
  const grade = GRADES.find((g) => g === save.grade);
  if (grade === undefined) throw new SaveLoadError('corrupt', 'save has an unknown grade');
  if (!isObject(save.skills)) throw new SaveLoadError('corrupt', 'save has no skills');
  const skills: Partial<Record<SkillId, SkillRecord>> = {};
  for (const [id, rec] of Object.entries(save.skills)) {
    if (!isSkillId(id)) continue;
    const normalised = normaliseSkill(id, rec);
    if (normalised) skills[id] = normalised;
  }
  let state: ChildState = withMarks({
    version: CURRENT_VERSION,
    profileId: save.profileId,
    grade,
    skills,
    itemDrops: normaliseDrops(save.itemDrops),
    sessionsFinished: intOr(save.sessionsFinished, 0),
    lastSessionDay: dayOrNull(save.lastSessionDay),
    lastPlayedDay: normaliseLastPlayed(save.lastPlayedDay),
    ...(save.pace === 'faster' ? { pace: 'faster' as const } : {}),
  }, normaliseMarks(save.marks, grade));
  // A pending placement already holding a full set is decided now, so it cannot get stuck.
  for (const [id, rec] of Object.entries(state.skills) as [SkillId, SkillRecord][]) {
    const p = rec.placement;
    if (p?.status === 'pending' && p.results.length >= DEFAULTS.placementLength) {
      state = settlePlacement(state, id, p.results, p.day ?? state.lastSessionDay ?? 0);
    }
  }
  // Fill in skills and stages added to the skill map since the save was written.
  return ensureSkills(state);
}

export function serialize(state: ChildState): string {
  return JSON.stringify(state);
}

/** Parse and migrate a stored save. Throws SaveLoadError carrying the raw text. */
export function deserialize(json: string): ChildState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new SaveLoadError('unreadable', 'save is not valid JSON', json);
  }
  try {
    return migrate(parsed);
  } catch (e) {
    if (e instanceof SaveLoadError) throw new SaveLoadError(e.reason, e.message, json);
    throw new SaveLoadError('corrupt', `save could not be read: ${String(e)}`, json);
  }
}

/**
 * Where saves live. The throw contract:
 * - `load` returns null when the profile has no save. It throws SaveLoadError
 *   for a stored save that cannot be used (see SaveErrorReason). For
 *   unreadable, corrupt and wrong-profile the caller should `quarantine` and
 *   start fresh; for newer-version it should leave the save alone.
 * - `save` throws whatever the storage throws: QuotaExceededError when storage
 *   is full, SecurityError or similar when storage is blocked (some private
 *   browsing modes). The caller should keep playing from the in-memory state.
 * - Any method may throw if the storage itself cannot be reached.
 */
export interface StorageAdapter {
  load(profileId: ProfileId): ChildState | null;
  save(state: ChildState): void;
  /**
   * Copy the stored save's raw text to `<key>.corrupt.<n>` (the next free n, so
   * earlier quarantined saves are never overwritten), then clear the profile's
   * key. Returns the key used, or null if nothing was stored.
   */
  quarantine(profileId: ProfileId): string | null;
}

/** The part of the Web Storage API the adapters use. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function profileKey(profileId: ProfileId, prefix = 'funtimemath'): string {
  return `${prefix}:profile:${profileId}`;
}

/** The one adapter implementation; every adapter goes through it, so the checks are shared. */
export function createKeyValueAdapter(getStorage: () => KeyValueStorage, prefix = 'funtimemath'): StorageAdapter {
  return {
    load(profileId) {
      const json = getStorage().getItem(profileKey(profileId, prefix));
      if (json === null) return null;
      const state = deserialize(json);
      if (state.profileId !== profileId) {
        throw new SaveLoadError('wrong-profile', `save under ${profileId} belongs to profile ${state.profileId}`, json);
      }
      return state;
    },
    save(state) {
      getStorage().setItem(profileKey(state.profileId, prefix), serialize(state));
    },
    quarantine(profileId) {
      const storage = getStorage();
      const key = profileKey(profileId, prefix);
      const json = storage.getItem(key);
      if (json === null) return null;
      // Never overwrite an earlier quarantined save: take the next free number.
      let n = 1;
      while (storage.getItem(`${key}.corrupt.${n}`) !== null) n++;
      const target = `${key}.corrupt.${n}`;
      storage.setItem(target, json);
      storage.removeItem(key);
      return target;
    },
  };
}

/** Saves to localStorage (or any Storage-like object), one key per profile. Storage is looked up lazily. */
export function createLocalStorageAdapter(storage?: KeyValueStorage, prefix = 'funtimemath'): StorageAdapter {
  return createKeyValueAdapter(() => storage ?? globalThis.localStorage, prefix);
}

/** A Map-backed Storage-like object. */
export function createMemoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

/** In-memory adapter, for tests and previews. Same checks as the localStorage adapter. */
export function createMemoryAdapter(storage: KeyValueStorage = createMemoryStorage()): StorageAdapter {
  return createKeyValueAdapter(() => storage);
}
