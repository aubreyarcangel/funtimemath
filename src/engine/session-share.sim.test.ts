/*
 * NOTES: BASELINE (rule "main"), 20 seeds per cell (seeds 7919 x 1..20; plan seed s+1, answer stream s+1+1_000_003),
 * one session a day of the real suggestedGame, p is PER PART (a question is right first time with p^parts, parts = expected.length).
 * Columns: grade | per-part p | start | runs | grade complete (mean days from the start state) | shift days open->mastery mean/worst |
 * shift questions a session when in practice and not focus | shift longest wait for focus (game sessions) mean/worst | rival days to mastery |
 * sessions with 2+ adding ways asked (of sessions with 2+ ways open) | 3 ways | way checks days late n/median/p90/max | all checks late median/p90/max.
 *

 * (Part-way starts are snapshots of a baseline run of the same p and seed, taken the first day the named skill is in practice, with the shift-a-ten record
 * removed so it opens afresh: a save from before the skill existed. "Grade complete" for them counts days from the snapshot.)
 * 1 | 0.99 | new child | 20 | 199 | 23.1 / 35 | - | 0.0 / 0 | 44.6 | 65% | 19% | 727 / 14 / 18 / 20 | 12 / 17 / 20
 * 1 | 0.99 | subtract-within-100 in practice | 20 | 109 | 66.5 / 111 | 0.14 | 8.6 / 9 | 43.6 | 63% | 18% | 659 / 16 / 19 / 22 | 13 / 18 / 22
 * 1 | 0.99 | other way in practice | 20 | 71 | 71.2 / 78 | 0.05 | 17.5 / 20 | 62.0 | 60% | 14% | 632 / 17 / 19 / 23 | 16 / 19 / 23
 * 1 | 0.99 | five and five in practice | 20 | 62 | 62.0 / 70 | 0.07 | 8.7 / 10 | 57.6 | 62% | 18% | 620 / 17 / 19 / 23 | 16 / 19 / 23
 * 1 | 0.95 | new child | 20 | 235 | 56.6 / 141 | 0.61 | 3.6 / 22 | 48.5 | 63% | 17% | 794 / 13 / 16 / 19 | 10 / 16 / 19
 * 1 | 0.95 | subtract-within-100 in practice | 20 | 124 | 93.7 / 142 | 0.23 | 10.6 / 18 | 39.0 | 63% | 16% | 731 / 12 / 17 / 20 | 9 / 15 / 20
 * 1 | 0.95 | other way in practice | 20 | 82 | 81.5 / 111 | 0.07 | 18.8 / 22 | 63.5 | 53% | 12% | 686 / 14 / 17 / 20 | 13 / 17 / 20
 * 1 | 0.95 | five and five in practice | 20 | 80 | 79.2 / 120 | 0.07 | 9.4 / 13 | 62.5 | 54% | 12% | 693 / 14 / 18 / 20 | 13 / 17 / 20
 * 1 | 0.9 | new child | 20 | 469 | 285.9 / 548 | 0.39 | 19.4 / 44 | 27.8 | 44% | 8% | 1064 / 1 / 5 / 14 | 2 / 9 / 17
 * 1 | 0.9 | subtract-within-100 in practice | 20 | 273 | 216.3 / 347 | 0.30 | 21.1 / 38 | 31.9 | 46% | 10% | 1016 / 2 / 5 / 13 | 1 / 5 / 13
 * 1 | 0.9 | other way in practice | 20 | 228 | 219.7 / 434 | 0.11 | 33.0 / 62 | 50.8 | 36% | 6% | 895 / 2 / 6 / 15 | 1 / 4 / 15
 * 1 | 0.9 | five and five in practice | 20 | 194 | 183.4 / 374 | 0.10 | 19.4 / 42 | 38.4 | 38% | 7% | 705 / 2 / 4 / 13 | 0 / 3 / 13
 * K | 0.99 | K new child | 20 | 139 | - / - | - | - / - | - | - | - | 0 / - / - / - | 9 / 16 / 19
 * K | 0.95 | K new child | 20 | 155 | - / - | - | - / - | - | - | - | 0 / - / - / - | 6 / 13 / 21
 * K | 0.9 | K new child | 20 | 223 | - / - | - | - / - | - | - | - | 0 / - / - / - | 3 / 9 / 17
 *
 * Reading: shift-a-ten while subtract-within-100 is in practice gets 0.14 (p .99), 0.23 (.95), 0.30 (.9) questions a session, and 0.05-0.11 while
 * the other way / five and five is in practice; it takes 62-216 days to master. A new child is fine at .99 (23 days) but not at .9 (286).
 * The problem is wider than shift: for a NEW child the earlier-listed skills wait in the same way (longest wait for focus, game sessions,
 * mean over runs; questions a session while waiting): p .95: add-across-10 75 (0.45), subtract-across-10 42 (0.28), next-ten 33 (0.56),
 * add-across-next-ten 19 (0.33); p .9: 168, 138, 117, 89. add-across-10 takes 206 days to master at .95 (20 runs). Kindergarten new child:
 * k-see-to-5 waits 41-62 sessions, k-see-6-to-10 33-50, k-join-to-5 32-48 (p .99-.9) at 0.4-0.7 questions a session; k-see-to-5 takes 141 days to master at .95.
 * Make-ten adding ways in one session: 44-65% of sessions with 2+ ways open asked 2+ ways, 8-19% asked all 3 (p .9 lower: fewer sessions have checks due).
 */
