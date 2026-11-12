/**
 * THROWAWAY RESEARCH CODE for issue #43. Not imported by the app; never ships.
 *
 * A copy of `planSession` (src/engine/plan.ts) with switches for the
 * alternatives measured in `session-share.sim.test.ts`. With the default
 * config (`BASELINE`) it makes exactly the plans `planSession` makes from the
 * same seed (the research test checks this), so a variant differs from `main`
 * only by its switch.
 */
import { dueChecks } from './checks';
import { dayNumber } from './calendar';
import { DEFAULTS } from './config';
import { SHORTEST_FLASH_INDEX, flashDurationMs } from './flash';
import { buildQuestion, factKey, factsForSkill, generateQuestion, isDouble, type AnswerKind, type Fact, type QuestionSpec } from './items';
import type { PlanStep, QuestionStep, SessionPlan } from './plan';
import { randomInt, type Rng } from './rng';
import { getSkill, skillsForGrade, type GameId, type SkillDef, type SkillId, type Stage } from './skills';
import { isStageOffered, stageRecord, type ChildState } from './state';

/** The three ways of adding across 10 (rules R72, R73). */
export const WAYS: readonly SkillId[] = ['g1-add-across-10', 'g1-add-across-10-other-way', 'g1-add-across-10-five-and-five'];

export interface VariantConfig {
  /** 'furthest': main's rule. 'longest': the open skill in practice that has waited longest since it was the focus (or opened). */
  readonly focus: 'furthest' | 'longest' | 'aging';
  /** 'aging' (a hybrid, not in the issue): the furthest-listed skill is the focus, except a skill that has waited this many game sessions since it was last the focus (or opened) gets one turn, the longest waiting first. */
  readonly agingLimit?: number;
  /** Every other skill in practice gets at least this many questions a session (0 = off), from the review share first. */
  readonly minShare: number;
  /** With minShare: the guarantee is met from the review share only; the focus never gives up a question. */
  readonly minShareFromReviewOnly?: boolean;
  /** Review prefers stages in practice, weighted by how few questions the skill has had lately. */
  readonly reviewWeighted: boolean;
  /**
   * 'review-only': like 'strict' for review, but a due check is never held back (the session has at most the focus's way and that day's check's way). 'off': main. 'strict': the session has one make-ten adding way (the focus's, else a chosen one); review and
   * checks use only that way. 'focus-only': only a focus that is a way limits review and checks; any other focus lets all ways in.
   */
  readonly oneWay: 'off' | 'strict' | 'focus-only' | 'review-only';
  /** Order of the rivals when the minimum share cannot cover them all: 'recent' (fewest questions in the last sessions first; needs a memory) or 'rotate' (list order rotated by the number of sessions finished; needs nothing new). */
  readonly rivalOrder?: 'recent' | 'rotate';
  /** With reviewWeighted: 'status' weights only by stage status (in practice 3, otherwise 1), with no memory of recent questions. */
  readonly weightBy?: 'recent' | 'status';
  /** With oneWay: a check of another way that is this many days overdue is asked anyway (an escape against starving it). */
  readonly checkEscapeDays?: number;
  /** Delayed checks a session may hold (main: 1). Information only: not one of the options of the issue. */
  readonly maxChecks?: number;
}

export const BASELINE: VariantConfig = { focus: 'furthest', minShare: 0, reviewWeighted: false, oneWay: 'off' };

/** What the simulation remembers between sessions (the real change would have to store some of it). */
export interface Memory {
  /** The calendar day number of the current session. */
  day: number;
  readonly lastFocusDay: Map<SkillId, number>;
  readonly openedDay: Map<SkillId, number>;
  /** Per skill: questions in each of the last RECENT_SESSIONS sessions of its game, newest last. */
  readonly recent: Map<SkillId, number[]>;
  /** Per skill: game sessions it was in practice and not the focus, since it was last the focus. */
  readonly waited: Map<SkillId, number>;
}
export const RECENT_SESSIONS = 5;
export const newMemory = (): Memory => ({ day: 0, lastFocusDay: new Map(), openedDay: new Map(), recent: new Map(), waited: new Map() });
const recentCount = (m: Memory, id: SkillId) => (m.recent.get(id) ?? []).reduce((a, b) => a + b, 0);

interface SkillStage {
  readonly skill: SkillId;
  readonly stage: Stage;
}

