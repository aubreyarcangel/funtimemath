/**
 * A throwaway skill model for a grown-up's try-out of one skill stage.
 *
 * It is never a child's progress and is never saved (the app runs it with
 * saving off). It is built so the ordinary planner focuses on the chosen
 * stage: the skill's grade, every prerequisite (all the way back) mastered,
 * the skill's earlier stages mastered, the chosen stage in practice, and
 * everything else locked with no placement. The real unlock rules and
 * planSession are not touched.
 */
import { dayNumber } from './calendar';
import { getSkill, skillsForGrade, type SkillId, type Stage } from './skills';
import { createChildState, newStageRecord, withMarks, type ChildState, type ProfileId, type SkillRecord, type StageRecord } from './state';

function mastered(today: number): StageRecord {
  return {
    ...newStageRecord('mastered'),
    gatePassedEver: true,
    gatePassedDay: today,
    checksPassed: 3,
    lastCheckDay: today,
    masteredDay: today,
  };
}

/** The chosen skill's prerequisites, and theirs, all the way back. */
function ancestors(skill: SkillId): Set<SkillId> {
  const out = new Set<SkillId>();
  const walk = (id: SkillId) => {
    for (const p of getSkill(id).prerequisites) {
      if (out.has(p)) continue;
      out.add(p);
      walk(p);
    }
  };
  walk(skill);
  return out;
}

export function tryOutState(profileId: ProfileId, skill: SkillId, stage: Stage, now: number): ChildState {
  const def = getSkill(skill);
  const at = def.stages.indexOf(stage);
  if (at < 0) throw new Error(`${skill} has no ${stage} stage`);
  const today = dayNumber(now);
  const passed = ancestors(skill);
  // No marks: a try-out mixes in review of the mastered skills before the one being tried, and marked skills are never asked.
  const base = withMarks(createChildState(profileId, def.grade), {});
  const skills: Partial<Record<SkillId, SkillRecord>> = {};
  for (const d of skillsForGrade(def.grade)) {
    const stages: Partial<Record<Stage, StageRecord>> = {};
    d.stages.forEach((st, i) => {
      if (passed.has(d.id)) stages[st] = mastered(today);
      else if (d.id !== skill) stages[st] = newStageRecord('locked');
      else stages[st] = i < at ? mastered(today) : newStageRecord(i === at ? 'practice' : 'locked');
    });
    skills[d.id] = { stages, placement: null, masteryAwarded: passed.has(d.id) };
  }
  return { ...base, skills };
}
