/**
 * Simulated children playing the suggested game once a day, to compare rules
 * for `suggestedGame` (issues #25, #31 and #147). Method and numbers: docs/engine.md,
 * "Simulated children: the suggested game".
 *
 * The fast runs below are asserted in the normal suite. The games come from
 * the game list, so a game added there needs no change here. The full tables
 * (40 seeds) are opt-in:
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
  type ProfileId,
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

/** The rule of #25, before #31: placement, then the most overdue check, then most unfinished stages. */
const rule25: Rule = overdueFirst(0);

/** The rule of #31, before #147: the rule now without new work's turn, which only an odd count of sessions has. */
const rule31: Rule = (s, now) => suggestedGame({ ...s, sessionsFinished: 0 }, now)!;

const NOW = 'the rule now (#147): placement; every other session new work; else most overdue check, then the game longest without a session';
const RULE_31 = '#31: placement, then most overdue check, then the game longest without a session';
const RULE_25 = '#25: placement, then most overdue check, then most unfinished';
const RULES: Record<string, Rule> = {
  'before #25': before25,
  'most unfinished stages': mostUnfinished,
  'most unfinished, due check breaks ties': dueBreaksTies,
  'next check due soonest': soonestCheck,
  'a check 3+ days overdue first, else most unfinished': overdueFirst(3),
  [RULE_25]: rule25,
  [RULE_31]: rule31,
  [NOW]: (s, now) => suggestedGame(s, now)!,
  ...Object.fromEntries(EXTRA_N.map((n) => [`a check ${n}+ days overdue first, else most unfinished`, overdueFirst(n)])),
};

/** Per game, an empty list: the games come from the game list, so a new game needs no change here. */
const perGame = <T,>(): Record<GameId, T[]> => Object.fromEntries(GAMES.map((g) => [g, [] as T[]])) as Record<GameId, T[]>;

interface Run {
  /** Day grade complete was reached, or null if not by the last day. */
  readonly complete: number | null;
  readonly sessions: number;
  readonly makeTenSessions: number;
  /** Per game: for each delayed check, the day it was first asked minus its due day. */
  readonly late: Record<GameId, number[]>;
}

/**
 * One grade 1 child, one session a day of the rule's game, at 4 pm local time
 * (see simulateChild). Each delayed check (a stage's check number, per gate
 * pass) is counted once, on the first day any of its questions is planned.
 */