/*
 * NOTES: VARIANTS, 40 seeds per cell (seeds 7919 x 1..40), same method as the baseline above (p per part, one session a day of the real suggestedGame).
 * Headline cell: grade 1, p .95 per part, start "subtract-within-100 in practice" (shift-a-ten opened afresh behind it). Columns: grade done = mean day
 * (worst) from the start; shift q/session while not focus; shift longest wait for focus (game sessions) mean/worst; shift days open to mastery;
 * rival (subtract-within-100) days to mastery; mean days open to mastery over all skills; days late of ALL checks p90/max; days late of the adding-way
 * checks median/p90/max; share of sessions with 2+ adding ways, and 3 ways (of sessions with 2+ ways open).
 * a = focus is the skill waiting longest; a-age3 = furthest-listed, but a skill that waited 3 sessions gets one turn; b2/b3 = every other skill in practice gets
 * 2/3 questions, review slots first then the focus's (the focus keeps at least half); bRot2 = 2 each from the review share only, rivals rotated by
 * sessionsFinished (no new state); c = review weighted to stages in practice and to skills with few recent questions; cS = by stage status only (no memory);
 * d0 = literal d (only a session whose focus is a way is limited); d = one way every session, other ways' checks held back; d-esc3 = d, but a check 3+ days
 * late goes ahead; dR = one way for review, checks never held back (at most the focus's way plus that day's check's way); R = bRot2 + cS + dR; x2/Rx2 = two
 * checks a session (config only, not one of the issue's options).
 *
 * --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---
 * main (baseline) | 125 (145) | 0.20 | 10.8/22 | 91.2 | 34.9 | 25.3 | 15/20 | 12/16/20 | 63% | 17%
 * a: waited longest | 128 (154) | 0.28 | 4.1/6 | 122.3 | 76.9 | 27.8 | 14/19 | 11/15/18 | 41% | 8%
 * a-age3: furthest, but a skill that waited 3 sessions gets on... | 131 (178) | 0.25 | 4.0/5 | 127.6 | 65.1 | 27.6 | 14/19 | 11/15/19 | 41% | 8%
 * b2: min 2 each | 127 (156) | 1.31 | 16.9/39 | 121.9 | 59.4 | 31.8 | 22/27 | 17/23/26 | 47% | 11%
 * b3: min 3 each | 130 (184) | 1.24 | 18.6/39 | 126.5 | 58.9 | 32.1 | 22/26 | 17/23/26 | 47% | 11%
 * bRot2: min 2 from review share, rotating order, no memory | 129 (147) | 0.76 | 12.3/22 | 119.3 | 55.1 | 31.9 | 22/27 | 17/23/27 | 49% | 11%
 * c: weighted review | 128 (157) | 0.41 | 10.8/20 | 105.5 | 39.1 | 26.8 | 16/22 | 12/17/22 | 50% | 9%
 * cS: review weighted by status only (no memory) | 126 (151) | 0.32 | 11.4/22 | 102.7 | 40.2 | 26.4 | 16/21 | 13/17/21 | 60% | 16%
 * d0: one way, only if focus is a way | 126 (167) | 0.22 | 10.7/24 | 90.6 | 34.9 | 24.9 | 15/39 | 11/18/39 | 46% | 14%
 * d: one way (strict) | 125 (148) | 0.22 | 10.7/24 | 90.3 | 34.9 | 24.8 | 15/39 | 11/18/39 | 0% | 0%
 * d-esc3: d, a check 3+ days overdue is asked anyway | 125 (169) | 0.22 | 10.8/22 | 91.2 | 34.9 | 25.4 | 15/20 | 12/16/20 | 9% | 0%
 * dR: one way, review only; checks never held back | 125 (169) | 0.22 | 10.8/22 | 91.4 | 34.9 | 25.4 | 15/20 | 12/16/20 | 9% | 0%
 * a+dR | 131 (172) | 0.30 | 4.1/6 | 125.2 | 75.3 | 27.9 | 14/18 | 11/15/18 | 5% | 0%
 * R: min 2 from review share (rotating), status-weighted revie... | 126 (147) | 0.77 | 12.2/22 | 119.1 | 55.0 | 31.7 | 22/27 | 17/23/27 | 5% | 0%
 * Rx2: R with two checks a session (not an option of the issue... | 105 (129) | 0.62 | 18.6/33 | 64.8 | 23.2 | 15.8 | 1/8 | 0/1/7 | 12% | 0%
 * x2: two checks a session (not an option of the issue) | 115 (143) | 0.16 | 14.1/22 | 47.9 | 22.3 | 15.4 | 1/8 | 0/0/7 | 62% | 9%
 *
 * Other cells, same direction (see the report): the grade takes the same days under every rule at p .99 and .95 (differences of 0-6 days; one standard error
 * is 0.4-2.5 days); at p .90 one standard error is 5-12 days, and only a is clearly slower (+17 to +60 days). No rule makes shift-a-ten master sooner:
 * mastery is bound by the one-delayed-check-a-session queue (x2 cuts shift mastery from 91 to 48 days in the headline cell). Sharing raises the days late of
 * checks (p90 15 -> 22) and the mean days open to mastery of a skill (25 -> 32), because more skills reach their gates together. The simulated child
 * has a fixed accuracy: it cannot show any gain from more practice or any loss from less review of mastered skills.
 * Existing tests run against each variant (copy of the repo, plan wrapper): c, cS, dR, d-esc3: 0 fail; bR2 1 (placement-order); R 2 (placement-order, suggestion.sim
 * lateness bound); d, d0: 1 (suggestion.sim lateness bound); b2: 3; b3: 5; a: 1 (determinism: artifact of the simulation's memory). One shift-hidden test times out at 5 s under load,
 * also in the unchanged baseline.
 */
