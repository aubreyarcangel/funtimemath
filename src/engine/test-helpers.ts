/** Helpers shared by the engine tests. Not part of the public API. */
import { factsForSkill, factKey, type AnswerKind } from './items';
import { recordAnswer, type Answer, type EngineEvent } from './record';
import type { SkillId, Stage } from './skills';
import type { ChildState } from './state';

/** A local wall-clock instant (month is 1-12). */
export function at(year: number, month: number, day: number, hour = 10, minute = 0): number {
  return new Date(year, month - 1, day, hour, minute).getTime();
}

export function anyKey(skill: SkillId, i = 0): string {
  const facts = factsForSkill(skill);
  return factKey(facts[i % facts.length]!);
}

export function answer(
  skill: SkillId,
  stage: Stage,
  firstTryCorrect: boolean,
  extra: Partial<Answer> = {},
): Answer {
  return {
    skill,
    stage,
    itemKey: anyKey(skill),
    firstTryCorrect,
    kind: 'practice',
    muted: false,
    responseMs: 1500,
    ...extra,
  };
}

export interface Run {
  state: ChildState;
  events: EngineEvent[];
  scored: number;
}

/** Record a sequence of first-try results for one skill stage. */
export function play(
  state: ChildState,
  skill: SkillId,
  stage: Stage,
  results: readonly boolean[],
  now: number,
  kind: AnswerKind = 'practice',
  extra: Partial<Answer> = {},
): Run {
  let s = state;
  const events: EngineEvent[] = [];
  let scored = 0;
  results.forEach((ok, i) => {
    const r = recordAnswer(s, answer(skill, stage, ok, { kind, itemKey: anyKey(skill, i), ...extra }), now);
    s = r.state;
    events.push(...r.events);
    if (r.scored) scored++;
  });
  return { state: s, events, scored };
}

export const ok = (n: number): boolean[] => Array.from({ length: n }, () => true);
export const miss = (n: number): boolean[] => Array.from({ length: n }, () => false);

/** Answer correctly until the stage passes its accuracy gate (the speed stage needs the shortest flash first). */
export function passGate(state: ChildState, skill: SkillId, stage: Stage, now: number): ChildState {
  let s = state;
  for (let i = 0; i < 200; i++) {
    const rec = s.skills[skill]?.stages[stage];
    if (rec?.gatePassedEver && rec.status !== 'practice') return s;
    s = recordAnswer(s, answer(skill, stage, true, { itemKey: anyKey(skill, i) }), now).state;
  }
  throw new Error(`gate never passed for ${skill}/${stage}`);
}

/** Pass the accuracy gate at every stage of a skill, in order, on one day. */
export function passAllGates(state: ChildState, skill: SkillId, stages: readonly Stage[], now: number): ChildState {
  return stages.reduce((s, stage) => passGate(s, skill, stage, now), state);
}
