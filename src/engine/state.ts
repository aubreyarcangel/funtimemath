/**
 * The skill model: one serialisable record per profile (ChildState).
 *
 * Everything here is plain JSON data. Functions return new objects and never
 * mutate their input.
 */
import { DEFAULTS } from './config';
import type { Fact } from './items';
import {
  getSkill,
  isEarlierGrade,
  isNumeralStage,
  skillsForGrade,
  type GameId,
  type Grade,
  type SkillDef,
  type SkillId,
  type Stage,
} from './skills';

export const CURRENT_VERSION = 1;

/** The two profiles the app came with. Their ids and saves never change (ADR 0013). */
export type BuiltInId = 'rex' | 'sparkle';
/** A profile a grown-up made on this device is `p1`, `p2` and so on; its nickname is kept by the app, not here. */
export type ProfileId = BuiltInId | `p${number}`;

export interface Profile {
  readonly id: BuiltInId;
  /** Starting grade. After creation the grade lives in ChildState and changes only via setGrade. */
  readonly grade: Grade;
}

/** The two profiles. Nicknames only; no personal data. */
export const PROFILES: Readonly<Record<BuiltInId, Profile>> = {
  rex: { id: 'rex', grade: 'K' },
  sparkle: { id: 'sparkle', grade: '1' },
};

export function isBuiltInId(value: unknown): value is BuiltInId {
  return value === 'rex' || value === 'sparkle';
}

export function isProfileId(value: unknown): value is ProfileId {
  return isBuiltInId(value) || (typeof value === 'string' && /^p[1-9]\d{0,8}$/.test(value));
}

/**
 * locked: not yet offered.
 * practice: being practised toward the accuracy gate (includes after a slip).
 * awaitingChecks: accuracy gate passed; delayed checks pending.
 * mastered: all delayed checks passed.
 */
export type StageStatus = 'locked' | 'practice' | 'awaitingChecks' | 'mastered';

export interface CheckProgress {
  /** Calendar day the answers were given. A check is finished on the day it started. */
  readonly day: number;
  readonly results: readonly boolean[];
}

export interface StageRecord {
  readonly status: StageStatus;
  /** Last scored first tries, oldest first, at most DEFAULTS.windowSize. */
  readonly window: readonly boolean[];
  /** The gate has passed at least once (stays true after a slip; keeps later stages open). */
  readonly gatePassedEver: boolean;
  /** Calendar day of the current gate pass; null in practice. */
  readonly gatePassedDay: number | null;
  /** Delayed checks passed since the current gate pass (0 to 3). */
  readonly checksPassed: number;
  /** Calendar day the last check finished (passed or failed). */
  readonly lastCheckDay: number | null;
  readonly checkProgress: CheckProgress | null;
  readonly masteredDay: number | null;
  readonly slips: number;
  readonly lastSlipDay: number | null;
  /** Index into DEFAULTS.flashDurationsMs. */
  readonly flashIndex: number;
  /** First tries at the current flash duration, newest last (cleared on each step). */
  readonly flashRecent: readonly boolean[];
  readonly scoredAnswers: number;
  /** Recorded only, for the adult view; never used in any decision. */
  readonly recentResponseMs: readonly number[];
}

/**
 * The delayed-check track of a passed placement. A placed skill is checked on
 * its `missing` stage only: checks = in progress, mastered = all three passed
 * (every support stage mastered), slipped = a check failed (skill restarted at counters).
 */
export type PlacementTrack = 'checks' | 'mastered' | 'slipped';

export interface PlacementRecord {
  readonly status: 'pending' | 'passed' | 'failed';
  readonly results: readonly boolean[];
  readonly day: number | null;
  /** Null unless the placement passed. */
  readonly track: PlacementTrack | null;
}

/**
 * The stage a placed skill's delayed checks run on: `missing`, or, for a skill
 * without it (comparing has counters only), its last support stage.
 */
export function placementTrackStage(def: SkillDef): Stage {
  if (def.stages.includes('missing')) return 'missing';
  const support = def.stages.filter((st) => st !== 'fast');
  return support[support.length - 1] as Stage;
}

export interface SkillRecord {
  readonly stages: Readonly<Partial<Record<Stage, StageRecord>>>;
  /** Grade 1 check of a kindergarten skill; null when the skill was never placed. */
  readonly placement: PlacementRecord | null;
  /** The mastery creature for this skill has been earned (never taken back). */
  readonly masteryAwarded: boolean;
}

/** An item shown one stage lower than its skill stage after a second miss. */
export interface ItemDrop {
  readonly skill: SkillId;
  readonly itemKey: string;
  readonly fact: Fact;
  /** The stage the item belongs to. */
  readonly homeStage: Stage;
  /** The stage it is shown at for now. */
  readonly shownAt: Stage;
}