/**
 * THROWAWAY RESEARCH for issue #43 (how a session shares its questions between skills in practice).
 * Not part of the shipped suite: everything past the equivalence check is opt-in.
 *
 *   SESSION_SHARE_SIM=1 npx vitest run src/engine/session-share.sim.test.ts --silent=false
 *   SESSION_SHARE_SIM=1 SESSION_SHARE_SEEDS=5 npx vitest run src/engine/session-share.sim.test.ts --silent=false
 *
 * A simulated child plays one session a day of the hub's suggested game
 * (the real `suggestedGame`), each question answered (a wrong first try is
 * fixed on the second), planned by `planVariant` (plan-variants.sim.ts), a copy
 * of `planSession` with switches. The baseline switch setting makes the plans
 * `planSession` makes (tested below).
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dayNumber } from './calendar';
import { dueChecks } from './checks';
import { adultSummary, planSession, seededRng, suggestedGame, type ChildState, type GameId, type SkillId } from './index';
import { BASELINE, WAYS, newMemory, planVariant, practiceCandidates, type Memory, type VariantConfig } from './plan-variants.sim';
import { finishSession, recordAnswer } from './record';
import { SKILLS, getSkill, skillsForGrade } from './skills';
import { createChildState, ensureSkills, isStageOffered, stageRecord } from './state';
import { answer } from './test-helpers';

const SHIFT: SkillId = 'g1-shift-a-ten';
const SUB100: SkillId = 'g1-subtract-within-100';
const MTM = SKILLS.filter((d) => d.game === 'make-ten-mover').map((d) => d.id);
const dayMs = (day: number) => new Date(2026, 0, 1 + day, 16).getTime();
const isOpen = (s: ChildState, id: SkillId) => Object.values(s.skills[id]!.stages).some((r) => r.status !== 'locked');
const isMastered = (s: ChildState, id: SkillId) => Object.values(s.skills[id]!.stages).every((r) => r.status === 'mastered');
const inPractice = (s: ChildState, id: SkillId) => {
  const def = getSkill(id);
  return def.stages.some((st) => isStageOffered(s, id, st) && stageRecord(s, id, st)?.status === 'practice');
};

interface SkillM {
  open: number | null;
  openSessions: number;
  gated: number | null;
  mastered: number | null;
  masteredSessions: number;
  notFocusSessions: number;
  notFocusQs: number;
  focusQs: number;
  poolSum: number;
  focusSessions: number;
  longestWaitSessions: number;
  longestWaitDays: number;
  waitSessions: number;
  lastRef: number | null;
  late: number[];
}
const newSkillM = (): SkillM => ({
  open: null, openSessions: 0, gated: null, mastered: null, masteredSessions: 0, notFocusSessions: 0, notFocusQs: 0, focusQs: 0, poolSum: 0, focusSessions: 0,
  longestWaitSessions: 0, longestWaitDays: 0, waitSessions: 0, lastRef: null, late: [],
});

interface Result {
  complete: number | null;
  days: number;
  skills: Map<SkillId, SkillM>;
  mtmSessions: number;
  mtmWaysOpen2: number; // sessions with 2+ ways open
  multiWay2: number; // of any mtm sessions: 2+ ways asked
  multiWay3: number;
  multiWayOfOpen2: number; // sessions with 2+ ways open that asked 2+ ways
  multiWay3OfOpen2: number;
  /** checks still due, never asked, at the end: their worst days overdue */
  endOverdueMax: number;
  /** days from the start until every Make-ten mover skill was mastered (null: not by the end) */
  mtmDone: number | null;
  /** make-ten mover sessions by number of distinct adding ways asked (index 0..3), and the same among sessions with 2+ ways open */
  waysAsked: number[];
  waysAskedOpen2: number[];
}