function step(question: QuestionSpec, kind: AnswerKind, droppedFrom: Stage | null = null): QuestionStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom } };
}

function gameSkills(state: ChildState, game: GameId): readonly SkillDef[] {
  return skillsForGrade(state.grade).filter((d) => d.game === game);
}

function placementPending(state: ChildState, skill: SkillId): boolean {
  return state.skills[skill]?.placement?.status === 'pending';
}

/** The lowest open practice stage of each skill that has one, in list order. */
export function practiceCandidates(state: ChildState, skills: readonly SkillDef[]): SkillStage[] {
  const out: SkillStage[] = [];
  for (const def of skills) {
    for (const stage of def.stages) {
      if (isStageOffered(state, def.id, stage) && stageRecord(state, def.id, stage)?.status === 'practice') {
        out.push({ skill: def.id, stage });
        break;
      }
    }
  }
  return out;
}

function chooseFocus(cands: readonly SkillStage[], cfg: VariantConfig, mem: Memory): SkillStage | null {
  if (cands.length === 0) return null;
  if (cfg.focus === 'furthest') return cands[cands.length - 1]!;
  if (cfg.focus === 'aging') {
    let due: SkillStage | null = null;
    let most = (cfg.agingLimit ?? 3) - 1;
    for (const c of cands) {
      const w = mem.waited.get(c.skill) ?? 0;
      if (w > most || (w === most && due !== null)) {
        due = c;
        most = w;
      }
    }
    return due ?? cands[cands.length - 1]!;
  }
  let best = cands[0]!;
  let bestSince = Infinity;
  for (const c of cands) {
    const since = mem.lastFocusDay.get(c.skill) ?? mem.openedDay.get(c.skill) ?? mem.day;
    if (since <= bestSince) {
      // ties: the later in the list wins, as the furthest-listed skill does on main
      best = c;
      bestSince = since;
    }
  }
  return best;
}

function reviewPool(state: ChildState, skills: readonly SkillDef[], focus: SkillStage | null): SkillStage[] {
  const out: SkillStage[] = [];
  for (const def of skills) {
    for (const stage of def.stages) {
      if (focus && focus.skill === def.id && focus.stage === stage) continue;
      if (isStageOffered(state, def.id, stage)) out.push({ skill: def.id, stage });
    }
  }
  return out;
}

function askableChecks(state: ChildState, now: number) {
  return dueChecks(state, now).filter((d) => isStageOffered(state, d.skill, d.stage));
}

export interface VariantPlan {
  readonly plan: SessionPlan;
  readonly focus: SkillId | null;
}

