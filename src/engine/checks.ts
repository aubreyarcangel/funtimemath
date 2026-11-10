/**
 * Delayed-check scheduling, in local calendar days.
 *
 * Check n (1-based) of a skill stage falls due on gate day + DEFAULTS.checkOffsetsDays[n-1].
 * At most one check per skill stage per calendar day, so after an absence the
 * overdue checks come one per day, in order.
 */
import { dayNumber } from './calendar';
import { DEFAULTS } from './config';
import { skillsForGrade, type SkillId, type Stage } from './skills';
import type { ChildState, StageRecord } from './state';

export interface DueCheck {
  readonly skill: SkillId;
  readonly stage: Stage;
  /** Which of the three checks this is (1-based). */
  readonly checkNumber: number;
  /** The calendar day it fell due (may be in the past after an absence). */
  readonly dueDay: number;
  /** Questions still to answer today (a check can be finished in a later session the same day). */
  readonly remaining: number;
}

/**
 * The day a stage's next check falls due, or null if none is pending.
 *
 * Stored days later than `today` (written while the device clock was wrong and
 * ahead) are treated as `today`, so a clock that jumped forward and back
 * cannot push checks years into the future.
 */
export function nextCheckDay(rec: StageRecord, today: number): number | null {
  if (rec.status !== 'awaitingChecks' || rec.gatePassedDay === null) return null;
  const offset = DEFAULTS.checkOffsetsDays[rec.checksPassed];
  if (offset === undefined) return null;
  const scheduled = Math.min(rec.gatePassedDay, today) + offset;
  return rec.lastCheckDay === null ? scheduled : Math.max(scheduled, Math.min(rec.lastCheckDay, today) + 1);
}

/** Answers already given today toward the current check. */
export function checkAnswersToday(rec: StageRecord, today: number): readonly boolean[] {
  return rec.checkProgress && rec.checkProgress.day === today ? rec.checkProgress.results : [];
}

export function isCheckDue(rec: StageRecord, today: number): boolean {
  const due = nextCheckDay(rec, today);
  return due !== null && today >= due;
}

/** Every delayed check due now, most overdue first, then in skill and stage order. */
export function dueChecks(state: ChildState, now: number): DueCheck[] {
  const today = dayNumber(now);
  const out: DueCheck[] = [];
  for (const def of skillsForGrade(state.grade)) {
    for (const stage of def.stages) {
      const rec = state.skills[def.id]?.stages[stage];
      if (!rec || !isCheckDue(rec, today)) continue;
      out.push({
        skill: def.id,
        stage,
        checkNumber: rec.checksPassed + 1,
        dueDay: nextCheckDay(rec, today)!,
        remaining: DEFAULTS.checkLength - checkAnswersToday(rec, today).length,
      });
    }
  }
  // Stable sort keeps skill and stage order within a day.
  return out.sort((a, b) => a.dueDay - b.dueDay);
}
