import { describe, expect, it } from 'vitest';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { flashDurationMs } from './flash';
import { generateQuestion, type QuestionSpec } from './items';
import { planSession, suggestedGame, unlockedGames, type QuestionStep, type SessionPlan } from './plan';
import { recordAnswer } from './record';
import { seededRng } from './rng';
import { getSkill, skillsForGrade } from './skills';
import { createChildState, type ChildState } from './state';
import { tryOutState } from './tryout';
import { answer, at, ok, passAllGates, passGate, play } from './test-helpers';

const DAY0 = at(2026, 11, 2);
const qsteps = (p: SessionPlan): QuestionStep[] => p.steps.flatMap((s) => (s.type === 'question' ? [s] : []));
const questions = (p: SessionPlan): QuestionSpec[] => qsteps(p).map((s) => s.question);

describe('session shape', () => {
  const rex = createChildState('rex');

  it('has 12 to 15 questions', () => {
    const lengths = new Set<number>();
    for (let seed = 0; seed < 200; seed++) {
      const n = questions(planSession(rex, 'flash-frame', DAY0, seededRng(seed))).length;
      expect(n).toBeGreaterThanOrEqual(DEFAULTS.sessionLength.min);
      expect(n).toBeLessThanOrEqual(DEFAULTS.sessionLength.max);
      lengths.add(n);
    }
    expect(lengths.size).toBe(4);
  });

  it('puts one play break at the midpoint', () => {
    for (let seed = 0; seed < 50; seed++) {
      const plan = planSession(rex, 'flash-frame', DAY0, seededRng(seed));
      const breaks = plan.steps.flatMap((s, i) => (s.type === 'playBreak' ? [i] : []));
      expect(breaks).toEqual([Math.floor(questions(plan).length / 2)]);
    }
  });

  it('is deterministic given the same state, clock and seed', () => {
    const s = passAllGates(rex, 'k-see-to-5', ['counters', 'blank'], DAY0);
    const a = planSession(s, 'flash-frame', at(2026, 11, 3), seededRng(42));
    const b = planSession(s, 'flash-frame', at(2026, 11, 3), seededRng(42));
    expect(a).toEqual(b);
    const c = planSession(s, 'flash-frame', at(2026, 11, 3), seededRng(43));
    expect(c).not.toEqual(a);
  });
});

describe('what goes into a session', () => {
  it('a fresh kindergarten profile practises the counters stage only', () => {
    for (let seed = 0; seed < 50; seed++) {
      const steps = qsteps(planSession(createChildState('rex'), 'flash-frame', DAY0, seededRng(seed)));
      expect(
        steps.every((s) => s.question.skill === 'k-see-to-5' && s.question.stage === 'counters' && s.meta.kind === 'practice'),
      ).toBe(true);
    }
  });

  it('never offers numeral stages before counters has passed, across many random plays', () => {
    let s = createChildState('rex');
    const rng = seededRng(9);
    for (let session = 0; session < 40; session++) {
      const now = DAY0 + session * 86_400_000;
      for (const { question: q, meta } of qsteps(planSession(s, 'flash-frame', now, rng))) {
        if (q.stage === 'numerals' || q.stage === 'missing' || q.stage === 'fast') {
          expect(s.skills[q.skill]!.stages.counters!.gatePassedEver).toBe(true);
        }
        s = recordAnswer(s, { ...answer(q.skill, q.stage, rng() < 0.85), itemKey: q.itemKey, kind: meta.kind }, now).state;
      }
    }
  });

  it('only plans skills of the profile’s grade and of the chosen game', () => {
    const k = skillsForGrade('K').map((d) => d.id);
    let s = createChildState('rex');
    s = passAllGates(s, 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0);
    for (let seed = 0; seed < 50; seed++) {
      const qs = questions(planSession(s, 'bond-builder', DAY0, seededRng(seed)));
      expect(qs.every((q) => k.includes(q.skill) && getSkill(q.skill).game === 'bond-builder')).toBe(true);
    }
  });

  it('mostly practises the current stage of the furthest-unlocked skill, with review mixed in', () => {
    const s = passAllGates(createChildState('rex'), 'k-see-to-5', ['counters', 'blank'], DAY0);
    const qs = questions(planSession(s, 'flash-frame', DAY0, seededRng(5)));
    // k-see-6-to-10 opened when k-see-to-5 passed counters; it is now the furthest skill.
    const isFocus = (q: QuestionSpec) => q.skill === 'k-see-6-to-10' && q.stage === 'counters';
    const review = qs.filter((q) => q.skill === 'k-see-to-5');
    expect(qs.filter(isFocus).length).toBeGreaterThanOrEqual(Math.floor((qs.length * 2) / 3));
    expect(review.length).toBeGreaterThan(0);
    // Review is interleaved, not bunched at the end.
    expect(qs.slice(0, 3).some((q) => !isFocus(q))).toBe(true);
  });
});