export function planVariant(state: ChildState, game: GameId, now: number, rng: Rng, cfg: VariantConfig, mem: Memory): VariantPlan {
  mem.day = dayNumber(now);
  const length = randomInt(rng, DEFAULTS.sessionLength.min, DEFAULTS.sessionLength.max);
  const skills = gameSkills(state, game);
  const inGame = new Set(skills.map((d) => d.id));

  const cands = practiceCandidates(state, skills);
  const focus = chooseFocus(cands, cfg, mem);

  // The make-ten way this session is allowed (null: no limit).
  const allChecks = askableChecks(state, now).filter((d) => inGame.has(d.skill));
  let allowedWay: SkillId | null = null;
  if (cfg.oneWay !== 'off') {
    if (focus && WAYS.includes(focus.skill)) allowedWay = focus.skill;
    else if (cfg.oneWay === 'strict' || cfg.oneWay === 'review-only') {
      const open = WAYS.filter((w) => inGame.has(w) && skills.some((d) => d.id === w && d.stages.some((st) => isStageOffered(state, w, st))));
      if (open.length > 0) {
        const overdue = allChecks.filter((d) => WAYS.includes(d.skill));
        if (overdue.length > 0) allowedWay = overdue[0]!.skill; // dueChecks is most overdue first
        else {
          allowedWay = open.reduce((best, w) => (recentCount(mem, w) < recentCount(mem, best) ? w : best), open[0]!);
        }
      }
    }
  }
  const allowed = (id: SkillId) => allowedWay === null || !WAYS.includes(id) || id === allowedWay;

  // 1. Due delayed checks.
  const checks: QuestionStep[] = [];
  const today = dayNumber(now);
  const checkOk = (d: { skill: SkillId; dueDay: number }) => allowed(d.skill) || (cfg.oneWay === 'review-only') || (cfg.checkEscapeDays !== undefined && today - d.dueDay >= cfg.checkEscapeDays);
  for (const due of allChecks.filter(checkOk).slice(0, cfg.maxChecks ?? DEFAULTS.maxChecksPerSession)) {
    const flashMs =
      due.stage === 'fast'
        ? (DEFAULTS.flashDurationsMs[SHORTEST_FLASH_INDEX] as number)
        : flashDurationMs(state, due.skill, due.stage);
    for (let i = 0; i < due.remaining; i++) {
      checks.push(step(generateQuestion(due.skill, due.stage, rng, flashMs), 'check'));
    }
  }

  // 2. Placement.
  const others: QuestionStep[] = [];
  for (const def of skills) {
    const placement = state.skills[def.id]?.placement;
    if (!placement || placement.status !== 'pending') continue;
    const first = def.stages[0] as Stage;
    for (let i = placement.results.length; i < DEFAULTS.placementLength; i++) {
      others.push(step(generateQuestion(def.id, first, rng, flashDurationMs(state, def.id, first)), 'placement'));
    }
  }

  // 3. Practice.
  const pool = reviewPool(state, skills, focus).filter((t) => allowed(t.skill));
  const usedDrops = new Set<string>();
  const fixedCount = Math.min(checks.length, length);
  const practiceSlots = Math.max(0, length - fixedCount - others.length);

  // (b) questions guaranteed to the other skills in practice, review slots first.
  const forced = new Map<number, SkillStage>();
  if (cfg.minShare > 0 && focus) {
    const rivals = cands.filter((c) => c.skill !== focus.skill && allowed(c.skill));
    const cap = cfg.minShareFromReviewOnly ? Math.floor(practiceSlots / DEFAULTS.reviewEvery) : Math.floor(practiceSlots / 2); // the focus keeps at least half of the practice questions
    const want: SkillStage[] = [];
    const left = rivals.map((r) => ({ r, n: cfg.minShare }));
    // fewest recent questions first, one at a time, until the minimum or the cap is reached
    while (want.length < cap && left.some((x) => x.n > 0)) {
      const key = (x: { r: SkillStage; n: number }) =>
        cfg.rivalOrder === 'rotate'
          ? (cfg.minShare - x.n) * 1000 + ((left.indexOf(x) - state.sessionsFinished) % left.length + left.length) % left.length
          : recentCount(mem, x.r.skill) + (cfg.minShare - x.n);
      const next = left.filter((x) => x.n > 0).sort((a, b) => key(a) - key(b))[0]!;
      want.push(next.r);
      next.n--;
    }
    const reviewIdx: number[] = [];
    const focusIdx: number[] = [];
    for (let i = 0; i < practiceSlots; i++) (i % DEFAULTS.reviewEvery === DEFAULTS.reviewEvery - 1 ? reviewIdx : focusIdx).push(i);
    const inReview = want.slice(0, reviewIdx.length);
    inReview.forEach((t, k) => forced.set(reviewIdx[k] as number, t));
    const extra = want.slice(reviewIdx.length);
    extra.forEach((t, k) => forced.set(focusIdx[Math.floor(((k + 1) * focusIdx.length) / (extra.length + 1))] as number, t));
  }

  const weights = (t: SkillStage) => {
    const status = stageRecord(state, t.skill, t.stage)?.status;
    return (status === 'practice' ? 3 : 1) / (cfg.weightBy === 'status' ? 1 : 1 + recentCount(mem, t.skill));
  };
  const chooseReview = (): SkillStage => {
    if (!cfg.reviewWeighted) return pool[Math.floor(rng() * pool.length)] as SkillStage;
    const ws = pool.map(weights);
    let r = rng() * ws.reduce((a, b) => a + b, 0);
    for (let k = 0; k < pool.length; k++) {
      r -= ws[k] as number;
      if (r < 0) return pool[k] as SkillStage;
    }
    return pool[pool.length - 1] as SkillStage;
  };

  for (let i = 0; fixedCount + others.length < length; i++) {
    const wantReview = pool.length > 0 && (focus === null || i % DEFAULTS.reviewEvery === DEFAULTS.reviewEvery - 1);
    const target = forced.get(i) ?? (wantReview ? chooseReview() : focus);
    if (!target) break;
    const never = stageRecord(state, target.skill, target.stage)?.scoredAnswers === 0 && !others.some((o) => o.question.skill === target.skill && o.question.stage === target.stage);
    others.push(practiceStep(state, target, rng, usedDrops, others[others.length - 1]?.question, never));
  }

  // 4. Warm-ups while only placement is pending.
  const placing = skills.filter((d) => placementPending(state, d.id));
  for (let i = 0; placing.length > 0 && fixedCount + others.length < length; i++) {
    const def = placing[i % placing.length]!;
    const first = def.stages[0] as Stage;
    others.push(step(generateQuestion(def.id, first, rng, flashDurationMs(state, def.id, first)), 'warmup'));
  }

  const total = Math.min(length, checks.length + others.length);
  const ordered: QuestionStep[] = [];
  let checkTurn = fixedCount > 0 && rng() < 0.5;
  let c = 0;
  let o = 0;
  while (ordered.length < total) {
    const takeCheck = c < fixedCount && (checkTurn || o >= others.length);
    ordered.push(takeCheck ? checks[c++]! : others[o++]!);
    checkTurn = !takeCheck;
  }

  const met = new Set<string>();
  for (let i = 0; i < ordered.length; i++) {
    const { question: q, meta } = ordered[i]!;
    const key = `${q.skill}|${q.stage}`;
    if (!met.has(key) && meta.droppedFrom === null && !answeredBefore(state, q.skill, q.stage)) {
      const redrawn = notADouble(q, rng, flashDurationMs(state, q.skill, q.stage), ordered[i - 1]?.question);
      if (redrawn !== q) ordered[i] = { ...ordered[i]!, question: redrawn };
    }
    met.add(key);
  }

  const steps: PlanStep[] = [...ordered];
  if (ordered.length >= 2) steps.splice(Math.floor(ordered.length / 2), 0, { type: 'playBreak' });
  return { plan: { game, steps }, focus: focus?.skill ?? null };
}

