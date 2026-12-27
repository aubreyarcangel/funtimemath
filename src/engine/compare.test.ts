/**
 * Comparing two quantities (Match maker; docs/teaching/match-maker.md): the
 * skills, their facts, their answers, and what they do to unlocking, grade 1
 * placement, grade complete and saves from before they existed.
 */
import { describe, expect, it } from 'vitest';
import { adultSummary } from './summary';
import { dayNumber } from './calendar';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { COMPARE_CHOICE, COMPARE_MOST_APART, buildQuestion, factsForSkill, type CompareAsk, type Fact } from './items';
import { deserialize, serialize } from './persistence';
import { planSession, suggestedGame, unlockedGames } from './plan';
import { recordAnswer } from './record';
import { seededRng } from './rng';
import { getSkill, skillsForGrade, type SkillId } from './skills';
import { createChildState, isStageOffered, placementTrackStage, setGrade, type ChildState } from './state';
import { at, miss, ok, passAllGates, passGate, play } from './test-helpers';
import { tryOutState } from './tryout';

const NOW = at(2026, 11, 10);
const COMPARE: readonly SkillId[] = ['k-compare-to-5', 'k-compare-to-10', 'g1-compare-to-20'];
type CompareFact = Extract<Fact, { kind: 'compare' }>;
const compareFacts = (skill: SkillId) => factsForSkill(skill) as readonly CompareFact[];

describe('the comparing skills', () => {
  it('are three, in the Match maker game, at the counters stage only (no stage without support; docs/teaching/match-maker.md)', () => {
    for (const id of COMPARE) {
      const def = getSkill(id);
      expect(def.game, id).toBe('match-maker');
      expect(def.stages, id).toEqual(['counters']);
      expect(def.speed, id).toBe(false);
      expect(def.flashCounters, id).toBe(false);
    }
    expect(getSkill('k-compare-to-5').grade).toBe('K');
    expect(getSkill('k-compare-to-10').grade).toBe('K');
    expect(getSkill('g1-compare-to-20').grade).toBe('1');
  });

  it('each quantity is drawn on a five frame within 5 (as seeing 1 to 5 is), one ten frame within 10, and two ten frames in grade 1', () => {
    expect(getSkill('k-compare-to-5').frame).toBe('five-frame');
    expect(getSkill('k-compare-to-5').frame).toBe(getSkill('k-see-to-5').frame);
    expect(getSkill('k-compare-to-10').frame).toBe('ten-frame');
    expect(getSkill('g1-compare-to-20').frame).toBe('two-ten-frames');
  });

  it('sit after seeing the quantities they compare: within 5 after seeing 1 to 5, then within 10, then within 20 (R92, R63)', () => {
    expect(getSkill('k-compare-to-5').prerequisites).toEqual(['k-see-to-5']);
    expect(getSkill('k-compare-to-10').prerequisites).toEqual(['k-compare-to-5', 'k-see-6-to-10']);
    expect(getSkill('g1-compare-to-20').prerequisites).toEqual(['k-compare-to-10', 'g1-see-to-20']);
  });
});

