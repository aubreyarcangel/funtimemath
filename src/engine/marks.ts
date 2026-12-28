/**
 * One skill marked known on a grown-up's word, and brought back (ADR 0013, points 3 and 6). A mark changes no record:
 * the marked skill's own waits as it was, and what the mark opens stays open when it is lifted. (Marks that come with
 * a grade are `setGrade`'s, in state.ts.)
 */
import { unlockedGames } from './plan';
import { getSkill, skillsForGrade, type SkillId } from './skills';
import { isMarked, refreshUnlocks, withMarks, type ChildState } from './state';

const marked = (state: ChildState, skill: SkillId): ChildState => refreshUnlocks(withMarks(state, { ...state.marks, [skill]: 'skill' }));

/**
 * Whether a grown-up can mark the skill: it is in the profile's grade, neither mastered nor marked already, and something
 * is left to play once it is marked.
 */
export function canMarkKnown(state: ChildState, skill: SkillId): boolean {
  const rec = state.skills[skill];
  if (!rec || isMarked(state, skill) || !skillsForGrade(state.grade).some((d) => d.id === skill)) return false;
  if (getSkill(skill).stages.every((st) => rec.stages[st]?.status === 'mastered')) return false;
  return unlockedGames(marked(state, skill)).length > 0;
}

/** Mark the skill known: it is not asked, and the skills that build on it can open. No change when `canMarkKnown` is false. */
export function markKnown(state: ChildState, skill: SkillId): ChildState {
  return canMarkKnown(state, skill) ? marked(state, skill) : state;
}

/**
 * Lift the skill's mark, whichever way it was given: it carries on from the record it had. One never started begins
 * with practice, once the skills it builds on are met. No change to a skill that is not marked.
 */
export function bringBackSkill(state: ChildState, skill: SkillId): ChildState {
  return isMarked(state, skill) ? refreshUnlocks(withMarks(state, { ...state.marks, [skill]: 'back' })) : state;
}
