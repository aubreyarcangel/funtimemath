/**
 * Simulated grade 1 children playing the suggested game once a day, to compare
 * rules for `suggestedGame` (issue #25). Method and numbers: docs/engine.md,
 * "Simulated children: the suggested game".
 *
 * The fast runs below are asserted in the normal suite. The full 40-seed,
 * 600-day table is opt-in:
 * SUGGESTION_SIM=1 npx vitest run src/engine/suggestion.sim.test.ts --silent=false
 */
import { describe, expect, it } from 'vitest';
import { nextCheckDay } from './checks';
import {
  GAMES,
  adultSummary,
  dayNumber,
  dueChecks,
  isStageOffered,
  suggestedGame,
  unlockedGames,
  type ChildState,
  type GameId,
} from './index';
import { getSkill, skillsForGrade } from './skills';
import { simulateChild } from './test-helpers';

type Rule = (s: ChildState, now: number) => GameId;

const skillsOf = (s: ChildState, g: GameId) => skillsForGrade(s.grade).filter((d) => d.game === g);
const placing = (s: ChildState, g: GameId) => skillsOf(s, g).some((d) => s.skills[d.id]?.placement?.status === 'pending');
const unfinished = (s: ChildState, g: GameId) =>
  skillsOf(s, g).reduce((n, d) => n + d.stages.filter((st) => s.skills[d.id]?.stages[st]?.status !== 'mastered').length, 0);
const askable = (s: ChildState, now: number) => dueChecks(s, now).filter((d) => isStageOffered(s, d.skill, d.stage));
const askableDue = (s: ChildState, g: GameId, now: number) => askable(s, now).some((d) => getSkill(d.skill).game === g);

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

/** Placement first; then most unfinished stages; then game order. (The first rule tried for #25.) */
const mostUnfinished: Rule = (s) => {
  const games = unlockedGames(s);
  const first = games.find((g) => placing(s, g));
  if (first) return first;
  return [...games].sort((a, b) => unfinished(s, b) - unfinished(s, a) || GAMES.indexOf(a) - GAMES.indexOf(b))[0]!;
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
  return best ?? mostUnfinished(s, now);
};

/**
 * Placement first; then the game of the most overdue askable check, if it is at
 * least `n` days past its due day (ties to game order); otherwise most unfinished stages.
 */
const overdueFirst =
  (n: number): Rule =>
  (s, now) => {
    const games = unlockedGames(s);
    const first = games.find((g) => placing(s, g));
    if (first) return first;
    const today = dayNumber(now);
    let best: GameId | null = null;
    let most = n - 1;
    for (const g of games) {
      for (const d of askable(s, now)) {
        if (getSkill(d.skill).game !== g || today - d.dueDay <= most) continue;
        most = today - d.dueDay;
        best = g;
      }
    }
    return best ?? mostUnfinished(s, now);
  };

/** Extra thresholds to try, e.g. SUGGESTION_SIM_N=1,2,5,7. */
const EXTRA_N: number[] = import.meta.env.SUGGESTION_SIM_N ? String(import.meta.env.SUGGESTION_SIM_N).split(',').map(Number) : [];

const NOW = 'the rule now: placement, then most overdue check, then most unfinished';
const RULES: Record<string, Rule> = {
  'before #25': before25,
  'most unfinished stages': mostUnfinished,
  'most unfinished, due check breaks ties': dueBreaksTies,
  'next check due soonest': soonestCheck,
  'a check 3+ days overdue first, else most unfinished': overdueFirst(3),
  [NOW]: (s, now) => suggestedGame(s, now)!,
  ...Object.fromEntries(EXTRA_N.map((n) => [`a check ${n}+ days overdue first, else most unfinished`, overdueFirst(n)])),
};

interface Run {
  /** Day grade complete was reached, or null if not by the last day. */
  readonly complete: number | null;
  readonly sessions: number;
  readonly makeTenSessions: number;
  /** Per game: for each delayed check, the day it was first asked minus its due day. */
  readonly late: Record<GameId, number[]>;
}

/**
 * One child, one session a day of the rule's game, at 4 pm local time (see
 * simulateChild). Each delayed check (a stage's check number, per gate pass)
 * is counted once, on the first day any of its questions is planned.
 */
