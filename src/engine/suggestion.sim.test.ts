/**
 * Simulated grade 1 children playing the suggested game once a day, to compare
 * rules for `suggestedGame` (issue #25). Method and numbers: docs/engine.md,
 * "Simulated children: the suggested game".
 *
 * The fast runs below are asserted in the normal suite. The full 40-seed,
 * 600-day table is opt-in: SUGGESTION_SIM=1 npx vitest run src/engine/suggestion.sim.test.ts
 */
import { describe, expect, it } from 'vitest';
import { nextCheckDay } from './checks';
import {
  GAMES,
  adultSummary,
  createChildState,
  dayNumber,
  dueChecks,
  finishSession,
  isStageOffered,
  planSession,
  recordAnswer,
  seededRng,
  suggestedGame,
  unlockedGames,
  type ChildState,
  type GameId,
} from './index';
import { skillsForGrade } from './skills';

type Rule = (s: ChildState, now: number) => GameId;

const skillsOf = (s: ChildState, g: GameId) => skillsForGrade(s.grade).filter((d) => d.game === g);
const placing = (s: ChildState, g: GameId) => skillsOf(s, g).some((d) => s.skills[d.id]?.placement?.status === 'pending');
const unfinished = (s: ChildState, g: GameId) =>
  skillsOf(s, g).reduce((n, d) => n + d.stages.filter((st) => s.skills[d.id]?.stages[st]?.status !== 'mastered').length, 0);
const askableDue = (s: ChildState, g: GameId, now: number) =>
  dueChecks(s, now).some((d) => isStageOffered(s, d.skill, d.stage) && skillsOf(s, g).some((x) => x.id === d.skill));

/** The rule before #25: first game with pending placement or a due check; else the least-advanced open skill. */
const before25: Rule = (s, now) => {
  const games = unlockedGames(s);
  const first = games.find((g) => placing(s, g) || askableDue(s, g, now));
  if (first) return first;
  let best = games[0]!;
  let bestScore = Infinity;
  for (const g of games) {
    for (const d of skillsOf(s, g)) {
      if (!d.stages.some((st) => isStageOffered(s, d.id, st))) continue;
      const score = d.stages.filter((st) => s.skills[d.id]?.stages[st]?.gatePassedEver).length / d.stages.length;
      if (score < bestScore) {
        bestScore = score;
        best = g;
      }
    }
  }
  return best;
};

/** Placement first; then most unfinished stages; a game with a due check breaks ties; then game order. */
const dueBreaksTies: Rule = (s, now) => {
  const games = unlockedGames(s);
  const first = games.find((g) => placing(s, g));
  if (first) return first;
  const due = (g: GameId) => (askableDue(s, g, now) ? 1 : 0);
  return [...games].sort((a, b) => unfinished(s, b) - unfinished(s, a) || due(b) - due(a) || GAMES.indexOf(a) - GAMES.indexOf(b))[0]!;
};

/** Placement first; then the game whose next delayed check is due soonest; with none, most unfinished stages. */
const soonestCheck: Rule = (s, now) => {
  const games = unlockedGames(s);
  const first = games.find((g) => placing(s, g));
  if (first) return first;
  const today = dayNumber(now);
  let best: GameId | null = null;
  let bestDay = Infinity;
  for (const g of games) {
    for (const d of skillsOf(s, g)) {
      for (const st of d.stages) {
        const rec = s.skills[d.id]?.stages[st];
        const day = rec && isStageOffered(s, d.id, st) ? nextCheckDay(rec, today) : null;
        if (day !== null && day < bestDay) {
          bestDay = day;
          best = g;
        }
      }
    }
  }
  return best ?? suggestedGame(s, now)!;
};

const RULES: Record<string, Rule> = {
  'before #25': before25,
  'most unfinished (now)': (s, now) => suggestedGame(s, now)!,
  'most unfinished, due check breaks ties': dueBreaksTies,
  'next check due soonest': soonestCheck,
};

interface Run {
  /** Day grade complete was reached, or null if not by the last day. */
  readonly complete: number | null;
  readonly sessions: number;
  readonly makeTenSessions: number;
}

/**
 * One child, one session a day of the rule's game, at 4 pm local time. Each
 * answer is right on the first try with probability `p`; a wrong first try is
 * fixed on the second. Planning and answers draw from separate seeded streams,
 * so the k-th answer of every rule uses the same draw.
 */
function run(rule: Rule, p: number, seed: number, maxDays: number): Run {
  const planRng = seededRng(seed);
  const answerRng = seededRng(seed + 1_000_003);
  let s = createChildState('sparkle');
  let makeTenSessions = 0;
  for (let day = 1; day <= maxDays; day++) {
    const now = new Date(2026, 0, 1 + day, 16).getTime();
    const game = rule(s, now);
    if (game === 'make-ten-mover') makeTenSessions++;
    for (const step of planSession(s, game, now, planRng).steps) {
      if (step.type !== 'question') continue;
      const q = step.question;
      const right = p >= 1 || answerRng() < p;
      const fix = right ? {} : { secondTryCorrect: true };
      s = recordAnswer(s, { skill: q.skill, stage: q.stage, itemKey: q.itemKey, firstTryCorrect: right, ...fix, kind: step.meta.kind, muted: false, responseMs: 1500 }, now).state;
    }
    s = finishSession(s, game, now).state;
    if (adultSummary(s, now).gradeComplete) return { complete: day, sessions: day, makeTenSessions };
  }
  return { complete: null, sessions: maxDays, makeTenSessions };
}

const share = (runs: readonly Run[]) =>
  runs.reduce((n, r) => n + r.makeTenSessions, 0) / runs.reduce((n, r) => n + r.sessions, 0);

describe('the suggested game, simulated', () => {
  it('a child who answers everything right reaches grade complete by day 133', () => {
    expect(run(RULES['most unfinished (now)']!, 1, 1, 400).complete).toBeLessThanOrEqual(133);
  });

  it('a child right 85% of the time reaches grade complete, with Make-ten mover a fair share of sessions (3 seeds)', () => {
    const runs = [1, 2, 3].map((seed) => run(RULES['most unfinished (now)']!, 0.85, seed * 7919, 600));
    for (const r of runs) expect(r.complete).not.toBeNull();
    expect(share(runs)).toBeGreaterThan(0.3);
  }, 30_000);
});

describe.skipIf(!import.meta.env.SUGGESTION_SIM)('the suggested game, full table (opt-in)', () => {
  it('40 seeds, 600 days, each rule', () => {
    const rows = Object.entries(RULES).map(([name, rule]) => {
      const right = run(rule, 1, 1, 400).complete;
      const runs = Array.from({ length: 40 }, (_, i) => run(rule, 0.85, (i + 1) * 7919, 600));
      const done = runs.flatMap((r) => (r.complete === null ? [] : [r.complete]));
      const mean = done.length ? (done.reduce((a, b) => a + b, 0) / done.length).toFixed(1) : '-';
      return `| ${name} | ${right ?? '-'} | ${done.length} of 40 | ${mean} | ${Math.round(100 * share(runs))}% |`;
    });
    console.log(['| Rule | Always right: grade complete on day | 85%: grade complete by day 600 | 85%: mean day, of those | 85%: Make-ten mover share of sessions |', '| --- | --- | --- | --- | --- |', ...rows].join('\n'));
    expect(rows).toHaveLength(4);
  }, 600_000);
});
