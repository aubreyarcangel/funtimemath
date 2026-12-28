/**
 * The adult view's picture of a profile: each skill as untouched, shaky or
 * solid, plus the true stage and check state, and whether the grade is complete.
 *
 * solid: every stage of the skill is mastered (all three delayed checks passed).
 * untouched: no answer has been scored on any stage and no placement answer given.
 * shaky: anything else: in practice, slipped, awaiting checks, or placed and awaiting checks.
 * marked: known on the grown-up's word, with no check passed, so never solid.
 * gradeComplete: every skill of the profile's grade is solid or marked, and not all are marked. Never for grade 2,
 * whose skill map is not all built (docs/teaching/grade-2-skill-map.md, section 5).
 */
import { dayNumber, dayToIsoDate } from './calendar';
import { checkAnswersToday, isCheckDue, nextCheckDay } from './checks';
import { DEFAULTS } from './config';
import { flashDurationMs, stageFlashes } from './flash';
import { canMarkKnown } from './marks';
import { skillsForGrade, type SkillId, type Stage } from './skills';
import { isMarked, isOpening, isStageOffered, type ChildState, type PlacementRecord, type StageStatus } from './state';

export type SkillRating = 'untouched' | 'shaky' | 'solid';

export interface StageSummary {
  readonly stage: Stage;
  readonly status: StageStatus;
  readonly windowCorrect: number;
  readonly windowLength: number;
  readonly gatePassedDate: string | null;
  readonly checksPassed: number;
  readonly nextCheckDate: string | null;
  readonly checkDueNow: boolean;
  readonly checkAnswersToday: number;
  readonly masteredDate: string | null;
  readonly slips: number;
  readonly lastSlipDate: string | null;
  readonly flashMs: number | null;
  readonly scoredAnswers: number;
  /** The planner can ask it now (`isStageOffered`). False for an open stage that waits for the counters stage, as after a placed skill slips. */
  readonly offered: boolean;
}

export interface SkillSummary {
  readonly skill: SkillId;
  readonly title: string;
  readonly rating: SkillRating;
  /** `pending` too for a skill at its opening questions, before the first is answered. */
  readonly placement: PlacementRecord['status'] | null;
  /** For a passed placement: the state of its single check track on the missing stage. */
  readonly placementTrack: PlacementRecord['track'];
  /** Placement questions answered so far. */
  readonly placementAnswered: number;
  readonly masteryAwarded: boolean;
  /** Marked known by a grown-up (ADR 0013). */
  readonly marked: boolean;
  /** A grown-up can mark it known now (`canMarkKnown`). */
  readonly canMark: boolean;
  readonly stages: readonly StageSummary[];
}

export interface AdultSummary {
  /** Every skill of the profile's grade is solid or marked known (ADR 0001: the adult must know when to promote). */
  readonly gradeComplete: boolean;
  readonly skills: readonly SkillSummary[];
  /** A marked skill that may be worth bringing back, or null (ADR 0013, point 6). It changes nothing itself. */
  readonly bringBack: BringBack | null;
}

export interface BringBack {
  /** The marked skill. */
  readonly skill: SkillId;
  /** The skill that builds on it and is going badly. */
  readonly struggling: SkillId;
  readonly why: 'missed-check' | 'many-wrong';
}

/**
 * The first skill, in skill order, that builds directly on a marked one and is going badly: a stage is back in practice
 * after a missed check, or a stage not mastered has fewer than DEFAULTS.struggleBelow right of its last DEFAULTS.windowSize
 * first tries. Of several marked skills it builds on, the latest in teaching order.
 */
function bringBack(state: ChildState): BringBack | null {
  const all = skillsForGrade(state.grade);
  for (const def of all) {
    const marked = all.filter((d) => def.prerequisites.includes(d.id) && isMarked(state, d.id)).pop()?.id;
    if (!marked || isMarked(state, def.id)) continue;
    const working = def.stages.flatMap((st) => state.skills[def.id]?.stages[st] ?? []).filter((r) => r.status === 'practice' || r.status === 'awaitingChecks');
    if (working.some((r) => r.status === 'practice' && r.lastSlipDay !== null)) return { skill: marked, struggling: def.id, why: 'missed-check' };
    if (working.some((r) => r.window.length >= DEFAULTS.windowSize && r.window.filter(Boolean).length < DEFAULTS.struggleBelow)) return { skill: marked, struggling: def.id, why: 'many-wrong' };
  }
  return null;
}

const iso = (day: number | null): string | null => (day === null ? null : dayToIsoDate(day));

export function adultSummary(state: ChildState, now: number): AdultSummary {
  const today = dayNumber(now);
  const skills = skillsForGrade(state.grade).map((def): SkillSummary => {
    const rec = state.skills[def.id];
    const stages: StageSummary[] = def.stages.flatMap((stage) => {
      const s = rec?.stages[stage];
      if (!s) return [];
      return [
        {
          stage,
          status: s.status,
          windowCorrect: s.window.filter(Boolean).length,
          windowLength: s.window.length,
          gatePassedDate: iso(s.gatePassedDay),
          checksPassed: s.checksPassed,
          nextCheckDate: iso(nextCheckDay(s, today)),
          checkDueNow: isCheckDue(s, today),
          checkAnswersToday: checkAnswersToday(s, today).length,
          masteredDate: iso(s.masteredDay),
          slips: s.slips,
          lastSlipDate: iso(s.lastSlipDay),
          flashMs: stageFlashes(def.id, stage) ? flashDurationMs(state, def.id, stage) : null,
          scoredAnswers: s.scoredAnswers,
          offered: isStageOffered(state, def.id, stage),
        },
      ];
    });
    const placement = rec?.placement ?? null;
    const solid = stages.length === def.stages.length && stages.every((s) => s.status === 'mastered');
    const touched =
      stages.some((s) => s.scoredAnswers > 0 || s.gatePassedDate !== null || s.status === 'mastered') ||
      (placement !== null && placement.results.length > 0);
    return {
      skill: def.id,
      title: def.title,
      rating: solid ? 'solid' : touched ? 'shaky' : 'untouched',
      placement: isOpening(state, def.id) ? 'pending' : (placement?.status ?? null),
      placementTrack: placement?.track ?? null,
      placementAnswered: placement?.results.length ?? 0,
      masteryAwarded: rec?.masteryAwarded ?? false,
      marked: isMarked(state, def.id),
      canMark: canMarkKnown(state, def.id),
      stages,
    };
  });
  return { gradeComplete: state.grade !== '2' && skills.some((s) => s.rating === 'solid') && skills.every((s) => s.rating === 'solid' || s.marked), skills, bringBack: bringBack(state) };
}