describe('comparing facts', () => {
  it('within 5: both numbers 1 to 5', () => {
    for (const f of compareFacts('k-compare-to-5')) {
      expect(Math.min(f.top, f.bottom)).toBeGreaterThanOrEqual(1);
      expect(Math.max(f.top, f.bottom)).toBeLessThanOrEqual(5);
    }
  });

  it('within 10: the larger is 6 to 10, so it is not the within-5 skill again', () => {
    for (const f of compareFacts('k-compare-to-10')) {
      expect(Math.min(f.top, f.bottom)).toBeGreaterThanOrEqual(1);
      expect(Math.max(f.top, f.bottom)).toBeGreaterThanOrEqual(6);
      expect(Math.max(f.top, f.bottom)).toBeLessThanOrEqual(10);
    }
  });

  it('within 20: the larger is 11 to 20, so the second frames are always in play', () => {
    for (const f of compareFacts('g1-compare-to-20')) {
      expect(Math.min(f.top, f.bottom)).toBeGreaterThanOrEqual(1);
      expect(Math.max(f.top, f.bottom)).toBeGreaterThanOrEqual(11);
      expect(Math.max(f.top, f.bottom)).toBeLessThanOrEqual(20);
    }
  });

  it('never an empty row, and at most 5 extras, so the extras are seen at a glance (R64)', () => {
    for (const id of COMPARE) {
      for (const f of compareFacts(id)) {
        expect(f.top, id).toBeGreaterThan(0);
        expect(f.bottom, id).toBeGreaterThan(0);
        expect(Math.abs(f.top - f.bottom), id).toBeLessThanOrEqual(COMPARE_MOST_APART);
        expect(COMPARE_MOST_APART).toBe(5);
      }
    }
  });

  it('puts the larger on top and on the bottom alike: every unequal pair comes both ways', () => {
    for (const id of COMPARE) {
      const keys = new Set(compareFacts(id).map((f) => `${f.top},${f.bottom},${f.ask}`));
      const unequal = compareFacts(id).filter((f) => f.top !== f.bottom);
      expect(unequal.filter((f) => f.top > f.bottom).length, id).toBe(unequal.filter((f) => f.top < f.bottom).length);
      for (const f of unequal) expect(keys.has(`${f.bottom},${f.top},${f.ask}`), id).toBe(true);
    }
  });

  it('asks every pair, same ones too, both with "more" and with "fewer": half and half in every skill (R15, R90)', () => {
    for (const id of COMPARE) {
      const all = compareFacts(id);
      const fewer = all.filter((f) => f.ask === 'fewer');
      expect(fewer.length * 2, id).toBe(all.length);
      const key = (f: CompareFact) => `${f.top},${f.bottom}`;
      expect(fewer.map(key).sort(), id).toEqual(all.filter((f) => f.ask === 'more').map(key).sort());
      expect(fewer.some((f) => f.top === f.bottom), id).toBe(true);
    }
  });

  it('asks "are they the same?" for real: about one question in five is a same pair (judgement), in every skill', () => {
    for (const id of COMPARE) {
      const all = compareFacts(id);
      const same = all.filter((f) => f.top === f.bottom).length / all.length;
      expect(same, id).toBeGreaterThanOrEqual(0.15);
      expect(same, id).toBeLessThanOrEqual(0.25);
    }
  });

  it('draws same pairs at that rate, and "fewer" about half the time, through the real planner too', () => {
    const s = tryOutState('rex', 'k-compare-to-10', 'counters', NOW);
    let same = 0;
    let fewer = 0;
    let all = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const plan = planSession(s, 'match-maker', NOW, seededRng(seed));
      for (const st of plan.steps) {
        if (st.type !== 'question' || st.question.fact.kind !== 'compare') continue;
        all++;
        if (st.question.fact.top === st.question.fact.bottom) same++;
        if (st.question.fact.ask === 'fewer') fewer++;
      }
    }
    expect(all).toBeGreaterThan(500);
    expect(fewer / all).toBeGreaterThan(0.35);
    expect(fewer / all).toBeLessThan(0.65);
    expect(same / all).toBeGreaterThan(0.12);
    expect(same / all).toBeLessThan(0.3);
  });
});

describe('comparing answers: the same, or which has more (or fewer), then how many', () => {
  const q = (skill: SkillId, top: number, bottom: number, ask: CompareAsk = 'more') =>
    buildQuestion({ skill, stage: 'counters', fact: { kind: 'compare', top, bottom, ask }, flashMs: 3000 });

  it('asked "fewer": the row with fewer, then the difference; its own item key', () => {
    const question = q('k-compare-to-10', 4, 7, 'fewer');
    expect(question.expected).toEqual([COMPARE_CHOICE.top, 3]);
    expect(question.itemKey).toBe('compare:4,7:fewer');
    expect(q('g1-compare-to-20', 15, 12, 'fewer').expected).toEqual([COMPARE_CHOICE.bottom, 3]);
    expect(q('k-compare-to-5', 3, 3, 'fewer').expected).toEqual([COMPARE_CHOICE.same]);
  });

  it('the larger on the bottom: the bottom, then the difference', () => {
    const question = q('k-compare-to-10', 4, 7);
    expect(question.expected).toEqual([COMPARE_CHOICE.bottom, 3]);
    expect(question.itemKey).toBe('compare:4,7');
    expect(question.frame).toBe('ten-frame');
    expect(question.showCounters).toBe(true);
    expect(question.flashMs).toBeNull();
    expect(question.needsHearing).toBe(false);
  });

  it('the larger on top: the top, then the difference', () => {
    expect(q('g1-compare-to-20', 15, 12).expected).toEqual([COMPARE_CHOICE.top, 3]);
  });

  it('the same: the same key, and no second question', () => {
    expect(q('k-compare-to-5', 3, 3).expected).toEqual([COMPARE_CHOICE.same]);
  });

  it('the choices are three different small numbers, and the difference is at least 1 whenever it is asked', () => {
    expect(new Set(Object.values(COMPARE_CHOICE)).size).toBe(3);
    for (const id of COMPARE) {
      for (const f of compareFacts(id)) {
        const e = buildQuestion({ skill: id, stage: 'counters', fact: f, flashMs: 3000 }).expected;
        if (f.top === f.bottom) expect(e).toEqual([COMPARE_CHOICE.same]);
        else {
          const moreRow = f.top > f.bottom ? COMPARE_CHOICE.top : COMPARE_CHOICE.bottom;
          const fewerRow = f.top > f.bottom ? COMPARE_CHOICE.bottom : COMPARE_CHOICE.top;
          expect(e[0]).toBe(f.ask === 'more' ? moreRow : fewerRow);
          expect(e[1]).toBe(Math.abs(f.top - f.bottom));
          expect(e[1]).toBeGreaterThanOrEqual(1);
        }
      }
    }
  });
});