export interface ChildState {
  readonly version: typeof CURRENT_VERSION;
  readonly profileId: ProfileId;
  readonly grade: Grade;
  readonly skills: Readonly<Partial<Record<SkillId, SkillRecord>>>;
  readonly itemDrops: readonly ItemDrop[];
  readonly sessionsFinished: number;
  readonly lastSessionDay: number | null;
  /**
   * Per game, the calendar day its last session finished. A game with no
   * entry has never been played (so has waited longest). Read only by
   * `suggestedGame` (issue #31).
   */
  readonly lastPlayedDay: Readonly<Partial<Record<GameId, number>>>;
  /**
   * Skills **marked known** on the grown-up's word (ADR 0013): never asked, no check passed, and the skills that
   * build on them open. A marked skill keeps its record as it was. Absent when there is none, so a save without
   * marks reads as it always has.
   */
  readonly marks?: SkillMarks;
  /** The grown-up's **faster pace** (ADR 0013, point 4). Absent when off, as it is until a grown-up turns it on. */
  readonly pace?: 'faster';
}

/**
 * `grade`: marked known by starting at a later grade or moving up to one. `skill`: marked known by itself.
 * `back`: marked before and brought back, so not marked now; a skill never started then begins with practice.
 */
export type SkillMark = 'grade' | 'skill' | 'back';
export type SkillMarks = Readonly<Partial<Record<SkillId, SkillMark>>>;

export function isMarked(state: ChildState, skill: SkillId): boolean {
  const mark = state.marks?.[skill];
  return mark === 'grade' || mark === 'skill';
}

/**
 * Whether the skill is at its **opening questions**: open, never practised, and to be asked DEFAULTS.placementLength
 * unhelped questions before any practice. Worked out, not stored, until the first is answered: then its placement
 * is pending with its first stage open (a grade 1 profile's placement keeps every stage locked).
 */
export function isOpening(state: ChildState, skill: SkillId): boolean {
  const rec = state.skills[skill];
  if (!rec || isMarked(state, skill) || rec.stages[getSkill(skill).stages[0] as Stage]?.status !== 'practice' || !isUntouched(rec)) return false;
  if (rec.placement === null) return state.pace === 'faster' && state.marks?.[skill] !== 'back';
  return rec.placement.status === 'pending';
}

/** Whether the skill has unhelped questions to answer before its practice: a grade 1 placement, or opening questions. */
export function placementPending(state: ChildState, skill: SkillId): boolean {
  return state.skills[skill]?.placement?.status === 'pending' || isOpening(state, skill);
}

/**
 * Turn the faster pace on or off. No started skill changes. Turned off, a skill part-way through its opening
 * questions goes to ordinary practice.
 */
export function setFasterPace(state: ChildState, on: boolean): ChildState {
  if (on === (state.pace === 'faster')) return state;
  if (on) return { ...state, pace: 'faster' };
  const { pace: _before, ...rest } = state;
  const skills: Partial<Record<SkillId, SkillRecord>> = { ...state.skills };
  for (const [id, rec] of Object.entries(state.skills) as [SkillId, SkillRecord][]) {
    if (rec.placement?.status === 'pending' && rec.stages[getSkill(id).stages[0] as Stage]?.status === 'practice') skills[id] = { ...rec, placement: null };
  }
  return { ...rest, skills };
}

/** The state with these marks, and with no `marks` at all when there are none. */
export function withMarks(state: ChildState, marks: SkillMarks): ChildState {
  const { marks: _before, ...rest } = state;
  return Object.keys(marks).length > 0 ? { ...rest, marks } : rest;
}

export function newStageRecord(status: StageStatus): StageRecord {
  return {
    status,
    window: [],
    gatePassedEver: false,
    gatePassedDay: null,
    checksPassed: 0,
    lastCheckDay: null,
    checkProgress: null,
    masteredDay: null,
    slips: 0,
    lastSlipDay: null,
    flashIndex: 0,
    flashRecent: [],
    scoredAnswers: 0,
    recentResponseMs: [],
  };
}

function newSkillRecord(def: SkillDef, placement: boolean): SkillRecord {
  const stages: Partial<Record<Stage, StageRecord>> = {};
  for (const stage of def.stages) stages[stage] = newStageRecord('locked');
  return {
    stages,
    placement: placement ? { status: 'pending', results: [], day: null, track: null } : null,
    masteryAwarded: false,
  };
}

function isUntouched(rec: SkillRecord): boolean {
  return Object.values(rec.stages).every((s) => s.scoredAnswers === 0 && !s.gatePassedEver);
}

