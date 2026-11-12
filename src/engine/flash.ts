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

/**
 * The index of the shortest flash a skill steps down to: the last duration,
 * unless the skill sets its own floor (`shortestFlashMs`; quantities to 100 stop
 * at 1 second, rules R116).
 */
export function shortestFlashIndex(skill: SkillId): number {
  const floor = getSkill(skill).shortestFlashMs;
  if (floor === undefined) return SHORTEST_FLASH_INDEX;
  const i = (DURATIONS as readonly number[]).indexOf(floor);
  if (i < 0) throw new Error(`${skill}: shortest flash ${floor} ms is not one of the durations`);
  return i;
}

/** The current display duration for a skill stage. */
export function flashDurationMs(state: ChildState, skill: SkillId, stage: Stage): number {
  const index = Math.min(stageRecord(state, skill, stage)?.flashIndex ?? 0, shortestFlashIndex(skill));
  return DURATIONS[index] as number;
}

/** Update a stage's flash record with one practice first try. `shortest`: the skill's floor (shortestFlashIndex). */
export function stepFlash(rec: StageRecord, correct: boolean, shortest: number = SHORTEST_FLASH_INDEX): StageRecord {
  const recent = [...rec.flashRecent, correct].slice(-Math.max(DEFAULTS.flashStepDown.of, DEFAULTS.flashStepUp.of));
  const lastDown = recent.slice(-DEFAULTS.flashStepDown.of);
  const lastUp = recent.slice(-DEFAULTS.flashStepUp.of);
  if (
    lastDown.length === DEFAULTS.flashStepDown.of &&
    lastDown.filter(Boolean).length >= DEFAULTS.flashStepDown.correct &&
    rec.flashIndex < shortest
  ) {
    return { ...rec, flashIndex: rec.flashIndex + 1, flashRecent: [] };
  }
  if (lastUp.filter((r) => !r).length >= DEFAULTS.flashStepUp.misses && rec.flashIndex > 0) {
    return { ...rec, flashIndex: rec.flashIndex - 1, flashRecent: [] };
  }
  return { ...rec, flashRecent: recent };
}