describe('where comparing opens', () => {
  it('a kindergarten child opens Match maker with within 5, once seeing 1 to 5 passes counters', () => {
    const rex = createChildState('rex');
    expect(unlockedGames(rex)).toEqual(['flash-frame']);
    const s = passGate(rex, 'k-see-to-5', 'counters', NOW);
    expect(isStageOffered(s, 'k-compare-to-5', 'counters')).toBe(true);
    expect(isStageOffered(s, 'k-compare-to-10', 'counters')).toBe(false);
    expect(unlockedGames(s)).toEqual(['flash-frame', 'bond-builder', 'match-maker']);
  });

  it('within 10 opens only with both within 5 and seeing 6 to 10 through counters', () => {
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    s = passGate(s, 'k-compare-to-5', 'counters', NOW);
    expect(isStageOffered(s, 'k-compare-to-10', 'counters')).toBe(false);
    s = passGate(s, 'k-see-6-to-10', 'counters', NOW);
    expect(isStageOffered(s, 'k-compare-to-10', 'counters')).toBe(true);
  });

  it('a kindergarten profile never sees the grade 1 comparing skill', () => {
    expect(skillsForGrade('K').map((d) => d.id)).not.toContain('g1-compare-to-20');
  });

  it('a try-out reaches every comparing skill at its one stage', () => {
    for (const id of COMPARE) {
      const s = tryOutState('sparkle', id, 'counters', NOW);
      expect(isStageOffered(s, id, 'counters'), id).toBe(true);
      const plan = planSession(s, 'match-maker', NOW, seededRng(3));
      expect(plan.steps.filter((st) => st.type === 'question').length, id).toBeGreaterThanOrEqual(12);
    }
  });
});

describe('grade 1 placement of the kindergarten comparing skills', () => {
  it('a new grade 1 child places both, in Match maker, which is open for the placement', () => {
    const fresh = createChildState('sparkle');
    expect(fresh.skills['k-compare-to-5']!.placement?.status).toBe('pending');
    expect(fresh.skills['k-compare-to-10']!.placement?.status).toBe('pending');
    expect(unlockedGames(fresh)).toEqual(['flash-frame', 'bond-builder', 'match-maker', 'steady-scale', 'many-ways', 'story-boxes', 'equal-cuts', 'bridge-builder']);
    expect(isStageOffered(fresh, 'g1-compare-to-20', 'counters')).toBe(false);
  });

  it('a skill with only a counters stage keeps its check track on counters', () => {
    expect(placementTrackStage(getSkill('k-compare-to-5'))).toBe('counters');
    expect(placementTrackStage(getSkill('k-see-to-5'))).toBe('missing');
  });

  it('passing placement runs the check track on counters; three passed checks master the skill', () => {
    let s = play(createChildState('sparkle'), 'k-compare-to-5', 'counters', ok(4), NOW, 'placement').state;
    const rec = s.skills['k-compare-to-5']!;
    expect(rec.placement).toMatchObject({ status: 'passed', track: 'checks' });
    expect(rec.stages.counters).toMatchObject({ status: 'awaitingChecks', gatePassedEver: true, gatePassedDay: dayNumber(NOW) });
    expect(dueChecks(s, at(2026, 11, 11)).filter((d) => d.skill === 'k-compare-to-5').map((d) => d.stage)).toEqual(['counters']);
    const events = [];
    for (const day of [11, 13, 17]) {
      const r = play(s, 'k-compare-to-5', 'counters', ok(DEFAULTS.checkLength), at(2026, 11, day), 'check');
      s = r.state;
      events.push(...r.events);
    }
    expect(s.skills['k-compare-to-5']!.stages.counters!.status).toBe('mastered');
    expect(s.skills['k-compare-to-5']!.placement?.track).toBe('mastered');
    expect(events).toEqual([{ type: 'skillMastered', skill: 'k-compare-to-5', day: dayNumber(at(2026, 11, 17)) }]);
  });

  it('a failed track check restarts the skill at counters, as for every placed skill', () => {
    let s = play(createChildState('sparkle'), 'k-compare-to-5', 'counters', ok(4), NOW, 'placement').state;
    s = play(s, 'k-compare-to-5', 'counters', miss(DEFAULTS.checkLength), at(2026, 11, 11), 'check').state;
    const rec = s.skills['k-compare-to-5']!;
    expect(rec.placement?.track).toBe('slipped');
    expect(rec.stages.counters).toMatchObject({ status: 'practice', gatePassedEver: false, slips: 1 });
  });

  it('the grade 1 skill opens once within 10 is placed and seeing to 20 passes counters', () => {
    let s = createChildState('sparkle');
    for (const id of skillsForGrade('K').map((d) => d.id)) s = play(s, id, 'counters', ok(4), NOW, 'placement').state;
    expect(isStageOffered(s, 'g1-compare-to-20', 'counters')).toBe(false);
    s = passGate(s, 'g1-see-to-20', 'counters', NOW);
    expect(isStageOffered(s, 'g1-compare-to-20', 'counters')).toBe(true);
  });
});