function run(rule: Rule, p: number, seed: number, maxDays: number): Run {
  let makeTenSessions = 0;
  let complete: number | null = null;
  const late = perGame<number>();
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

/** How one game fared in a child's first days: when it opened, when it was first suggested, and how often. */
interface GameTurns {
  /** First day the game was open at the start of the day, or null. */
  readonly opened: number | null;
  /** First day it was suggested (and so played), or null. */
  readonly firstSuggested: number | null;
  /** Sessions of it in the days run. */
  readonly sessions: number;
  /**
   * Longest run of days on which it was open, still had a stage not mastered,
   * and another game was suggested.
   */
  readonly longestWait: number;
}

/** One child (kindergarten, or grade 1 failing every placement) for `days` days, watching `game`. */
function turns(rule: Rule, game: GameId, child: { profile: ProfileId; p: number; seed: number; days: number; failPlacement?: boolean }): GameTurns {
  let opened: number | null = null;
  let firstSuggested: number | null = null;
  let sessions = 0;
  let wait = 0;
  let longestWait = 0;
  let day = 0;
  simulateChild({
    ...child,
    choose: rule,
    beforeSession: (s, _now, chosen) => {
      day++;
      if (!unlockedGames(s).includes(game)) return;
      opened ??= day;
      if (chosen === game) {
        firstSuggested ??= day;
        sessions++;
        wait = 0;
        return;
      }
      const unfinishedStage = skillsOf(s, game).some((d) => d.stages.some((st) => s.skills[d.id]?.stages[st]?.status !== 'mastered'));
      if (unfinishedStage) longestWait = Math.max(longestWait, ++wait);
    },
  });
  return { opened, firstSuggested, sessions, longestWait };
}

/**
 * These compare the rule now with earlier rules in the same runs, so they hold
 * whatever the skill list and the game list: adding a skill or a game moves
 * every day, not the comparison.
 *
 * - Finishing: no later than the rule before #25 or the rule of #25. Measured
 *   (docs/engine.md): the same day as both, with three games (17 and 19 skills)
 *   and with a fourth game merged in.
 * - Lateness: no check later than LATE_TIMES the latest under the rule of #31. New work
 *   has every other session since #147, so checks wait longer (the owner agreed to
 *   that, ADR 0013): measured 45 days against 27 for the always-right child.
 *   Lateness is not compared with the rule before #25: each game adds checks and
 *   a session asks one, so lateness grows with the number of games under any
 *   rule (with a fourth game the rule of #25 is itself 5 days past the rule
 *   before #25 for the always-right child), and the 85% children under the rule
 *   before #25 do not finish, so they never meet the later checks at all.
 */
const LATE_TIMES = 2;
/**
 * Days a child who answers everything right may finish after the rules before #25 and of #25. With eight games and
 * 39 skills it is 258 days against 261 (under the rule of #31, 263 against 261; with seven games 252 against 251 and with six 223 against 226, three days sooner): the day the
 * last check lands on moves as games share the days. Measured with Story boxes' skills in nine places in the skill list: 252
 * against 251 in every one, so it is not the list's order.
 */
const FINISH_SLACK = 2;

describe('the suggested game, simulated against earlier rules', () => {
  it('a child who answers everything right finishes at most two days later, and no check waits more than twice as long as under #31', () => {
    const now = run(RULES[NOW]!, 1, 1, 1000);
    expect(now.complete).not.toBeNull();
    for (const earlier of [before25, rule25]) expect(now.complete!).toBeLessThanOrEqual(run(earlier, 1, 1, 1000).complete! + FINISH_SLACK);
    expect(worstLate([now])).toBeLessThanOrEqual(worstLate([run(rule31, 1, 1, 1000)]) * LATE_TIMES);
  });

  it('children right 85% of the time all finish where the rule before #25 leaves some unfinished, with more Make-ten mover, and no check more than twice as late as under #31 (3 seeds)', () => {
    // The cap scales with the skill list: four times the always-right child's days.
    const cap = 4 * run(RULES[NOW]!, 1, 1, 1000).complete!;
    const seeds = [1, 2, 3].map((i) => i * 7919);
    const now = seeds.map((seed) => run(RULES[NOW]!, 0.85, seed, cap));
    const before = seeds.map((seed) => run(before25, 0.85, seed, cap));
    const of31 = seeds.map((seed) => run(rule31, 0.85, seed, cap));
    for (const r of now) expect(r.complete).not.toBeNull();
    expect(before.some((r) => r.complete === null)).toBe(true);
    expect(share(now)).toBeGreaterThan(share(before));
    expect(worstLate(now)).toBeLessThanOrEqual(worstLate(of31) * LATE_TIMES);
  }, 60_000);
});


/** Days within which a newly opened Bond builder must first be suggested (issue #31). */
const FIRST_TURN_WITHIN = 3;

describe('every open game gets a turn (issue #31)', () => {
  it('a new kindergarten profile is suggested Bond builder within 3 days of it opening (always right, and 85% for 3 seeds)', () => {
    const children = [
      { p: 1, seed: 1 },
      ...[1, 2, 3].map((i) => ({ p: 0.85, seed: i * 7919 })),
    ];
    for (const c of children) {
      const t = turns(RULES[NOW]!, 'bond-builder', { profile: 'rex', days: 60, ...c });
      expect(t.opened, `p ${c.p} seed ${c.seed}`).not.toBeNull();
      expect(t.firstSuggested, `p ${c.p} seed ${c.seed}`).not.toBeNull();
      expect(t.firstSuggested! - t.opened!, `p ${c.p} seed ${c.seed}`).toBeLessThanOrEqual(FIRST_TURN_WITHIN);
    }
  });

  it('a grade 1 child who fails every placement, then answers everything right, gets Bond builder at least 20 sessions in the first 90 days', () => {
    // Only the always-right child: a child right 85% of the time has a Flash frame
    // check due on most days, and step 2 (the most overdue check) comes before
    // the turns of step 4. Since #147 other games with new work share the days (24 sessions; 43 with three games). See "Known limits" in docs/engine.md.
    const t = turns(RULES[NOW]!, 'bond-builder', { profile: 'sparkle', p: 1, seed: 1, days: 90, failPlacement: true });
    expect(t.sessions).toBeGreaterThanOrEqual(20);
  });
});

describe('new work gets its turn (issue #147)', () => {
  /** Whether a stage in practice can be played in the game (or anywhere). */
  const hasNewWork = (s: ChildState, g?: GameId) =>
    unlockedGames(s).some((x) => (g === undefined || x === g) && skillsOf(s, x).some((d) => d.stages.some((st) => isStageOffered(s, d.id, st) && s.skills[d.id]!.stages[st]!.status === 'practice')));

  for (const profile of ['rex', 'sparkle'] as const) {
    it(`${profile}: while anything is in practice, no two suggested sessions in a row lack it, and every new game is suggested within ${2 * GAMES.length} sessions of opening`, () => {
      // Every other session is new work's turn, so a game may wait for each of the others, twice over.
      for (const c of [{ p: 1, seed: 1 }, { p: 0.85, seed: 7919 }]) {
        let without = 0;
        let day = 0;
        const opened = new Map<GameId, number>();
        const waited = new Map<GameId, number>();
        simulateChild({
          ...c,
          profile,
          days: 200,
          choose: RULES[NOW]!,
          beforeSession: (s, _now, game) => {
            day++;
            // Placement comes first; the turns start once it is settled.
            if (unlockedGames(s).some((g) => placing(s, g))) return;
            for (const g of unlockedGames(s)) if (hasNewWork(s, g) && !opened.has(g)) opened.set(g, day);
            if (opened.has(game) && !waited.has(game)) waited.set(game, day - opened.get(game)!);
            without = hasNewWork(s) && !hasNewWork(s, game) ? without + 1 : 0;
            expect(without, `day ${day}`).toBeLessThanOrEqual(1);
          },
        });
        for (const [g, from] of opened) expect(waited.get(g) ?? day - from, `${g} p ${c.p}`).toBeLessThanOrEqual(2 * GAMES.length);
      }
    });
  }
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

  it('Bond builder turns: kindergarten, and grade 1 failing every placement (40 seeds at 85%)', () => {
    const head = [
      'Rule',
      'K always right: opens / first suggested / longest wait (200 days)',
      'K 85%: worst days from opening to first suggested, worst longest wait (200 days)',
      'G1 fails every placement, always right: Bond builder sessions in 90 days',
      'G1 fails every placement, 85%: fewest / mean Bond builder sessions in 90 days',
    ];
    const seeds = Array.from({ length: 40 }, (_, i) => (i + 1) * 7919);
    const rows = Object.entries(RULES).map(([name, rule]) => {
      const k = turns(rule, 'bond-builder', { profile: 'rex', p: 1, seed: 1, days: 200 });
      const k85 = seeds.map((seed) => turns(rule, 'bond-builder', { profile: 'rex', p: 0.85, seed, days: 200 }));
      const g = turns(rule, 'bond-builder', { profile: 'sparkle', p: 1, seed: 1, days: 90, failPlacement: true });
      const g85 = seeds.map((seed) => turns(rule, 'bond-builder', { profile: 'sparkle', p: 0.85, seed, days: 90, failPlacement: true }).sessions);
      const firstWait = (t: GameTurns) => (t.firstSuggested === null || t.opened === null ? Infinity : t.firstSuggested - t.opened);
      const cells = [
        name,
        `${k.opened} / ${k.firstSuggested ?? '-'} / ${k.longestWait}`,
        `${Math.max(...k85.map(firstWait))}, ${Math.max(...k85.map((t) => t.longestWait))}`,
        g.sessions,
        `${Math.min(...g85)} / ${(g85.reduce((a, b) => a + b, 0) / g85.length).toFixed(1)}`,
      ];
      return `| ${cells.join(' | ')} |`;
    });
    console.log([`| ${head.join(' | ')} |`, `|${' --- |'.repeat(head.length)}`, ...rows].join('\n'));
    expect(rows).toHaveLength(Object.keys(RULES).length);
  }, 1_200_000);
});
