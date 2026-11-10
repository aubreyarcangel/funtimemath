/**
 * Recording answers and finishing sessions.
 *
 * Only the first try counts toward the accuracy gate. A must-hear question
 * answered while muted is not scored (the voice gate). A second miss on the
 * same item (first try wrong, then the fix wrong too) drops that item one
 * stage; the skill stage itself does not move.
 */
import { dayNumber } from './calendar';
import { checkAnswersToday, isCheckDue } from './checks';
import { DEFAULTS } from './config';
import { SHORTEST_FLASH_INDEX, stageFlashes, stepFlash } from './flash';
import { factKey, factsForSkill, type AnswerKind } from './items';
import { getSkill, needsHearing, stageAbove, stageBelow, type GameId, type SkillId, type Stage } from './skills';
import {
  isStageOffered,
  refreshUnlocks,
  stageRecord,
  withSkill,
  withStage,
  type ChildState,
  type ItemDrop,
  type StageRecord,
} from './state';

export interface Answer {
  readonly skill: SkillId;
  readonly stage: Stage;
  readonly itemKey: string;
  /** The child's first answer to the item was right. Only this counts. */
  readonly firstTryCorrect: boolean;
  /**
   * After a wrong first try, whether the fix (with the model in view) was right.
   * `false` here is a second miss and drops the item one stage. Omit if there was no second try.
   */
  readonly secondTryCorrect?: boolean;
  readonly kind: AnswerKind;
  /** The device was muted when the question was asked. */
  readonly muted: boolean;
  /** Recorded only. The answer is never timed. */
  readonly responseMs: number;
}

export type EngineEvent =
  /** A session ended; earns an egg whatever the score. */
  | { readonly type: 'sessionFinished'; readonly game: GameId; readonly day: number }
  /** Every stage of a skill passed its delayed checks; earns a mastery creature (once per skill). */
  | { readonly type: 'skillMastered'; readonly skill: SkillId; readonly day: number };

export interface RecordResult {
  readonly state: ChildState;
  readonly events: readonly EngineEvent[];
  /** False when the answer did not count (voice gate, nothing due, or stage not offered). */
  readonly scored: boolean;
}

const RESPONSE_HISTORY = 10;

function unscored(state: ChildState): RecordResult {
  return { state, events: [], scored: false };
}

function remember(rec: StageRecord, responseMs: number): StageRecord {
  return {
    ...rec,
    scoredAnswers: rec.scoredAnswers + 1,
    recentResponseMs: [...rec.recentResponseMs, responseMs].slice(-RESPONSE_HISTORY),
  };
}

export function recordAnswer(state: ChildState, answer: Answer, now: number): RecordResult {
  const rec = stageRecord(state, answer.skill, answer.stage);
  const skillRec = state.skills[answer.skill];
  if (!rec || !skillRec) return unscored(state);
  if (needsHearing(answer.stage) && answer.muted) return unscored(state);
  const today = dayNumber(now);

  switch (answer.kind) {
    case 'practice':
      if (!isStageOffered(state, answer.skill, answer.stage)) return unscored(state);
      return { state: recordPractice(state, answer, rec, today), events: [], scored: true };
    case 'check':
      if (rec.status !== 'awaitingChecks' || !isCheckDue(rec, today)) return unscored(state);
      return recordCheck(state, answer, rec, today);
    case 'placement':
      if (skillRec.placement?.status !== 'pending') return unscored(state);
      return { state: recordPlacement(state, answer, today), events: [], scored: true };
  }
}

function recordPractice(state: ChildState, answer: Answer, rec0: StageRecord, today: number): ChildState {
  const { skill, stage, firstTryCorrect } = answer;
  // The speed stage only counts first tries given at the shortest flash.
  const counts = stage !== 'fast' || rec0.flashIndex === SHORTEST_FLASH_INDEX;
  let rec = remember(rec0, answer.responseMs);
  if (stageFlashes(skill, stage)) rec = stepFlash(rec, firstTryCorrect);
  if (counts) rec = { ...rec, window: [...rec.window, firstTryCorrect].slice(-DEFAULTS.windowSize) };

  let next = withStage(state, skill, stage, rec);
  if (rec.status === 'practice' && gatePasses(rec.window)) {
    next = passGate(next, skill, stage, today);
  }
  return applyItemDrop(next, answer);
}

function gatePasses(window: readonly boolean[]): boolean {
  return window.length >= DEFAULTS.windowSize && window.filter(Boolean).length >= DEFAULTS.passCount;
}

function gatePassedRecord(rec: StageRecord, today: number): StageRecord {
  return {
    ...rec,
    status: 'awaitingChecks',
    gatePassedEver: true,
    gatePassedDay: today,
    checksPassed: 0,
    lastCheckDay: null,
    checkProgress: null,
  };
}