describe('grade complete with the comparing skills', () => {
  /** Every skill of the grade mastered except those in `skip`, which are left as they are. */
  function masterAllBut(state: ChildState, skip: readonly SkillId[]): ChildState {
    let s = state;
    for (const def of skillsForGrade(s.grade)) {
      if (skip.includes(def.id)) continue;
      if (s.skills[def.id]?.placement?.status === 'pending') s = play(s, def.id, 'counters', ok(4), NOW, 'placement').state;
      s = passAllGates(s, def.id, def.stages, NOW);
    }
    for (const day of [11, 13, 17]) {
      const now = at(2026, 11, day);
      for (const c of dueChecks(s, now)) s = play(s, c.skill, c.stage, ok(c.remaining), now, 'check').state;
    }
    return s;
  }
  const LATER = at(2026, 11, 17);

  it('a kindergarten child is not complete until both comparing skills are mastered', () => {
    expect(adultSummary(masterAllBut(createChildState('rex'), ['k-compare-to-10']), LATER).gradeComplete).toBe(false);
    expect(adultSummary(masterAllBut(createChildState('rex'), []), LATER).gradeComplete).toBe(true);
  });

  it('a grade 1 child needs the placed kindergarten comparing skills and the grade 1 one', () => {
    expect(adultSummary(masterAllBut(createChildState('sparkle'), ['g1-compare-to-20']), LATER).gradeComplete).toBe(false);
    expect(adultSummary(masterAllBut(createChildState('sparkle'), ['k-compare-to-5']), LATER).gradeComplete).toBe(false);
    expect(adultSummary(masterAllBut(createChildState('sparkle'), []), LATER).gradeComplete).toBe(true);
  });

  it('a comparing skill is solid once its one stage is mastered', () => {
    const s = masterAllBut(createChildState('rex'), []);
    const sum = adultSummary(s, LATER).skills.find((x) => x.skill === 'k-compare-to-5')!;
    expect(sum.stages.map((x) => x.stage)).toEqual(['counters']);
    expect(sum.rating).toBe('solid');
  });
});

