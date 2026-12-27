import { describe, expect, it } from 'vitest';
import { dayNumber } from './calendar';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { flashDurationMs } from './flash';
import { generateQuestion, type QuestionSpec } from './items';
import { planSession, suggestedGame, unlockedGames, type QuestionStep, type SessionPlan } from './plan';
import { finishSession, recordAnswer } from './record';
import { seededRng } from './rng';
import { getSkill, skillsForGrade, type GameId } from './skills';
import { createChildState, isStageOffered, withStage, type ChildState } from './state';
import { tryOutState } from './tryout';
import { answer, at, miss, ok, passAllGates, passGate, play, simulateChild } from './test-helpers';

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
    // k-join-to-5 fails placement while k-see-to-5 is placed, so it opens at counters (its prerequisite met).
    s = play(s, 'k-join-to-5', 'counters', miss(4), DAY0, 'placement').state;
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
    expect(unlockedGames(s)).not.toContain('make-ten-mover');
  });

  it('suggests a game with a pending placement first, even when another game has waited longer', () => {
    let s = createChildState('sparkle');
    const last = ['k-see-to-5', 'k-see-6-to-10', 'k-more-to-10', 'k-teens'] as const;
    for (const def of skillsForGrade('K').filter((d) => !(last as readonly string[]).includes(d.id))) {
      s = play(s, def.id, 'counters', miss(4), DAY0, 'placement').state;
    }
    // Only Flash frame still has placement pending; it was played today and Bond builder never.
    s = playedOn(s, 'flash-frame', DAY0);
    expect(suggestedGame(s, DAY0)).toBe('flash-frame');
    for (const skill of last) s = play(s, skill, 'counters', miss(4), DAY0, 'placement').state;
    // Placement settled; Bond builder opens once k-see-to-5 passes counters (a failed
    // placement keeps the teaching order), and it has gone longer without a session.
    s = passGate(s, 'k-see-to-5', 'counters', DAY0);
    expect(suggestedGame(s, DAY0)).toBe('bond-builder');
  });

  it('next suggests the game with the most overdue check, not the first in game order, nor the one waiting longest', () => {
    // Day 0: k-see-to-5 counters and every k-join-to-5 stage pass their gates; first checks fall due on day 1.
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', DAY0);
    s = passAllGates(s, 'k-join-to-5', getSkill('k-join-to-5').stages, DAY0);
    // Day 1: Flash frame's check is passed, so its next is due on day 3. Bond builder's waits.
    s = play(s, 'k-see-to-5', 'counters', ok(DEFAULTS.checkLength), at(2026, 11, 3), 'check').state;
    const day3 = at(2026, 11, 5);
    // Bond builder was played on day 3 itself; Flash frame not since day 1.
    s = playedOn(playedOn(s, 'flash-frame', at(2026, 11, 3)), 'bond-builder', day3);
    const today = dayNumber(day3);
    const due = dueChecks(s, day3);
    // Flash frame's check is due today; Bond builder's are two days overdue.
    expect(due.filter((d) => d.skill === 'k-see-to-5').map((d) => today - d.dueDay)).toEqual([0]);
    expect(due.filter((d) => d.skill === 'k-join-to-5').map((d) => today - d.dueDay)).toEqual([2, 2, 2, 2]);
    expect(suggestedGame(s, day3)).toBe('bond-builder');
  });

  it('breaks a tie in due day by game order, before asking which game has waited longest', () => {
    // Day 0: counters passes in k-see-to-5 (Flash frame) and k-join-to-5 (Bond builder); both checks fall due on day 1.
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', DAY0);
    s = passGate(s, 'k-join-to-5', 'counters', DAY0);
    // Flash frame was played on day 0, Bond builder never, so waiting longest would pick Bond builder.
    // Two sessions done, so the next is the checks' turn (new work has every other one).
    s = playedOn(playedOn(s, 'flash-frame', DAY0), 'flash-frame', DAY0);
    const day1 = at(2026, 11, 3);
    expect(dueChecks(s, day1).map((d) => `${d.skill}/${d.dueDay - dayNumber(day1)}`)).toEqual(['k-see-to-5/0', 'k-join-to-5/0']);
    expect(suggestedGame(s, day1)).toBe('flash-frame');
  });

  describe('new work gets every other session (issue #147)', () => {
    // Flash frame: a check long overdue and nothing else due. Bond builder: a stage in practice, never played.
    const checkAndNewWork = () => passGate(createChildState('rex'), 'k-see-to-5', 'counters', DAY0);
    const day9 = at(2026, 11, 11);

    it('after an odd number of finished sessions a stage in practice comes before an overdue check; after an even number the check does', () => {
      const s = checkAndNewWork();
      expect(dueChecks(s, day9).map((d) => getSkill(d.skill).game)).toEqual(['flash-frame']);
      const played = lastPlayed(s, { 'flash-frame': DAY0 });
      expect([0, 1, 2, 3].map((n) => suggestedGame({ ...played, sessionsFinished: n }, day9) === 'flash-frame')).toEqual([true, false, true, false]);
    });

    it('new work is a stage in practice the caller can show: a game with only checks waiting takes no such turn', () => {
      const s = { ...lastPlayed(checkAndNewWork(), { 'flash-frame': DAY0 }), sessionsFinished: 1 };
      expect(suggestedGame(s, day9, ['flash-frame'])).toBe('flash-frame');
      // Every stage of k-join-to-5 waits for checks and everything else in Bond builder is locked or finished: no new work there.
      const all = passAllGates(s, 'k-join-to-5', getSkill('k-join-to-5').stages, DAY0);
      const none = passAllGates(all, 'k-split-to-5', getSkill('k-split-to-5').stages, DAY0);
      expect(suggestedGame(none, day9, ['flash-frame', 'bond-builder'])).toBe('flash-frame');
    });

    it('with no stage in practice in any game, the checks keep the turn', () => {
      let s = createChildState('rex');
      for (const def of skillsForGrade('K')) s = passAllGates(s, def.id, def.stages, DAY0);
      const due = suggestedGame({ ...s, sessionsFinished: 0 }, day9);
      expect(due).not.toBeNull();
      expect(suggestedGame({ ...s, sessionsFinished: 1 }, day9)).toBe(due);
    });

    it('a waiting placement still comes first', () => {
      expect(suggestedGame({ ...createChildState('sparkle'), sessionsFinished: 1 }, DAY0)).toBe('flash-frame');
    });
  });

  it('ignores a due check on a stage that is not offered', () => {
    // Flash frame: k-see-to-5 is placed and its speed stage passed; then a track check
    // slips it, so the speed stage's check (due since day 1) waits until counters passes again.
    let s = play(createChildState('sparkle'), 'k-see-to-5', 'counters', ok(4), DAY0, 'placement').state;
    // k-join-to-5 fails placement while k-see-to-5 is placed, so it opens at counters (its prerequisite met).
    s = play(s, 'k-join-to-5', 'counters', miss(4), DAY0, 'placement').state;
    s = passGate(s, 'k-see-to-5', 'fast', DAY0);
    s = play(s, 'k-see-to-5', 'missing', ok(DEFAULTS.checkLength), at(2026, 11, 3), 'check').state;
    s = play(s, 'k-see-to-5', 'missing', miss(DEFAULTS.checkLength), at(2026, 11, 5), 'check').state;
    // Day 3: settle every other placement; Bond builder's k-join-to-5 passes counters, so its check is due on day 4.
    const day3 = at(2026, 11, 5, 18);
    for (const def of skillsForGrade('K').filter((d) => d.id !== 'k-see-to-5' && d.id !== 'k-join-to-5')) {
      s = play(s, def.id, 'counters', miss(4), day3, 'placement').state;
    }
    s = passGate(s, 'k-join-to-5', 'counters', day3);
    // Flash frame (and any other open game) was played on day 3; Bond builder on day 2, so it has waited longer.
    s = lastPlayed(s, { ...Object.fromEntries(unlockedGames(s).map((g) => [g, day3])), 'bond-builder': at(2026, 11, 4) });
    const day4 = at(2026, 11, 6);
    const due = dueChecks(s, day4);
    expect(due.map((d) => `${d.skill}/${d.stage}/${dayNumber(day4) - d.dueDay}`)).toEqual(['k-see-to-5/fast/3', 'k-join-to-5/counters/0']);
    expect(isStageOffered(s, 'k-see-to-5', 'fast')).toBe(false);
    expect(unlockedGames(s)).toEqual(expect.arrayContaining(['flash-frame', 'bond-builder']));
    // Counted, the speed-stage check (3 days overdue) would make it Flash frame.
    expect(suggestedGame(s, day4)).toBe('bond-builder');
  });

  describe('with no placement and no check due: the open game that has gone longest without a session', () => {
    // A kindergarten child with Flash frame and Bond builder open, on the day both opened: nothing is due.
    // Any other game open by then (none today) was played that day, so only these two compete.
    const bothOpen = () => {
      const s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', DAY0);
      const others = unlockedGames(s).filter((g) => g !== 'flash-frame' && g !== 'bond-builder');
      return lastPlayed(s, Object.fromEntries(others.map((g) => [g, DAY0])));
    };
    const later = (days: number) => DAY0 + days * 86_400_000;

    it('a game never played comes first', () => {
      let s = bothOpen();
      expect(unlockedGames(s)).toEqual(expect.arrayContaining(['flash-frame', 'bond-builder']));
      expect(dueChecks(s, DAY0)).toEqual([]);
      s = playedOn(s, 'flash-frame', DAY0);
      expect(suggestedGame(s, DAY0)).toBe('bond-builder');
      // Flash frame played long ago has still waited less than Bond builder, never played.
      s = lastPlayed(bothOpen(), { 'flash-frame': at(2025, 1, 1) });
      expect(suggestedGame(s, DAY0)).toBe('bond-builder');
    });

    it('the game played longest ago wins, whatever its place in game order', () => {
      let s = lastPlayed(bothOpen(), { 'flash-frame': DAY0, 'bond-builder': later(-2) });
      expect(suggestedGame(s, DAY0)).toBe('bond-builder');
      s = lastPlayed(bothOpen(), { 'bond-builder': later(-1), 'flash-frame': later(-2) });
      expect(suggestedGame(s, DAY0)).toBe('flash-frame');
      // Playing it moves it to the back.
      s = playedOn(s, 'flash-frame', DAY0);
      expect(suggestedGame(s, DAY0)).toBe('bond-builder');
    });

    it('a tie goes to game order: both never played, or both last played on the same day', () => {
      expect(suggestedGame(bothOpen(), DAY0)).toBe('flash-frame');
      const s = playedOn(playedOn(bothOpen(), 'bond-builder', DAY0), 'flash-frame', at(2026, 11, 2, 18));
      expect(s.lastPlayedDay).toMatchObject({ 'flash-frame': dayNumber(DAY0), 'bond-builder': dayNumber(DAY0) });
      expect(suggestedGame(s, DAY0)).toBe('flash-frame');
    });

    it('a locked game is never suggested, however long it has gone unplayed', () => {
      // Bond builder is not open yet; Flash frame was just played.
      const fresh = playedOn(createChildState('rex'), 'flash-frame', DAY0);
      expect(unlockedGames(fresh)).toEqual(['flash-frame']);
      expect(suggestedGame(fresh, DAY0)).toBe('flash-frame');
      // Make-ten mover never opens for kindergarten, and is never played.
      let s = createChildState('rex');
      for (const def of skillsForGrade('K')) s = passAllGates(s, def.id, def.stages, DAY0);
      s = playedOn(playedOn(s, 'flash-frame', DAY0), 'bond-builder', DAY0);
      expect(s.lastPlayedDay).not.toHaveProperty('make-ten-mover');
      for (let d = 0; d < 30; d++) expect(suggestedGame(s, later(d))).not.toBe('make-ten-mover');
    });

    it('a game with every stage mastered is skipped while another open game has a stage not mastered', () => {
      // Flash frame finished and never played; Bond builder played today.
      let s = finishGame(bothOpen(), 'flash-frame');
      s = lastPlayed(s, { 'bond-builder': DAY0 });
      expect(unlockedGames(s)).toContain('flash-frame');
      expect(dueChecks(s, DAY0)).toEqual([]);
      expect(suggestedGame(s, DAY0)).toBe('bond-builder');
    });

    it('when every open game is finished, the one played longest ago is still suggested', () => {
      let s = bothOpen();
      for (const g of unlockedGames(s)) s = finishGame(s, g);
      expect(suggestedGame(lastPlayed(s, { 'flash-frame': DAY0, 'bond-builder': later(-1) }), DAY0)).toBe('bond-builder');
      expect(suggestedGame(lastPlayed(s, { 'flash-frame': later(-1), 'bond-builder': DAY0 }), DAY0)).toBe('flash-frame');
    });

    it('only a game the caller can show takes a turn: a hidden game, never played, does not pin the suggestion', () => {
      const s = playedOn(bothOpen(), 'flash-frame', DAY0);
      expect(suggestedGame(s, DAY0)).toBe('bond-builder');
      // Bond builder open but not shown (a game still being built): Flash frame, whatever waited longest.
      expect(suggestedGame(s, DAY0, ['flash-frame'])).toBe('flash-frame');
      // Every game shown: the same as no list.
      expect(suggestedGame(s, DAY0, unlockedGames(s))).toBe('bond-builder');
      // No open game shown: nothing to suggest.
      expect(suggestedGame(s, DAY0, ['make-ten-mover'])).toBeNull();
    });

    it('a hidden game\'s placement or due check does not take the suggestion either', () => {
      // Grade 1: Bond builder's placement is pending, Flash frame's is settled.
      let s = createChildState('sparkle');
      for (const def of skillsForGrade('K').filter((d) => d.game !== 'bond-builder')) s = play(s, def.id, 'counters', miss(4), DAY0, 'placement').state;
      expect(suggestedGame(s, DAY0)).toBe('bond-builder');
      expect(suggestedGame(s, DAY0, ['flash-frame'])).toBe('flash-frame');
      // Kindergarten: a Bond builder check is due and Flash frame has none.
      let k = passGate(createChildState('rex'), 'k-see-to-5', 'counters', DAY0);
      k = passGate(k, 'k-join-to-5', 'counters', DAY0);
      k = play(k, 'k-see-to-5', 'counters', ok(DEFAULTS.checkLength), at(2026, 11, 3), 'check').state;
      expect(dueChecks(k, at(2026, 11, 3, 18)).map((d) => d.skill)).toEqual(['k-join-to-5']);
      expect(suggestedGame(k, at(2026, 11, 3, 18))).toBe('bond-builder');
      expect(suggestedGame(k, at(2026, 11, 3, 18), ['flash-frame'])).toBe('flash-frame');
    });

    it('a game whose only stages left are locked still takes its turn: its locked stages count as not mastered', () => {
      // Bond builder: every stage of its open skills mastered; the skills waiting on Flash frame (k-join-to-10, k-split-to-10) still locked.
      let s = bothOpen();
      for (const def of skillsForGrade('K').filter((d) => d.game === 'bond-builder')) {
        if (s.skills[def.id]!.stages[def.stages[0]!]!.status === 'locked') continue;
        for (const st of def.stages) s = withStage(s, def.id, st, { ...s.skills[def.id]!.stages[st]!, status: 'mastered' });
      }
      expect(s.skills['k-join-to-10']!.stages.counters!.status).toBe('locked');
      s = lastPlayed(s, { 'flash-frame': DAY0 });
      expect(dueChecks(s, DAY0)).toEqual([]);
      expect(suggestedGame(s, DAY0)).toBe('bond-builder');
    });
  });

  it('suggests Make-ten mover on some days to a child who slips in Flash frame and Bond builder, while it has unfinished stages', () => {
    // A grade 1 child right 85% of the time, one session a day of the suggested game.
    // The rule before #25 passes this too: Make-ten mover was suggested, just too seldom
    // for a slipping child to finish. The test it fails is the 85% simulation in
    // suggestion.sim.test.ts (no child of seeds 1 to 3 finishes by day 600).
    let days = 0;
    let makeTen = 0;
    simulateChild({
      choose: (s, now) => suggestedGame(s, now)!,
      p: 0.85,
      seed: 25,
      days: 300,
      at: (day) => DAY0 + (day - 1) * 86_400_000,
      beforeSession: (s, _now, game) => {
        const stagesOf = (g: string) => skillsForGrade(s.grade).filter((d) => d.game === g).flatMap((d) => Object.values(s.skills[d.id]!.stages));
        const slipped = (g: string) => stagesOf(g).some((r) => r.slips > 0);
        const open = unlockedGames(s).includes('make-ten-mover') && stagesOf('make-ten-mover').some((r) => r.status !== 'mastered');
        if (!open || !slipped('flash-frame') || !slipped('bond-builder')) return;
        days++;
        if (game === 'make-ten-mover') makeTen++;
      },
    });
    expect(days).toBeGreaterThan(0);
    expect(makeTen).toBeGreaterThan(0);
  });
});