/** The accuracy gate passed: schedule checks, open the next stage, open skills now unblocked. */
function passGate(state: ChildState, skill: SkillId, stage: Stage, today: number): ChildState {
  let next = withStage(state, skill, stage, gatePassedRecord(stageRecord(state, skill, stage)!, today));
  const above = stageAbove(getSkill(skill), stage);
  const aboveRec = above ? stageRecord(next, skill, above) : undefined;
  if (above && aboveRec?.status === 'locked') {
    next = withStage(next, skill, above, { ...aboveRec, status: 'practice' });
  }
  return refreshUnlocks(next);
}

function sameItem(d: ItemDrop, skill: SkillId, itemKey: string): boolean {
  return d.skill === skill && d.itemKey === itemKey;
}

function applyItemDrop(state: ChildState, answer: Answer): ChildState {
  const { skill, stage, itemKey } = answer;
  const shownHere = state.itemDrops.find((d) => sameItem(d, skill, itemKey) && d.shownAt === stage);
  if (answer.firstTryCorrect) {
    // Right at the lower stage: the item goes back to its own stage.
    return shownHere ? { ...state, itemDrops: state.itemDrops.filter((d) => d !== shownHere) } : state;
  }
  if (answer.secondTryCorrect !== false) return state;
  const below = stageBelow(getSkill(skill), stage);
  if (!below) return state;
  if (shownHere) {
    const lowered: ItemDrop = { ...shownHere, shownAt: below };
    return { ...state, itemDrops: state.itemDrops.map((d) => (d === shownHere ? lowered : d)) };
  }
  if (state.itemDrops.some((d) => sameItem(d, skill, itemKey) && d.homeStage === stage)) return state;
  const fact = factsForSkill(skill).find((f) => factKey(f) === itemKey);
  if (!fact) return state;
  return { ...state, itemDrops: [...state.itemDrops, { skill, itemKey, fact, homeStage: stage, shownAt: below }] };
}

function recordCheck(state: ChildState, answer: Answer, rec0: StageRecord, today: number): RecordResult {
  const { skill, stage } = answer;
  const results = [...checkAnswersToday(rec0, today), answer.firstTryCorrect];
  const rec = remember(rec0, answer.responseMs);
  if (results.length < DEFAULTS.checkLength) {
    return { state: withStage(state, skill, stage, { ...rec, checkProgress: { day: today, results } }), events: [], scored: true };
  }
  const passed = results.filter(Boolean).length >= DEFAULTS.checkPassCount;
  if (!passed) {
    // A slip: back to practice. Later stages stay open; nothing earned is touched.
    const slipped: StageRecord = {
      ...rec,
      status: 'practice',
      window: [],
      gatePassedDay: null,
      checksPassed: 0,
      lastCheckDay: today,
      checkProgress: null,
      slips: rec.slips + 1,
      lastSlipDay: today,
    };
    return { state: withStage(state, skill, stage, slipped), events: [], scored: true };
  }
  const checksPassed = rec.checksPassed + 1;
  const mastered = checksPassed >= DEFAULTS.checkOffsetsDays.length;
  const updated: StageRecord = {
    ...rec,
    checksPassed,
    lastCheckDay: today,
    checkProgress: null,
    status: mastered ? 'mastered' : 'awaitingChecks',
    masteredDay: mastered ? today : rec.masteredDay,
  };
  let next = withStage(state, skill, stage, updated);
  const events: EngineEvent[] = [];
  const skillRec = next.skills[skill]!;
  const allMastered = getSkill(skill).stages.every((s) => skillRec.stages[s]?.status === 'mastered');
  if (allMastered && !skillRec.masteryAwarded) {
    next = withSkill(next, skill, { ...skillRec, masteryAwarded: true });
    events.push({ type: 'skillMastered', skill, day: today });
  }
  return { state: next, events, scored: true };
}

function recordPlacement(state: ChildState, answer: Answer, today: number): ChildState {
  const { skill } = answer;
  const def = getSkill(skill);
  const skillRec = state.skills[skill]!;
  const results = [...skillRec.placement!.results, answer.firstTryCorrect];
  if (results.length < DEFAULTS.placementLength) {
    return withSkill(state, skill, { ...skillRec, placement: { status: 'pending', results, day: today } });
  }
  const passed = results.filter(Boolean).length >= DEFAULTS.placementPassCount;
  const stages: Partial<Record<Stage, StageRecord>> = { ...skillRec.stages };
  if (passed) {
    // Treated as gate-passed at every stage; delayed checks still apply.
    for (const stage of def.stages) stages[stage] = gatePassedRecord(stages[stage]!, today);
  } else {
    const first = def.stages[0] as Stage;
    stages[first] = { ...stages[first]!, status: 'practice' };
  }
  const next = withSkill(state, skill, {
    ...skillRec,
    stages,
    placement: { status: passed ? 'passed' : 'failed', results, day: today },
  });
  return refreshUnlocks(next);
}

/** End a session. Always emits sessionFinished (an egg, whatever the score). */
export function finishSession(
  state: ChildState,
  game: GameId,
  now: number,
): { readonly state: ChildState; readonly events: readonly EngineEvent[] } {
  const day = dayNumber(now);
  return {
    state: { ...state, sessionsFinished: state.sessionsFinished + 1, lastSessionDay: day },
    events: [{ type: 'sessionFinished', game, day }],
  };
}
