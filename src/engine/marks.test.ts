/** Skills marked known by a starting grade or a move up (issue #150, ADR 0013 points 2 and 3). */
import { describe, expect, it } from 'vitest';
import {
  GAMES,
  SKILLS,
  adultSummary,
  createChildState,
  deserialize,
  finishSession,
  getSkill,
  planSession,
  recordAnswer,
  seededRng,
  serialize,
  setGrade,
  skillsForGrade,
  suggestedGame,
  tryOutState,
  unlockedGames,
  type ChildState,
  type SkillId,
} from './index';
import { SETTLED, answer, at, passGate, stagesAt } from './test-helpers';

const NOW = at(2026, 12, 28);
const DAY = 86_400_000;
const K = skillsForGrade('K').map((d) => d.id);
const G1 = SKILLS.filter((d) => d.grade === '1').map((d) => d.id);
const reload = (s: ChildState) => deserialize(serialize(s));
const asked = (s: ChildState, game: (typeof GAMES)[number], seed: number, now = NOW) =>
  planSession(s, game, now, seededRng(seed)).steps.flatMap((x) => (x.type === 'question' ? [x] : []));

describe('a profile that starts in grade 1', () => {
  const start = createChildState('p1', '1');

  it('has every kindergarten skill marked known, with no quick questions, and its record untouched', () => {
    expect(Object.keys(start.marks!)).toEqual(K);
    for (const id of K) {
      expect(start.skills[id]!.placement, id).toBeNull();
      expect(Object.values(start.skills[id]!.stages).every((t) => t.status === 'locked' && !t.gatePassedEver), id).toBe(true);
    }
    expect(reload(start)).toEqual(start);
  });

  it('is asked no kindergarten question in any open game, and grade 1 work is open at once', () => {
    const games = unlockedGames(start);
    expect(games).toContain(suggestedGame(start, NOW));
    expect(games.length).toBeGreaterThan(1);
    for (const game of games) {
      for (let seed = 1; seed <= 5; seed++) {
        const qs = asked(start, game, seed);
        expect(qs.length, game).toBeGreaterThanOrEqual(12);
        expect(qs.filter((q) => getSkill(q.question.skill).grade === 'K'), game).toEqual([]);
        expect(new Set(qs.map((q) => q.meta.kind)), game).toEqual(new Set(['practice']));
      }
    }
  });

  it('plays 60 days of the highlighted game, always right: never a kindergarten question, and most grade 1 skills open', () => {
    let s = start;
    for (let d = 0; d < 60; d++) {
      const now = NOW + d * DAY;
      const game = suggestedGame(s, now)!;
      for (const q of asked(s, game, d + 1, now)) {
        expect(getSkill(q.question.skill).grade).toBe('1');
        s = recordAnswer(s, { skill: q.question.skill, stage: q.question.stage, itemKey: q.question.itemKey, firstTryCorrect: true, kind: q.meta.kind, muted: false, responseMs: 1 }, now).state;
      }
      s = finishSession(s, game, now).state;
    }
    const open = G1.filter((id) => Object.values(s.skills[id]!.stages).some((t) => t.status !== 'locked'));
    expect(open.length).toBeGreaterThan(G1.length / 2);
    for (const id of K) expect(s.skills[id], id).toEqual(start.skills[id]);
  });

  it('an answer on a marked skill is never scored, and brings no mastery', () => {
    const r = recordAnswer(start, answer('k-see-to-5', 'counters', true), NOW);
    expect(r.scored).toBe(false);
    expect(r.state.skills['k-see-to-5']).toEqual(start.skills['k-see-to-5']);
  });

  it('moved back to kindergarten, the marks go and kindergarten starts from its first skill', () => {
    const down = setGrade(start, 'K');
    expect(down.marks).toBeUndefined();
    expect(unlockedGames(down)).toEqual(['flash-frame']);
    expect(asked(down, 'flash-frame', 1).every((q) => q.question.skill === 'k-see-to-5')).toBe(true);
  });
});

