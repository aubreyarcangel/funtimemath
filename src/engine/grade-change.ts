/**
 * What moving a profile to a grade would do, for the adult view's grade
 * setting: facts only, worked out from the state and from `setGrade` itself,
 * so they say what the change will really do. The app words them.
 */
import { unlockedGames } from './plan';
import { SKILLS, isEarlierGrade, skillsForGrade, type GameId, type Grade, type SkillId } from './skills';
import { isMarked, setGrade, type ChildState } from './state';

interface GradeChangeBoth {
  readonly from: Grade;
  readonly to: Grade;
  /** Games of `playable` open after the change and not before, in game order. */
  readonly gamesJoining: readonly GameId[];
  /** Games of `playable` open before the change and not after, in game order. */
  readonly gamesLeaving: readonly GameId[];
  /** Skills whose placement (quick questions) is pending after the change, in skill order. */
  readonly placementsWaiting: readonly SkillId[];
  /** `placementsWaiting` is every kindergarten skill. */
  readonly everyPlacementWaiting: boolean;
  /** One of those placements already has an answer, so it asks fewer than `DEFAULTS.placementLength` questions. */
  readonly placementsPartlyAnswered: boolean;
}

export interface GradeChangeUp extends GradeChangeBoth {
  readonly direction: 'up';
  /** Games of `playable` with a skill of the new grade that stay closed after the change, in `playable` order. */
  readonly gamesWaiting: readonly GameId[];
  /** Skills of earlier grades not started, which the change marks known, in skill order. */
  readonly markedKnown: readonly SkillId[];
  /** `markedKnown` is every skill of the earlier grades. */
  readonly everySkillMarked: boolean;
  /** Some skill of an earlier grade that the child has started carries on (it is neither marked known nor waiting for its quick questions). */
  readonly earlierTried: boolean;
  /** How many skills the new grade itself has. */
  readonly newSkills: number;
  /** The profile already holds records of the new grade's skills, which come back as they were left. */
  readonly newComesBack: boolean;
  /** The new grade's skills with an open stage after the change, in skill order. */
  readonly newOpen: readonly SkillId[];
}

export interface GradeChangeDown extends GradeChangeBoth {
  readonly direction: 'down';
  /** Skills whose mark the change lifts, in skill order. */
  readonly marksLifted: readonly SkillId[];
  /** Some stage of a grade put away is awaiting its delayed checks; they wait until the profile moves up again. */
  readonly checksPutAway: boolean;
}

export type GradeChangeSummary = GradeChangeUp | GradeChangeDown;

/**
 * What `setGrade(state, to)` would do. `playable` is the games the caller can
 * show (as for `suggestedGame`): no other game is said to join, leave or wait.
 * The caller passes another grade than `state.grade`; `to === state.grade` is
 * not guarded (`setGrade` then changes nothing, and the facts describe no move).
 */
export function gradeChangeSummary(state: ChildState, to: Grade, playable: readonly GameId[]): GradeChangeSummary {
  const from = state.grade;
  const after = setGrade(state, to);
  const kept = skillsForGrade(to).map((d) => d.id);
  const before = unlockedGames(state).filter((g) => playable.includes(g));
  const open = unlockedGames(after).filter((g) => playable.includes(g));
  const placementsWaiting = kept.filter((id) => !isMarked(after, id) && after.skills[id]?.placement?.status === 'pending');
  const both: GradeChangeBoth = {
    from,
    to,
    gamesJoining: open.filter((g) => !before.includes(g)),
    gamesLeaving: before.filter((g) => !open.includes(g)),
    placementsWaiting,
    everyPlacementWaiting: skillsForGrade('K').every((d) => placementsWaiting.includes(d.id)),
    placementsPartlyAnswered: placementsWaiting.some((id) => after.skills[id]!.placement!.results.length > 0),
  };
  const stages = (s: ChildState, id: SkillId) => Object.values(s.skills[id]?.stages ?? {});

  if (isEarlierGrade(from, to)) {
    const earlier = SKILLS.filter((d) => isEarlierGrade(d.grade, to)).map((d) => d.id);
    const added = SKILLS.filter((d) => d.grade === to).map((d) => d.id);
    const markedKnown = earlier.filter((id) => isMarked(after, id) && !isMarked(state, id));
    return {
      direction: 'up',
      ...both,
      gamesWaiting: playable.filter((g) => !open.includes(g) && SKILLS.some((d) => d.game === g && d.grade === to)),
      markedKnown,
      everySkillMarked: markedKnown.length === earlier.length,
      earlierTried: earlier.some((id) => !isMarked(after, id) && !placementsWaiting.includes(id)),
      newSkills: added.length,
      newComesBack: added.some((id) => state.skills[id] !== undefined),
      newOpen: added.filter((id) => stages(after, id).some((t) => t.status !== 'locked')),
    };
  }
  return {
    direction: 'down',
    ...both,
    marksLifted: kept.filter((id) => isMarked(state, id) && !isMarked(after, id)),
    checksPutAway: skillsForGrade(from).some((d) => !kept.includes(d.id) && stages(state, d.id).some((t) => t.status === 'awaitingChecks')),
  };
}