describe('delayed checks in a session', () => {
  const twoDue = passAllGates(createChildState('rex'), 'k-see-to-5', ['counters', 'blank'], DAY0);
  const next = at(2026, 11, 3);

  it('flags check questions only in meta, most overdue check first', () => {
    expect(dueChecks(twoDue, next)).toHaveLength(2);
    for (let seed = 0; seed < 50; seed++) {
      const steps = qsteps(planSession(twoDue, 'flash-frame', next, seededRng(seed)));
      const checks = steps.filter((s) => s.meta.kind === 'check');
      expect(checks).toHaveLength(DEFAULTS.maxChecksPerSession * DEFAULTS.checkLength);
      expect(checks.every((s) => !s.meta.hints && s.meta.scored)).toBe(true);
      // The most overdue check (counters, by stage order) is the one asked.
      expect(checks.every((s) => s.question.stage === 'counters')).toBe(true);
    }
  });

  it('alternates check and other questions from the start, never two checks side by side', () => {
    const states: ChildState[] = [
      twoDue,
      passAllGates(createChildState('rex'), 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0),
      play(twoDue, 'k-see-to-5', 'counters', ok(3), next, 'check').state,
    ];
    const firstAt = new Set<number>();
    let sessionsWithChecks = 0;
    for (const s of states) {
      for (let seed = 0; seed < 60; seed++) {
        const steps = qsteps(planSession(s, 'flash-frame', next, seededRng(seed)));
        const isCheck = steps.map((st) => st.meta.kind === 'check');
        const checkCount = isCheck.filter(Boolean).length;
        if (checkCount === 0) continue;
        sessionsWithChecks++;
        expect(steps.length - checkCount).toBeGreaterThanOrEqual(DEFAULTS.checkLength);
        for (let i = 1; i < isCheck.length; i++) expect(isCheck[i - 1] && isCheck[i]).toBe(false);
        firstAt.add(isCheck.indexOf(true));
      }
    }
    expect(sessionsWithChecks).toBeGreaterThan(100);
    expect([...firstAt].sort()).toEqual([0, 1]);
  });

  it('renders a check question exactly as a practice question of the same stage and fact', () => {
    const steps = qsteps(planSession(twoDue, 'flash-frame', next, seededRng(7)));
    for (const { question: q, meta } of steps.filter((s) => s.meta.kind === 'check')) {
      const practice = generateQuestion(q.skill, q.stage, () => 0, flashDurationMs(twoDue, q.skill, q.stage), q.fact);
      expect(q).toEqual(practice);
      expect(meta).toMatchObject({ kind: 'check', hints: false });
    }
    for (const { question } of steps) {
      expect(question).not.toHaveProperty('kind');
      expect(question).not.toHaveProperty('hints');
    }
  });

  it('weaves at most DEFAULTS.maxChecksPerSession checks into one session', () => {
    const s = passAllGates(createChildState('rex'), 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0);
    expect(dueChecks(s, next).length).toBe(5);
    const checks = qsteps(planSession(s, 'flash-frame', next, seededRng(1))).filter((st) => st.meta.kind === 'check');
    expect(checks).toHaveLength(DEFAULTS.maxChecksPerSession * DEFAULTS.checkLength);
  });

  it('checks the speed stage at the shortest flash', () => {
    let s: ChildState = passAllGates(createChildState('rex'), 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0);
    // Finish the first four stages' checks for day +1 so the fast check comes up.
    for (const d of dueChecks(s, next).slice(0, 4)) {
      for (let i = 0; i < DEFAULTS.checkLength; i++) {
        s = recordAnswer(s, answer(d.skill, d.stage, true, { kind: 'check' }), next).state;
      }
    }
    const fast = qsteps(planSession(s, 'flash-frame', next, seededRng(1))).filter((st) => st.meta.kind === 'check');
    expect(fast.length).toBe(DEFAULTS.checkLength);
    expect(fast.every((st) => st.question.stage === 'fast' && st.question.flashMs === 500)).toBe(true);
  });
});