/**
 * Make sure every skill of the state's grade has a record, then open any skills whose prerequisites are met.
 *
 * A skill of an earlier grade with no record is marked known, for a profile a grown-up made or one they moved up.
 * Rex and Sparkle get no mark they were not given (ADR 0013): without one, a kindergarten skill the child has never
 * answered is set for placement in grade 1, as it always was.
 */
export function ensureSkills(state: ChildState): ChildState {
  const skills: Partial<Record<SkillId, SkillRecord>> = { ...state.skills };
  const marks: Partial<Record<SkillId, SkillMark>> = { ...state.marks };
  // One skill marked by itself is not a move up: only a `grade` mark says a grown-up moved Rex or Sparkle.
  const marking = !isBuiltInId(state.profileId) || Object.values(marks).includes('grade');
  for (const def of skillsForGrade(state.grade)) {
    const existing = skills[def.id];
    const wantsPlacement = !marking && isEarlierGrade(def.grade, state.grade);
    if (!existing) {
      if (marking && isEarlierGrade(def.grade, state.grade)) marks[def.id] = 'grade';
      skills[def.id] = newSkillRecord(def, wantsPlacement);
    } else {
      // Fill in stages added to the skill map since the save was written.
      const stages = { ...existing.stages };
      for (const stage of def.stages) stages[stage] ??= newStageRecord('locked');
      let rec: SkillRecord = { ...existing, stages };
      if (wantsPlacement && marks[def.id] === undefined && rec.placement === null && isUntouched(rec)) {
        const locked: Partial<Record<Stage, StageRecord>> = {};
        for (const stage of def.stages) locked[stage] = newStageRecord('locked');
        rec = { ...rec, stages: locked, placement: { status: 'pending', results: [], day: null, track: null } };
      }
      skills[def.id] = rec;
    }
  }
  return refreshUnlocks(withMarks({ ...state, skills }, marks));
}

export function createChildState(profileId: ProfileId, grade: Grade = isBuiltInId(profileId) ? PROFILES[profileId].grade : 'K'): ChildState {
  return ensureSkills({
    version: CURRENT_VERSION,
    profileId,
    grade,
    skills: {},
    itemDrops: [],
    sessionsFinished: 0,
    lastSessionDay: null,
    lastPlayedDay: {},
  });
}

/**
 * The only way a profile's grade changes. No record is removed or changed by it.
 *
 * Moving up marks known every skill of an earlier grade that is not started. Started means any answer given, a quick
 * question included; quick questions still waiting stay. Moving back lifts the marks on the skills of the grade the
 * child goes back to, so they can be practised. A later grade's skill marked by itself keeps its mark for the way up.
 * If that would leave every skill marked, and so nothing to play, the grade's own skills lose theirs.
 */
export function setGrade(state: ChildState, grade: Grade): ChildState {
  if (grade === state.grade) return state;
  const marks: Partial<Record<SkillId, SkillMark>> = { ...state.marks };
  if (isEarlierGrade(state.grade, grade)) {
    for (const def of skillsForGrade(grade)) {
      const rec = state.skills[def.id];
      if (isEarlierGrade(def.grade, grade) && marks[def.id] !== 'skill' && (!rec || (isUntouched(rec) && rec.placement === null))) marks[def.id] = 'grade';
    }
  } else {
    for (const def of skillsForGrade(state.grade)) {
      if (def.grade === grade || (marks[def.id] === 'grade' && !isEarlierGrade(def.grade, grade))) delete marks[def.id];
    }
  }
  const known = skillsForGrade(grade);
  if (known.every((d) => marks[d.id] === 'grade' || marks[d.id] === 'skill')) for (const def of known) if (def.grade === grade) delete marks[def.id];
  return ensureSkills(withMarks({ ...state, grade }, marks));
}

/**
 * Every skill whose mastery creature the model has awarded, in either grade, in
 * record order. Mastery is awarded at most once per skill, so this is the record
 * a lost reward can be restored from.
 */
export function masteryAwardedSkills(state: ChildState): SkillId[] {
  return (Object.keys(state.skills) as SkillId[]).filter((id) => state.skills[id]!.masteryAwarded);
}

export function stageRecord(state: ChildState, skill: SkillId, stage: Stage): StageRecord | undefined {
  return state.skills[skill]?.stages[stage];
}

/**
 * A prerequisite is met once `stage` of it (DEFAULTS.prerequisiteStage unless the
 * dependent skill sets its own `prerequisiteStage`) has passed the accuracy gate, or it is marked known.
 */
export function prerequisiteMet(state: ChildState, skill: SkillId, stage: Stage = DEFAULTS.prerequisiteStage): boolean {
  if (isMarked(state, skill)) return true;
  const def = getSkill(skill);
  const gateStage: Stage = def.stages.includes(stage) ? stage : (def.stages[def.stages.length - 1] as Stage);
  return stageRecord(state, skill, gateStage)?.gatePassedEver === true;
}