interface Start {
  readonly name: string;
  readonly state: ChildState;
  readonly day: number;
}

/** Plays from `start` until the grade is complete or maxDays. */
function runSim(start: Start, cfg: VariantConfig, p: number, seed: number, maxDays: number, snapshots?: (s: ChildState, day: number) => void): Result {
  const planRng = seededRng(seed);
  const answerRng = seededRng(seed + 1_000_003);
  const mem: Memory = newMemory();
  let s = start.state;
  const skills = new Map<SkillId, SkillM>(skillsForGrade(s.grade).map((d) => [d.id, newSkillM()]));
  const gameSessions: Partial<Record<GameId, number>> = {};
  const seen = new Set<string>();
  const r: Result = { complete: null, days: 0, skills, mtmSessions: 0, mtmWaysOpen2: 0, multiWay2: 0, multiWay3: 0, multiWayOfOpen2: 0, multiWay3OfOpen2: 0, endOverdueMax: 0, mtmDone: null, waysAsked: [0, 0, 0, 0], waysAskedOpen2: [0, 0, 0, 0] };
  for (let day = start.day + 1; day <= start.day + maxDays; day++) {
    const now = dayMs(day);
    const game = suggestedGame(s, now)!;
    gameSessions[game] = (gameSessions[game] ?? 0) + 1;
    const gs = gameSessions[game]!;
    // opening is noticed at the start of the day
    for (const d of skillsForGrade(s.grade)) {
      const m = skills.get(d.id)!;
      if (m.open === null && isOpen(s, d.id)) {
        m.open = day;
        m.openSessions = d.game === game ? gs : (gameSessions[d.game] ?? 0) + 1;
      }
      if (isOpen(s, d.id) && !mem.openedDay.has(d.id)) mem.openedDay.set(d.id, dayNumber(now));
    }
    const { plan, focus } = planVariant(s, game, now, planRng, cfg, mem);
    const due = dueChecks(s, now);
    const gameSkillIds = skillsForGrade(s.grade).filter((d) => d.game === game).map((d) => d.id);
    const counts = new Map<SkillId, number>();
    for (const st of plan.steps) {
      if (st.type !== 'question') continue;
      const q = st.question;
      if (st.meta.kind === 'check') {
        const dc = due.find((x) => x.skill === q.skill && x.stage === q.stage)!;
        const key = `${q.skill}/${q.stage}/${s.skills[q.skill]!.stages[q.stage]!.gatePassedDay}/${dc.checkNumber}`;
        if (!seen.has(key)) {
          seen.add(key);
          skills.get(q.skill)!.late.push(dayNumber(now) - dc.dueDay);
        }
      }
      if (st.meta.kind === 'practice') counts.set(q.skill, (counts.get(q.skill) ?? 0) + 1);
    }
    // per-skill share/wait bookkeeping, for the skills of this game
    const cands = new Set(practiceCandidates(s, skillsForGrade(s.grade).filter((d) => d.game === game)).map((c) => c.skill));
    for (const id of gameSkillIds) {
      const m = skills.get(id)!;
      if (!cands.has(id)) {
        m.lastRef = null;
        m.waitSessions = 0;
        mem.waited.set(id, 0);
        continue;
      }
      m.lastRef ??= mem.openedDay.get(id) ?? dayNumber(now);
      const today = dayNumber(now);
      if (id === focus) {
        m.focusSessions++;
        m.focusQs += counts.get(id) ?? 0;
        m.longestWaitSessions = Math.max(m.longestWaitSessions, m.waitSessions);
        m.longestWaitDays = Math.max(m.longestWaitDays, today - m.lastRef);
        m.waitSessions = 0;
        mem.waited.set(id, 0);
        m.lastRef = today;
      } else {
        m.notFocusSessions++;
        m.notFocusQs += counts.get(id) ?? 0;
        m.poolSum += skillsForGrade(s.grade).filter((d) => d.game === game).reduce((n, d) => n + d.stages.filter((st) => isStageOffered(s, d.id, st)).length, 0) - 1;
        m.waitSessions++;
        mem.waited.set(id, m.waitSessions);
        m.longestWaitSessions = Math.max(m.longestWaitSessions, m.waitSessions);
        m.longestWaitDays = Math.max(m.longestWaitDays, today - m.lastRef);
      }
    }
    // several adding ways in one session
    if (game === 'make-ten-mover') {
      r.mtmSessions++;
      const open = WAYS.filter((w) => isOpen(s, w)).length;
      const asked = new Set(plan.steps.flatMap((st) => (st.type === 'question' && WAYS.includes(st.question.skill) ? [st.question.skill] : [])));
      r.waysAsked[asked.size]!++;
      if (open >= 2) r.waysAskedOpen2[asked.size]!++;
      if (asked.size >= 2) r.multiWay2++;
      if (asked.size >= 3) r.multiWay3++;
      if (open >= 2) {
        r.mtmWaysOpen2++;
        if (asked.size >= 2) r.multiWayOfOpen2++;
        if (asked.size >= 3) r.multiWay3OfOpen2++;
      }
    }
    // memory of questions per skill in the last sessions of the game
    for (const id of gameSkillIds) {
      const arr = mem.recent.get(id) ?? [];
      arr.push(plan.steps.filter((st) => st.type === 'question' && st.question.skill === id).length);
      while (arr.length > 5) arr.shift();
      mem.recent.set(id, arr);
    }
    if (focus) mem.lastFocusDay.set(focus, dayNumber(now));

    for (const st of plan.steps) {
      if (st.type !== 'question') continue;
      const q = st.question;
      const right = p >= 1 || answerRng() < p ** q.expected.length; // p is per part
      const fix = right ? {} : { secondTryCorrect: true };
      s = recordAnswer(s, { ...answer(q.skill, q.stage, right, fix), itemKey: q.itemKey, kind: st.meta.kind }, now).state;
    }
    s = finishSession(s, game, now).state;
    for (const d of skillsForGrade(s.grade)) {
      const m = skills.get(d.id)!;
      if (m.gated === null && m.open !== null && Object.values(s.skills[d.id]!.stages).every((x) => x.gatePassedEver)) m.gated = day;
      if (m.mastered === null && m.open !== null && isMastered(s, d.id)) {
        m.mastered = day;
        m.masteredSessions = (gameSessions[d.game] ?? 0) + (d.game === game ? 0 : 1);
      }
    }
    if (r.mtmDone === null && s.grade === '1' && MTM.every((id) => isMastered(s, id))) r.mtmDone = day - start.day;
    snapshots?.(s, day);
    r.days = day - start.day;
    if (adultSummary(s, now).gradeComplete) {
      r.complete = day - start.day;
      break;
    }
  }
  const lastNow = dayMs(start.day + r.days + 1);
  r.endOverdueMax = Math.max(0, ...dueChecks(s, lastNow).map((d) => dayNumber(lastNow) - d.dueDay));
  return r;
}