/** Every stage of the grade's skills in the game marked mastered, as after their delayed checks. */
function finishGame(state: ChildState, game: GameId): ChildState {
  let s = state;
  for (const def of skillsForGrade(s.grade).filter((d) => d.game === game)) {
    for (const st of def.stages) s = withStage(s, def.id, st, { ...s.skills[def.id]!.stages[st]!, status: 'mastered' });
  }
  return s;
}

/** The state after a finished session of `game` at `now` (no answers needed). */
function playedOn(state: ChildState, game: GameId, now: number): ChildState {
  return finishSession(state, game, now).state;
}

/**
 * The state with games last played at the given moments, set directly. (A
 * session finished at an earlier moment would also write later stored days
 * back to that day, as the clock safety rule does.)
 */
function lastPlayed(state: ChildState, when: Partial<Record<GameId, number>>): ChildState {
  const days = Object.fromEntries(Object.entries(when).map(([g, now]) => [g, dayNumber(now)]));
  return { ...state, lastPlayedDay: { ...state.lastPlayedDay, ...days } };
}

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

describe('an open game never plans an empty session (so a finished session always followed questions)', () => {
  // finishSession records the game as played (issue #31); the app finishes a session at once
  // only when its plan has no questions. For an open game that cannot happen: placement, warm-ups,
  // practice or review always fill it. The 60-session test above covers ordinary play; these are the edges.
  it('a game with every stage mastered still plans a full session of review', () => {
    let s = createChildState('rex');
    for (const def of skillsForGrade('K')) s = passAllGates(s, def.id, def.stages, DAY0);
    for (const game of unlockedGames(s)) s = finishGame(s, game);
    for (const game of unlockedGames(s)) {
      const n = qsteps(planSession(s, game, DAY0, seededRng(5))).length;
      expect(n, game).toBeGreaterThanOrEqual(DEFAULTS.sessionLength.min);
    }
  });

  it('a game with only placement pending plans a full session of placement and warm-ups', () => {
    const s = createChildState('sparkle');
    for (const game of unlockedGames(s)) {
      expect(qsteps(planSession(s, game, DAY0, seededRng(6))).length, game).toBeGreaterThanOrEqual(DEFAULTS.sessionLength.min);
    }
  });
});
