/**
 * Flash timing: how long a picture shows before it hides.
 *
 * Rule (per skill stage, from practice first tries only):
 * - step to the next shorter duration after 5 correct of the last 5 at the current duration;
 * - step back to the next longer duration after 2 misses in the last 3 at the current duration;
 * - each step clears the record, so every duration is earned afresh.
 * The answer itself is never timed.
 */
import { DEFAULTS } from './config';
import { getSkill, type SkillId, type Stage } from './skills';
import { stageRecord, type ChildState, type StageRecord } from './state';

const DURATIONS = DEFAULTS.flashDurationsMs;
export const SHORTEST_FLASH_INDEX = DURATIONS.length - 1;

/** Whether a skill stage shows its picture as a flash. */
export function stageFlashes(skill: SkillId, stage: Stage): boolean {
  return stage === 'fast' || (stage === 'counters' && getSkill(skill).flashCounters);
}

/** The current display duration for a skill stage. */
export function flashDurationMs(state: ChildState, skill: SkillId, stage: Stage): number {
  const index = stageRecord(state, skill, stage)?.flashIndex ?? 0;
  return DURATIONS[index] as number;
}

/** Update a stage's flash record with one practice first try. */
export function stepFlash(rec: StageRecord, correct: boolean): StageRecord {
  const recent = [...rec.flashRecent, correct].slice(-Math.max(DEFAULTS.flashStepDown.of, DEFAULTS.flashStepUp.of));
  const lastDown = recent.slice(-DEFAULTS.flashStepDown.of);
  const lastUp = recent.slice(-DEFAULTS.flashStepUp.of);
  if (
    lastDown.length === DEFAULTS.flashStepDown.of &&
    lastDown.filter(Boolean).length >= DEFAULTS.flashStepDown.correct &&
    rec.flashIndex < SHORTEST_FLASH_INDEX
  ) {
    return { ...rec, flashIndex: rec.flashIndex + 1, flashRecent: [] };
  }
  if (lastUp.filter((r) => !r).length >= DEFAULTS.flashStepUp.misses && rec.flashIndex > 0) {
    return { ...rec, flashIndex: rec.flashIndex - 1, flashRecent: [] };
  }
  return { ...rec, flashRecent: recent };
}