/** Snapshots from a baseline run: the first day each later-listed skill is in practice, then the shift record is removed and re-added (a save from before the skill existed). */
function snapshotsFor(p: number, seed: number): Start[] {
  const wanted: [string, SkillId][] = [['subtract-within-100 in practice', SUB100], ['other way in practice', 'g1-add-across-10-other-way'], ['five and five in practice', 'g1-add-across-10-five-and-five']];
  const got: Start[] = [];
  const taken = new Set<string>();
  const start: Start = { name: 'new child', state: createChildState('sparkle'), day: 0 };
  runSim(start, BASELINE, p, seed, 700, (s, day) => {
    for (const [name, id] of wanted) {
      if (taken.has(name) || !inPractice(s, id)) continue;
      taken.add(name);
      const skillsWithoutShift = { ...s.skills };
      delete skillsWithoutShift[SHIFT];
      got.push({ name, state: ensureSkills({ ...s, skills: skillsWithoutShift }), day });
    }
  });
  return got;
}

const CONFIGS: Record<string, VariantConfig> = {
  'main (baseline)': BASELINE,
  'a: waited longest': { ...BASELINE, focus: 'longest' },
  'a-age3: furthest, but a skill that waited 3 sessions gets one turn': { ...BASELINE, focus: 'aging', agingLimit: 3 },
  'a-age5: same, 5 sessions': { ...BASELINE, focus: 'aging', agingLimit: 5 },
  'b2: min 2 each': { ...BASELINE, minShare: 2 },
  'b3: min 3 each': { ...BASELINE, minShare: 3 },
  'c: weighted review': { ...BASELINE, reviewWeighted: true },
  'd: one way (strict)': { ...BASELINE, oneWay: 'strict' },
  'd0: one way, only if focus is a way': { ...BASELINE, oneWay: 'focus-only' },
  'a+d': { ...BASELINE, focus: 'longest', oneWay: 'strict' },
  'b2+d': { ...BASELINE, minShare: 2, oneWay: 'strict' },
  'bR1: min 1 each, from the review share only': { ...BASELINE, minShare: 1, minShareFromReviewOnly: true },
  'bR2: min 2 each, from the review share only': { ...BASELINE, minShare: 2, minShareFromReviewOnly: true },
  'bR2+d-esc3: min 2 each from the review share, one way a session, a way check 3+ days overdue is asked anyway': { ...BASELINE, minShare: 2, minShareFromReviewOnly: true, oneWay: 'strict', checkEscapeDays: 3 },
  'bR2+c: same, with weighted review': { ...BASELINE, minShare: 2, minShareFromReviewOnly: true, reviewWeighted: true },
  'bR2+c+d-esc3': { ...BASELINE, minShare: 2, minShareFromReviewOnly: true, reviewWeighted: true, oneWay: 'strict', checkEscapeDays: 3 },
  'b2+c+d-esc3': { ...BASELINE, minShare: 2, reviewWeighted: true, oneWay: 'strict', checkEscapeDays: 3 },
  'b1: min 1 each': { ...BASELINE, minShare: 1 },
  'b2+c+d': { ...BASELINE, minShare: 2, reviewWeighted: true, oneWay: 'strict' },
  'b2+c': { ...BASELINE, minShare: 2, reviewWeighted: true },
  'd-esc3: d, a check 3+ days overdue is asked anyway': { ...BASELINE, oneWay: 'strict', checkEscapeDays: 3 },
  'd-esc7: same, 7 days': { ...BASELINE, oneWay: 'strict', checkEscapeDays: 7 },
  'b2+c+d-esc7': { ...BASELINE, minShare: 2, reviewWeighted: true, oneWay: 'strict', checkEscapeDays: 7 },
  'b2+d-esc7': { ...BASELINE, minShare: 2, oneWay: 'strict', checkEscapeDays: 7 },
  'R: min 2 from review share (rotating), status-weighted review, one way (review only, checks never held)': { ...BASELINE, minShare: 2, minShareFromReviewOnly: true, rivalOrder: 'rotate', reviewWeighted: true, weightBy: 'status', oneWay: 'review-only' },
  'Rs: same without the one-way rule': { ...BASELINE, minShare: 2, minShareFromReviewOnly: true, rivalOrder: 'rotate', reviewWeighted: true, weightBy: 'status' },
  'bRot2: min 2 from review share, rotating order, no memory': { ...BASELINE, minShare: 2, minShareFromReviewOnly: true, rivalOrder: 'rotate' },
  'cS: review weighted by status only (no memory)': { ...BASELINE, reviewWeighted: true, weightBy: 'status' },
  'dR: one way, review only; checks never held back': { ...BASELINE, oneWay: 'review-only' },
  'a+dR': { ...BASELINE, focus: 'longest', oneWay: 'review-only' },
  'Rx2: R with two checks a session (not an option of the issue)': { ...BASELINE, minShare: 2, minShareFromReviewOnly: true, rivalOrder: 'rotate', reviewWeighted: true, weightBy: 'status', oneWay: 'review-only', maxChecks: 2 },
  'x2: two checks a session (not an option of the issue)': { ...BASELINE, maxChecks: 2 },
  'b2+c+x2': { ...BASELINE, minShare: 2, reviewWeighted: true, maxChecks: 2 },
};
const SEEDS = Number(import.meta.env.SESSION_SHARE_SEEDS ?? 3);
const seedList = Array.from({ length: SEEDS }, (_, i) => (i + 1) * 7919);