describe('every session is full length', () => {
  const inRange = (n: number) => n >= DEFAULTS.sessionLength.min && n <= DEFAULTS.sessionLength.max;

  it('pads a placement-only session with unscored counters warm-ups on the skills being placed', () => {
    // Bond builder places four kindergarten skills now (the two joins came first, rules R105): 16
    // placement questions fill a session. With three of each join's set answered, 10 are left, and
    // warm-ups pad the rest.
    let state = createChildState('sparkle');
    for (const id of ['k-join-to-5', 'k-join-to-10'] as const) {
      state = { ...state, skills: { ...state.skills, [id]: { ...state.skills[id]!, placement: { status: 'pending', results: [true, true, true], day: null, track: null } } } };
    }
    const steps = qsteps(planSession(state, 'bond-builder', DAY0, seededRng(3)));
    expect(inRange(steps.length)).toBe(true);
    const warmups = steps.filter((s) => s.meta.kind === 'warmup');
    expect(warmups.length).toBe(steps.length - 10);
    expect(warmups.length).toBeGreaterThan(0);
    for (const w of warmups) {
      expect(w.meta.scored).toBe(false);
      expect(w.question.stage).toBe('counters');
      expect(['k-join-to-5', 'k-join-to-10', 'k-split-to-5', 'k-split-to-10']).toContain(w.question.skill);
    }
  });

  it('a warm-up answer is not scored', () => {
    const s = createChildState('sparkle');
    const r = recordAnswer(s, answer('k-split-to-5', 'counters', true, { kind: 'warmup' }), DAY0);
    expect(r.scored).toBe(false);
    expect(r.state).toEqual(s);
  });

  it('a check-only session cannot occur: a due check is asked only on an offered stage, which is also review', () => {
    // After a placed-skill slip the speed stage keeps its progress and its due
    // check, but counters must pass again before the speed stage is offered.
    let s = play(createChildState('sparkle'), 'k-see-to-5', 'counters', ok(4), DAY0, 'placement').state;
    s = passGate(s, 'k-see-to-5', 'fast', DAY0);
    s = play(s, 'k-see-to-5', 'missing', ok(DEFAULTS.checkLength), at(2026, 11, 3), 'check').state;
    s = play(s, 'k-see-to-5', 'missing', [false, false, false, false, false, false], at(2026, 11, 5), 'check').state;
    const day = at(2026, 11, 5, 18);
    expect(dueChecks(s, day).map((d) => d.stage)).toEqual(['fast']);
    for (let seed = 0; seed < 30; seed++) {
      const steps = qsteps(planSession(s, 'flash-frame', day, seededRng(seed)));
      expect(steps.some((st) => st.meta.kind === 'check')).toBe(false);
      expect(inRange(steps.length)).toBe(true);
    }
    // Once counters passes again, the speed stage is offered and its check is asked.
    const back = passGate(s, 'k-see-to-5', 'counters', day);
    const steps = qsteps(planSession(back, 'flash-frame', day, seededRng(1)));
    expect(steps.filter((st) => st.meta.kind === 'check').every((st) => st.question.stage === 'fast')).toBe(true);
    expect(steps.some((st) => st.meta.kind === 'check')).toBe(true);
  });

  it('every plan for every unlocked game has 12 to 15 questions, fresh and mid-progress', () => {
    for (const profile of ['rex', 'sparkle'] as const) {
      let s = createChildState(profile);
      const rng = seededRng(profile === 'rex' ? 11 : 12);
      for (let session = 0; session < 60; session++) {
        const now = DAY0 + session * 43_200_000; // two sessions a day
        for (const game of unlockedGames(s)) {
          const n = qsteps(planSession(s, game, now, seededRng(session))).length;
          expect(inRange(n), `${profile} session ${session} ${game}: ${n}`).toBe(true);
        }
        const game = suggestedGame(s, now)!;
        for (const { question: q, meta } of qsteps(planSession(s, game, now, rng))) {
          if (!meta.scored) continue;
          s = recordAnswer(s, { ...answer(q.skill, q.stage, rng() < 0.85), itemKey: q.itemKey, kind: meta.kind }, now).state;
        }
      }
    }
  });
});

