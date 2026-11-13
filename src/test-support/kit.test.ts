/**
 * The test kit holds to the engine and the runner: a step built here is the step the planner builds, a walk
 * ends where the runner says the question ends, and a state built at a named point is one the engine reads
 * that way and saves unchanged.
 */
import { describe, expect, it } from 'vitest';
import {
  adultSummary,
  buildQuestion,
  createChildState,
  dayNumber,
  dayToIsoDate,
  deserialize,
  dueChecks,
  getSkill,
  isStageOffered,
  masteryAwardedSkills,
  planSession,
  recordAnswer,
  seededRng,
  serialize,
  type AnswerKind,
  type ChildState,
  type PlanStep,
  type QuestionStep,
  type Stage,
  type StageRecord,
} from '../engine';
import { gameModule } from '../games/registry';
import { SETTLED, along, begin, masteryCreatureAwarded, placementPassed, questionStep, stagesAt, walk, walkTo, wrongAt } from '.';

const NOW = new Date(2026, 10, 11, 10).getTime();
const questions = (steps: readonly PlanStep[]) => steps.flatMap((s) => (s.type === 'question' ? [s] : []));

describe('a plan step built by the kit is the planner’s', () => {
  // A plan holding each kind of question the planner asks.
  const placing = createChildState('sparkle');
  const joining = (['k-join-to-5', 'k-join-to-10'] as const).reduce<ChildState>(
    (s, id) => ({ ...s, skills: { ...s.skills, [id]: { ...s.skills[id]!, placement: { status: 'pending', results: [true, true, true], day: null, track: null } } } }),
    placing,
  );
  const checking = stagesAt(stagesAt(createChildState('rex'), 'k-see-to-5', SETTLED, NOW, ['counters']), 'k-see-to-5', { kind: 'checking', gateDaysAgo: 30, checksPassed: 0, lastCheckDaysAgo: 30 }, NOW, ['blank']);
  const planned: Record<AnswerKind, QuestionStep | undefined> = {
    practice: questions(planSession(createChildState('rex'), 'flash-frame', NOW, seededRng(1)).steps).find((s) => s.meta.kind === 'practice'),
    check: questions(planSession(checking, 'flash-frame', NOW, seededRng(1)).steps).find((s) => s.meta.kind === 'check'),
    placement: questions(planSession(placing, 'flash-frame', NOW, seededRng(1)).steps).find((s) => s.meta.kind === 'placement'),
    warmup: questions(planSession(joining, 'bond-builder', NOW, seededRng(3)).steps).find((s) => s.meta.kind === 'warmup'),
  };

  for (const kind of ['practice', 'check', 'placement', 'warmup'] as const) {
    it(`${kind}: the same meta`, () => {
      const st = planned[kind]!;
      expect(st, kind).toBeDefined();
      expect(questionStep(st.question, kind, st.meta.droppedFrom)).toEqual(st);
    });
  }

  it('defaults to practice, not dropped', () => {
    const st = planned.practice!;
    expect(questionStep(st.question)).toEqual({ ...st, meta: { ...st.meta, droppedFrom: null } });
  });
});

describe('one walk through the runner', () => {
  const mod = gameModule('make-ten-mover')!;
  const q = buildQuestion({ skill: 'g1-add-across-10', stage: 'counters', fact: { kind: 'add', a: 8, b: 6 }, flashMs: 3000 });
  const start = (kind: AnswerKind = 'practice') => begin(q, { kind, presentSteps: mod.presentSteps, partSteps: mod.partSteps });

  it('right first time on every part: a celebration, every part asked, and the presentation between parts walked', () => {
    const states = walk(start(), along('right'));
    expect(states.at(-1)!.phase.kind).toBe('celebrate');
    expect(states.filter((s) => s.phase.kind === 'answer').map((s) => (s.phase as { part: number }).part)).toEqual([0, 1]);
    expect(states.some((s) => s.phase.kind === 'present')).toBe(true);
  });

  it('wrong then right: a reveal, then a celebration; wrong twice: the answer shown on the first part', () => {
    const fixed = walk(start(), along('fixed'));
    expect(fixed.some((s) => s.phase.kind === 'answer' && s.phase.helped)).toBe(true);
    expect(fixed.at(-1)!.phase.kind).toBe('celebrate');
    expect(walkTo(start(), along('wrong')).phase).toEqual({ kind: 'showAnswer', part: 0 });
    expect(walkTo(start(), wrongAt(1)).phase).toEqual({ kind: 'showAnswer', part: 1 });
  });

  it('in a check an unhelped miss moves on; through to the end of the session when asked', () => {
    expect(walkTo(start('check'), along('wrong')).phase.kind).toBe('moveOn');
    expect(walkTo(start(), along('wrong'), { stopAt: ['finished'] }).phase.kind).toBe('finished');
  });

  it('a list of taps: stops when it runs out at a question, or right after the last tap without settling', () => {
    expect(walkTo(start(), [2]).phase).toEqual({ kind: 'answer', part: 1, helped: false });
    expect(walkTo(start(), [2], { settle: false }).phase.kind).toBe('present');
    expect(walk(start(), [], { settle: false })).toHaveLength(1);
  });

  it('a script with more taps than the question takes is an error, as is settle: false with a function script', () => {
    expect(() => walk(start(), [2, 14, 9])).toThrow(/1 tap left/);
    expect(() => walk(start('check'), [1, 2])).toThrow(/1 tap left/);
    expect(() => walk(start(), along('right'), { settle: false })).toThrow(/settle: false/);
  });
});