describe('plan-variants: the baseline switch is main\'s planner', () => {
  it('makes the same plans as planSession, session after session (always right and 85%)', () => {
    for (const p of [1, 0.85]) {
      let s = createChildState('sparkle');
      const rngA = seededRng(3);
      const rngB = seededRng(3);
      const answerRng = seededRng(9);
      const mem = newMemory();
      for (let day = 1; day <= 120; day++) {
        const now = dayMs(day);
        const game = suggestedGame(s, now)!;
        const a = planSession(s, game, now, rngA);
        const b = planVariant(s, game, now, rngB, BASELINE, mem).plan;
        expect(b, `p ${p} day ${day}`).toEqual(a);
        for (const st of a.steps) {
          if (st.type !== 'question') continue;
          const right = p >= 1 || answerRng() < p;
          s = recordAnswer(s, { ...answer(st.question.skill, st.question.stage, right, right ? {} : { secondTryCorrect: true }), itemKey: st.question.itemKey, kind: st.meta.kind }, now).state;
        }
        s = finishSession(s, game, now).state;
      }
    }
  }, 120_000);
});

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const f = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const pct = (xs: number[], q: number) => {
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)] ?? NaN;
};

/** A run reduced to plain numbers, one line of JSON per run in SESSION_SHARE_OUT. */
function record(start: string, grade: string, p: number, rule: string, seed: number, r: Result) {
  const sk: Record<string, unknown> = {};
  for (const [id, m] of r.skills) {
    sk[id] = { open: m.open, gated: m.gated, mastered: m.mastered, openSessions: m.openSessions, masteredSessions: m.masteredSessions, nfS: m.notFocusSessions, nfQ: m.notFocusQs, fQ: m.focusQs, fS: m.focusSessions, waitS: m.longestWaitSessions, waitD: m.longestWaitDays, late: m.late };
  }
  return { start, grade, p, rule, seed, complete: r.complete, days: r.days, mtmDone: r.mtmDone, mtmSessions: r.mtmSessions, waysAsked: r.waysAsked, waysAskedOpen2: r.waysAskedOpen2, endOverdue: r.endOverdueMax, sk };
}
type Rec = ReturnType<typeof record>;