describe('placement and dropped items', () => {
  it('starts a grade 1 profile with placement sets for the game’s kindergarten skills', () => {
    const steps = qsteps(planSession(createChildState('sparkle'), 'bond-builder', DAY0, seededRng(3)));
    const placement = steps.filter((s) => s.meta.kind === 'placement');
    expect(placement.every((s) => s.question.stage === 'counters' && !s.meta.hints && s.meta.scored)).toBe(true);
    // In teaching order, the joins first; a session holds at most 15, the rest wait for the next.
    expect(placement.map((s) => s.question.skill)).toEqual(
      [...Array(4).fill('k-join-to-5'), ...Array(4).fill('k-split-to-5'), ...Array(4).fill('k-join-to-10'), ...Array(4).fill('k-split-to-10')].slice(0, steps.length),
    );
  });

  it('re-shows a dropped item one stage lower, marked as dropped in meta', () => {
    let s = passAllGates(createChildState('rex'), 'k-see-to-5', ['counters'], DAY0);
    s = recordAnswer(
      s,
      answer('k-see-to-5', 'blank', false, { itemKey: 'see:3/5', secondTryCorrect: false }),
      DAY0,
    ).state;
    const steps = qsteps(planSession(s, 'flash-frame', DAY0, seededRng(2)));
    const dropped = steps.filter((st) => st.meta.droppedFrom !== null);
    expect(dropped).toHaveLength(1);
    expect(dropped[0]!.question).toMatchObject({ itemKey: 'see:3/5', stage: 'counters' });
    expect(dropped[0]!.meta.droppedFrom).toBe('blank');
  });
});