describe('saves from before the comparing skills', () => {
  /** A save as the app wrote it before this change: no comparing skill in it. */
  function oldSave(state: ChildState): string {
    const raw = JSON.parse(serialize(state));
    for (const id of COMPARE) delete raw.skills[id];
    return JSON.stringify(raw);
  }

  it('a kindergarten save past seeing 1 to 5 loads, and within 5 opens at counters', () => {
    const before = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    const loaded = deserialize(oldSave(before));
    expect(loaded.skills['k-see-to-5']).toEqual(before.skills['k-see-to-5']);
    expect(loaded.skills['k-compare-to-5']!.stages.counters!.status).toBe('practice');
    expect(loaded.skills['k-compare-to-10']!.stages.counters!.status).toBe('locked');
    expect(loaded.skills['g1-compare-to-20']).toBeUndefined();
  });

  it('a new kindergarten save loads with within 5 still locked', () => {
    const loaded = deserialize(oldSave(createChildState('rex')));
    expect(loaded.skills['k-compare-to-5']!.stages.counters!.status).toBe('locked');
  });

  it('a grade 1 save whose kindergarten skills were all placed places the comparing ones, and keeps everything else', () => {
    let s = createChildState('sparkle');
    for (const def of skillsForGrade('K')) {
      if (COMPARE.includes(def.id)) continue;
      s = play(s, def.id, 'counters', ok(4), NOW, 'placement').state;
    }
    const loaded = deserialize(oldSave(s));
    expect(loaded.skills['k-compare-to-5']!.placement?.status).toBe('pending');
    expect(loaded.skills['k-compare-to-10']!.placement?.status).toBe('pending');
    expect(loaded.skills['k-see-to-5']).toEqual(s.skills['k-see-to-5']);
    expect(loaded.skills['g1-compare-to-20']!.stages.counters!.status).toBe('locked');
    expect(unlockedGames(loaded)).toContain('match-maker');
  });

  it('a placed comparing skill on its track loads and stays on it', () => {
    const s = play(createChildState('sparkle'), 'k-compare-to-5', 'counters', ok(4), NOW, 'placement').state;
    const loaded = deserialize(serialize(s));
    expect(loaded.skills['k-compare-to-5']).toEqual(s.skills['k-compare-to-5']);
  });

  it('a placed comparing skill on its track whose counters record lost its gate day loads reset to practice: counters is its track stage', () => {
    const s = play(createChildState('sparkle'), 'k-compare-to-5', 'counters', ok(4), NOW, 'placement').state;
    const raw = JSON.parse(serialize(s));
    expect(raw.skills['k-compare-to-5'].placement.track).toBe('checks');
    expect(raw.skills['k-compare-to-5'].stages.counters.status).toBe('awaitingChecks');
    raw.skills['k-compare-to-5'].stages.counters.gatePassedDay = null;
    const loaded = deserialize(JSON.stringify(raw)).skills['k-compare-to-5']!.stages.counters!;
    // Its checks need a gate day to run from; with none they could never fall due, so it practises again.
    expect(loaded).toMatchObject({ status: 'practice', checksPassed: 0, checkProgress: null });
  });

  it('a kindergarten child promoted to grade 1 keeps comparing progress and marks known only the untouched comparing skill', () => {
    let rex = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    rex = passGate(rex, 'k-compare-to-5', 'counters', NOW);
    const g1 = setGrade(rex, '1');
    expect(g1.skills['k-compare-to-5']!.placement).toBeNull();
    expect(g1.skills['k-compare-to-5']!.stages.counters!.status).toBe('awaitingChecks');
    expect(g1.skills['k-compare-to-10']!.placement).toBeNull();
    expect(g1.marks?.['k-compare-to-10']).toBe('grade');
  });

  it('answers on the comparing skills are recorded like any other', () => {
    const s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    const r = recordAnswer(s, { skill: 'k-compare-to-5', stage: 'counters', itemKey: 'compare:2,4', firstTryCorrect: true, kind: 'practice', muted: false, responseMs: 1 }, NOW);
    expect(r.scored).toBe(true);
  });
});

describe('what Match maker does to the suggested game', () => {
  it('grade 1: its placement is suggested after Flash frame\'s and Bond builder\'s (pending placement first, in game order)', () => {
    let s = createChildState('sparkle');
    const order: string[] = [];
    for (let i = 0; i < 3; i++) {
      const g = suggestedGame(s, NOW)!;
      order.push(g);
      for (const def of skillsForGrade('K').filter((d) => d.game === g)) s = play(s, def.id, 'counters', miss(4), NOW, 'placement').state;
    }
    expect(order).toEqual(['flash-frame', 'bond-builder', 'match-maker']);
  });

  it('with no placement and no check due, it has the fewest unfinished stages, so it is not suggested before the others are nearly done', () => {
    const s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    expect(unlockedGames(s)).toContain('match-maker');
    expect(suggestedGame(s, NOW)).not.toBe('match-maker');
  });

  it('its most overdue check makes it the suggestion, as for any game', () => {
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    s = passGate(s, 'k-compare-to-5', 'counters', NOW);
    // Flash frame's first check passed on day 1; Match maker's waits, so on day 3 it is the most overdue.
    s = play(s, 'k-see-to-5', 'counters', ok(DEFAULTS.checkLength), at(2026, 11, 11), 'check').state;
    expect(suggestedGame(s, at(2026, 11, 13))).toBe('match-maker');
  });
});
