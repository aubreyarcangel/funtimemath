/**
 * What moving a profile to a grade would do, for the adult view's grade
 * setting: facts only, worked out from the state and from `setGrade` itself,
 * so they say what the change will really do. The app words them.
 */
import { unlockedGames } from './plan';
import { SKILLS, skillsForGrade, type GameId, type Grade, type SkillId } from './skills';
import { isMarked, setGrade, type ChildState } from './state';

interface GradeChangeBoth {
  /** Games of `playable` open after the change and not before, in game order. */
  readonly gamesJoining: readonly GameId[];
  /** Games of `playable` open before the change and not after, in game order. */
  readonly gamesLeaving: readonly GameId[];
  /** Kindergarten skills whose placement (quick questions) is pending after the change, in skill order. */
  readonly placementsWaiting: readonly SkillId[];
  /** `placementsWaiting` is every kindergarten skill. */
  readonly everyPlacementWaiting: boolean;
  /** One of those placements already has an answer, so it asks fewer than `DEFAULTS.placementLength` questions. */
  readonly placementsPartlyAnswered: boolean;
}

export interface GradeChangeUp extends GradeChangeBoth {
  readonly to: '1';
  /** Games of `playable` with a grade 1 skill that stay closed after the change, in `playable` order. */
  readonly gamesWaiting: readonly GameId[];
  /** Kindergarten skills not started, which the change marks known, in skill order. */
  readonly markedKnown: readonly SkillId[];
  /** `markedKnown` is every kindergarten skill. */
  readonly everySkillMarked: boolean;
  /** Some kindergarten skill the child has started carries on (it is neither marked known nor waiting for its quick questions). */
  readonly kindergartenTried: boolean;
  /** How many grade 1 skills the skill model has. */
  readonly gradeOneSkills: number;
  /** The profile already holds grade 1 records, which come back as they were left. */
  readonly gradeOneComesBack: boolean;
  /** Grade 1 skills with an open stage after the change, in skill order. */
  readonly gradeOneOpen: readonly SkillId[];
}

export interface GradeChangeDown extends GradeChangeBoth {
  readonly to: 'K';
  /** Kindergarten skills whose mark the change lifts, in skill order. */
  readonly marksLifted: readonly SkillId[];
  /** Some grade 1 stage is awaiting its delayed checks; they wait until the profile moves up again. */
  readonly gradeOneChecksWaiting: boolean;
}

export type GradeChangeSummary = GradeChangeUp | GradeChangeDown;

/**
 * What `setGrade(state, to)` would do. `playable` is the games the caller can
 * show (as for `suggestedGame`): no other game is said to join, leave or wait.
 * The caller passes the other grade than `state.grade`; `to === state.grade` is
 * not guarded (`setGrade` then changes nothing, and the facts describe no move).
 */
export function gradeChangeSummary(state: ChildState, to: Grade, playable: readonly GameId[]): GradeChangeSummary {
  const after = setGrade(state, to);
  const kSkills = skillsForGrade('K').map((d) => d.id);
  const g1Skills = SKILLS.filter((d) => d.grade === '1').map((d) => d.id);
  const before = unlockedGames(state).filter((g) => playable.includes(g));
  const open = unlockedGames(after).filter((g) => playable.includes(g));
  const placementsWaiting = kSkills.filter((id) => after.skills[id]?.placement?.status === 'pending');
  const both: GradeChangeBoth = {
    gamesJoining: open.filter((g) => !before.includes(g)),
    gamesLeaving: before.filter((g) => !open.includes(g)),
    placementsWaiting,
    everyPlacementWaiting: placementsWaiting.length === kSkills.length,
    placementsPartlyAnswered: placementsWaiting.some((id) => after.skills[id]!.placement!.results.length > 0),
  };
  const stages = (s: ChildState, id: SkillId) => Object.values(s.skills[id]?.stages ?? {});

  if (to === '1') {
    const markedKnown = kSkills.filter((id) => isMarked(after, id) && !isMarked(state, id));
    return {
      to,
      ...both,
      gamesWaiting: playable.filter((g) => !open.includes(g) && SKILLS.some((d) => d.game === g && d.grade === '1')),
      markedKnown,
      everySkillMarked: markedKnown.length === kSkills.length,
      kindergartenTried: kSkills.some((id) => !isMarked(after, id) && !placementsWaiting.includes(id)),
      gradeOneSkills: g1Skills.length,
      gradeOneComesBack: !g1Skills.every((id) => !state.skills[id]),
      gradeOneOpen: g1Skills.filter((id) => stages(after, id).some((t) => t.status !== 'locked')),
    };
  }
  return {
    to,
    ...both,
    marksLifted: kSkills.filter((id) => isMarked(state, id) && !isMarked(after, id)),
    gradeOneChecksWaiting: g1Skills.some((id) => stages(state, id).some((t) => t.status === 'awaitingChecks')),
  };
}