const wanted = (name: string, list: string | undefined) => !list || list.split('|').some((x) => name.startsWith(x));

/** Every start state for one child profile and per-part accuracy, from `seed`. */
function startsFor(grade: '1' | 'K', p: number, seed: number): Start[] {
  if (grade === 'K') return [{ name: 'K new child', state: createChildState('rex'), day: 0 }];
  return [{ name: 'new child', state: createChildState('sparkle'), day: 0 }, ...snapshotsFor(p, seed)];
}

describe.skipIf(!import.meta.env.SESSION_SHARE_SIM)('session share, opt-in', () => {
  it('runs the cells and prints the tables', () => {
    const ps = import.meta.env.SESSION_SHARE_P ? String(import.meta.env.SESSION_SHARE_P).split(',').map(Number) : [0.99, 0.95, 0.9];
    const grades = (import.meta.env.SESSION_SHARE_GRADES ? String(import.meta.env.SESSION_SHARE_GRADES) : '1,K').split(',') as ('1' | 'K')[];
    const maxDays = Number(import.meta.env.SESSION_SHARE_DAYS ?? 1000);
    const recs: Rec[] = [];
    for (const grade of grades) {
      for (const p of ps) {
        const perSeed = seedList.map((sd) => startsFor(grade, p, sd));
        const names = [...new Set(perSeed.flatMap((ss) => ss.map((x) => x.name)))].filter((n) => wanted(n, import.meta.env.SESSION_SHARE_ONLY));
        for (const name of names) {
          for (const [rule, cfg] of Object.entries(CONFIGS)) {
            if (!wanted(rule, import.meta.env.SESSION_SHARE_RULES)) continue;
            seedList.forEach((sd, i) => {
              const start = perSeed[i]!.find((x) => x.name === name);
              if (!start) return;
              recs.push(record(name, grade, p, rule, sd, runSim(start, cfg, p, sd + 1, maxDays)));
            });
          }
        }
      }
    }
    const out = import.meta.env.SESSION_SHARE_OUT as string | undefined;
    if (out) writeFileSync(out, recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
    console.log(summarise(recs));
    if (import.meta.env.SESSION_SHARE_SKILLS) console.log(summariseSkills(recs));
    expect(recs.length).toBeGreaterThan(0);
  }, 7_200_000);
});

const RIVAL: Record<string, SkillId> = { 'new child': SUB100, 'subtract-within-100 in practice': SUB100, 'other way in practice': 'g1-add-across-10-other-way', 'five and five in practice': 'g1-add-across-10-five-and-five' };
const num = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);