describe('a child’s state at a named point', () => {
  const rex = createChildState('rex');

  it('open: the stage is offered, in practice, untried', () => {
    const s = stagesAt(createChildState('sparkle'), 'g1-add-across-10', { kind: 'open' }, NOW, ['counters']);
    expect(isStageOffered(s, 'g1-add-across-10', 'counters')).toBe(true);
    expect(s.skills['g1-add-across-10']!.stages.counters).toEqual({ ...createChildState('sparkle').skills['g1-add-across-10']!.stages.counters, status: 'practice' });
  });

  it('mastered: the adult summary says so, with the days counted back from now', () => {
    const s = stagesAt(rex, 'k-see-to-5', SETTLED, NOW);
    const row = adultSummary(s, NOW).skills.find((k) => k.skill === 'k-see-to-5')!;
    expect(row.stages.every((st) => st.status === 'mastered')).toBe(true);
    expect(row.rating).toBe('solid');
    expect(s.skills['k-see-to-5']!.stages.counters).toMatchObject({ gatePassedDay: dayNumber(NOW) - 15, masteredDay: dayNumber(NOW) - 5, checksPassed: 3 });
  });

  it('mastered: each stage is the one the engine writes on passing its third check, field by field (the answers’ own record aside)', () => {
    // The engine's way there: every gate passed on one day, each stage's three checks passed on the days they fall due.
    const skill = 'k-see-to-5';
    const october = (day: number) => new Date(2026, 9, day, 10).getTime();
    const right = (stage: Stage, kind: AnswerKind) => ({ skill, stage, itemKey: 'x', firstTryCorrect: true, kind, muted: false, responseMs: 1 }) as const;
    let engine = rex;
    for (const stage of getSkill(skill).stages) {
      for (let i = 0; i < 200 && engine.skills[skill]!.stages[stage]!.status !== 'awaitingChecks'; i++) engine = recordAnswer(engine, right(stage, 'practice'), october(20)).state;
    }
    for (const day of [21, 23, 27]) {
      for (const stage of getSkill(skill).stages) for (let i = 0; i < 6; i++) engine = recordAnswer(engine, right(stage, 'check'), october(day)).state;
    }
    const kit = stagesAt(rex, skill, { kind: 'mastered', daysAgo: dayNumber(NOW) - dayNumber(october(27)), gateDaysAgo: dayNumber(NOW) - dayNumber(october(20)) }, NOW);

    // What the answers leave (the window, the flash record, the counts and times) is the record's own: the kit leaves it as given.
    // So is the flash duration of a stage practised at a flash with no gate on it (here counters); the speed stage's is fixed by its gate.
    const named = (stage: Stage, rec: StageRecord) => {
      const { window: _w, flashRecent: _f, scoredAnswers: _s, recentResponseMs: _r, flashIndex, ...rest } = rec;
      return stage === 'counters' ? rest : { ...rest, flashIndex };
    };
    for (const stage of getSkill(skill).stages) {
      const reached = engine.skills[skill]!.stages[stage]!;
      expect(reached.status, stage).toBe('mastered');
      expect(named(stage, kit.skills[skill]!.stages[stage]!), stage).toEqual(named(stage, reached));
    }
    expect(kit.skills[skill]!.stages.counters!.flashIndex).toBe(rex.skills[skill]!.stages.counters!.flashIndex);
  });

  it('checking: its next check falls due as the engine counts', () => {
    const due = stagesAt(rex, 'k-see-to-5', { kind: 'checking', gateDaysAgo: 30, checksPassed: 1, lastCheckDaysAgo: 30, flashIndex: 2 }, NOW, ['counters']);
    expect(dueChecks(due, NOW).map((d) => `${d.skill}/${d.stage}`)).toContain('k-see-to-5/counters');
    expect(due.skills['k-see-to-5']!.stages.counters!.flashIndex).toBe(2);
    const today = stagesAt(rex, 'k-see-to-5', { kind: 'checking', gateDaysAgo: 0, checksPassed: 0, lastCheckDaysAgo: 0 }, NOW, ['counters']);
    expect(dueChecks(today, NOW)).toEqual([]);
  });

  it('checking: the gate day, the checks passed and the last check day are as named, and the adult summary reads them so', () => {
    const s = stagesAt(rex, 'k-see-to-5', { kind: 'checking', gateDaysAgo: 7, checksPassed: 2, lastCheckDaysAgo: 3 }, NOW, ['counters']);
    expect(s.skills['k-see-to-5']!.stages.counters).toMatchObject({ status: 'awaitingChecks', gatePassedEver: true, gatePassedDay: dayNumber(NOW) - 7, checksPassed: 2, lastCheckDay: dayNumber(NOW) - 3 });
    const row = adultSummary(s, NOW).skills.find((k) => k.skill === 'k-see-to-5')!.stages.find((st) => st.stage === 'counters')!;
    expect(row).toMatchObject({ status: 'awaitingChecks', gatePassedDate: dayToIsoDate(dayNumber(NOW) - 7), checksPassed: 2 });
  });

  it('a mastery creature awarded: the engine lists the skill, in record order', () => {
    const s = (['k-teens', 'k-see-to-5'] as const).reduce((st, id) => masteryCreatureAwarded(stagesAt(st, id, SETTLED, NOW), id), createChildState('sparkle'));
    expect(masteryAwardedSkills(s)).toEqual(['k-see-to-5', 'k-teens']);
    expect(deserialize(serialize(s)).skills['k-teens']!.masteryAwarded).toBe(true);
  });

  it('a mastery creature is refused for a skill with a stage not mastered, as the engine awards it only once every stage is', () => {
    expect(() => masteryCreatureAwarded(rex, 'k-see-to-5')).toThrow(/k-see-to-5 is not mastered/);
    const allButSpeed = stagesAt(rex, 'k-see-to-5', SETTLED, NOW, ['counters', 'blank', 'numerals', 'missing']);
    expect(() => masteryCreatureAwarded(allButSpeed, 'k-see-to-5')).toThrow(/k-see-to-5 is not mastered.*\bfast\b/);
    // Not locked either: a speed stage in practice, or waiting for its last check, is still refused.
    expect(() => masteryCreatureAwarded(stagesAt(allButSpeed, 'k-see-to-5', { kind: 'open' }, NOW, ['fast']), 'k-see-to-5')).toThrow(/k-see-to-5 is not mastered.*\bfast\b/);
    const lastCheckWaiting = stagesAt(allButSpeed, 'k-see-to-5', { kind: 'checking', gateDaysAgo: 7, checksPassed: 2, lastCheckDaysAgo: 3, flashIndex: 4 }, NOW, ['fast']);
    expect(() => masteryCreatureAwarded(lastCheckWaiting, 'k-see-to-5')).toThrow(/k-see-to-5 is not mastered.*\bfast\b/);
    expect(masteryCreatureAwarded(stagesAt(allButSpeed, 'k-see-to-5', SETTLED, NOW, ['fast']), 'k-see-to-5').skills['k-see-to-5']!.masteryAwarded).toBe(true);
  });

  it('placement passed: on the mastered track', () => {
    const s = placementPassed(createChildState('sparkle'), 'k-see-to-5', NOW);
    expect(s.skills['k-see-to-5']!.placement).toEqual({ status: 'passed', results: [true, true, true, true], day: dayNumber(NOW) - 20, track: 'mastered' });
  });

  it('every point is a save the engine loads as built (loading may open what the point unlocks, nothing more)', () => {
    const built: [ChildState, readonly Stage[]][] = [
      [stagesAt(rex, 'k-see-to-5', { kind: 'open' }, NOW, ['counters']), ['counters']],
      [stagesAt(rex, 'k-see-to-5', SETTLED, NOW), getSkill('k-see-to-5').stages],
      [stagesAt(rex, 'k-see-to-5', { kind: 'mastered', daysAgo: 1 }, NOW), getSkill('k-see-to-5').stages],
      [stagesAt(rex, 'k-see-to-5', { kind: 'checking', gateDaysAgo: 7, checksPassed: 2, lastCheckDaysAgo: 3, flashIndex: 4 }, NOW, ['fast']), ['fast']],
      [placementPassed(stagesAt(createChildState('sparkle'), 'k-see-to-5', SETTLED, NOW), 'k-see-to-5', NOW), getSkill('k-see-to-5').stages],
    ];
    for (const [s, stages] of built) {
      const loaded = deserialize(serialize(s)).skills['k-see-to-5']!;
      for (const stage of stages) expect(loaded.stages[stage], stage).toEqual(s.skills['k-see-to-5']!.stages[stage]);
      expect(loaded.placement).toEqual(s.skills['k-see-to-5']!.placement);
    }
  });
});