function skillIsOpen(rec: SkillRecord): boolean {
  return Object.values(rec.stages).some((s) => s.status !== 'locked');
}

/** Open the first stage of every skill in the grade whose prerequisites are all met. */
export function refreshUnlocks(state: ChildState): ChildState {
  let skills = state.skills;
  for (const def of skillsForGrade(state.grade)) {
    const rec = skills[def.id];
    if (!rec || isMarked(state, def.id) || skillIsOpen(rec) || rec.placement?.status === 'pending') continue;
    if (!def.prerequisites.every((p) => prerequisiteMet(state, p, def.prerequisiteStage))) continue;
    const first = def.stages[0] as Stage;
    skills = {
      ...skills,
      [def.id]: { ...rec, stages: { ...rec.stages, [first]: { ...rec.stages[first]!, status: 'practice' } } },
    };
  }
  return skills === state.skills ? state : { ...state, skills };
}

/**
 * Whether a skill stage can be played now: the skill is in the profile's
 * grade, the stage is open, and numeral stages (numerals only, missing part)
 * and the speed stage come only after the counters stage has passed its gate.
 * A skill marked known is never asked, and one at its opening questions is not practised yet.
 */
export function isStageOffered(state: ChildState, skill: SkillId, stage: Stage): boolean {
  if (isMarked(state, skill) || isOpening(state, skill) || !skillsForGrade(state.grade).some((d) => d.id === skill)) return false;
  const rec = stageRecord(state, skill, stage);
  if (!rec || rec.status === 'locked') return false;
  if (isNumeralStage(stage) || stage === 'fast') {
    return stageRecord(state, skill, 'counters')?.gatePassedEver === true;
  }
  return true;
}

export function withStage(state: ChildState, skill: SkillId, stage: Stage, rec: StageRecord): ChildState {
  const skillRec = state.skills[skill]!;
  return {
    ...state,
    skills: { ...state.skills, [skill]: { ...skillRec, stages: { ...skillRec.stages, [stage]: rec } } },
  };
}

export function withSkill(state: ChildState, skill: SkillId, rec: SkillRecord): ChildState {
  return { ...state, skills: { ...state.skills, [skill]: rec } };
}

/**
 * Write any stored calendar day later than `today` back as `today`. Such days
 * can only come from a device clock that was wrong and ahead. Returns the same
 * object when nothing needs changing.
 */
export function clampFutureDays(state: ChildState, today: number): ChildState {
  const clamp = (d: number | null): number | null => (d !== null && d > today ? today : d);
  let changed = false;
  const skills: Partial<Record<SkillId, SkillRecord>> = {};
  for (const [id, rec] of Object.entries(state.skills) as [SkillId, SkillRecord][]) {
    const stages: Partial<Record<Stage, StageRecord>> = {};
    let skillChanged = false;
    for (const [stage, s] of Object.entries(rec.stages) as [Stage, StageRecord][]) {
      const next: StageRecord = {
        ...s,
        gatePassedDay: clamp(s.gatePassedDay),
        lastCheckDay: clamp(s.lastCheckDay),
        masteredDay: clamp(s.masteredDay),
        lastSlipDay: clamp(s.lastSlipDay),
        checkProgress: s.checkProgress && s.checkProgress.day > today ? null : s.checkProgress,
      };
      const same =
        next.gatePassedDay === s.gatePassedDay &&
        next.lastCheckDay === s.lastCheckDay &&
        next.masteredDay === s.masteredDay &&
        next.lastSlipDay === s.lastSlipDay &&
        next.checkProgress === s.checkProgress;
      stages[stage] = same ? s : next;
      if (!same) skillChanged = true;
    }
    const placementDay = rec.placement ? clamp(rec.placement.day) : null;
    const placementChanged = rec.placement !== null && placementDay !== rec.placement.day;
    if (skillChanged || placementChanged) {
      changed = true;
      skills[id] = {
        ...rec,
        stages,
        placement: rec.placement && placementChanged ? { ...rec.placement, day: placementDay } : rec.placement,
      };
    } else {
      skills[id] = rec;
    }
  }
  const lastSessionDay = clamp(state.lastSessionDay);
  let lastPlayedDay = state.lastPlayedDay;
  if (Object.values(lastPlayedDay).some((d) => d > today)) {
    lastPlayedDay = Object.fromEntries(Object.entries(lastPlayedDay).map(([g, d]) => [g, Math.min(d, today)]));
  }
  if (!changed && lastSessionDay === state.lastSessionDay && lastPlayedDay === state.lastPlayedDay) return state;
  return { ...state, skills, lastSessionDay, lastPlayedDay };
}