/** One comparison row per (grade, p, start, rule). */
export function summarise(recs: Rec[]): string {
  const lines = ['| grade | child p | start | rule | runs (unfinished) | grade complete: mean day | shift: days open to mastery mean / worst | shift: questions a session when not focus | shift: longest wait, game sessions mean / worst | rival: days to mastery | sessions with 2+ ways asked, of those with 2+ open | 3 ways | way checks days late n / median / p90 / max | all checks days late median / p90 / max | worst check still unasked at end |', '|' + ' --- |'.repeat(15)];
  const keys = [...new Set(recs.map((r) => `${r.grade}|${r.p}|${r.start}|${r.rule}`))];
  for (const k of keys) {
    const rs = recs.filter((r) => `${r.grade}|${r.p}|${r.start}|${r.rule}` === k);
    const r0 = rs[0]!;
    const g1 = r0.grade === '1';
    const days = (id: string) => rs.flatMap((r) => { const m = r.sk[id] as { open: number | null; mastered: number | null } | undefined; return m && m.open !== null && m.mastered !== null ? [m.mastered - m.open + 1] : []; });
    const shiftM = g1 ? days(SHIFT) : [];
    const nf = g1 ? rs.map((r) => r.sk[SHIFT] as { nfS: number; nfQ: number; waitS: number }).filter((m) => m.nfS > 0) : [];
    const waits = g1 ? rs.map((r) => (r.sk[SHIFT] as { waitS: number }).waitS) : [];
    const open2 = rs.reduce((a, r) => a + r.waysAskedOpen2.reduce((x, y) => x + y, 0), 0);
    const two = rs.reduce((a, r) => a + r.waysAskedOpen2[2]! + r.waysAskedOpen2[3]!, 0);
    const three = rs.reduce((a, r) => a + r.waysAskedOpen2[3]!, 0);
    const wl = rs.flatMap((r) => WAYS.flatMap((w) => (r.sk[w] as { late: number[] } | undefined)?.late ?? []));
    const al = rs.flatMap((r) => Object.values(r.sk).flatMap((m) => (m as { late: number[] }).late));
    const unfinished = rs.filter((r) => r.complete === null).length;
    const rival = g1 ? days(RIVAL[r0.start] ?? SUB100) : [];
    lines.push(`| ${r0.grade} | ${r0.p} | ${r0.start} | ${r0.rule} | ${rs.length}${unfinished ? ` (${unfinished})` : ''} | ${f(mean(rs.map((r) => r.complete ?? r.days)), 0)} | ${f(mean(shiftM))} / ${shiftM.length ? Math.max(...shiftM) : '-'} | ${f(mean(nf.map((m) => m.nfQ / m.nfS)), 2)} | ${f(mean(waits))} / ${waits.length ? Math.max(...waits) : '-'} | ${f(mean(rival))} | ${open2 ? `${f((100 * two) / open2, 0)}%` : '-'} | ${open2 ? `${f((100 * three) / open2, 0)}%` : '-'} | ${wl.length} / ${f(pct(wl, 0.5), 0)} / ${f(pct(wl, 0.9), 0)} / ${wl.length ? Math.max(...wl) : '-'} | ${f(pct(al, 0.5), 0)} / ${f(pct(al, 0.9), 0)} / ${al.length ? Math.max(...al) : '-'} | ${Math.max(...rs.map((r) => r.endOverdue))} |`);
  }
  return lines.join('\n');
}

/** Per skill, for each (grade, p, start, rule): the measures of issue #43's baseline. */
export function summariseSkills(recs: Rec[]): string {
  const out: string[] = [];
  const keys = [...new Set(recs.map((r) => `${r.grade}|${r.p}|${r.start}|${r.rule}`))];
  for (const k of keys) {
    const rs = recs.filter((r) => `${r.grade}|${r.p}|${r.start}|${r.rule}` === k);
    const r0 = rs[0]!;
    const unfinished = rs.filter((r) => r.complete === null).length;
    out.push(`\n#### grade ${r0.grade}, per-part p ${r0.p}, start: ${r0.start}, rule: ${r0.rule}; ${rs.length} runs${unfinished ? `, ${unfinished} unfinished` : ''}; days to finish the grade from this start: mean ${f(mean(rs.map((r) => r.complete ?? r.days)), 0)}, worst ${Math.max(...rs.map((r) => r.complete ?? r.days))}`);
    out.push('| skill | runs opened / mastered | days open to mastery mean / worst | game sessions open to mastery mean | questions a session when in practice, not focus (n sessions) | focus sessions | longest wait for focus, game sessions mean / worst | longest wait, days worst |');
    out.push('|' + ' --- |'.repeat(8));
    for (const id of Object.keys(r0.sk)) {
      type M = { open: number | null; mastered: number | null; openSessions: number; masteredSessions: number; nfS: number; nfQ: number; fS: number; waitS: number; waitD: number };
      const ms = rs.map((r) => r.sk[id] as M);
      const opened = ms.filter((m) => m.open !== null);
      if (opened.length === 0) continue;
      const done = opened.filter((m) => m.mastered !== null);
      const d = done.map((m) => m.mastered! - m.open! + 1);
      const ss = done.map((m) => m.masteredSessions - m.openSessions + 1);
      const nfS = ms.reduce((a, m) => a + m.nfS, 0);
      const nfQ = ms.reduce((a, m) => a + m.nfQ, 0);
      out.push(`| ${id} | ${opened.length} / ${done.length} | ${f(mean(d))} / ${d.length ? Math.max(...d) : '-'} | ${f(mean(ss))} | ${nfS ? f(nfQ / nfS, 2) : '-'} (${nfS}) | ${f(mean(ms.map((m) => m.fS)))} | ${f(mean(ms.map((m) => m.waitS)))} / ${Math.max(...ms.map((m) => m.waitS))} | ${Math.max(...ms.map((m) => m.waitD))} |`);
    }
  }
  return out.join('\n');
}