function practiceStep(
  state: ChildState,
  { skill, stage }: SkillStage,
  rng: Rng,
  usedDrops: Set<string>,
  previous: QuestionSpec | undefined,
  firstOfStage = false,
): QuestionStep {
  const drop = state.itemDrops.find(
    (d) => d.skill === skill && d.homeStage === stage && !usedDrops.has(`${d.skill}|${d.itemKey}|${d.homeStage}`),
  );
  if (drop && isStageOffered(state, skill, drop.shownAt)) {
    usedDrops.add(`${drop.skill}|${drop.itemKey}|${drop.homeStage}`);
    const question = buildQuestion({
      skill,
      stage: drop.shownAt,
      fact: drop.fact,
      flashMs: flashDurationMs(state, skill, drop.shownAt),
    });
    return step(question, 'practice', drop.homeStage);
  }
  const flashMs = flashDurationMs(state, skill, stage);
  let q = generateQuestion(skill, stage, rng, flashMs);
  for (let tries = 0; tries < 5 && previous && q.itemKey === previous.itemKey; tries++) {
    q = generateQuestion(skill, stage, rng, flashMs);
  }
  if (firstOfStage) q = notADouble(q, rng, flashMs, undefined);
  return step(q, 'practice');
}

function answeredBefore(state: ChildState, skill: SkillId, stage: Stage): boolean {
  const rec = stageRecord(state, skill, stage);
  if (rec && (rec.scoredAnswers > 0 || rec.lastCheckDay !== null || rec.checkProgress !== null)) return true;
  const placement = state.skills[skill]?.placement;
  return stage === getSkill(skill).stages[0] && (placement?.results.length ?? 0) > 0;
}

const MAX_DOUBLE_REDRAWS = 50;

function notADouble(q: QuestionSpec, rng: Rng, flashMs: number, previous: QuestionSpec | undefined): QuestionSpec {
  const notDoubles = factsForSkill(q.skill).filter((f) => !isDouble(f));
  if (!isDouble(q.fact) || notDoubles.length === 0) return q;
  const ms = q.flashMs ?? flashMs;
  let next = q;
  for (let tries = 0; isDouble(next.fact) || (tries < 5 && previous && next.itemKey === previous.itemKey); tries++) {
    if (tries >= MAX_DOUBLE_REDRAWS) {
      const fact = notDoubles.find((f) => factKey(f) !== previous?.itemKey) ?? (notDoubles[0] as Fact);
      return generateQuestion(q.skill, q.stage, rng, ms, fact);
    }
    next = generateQuestion(q.skill, q.stage, rng, ms);
  }
  return next;
}