describe('games', () => {
  it('a fresh kindergarten profile has only Flash frame', () => {
    const s = createChildState('rex');
    expect(unlockedGames(s)).toEqual(['flash-frame']);
    expect(suggestedGame(s, DAY0)).toBe('flash-frame');
  });

  it('Make-ten mover never opens for kindergarten', () => {
    let s = createChildState('rex');
    for (const def of skillsForGrade('K')) s = passAllGates(s, def.id, def.stages, DAY0);
    expect(unlockedGames(s)).toEqual(['flash-frame', 'bond-builder']);
  });

  it('suggests a game with due checks first', () => {
    let s = passAllGates(createChildState('rex'), 'k-see-to-5', getSkill('k-see-to-5').stages, DAY0);
    s = passGate(s, 'k-join-to-5', 'counters', at(2026, 11, 3));
    // Flash frame has due checks on day +1.
    expect(suggestedGame(s, at(2026, 11, 3))).toBe('flash-frame');
  });

  it('ignores a due check on a stage that is not offered when suggesting', () => {
    // Flash frame: k-see-to-5 is placed, its speed stage passed, then a track check
    // slips it, so the speed stage's due check waits until counters passes again.
    let s = play(createChildState('sparkle'), 'k-see-to-5', 'counters', ok(4), DAY0, 'placement').state;
    s = passGate(s, 'k-see-to-5', 'fast', DAY0);
    s = play(s, 'k-see-to-5', 'missing', ok(DEFAULTS.checkLength), at(2026, 11, 3), 'check').state;
    s = play(s, 'k-see-to-5', 'missing', [false, false, false, false, false, false], at(2026, 11, 5), 'check').state;
    // Settle every other placement on the day itself, so nothing else is due.
    const day = at(2026, 11, 5, 18);
    for (const skill of ['k-see-6-to-10', 'k-more-to-10', 'k-teens'] as const) {
      s = play(s, skill, 'counters', ok(4), day, 'placement').state;
    }
    s = passGate(s, 'g1-see-to-20', 'counters', day);
    for (const skill of ['k-split-to-5', 'k-split-to-10'] as const) {
      s = play(s, skill, 'counters', [false, false, false, false], day, 'placement').state;
    }
    expect(dueChecks(s, day).map((d) => `${d.skill}/${d.stage}`)).toEqual(['k-see-to-5/fast']);
    expect(unlockedGames(s)).toEqual(['flash-frame', 'bond-builder']);
    // Were the check counted, Flash frame (first in game order) would be suggested.
    // Ignoring it, Bond builder holds the least-advanced skill (nothing through the gate).
    expect(suggestedGame(s, day)).toBe('bond-builder');
  });

  it('otherwise suggests the game holding the least-advanced skill', () => {
    let s = createChildState('rex');
    for (const skill of ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens'] as const) {
      s = passGate(s, skill, 'counters', DAY0);
    }
    // Same day: no checks due. Every Flash frame skill has a stage through the gate;
    // Bond builder's k-split-to-5 has none.
    expect(suggestedGame(s, DAY0)).toBe('bond-builder');
  });
});

describe('a first question redrawn because it was a double (R68, R137)', () => {
  it('carries the same flash time as the question it replaces: the stage’s own', () => {
    const isDouble = (q: QuestionSpec) => q.fact.kind === 'bond' && q.fact.part * 2 === q.fact.total;
    const base = tryOutState('rex', 'k-split-to-5', 'fast', DAY0);
    // A flash time that is not the first one, so a redraw that fell back to a default would show.
    const rec = base.skills['k-split-to-5']!.stages.fast!;
    const state: ChildState = {
      ...base,
      skills: { ...base.skills, 'k-split-to-5': { ...base.skills['k-split-to-5']!, stages: { ...base.skills['k-split-to-5']!.stages, fast: { ...rec, flashIndex: 2 } } } },
    };
    const ms = flashDurationMs(state, 'k-split-to-5', 'fast');
    expect(ms).toBe(DEFAULTS.flashDurationsMs[2]);
    // The first fact drawn by a source that always gives 0 is a double, so the first question is redrawn.
    expect(isDouble(generateQuestion('k-split-to-5', 'fast', () => 0, ms))).toBe(true);
    const rngs: [string, () => number][] = [['always 0', () => 0], ...Array.from({ length: 50 }, (_, i): [string, () => number] => [`seed ${i + 1}`, seededRng(i + 1)])];
    for (const [name, rng] of rngs) {
      const first = questions(planSession(state, 'bond-builder', DAY0, rng)).find((q) => q.skill === 'k-split-to-5' && q.stage === 'fast');
      expect(first, name).toBeDefined();
      expect(isDouble(first!), name).toBe(false);
      expect(first!.flashMs, name).toBe(ms);
    }
  });
});