describe('moving up part-way', () => {
  const midway = () => {
    let s = createChildState('rex');
    for (const id of ['k-see-to-5', 'k-see-6-to-10', 'k-join-to-5'] as SkillId[]) s = passGate(s, id, 'counters', NOW);
    return recordAnswer(s, answer('k-split-to-5', 'counters', false), NOW).state; // one wrong answer: started
  };

  it('started skills carry on, the others are marked known, and up and back leaves every record as it was', () => {
    const before = midway();
    const up = setGrade(before, '1');
    const started: SkillId[] = ['k-see-to-5', 'k-see-6-to-10', 'k-join-to-5', 'k-split-to-5'];
    expect(Object.keys(up.marks!)).toEqual(K.filter((id) => !started.includes(id)));
    for (const id of K) expect(up.skills[id], id).toEqual(before.skills[id]);
    const back = setGrade(reload(up), 'K');
    expect(back.marks).toBeUndefined();
    for (const id of K) expect(back.skills[id], id).toEqual(before.skills[id]);
    expect(setGrade(back, '1')).toEqual(up);
  });

  it('a quick question answered counts as started, and quick questions waiting stay', () => {
    const sparkle = recordAnswer(createChildState('sparkle'), answer('k-see-to-5', 'counters', true, { kind: 'placement' }), NOW).state;
    const again = setGrade(setGrade(sparkle, 'K'), '1');
    expect(again.marks).toBeUndefined();
    expect(again).toEqual(sparkle);
  });
});

describe('a marked skill that was already open', () => {
  it('is not asked or scored: open and never tried, then marked by moving up', () => {
    const rex = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    expect(rex.skills['k-join-to-5']!.stages.counters!.status).toBe('practice');
    const up = setGrade(rex, '1');
    expect(up.marks!['k-join-to-5']).toBe('grade');
    const r = recordAnswer(up, answer('k-join-to-5', 'counters', true), NOW);
    expect(r.scored).toBe(false);
    expect(r.state.skills['k-join-to-5']).toEqual(rex.skills['k-join-to-5']);
    for (const game of unlockedGames(up)) for (const q of asked(up, game, 3)) expect(q.question.skill).not.toBe('k-join-to-5');
  });

  it('does not make a finished game look unfinished to the suggestion', () => {
    const done = stagesAt(createChildState('p1', '1'), 'g1-cut-circles', SETTLED, NOW);
    const s = { ...done, lastPlayedDay: { 'flash-frame': 1, 'bond-builder': 1 } };
    expect(suggestedGame(s, NOW)).toBe('flash-frame');
  });
});

describe('Rex and Sparkle get no mark they were not given', () => {
  it('neither when new, nor when a save is loaded, nor for a skill added since the save', () => {
    for (const s of [createChildState('rex'), createChildState('sparkle')]) {
      expect('marks' in s).toBe(false);
      expect(serialize(reload(s))).toBe(serialize(s));
    }
    const { 'k-cut-bars': _new, ...older } = createChildState('sparkle').skills;
    const loaded = reload({ ...createChildState('sparkle'), skills: older });
    expect(loaded.marks).toBeUndefined();
    expect(loaded.skills['k-cut-bars']!.placement?.status).toBe('pending');
  });

  it('a made grade 1 profile has a kindergarten skill added later marked known', () => {
    const start = createChildState('p1', '1');
    const { 'k-cut-bars': _new, ...older } = start.skills;
    const { 'k-cut-bars': _mark, ...marks } = start.marks!;
    expect(reload({ ...start, skills: older, marks }).marks).toEqual(start.marks);
  });
});

it('a try-out for a made profile has no marks, so it reviews earlier skills as for Rex and Sparkle', () => {
  expect(tryOutState('p1', 'g1-see-to-20', 'counters', NOW).marks).toBeUndefined();
});

describe('what a grown-up is told', () => {
  const settle = (s: ChildState, ids: readonly SkillId[]) => ids.reduce((st, id) => stagesAt(st, id, SETTLED, NOW), s);

  it('a marked skill is marked, never solid; the grade completes when every other skill is solid', () => {
    const start = createChildState('p1', '1');
    const fresh = adultSummary(start, NOW);
    expect(fresh.gradeComplete).toBe(false);
    expect(fresh.skills.filter((s) => s.marked).map((s) => s.skill)).toEqual(K);
    expect(fresh.skills.filter((s) => s.marked).every((s) => s.rating === 'untouched' && !s.masteryAwarded)).toBe(true);
    expect(adultSummary(settle(start, G1.slice(1)), NOW).gradeComplete).toBe(false);
    expect(adultSummary(settle(start, G1), NOW).gradeComplete).toBe(true);
  });

  it('a mark that means nothing in a save is dropped', () => {
    const raw = { ...JSON.parse(serialize(createChildState('p1', '1'))), marks: { 'k-see-to-5': 'grade', 'k-teens': 7, 'g1-see-to-20': 'grade', nonsense: 'grade' } };
    expect(deserialize(JSON.stringify(raw)).marks).toEqual({ 'k-see-to-5': 'grade' });
    expect('marks' in deserialize(JSON.stringify({ ...raw, marks: 'x' }))).toBe(false);
  });
});