function run(rule: Rule, p: number, seed: number, maxDays: number): Run {
  let makeTenSessions = 0;
  let complete: number | null = null;
  const late: Record<GameId, number[]> = { 'flash-frame': [], 'bond-builder': [], 'make-ten-mover': [] };
  const seen = new Set<string>();
  const { days } = simulateChild({
    choose: rule,
    p,
    seed,
    days: maxDays,
    beforeSession: (s, now, game, plan) => {
      if (game === 'make-ten-mover') makeTenSessions++;
      const due = dueChecks(s, now);
      for (const step of plan.steps) {
        if (step.type !== 'question' || step.meta.kind !== 'check') continue;
        const { skill, stage } = step.question;
        const d = due.find((x) => x.skill === skill && x.stage === stage)!;
        const key = `${skill}/${stage}/${s.skills[skill]!.stages[stage]!.gatePassedDay}/${d.checkNumber}`;
        if (seen.has(key)) continue;
        seen.add(key);
        late[getSkill(skill).game].push(dayNumber(now) - d.dueDay);
      }
    },
    afterSession: (s, now, day) => {
      if (!adultSummary(s, now).gradeComplete) return false;
      complete = day;
      return true;
    },
  });
  return { complete, sessions: days, makeTenSessions, late };
}

const share = (runs: readonly Run[]) =>
  runs.reduce((n, r) => n + r.makeTenSessions, 0) / runs.reduce((n, r) => n + r.sessions, 0);

/** Nearest-rank percentile. */
function pct(xs: readonly number[], q: number): number {
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)] ?? NaN;
}
/** n/median/p90/max days late, for one game or (null) all games together. */
const lateness = (runs: readonly Run[], g: GameId | null) => {
  const xs = runs.flatMap((r) => (g === null ? GAMES.flatMap((x) => r.late[x]) : r.late[g]));
  return `${xs.length}/${pct(xs, 0.5)}/${pct(xs, 0.9)}/${pct(xs, 1)}`;
};

/** Worst lateness of a set of runs, in days. */
const worstLate = (runs: readonly Run[]) => Math.max(...runs.flatMap((r) => GAMES.flatMap((g) => r.late[g])));

/**
 * These compare the rule now with the rule before #25 in the same runs, so
 * they hold whatever the skill list: adding a skill moves every day, not the
 * comparison. Lateness may be up to LATE_SLACK days worse than before #25.
 */
const LATE_SLACK = 2;

describe('the suggested game, simulated against the rule before #25', () => {
  it('a child who answers everything right finishes no later, and no check comes much later', () => {
    const now = run(RULES[NOW]!, 1, 1, 1000);
    const before = run(before25, 1, 1, 1000);
    expect(now.complete).not.toBeNull();
    expect(now.complete!).toBeLessThanOrEqual(before.complete!);
    expect(worstLate([now])).toBeLessThanOrEqual(worstLate([before]) + LATE_SLACK);
  });

  it('children right 85% of the time all finish where the old rule leaves some unfinished, with more Make-ten mover and no check much later (3 seeds)', () => {
    // The cap scales with the skill list: four times the always-right child's days.
    const cap = 4 * run(RULES[NOW]!, 1, 1, 1000).complete!;
    const seeds = [1, 2, 3].map((i) => i * 7919);
    const now = seeds.map((seed) => run(RULES[NOW]!, 0.85, seed, cap));
    const before = seeds.map((seed) => run(before25, 0.85, seed, cap));
    for (const r of now) expect(r.complete).not.toBeNull();
    expect(before.some((r) => r.complete === null)).toBe(true);
    expect(share(now)).toBeGreaterThan(share(before));
    expect(worstLate(now)).toBeLessThanOrEqual(worstLate(before) + LATE_SLACK);
  }, 30_000);
});

describe.skipIf(!import.meta.env.SUGGESTION_SIM)('the suggested game, full table (opt-in)', () => {
  it('40 seeds, 600 days, each rule', () => {
    const head = [
      'Rule',
      'Always right: complete on day',
      '85%: complete by day 600',
      '85%: mean day',
      'Make-ten mover share (85%)',
      ...GAMES.map((g) => `85% ${g} late n/median/p90/max`),
      '85% all games late',
      ...GAMES.map((g) => `Always right ${g} late n/median/p90/max`),
      'Always right all games late',
    ];
    const rows = Object.entries(RULES).map(([name, rule]) => {
      const right = run(rule, 1, 1, 400);
      const runs = Array.from({ length: 40 }, (_, i) => run(rule, 0.85, (i + 1) * 7919, 600));
      const done = runs.flatMap((r) => (r.complete === null ? [] : [r.complete]));
      const mean = done.length ? (done.reduce((a, b) => a + b, 0) / done.length).toFixed(1) : '-';
      const cells = [
        name,
        right.complete ?? '-',
        `${done.length} of 40`,
        mean,
        `${Math.round(100 * share(runs))}%`,
        ...GAMES.map((g) => lateness(runs, g)),
        lateness(runs, null),
        ...GAMES.map((g) => lateness([right], g)),
        lateness([right], null),
      ];
      return `| ${cells.join(' | ')} |`;
    });
    console.log([`| ${head.join(' | ')} |`, `|${' --- |'.repeat(head.length)}`, ...rows].join('\n'));
    expect(rows).toHaveLength(Object.keys(RULES).length);
  }, 1_200_000);
});
