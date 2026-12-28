/**
 * Session planning: what one sitting of one game asks, in order.
 *
 * - Due delayed checks (at most DEFAULTS.maxChecksPerSession) alternate with
 *   the other questions from the start, so no two check questions sit side by side.
 * - Pending grade 1 placement sets come next, or opening questions at the faster pace
 *   (at most DEFAULTS.maxOpeningsPerSession skills).
 * - Practice is mostly the current stage of the furthest-unlocked skill for
 *   the game, with every DEFAULTS.reviewEvery-th question drawn from the
 *   game's other open stages.
 * - A play break sits at the midpoint.
 *
 * Each question step carries the child-facing `question` and a separate
 * `meta`. The UI renders only `question`; see QuestionMeta for what it may
 * read from `meta`.
 */
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { SHORTEST_FLASH_INDEX, flashDurationMs } from './flash';
import { buildQuestion, factKey, factsForSkill, generateQuestion, isDouble, type AnswerKind, type Fact, type QuestionSpec } from './items';
import { pick, randomInt, type Rng } from './rng';
import { GAMES, getSkill, skillsForGrade, type GameId, type SkillDef, type SkillId, type Stage } from './skills';
import { isMarked, isOpening, isStageOffered, placementPending, stageRecord, type ChildState } from './state';

/**
 * Bookkeeping for one question. Never rendered, and never used to change how a
 * question looks before it is answered. The UI may read it only to:
 * - send `kind` back with the answer (recordAnswer needs it);
 * - decide, after a wrong first try, whether to reveal and let the child fix
 *   it (`hints`); a delayed check or placement question gets no reveal;
 * - skip scoring entirely when `scored` is false.
 */
export interface QuestionMeta {
  readonly kind: AnswerKind;
  /** Reveal-and-fix help is allowed after a wrong first try. False for checks and placement. */
  readonly hints: boolean;
  /** Whether the answer can count. */
  readonly scored: boolean;
  /** Set when this item is shown one stage lower after a second miss. */
  readonly droppedFrom: Stage | null;
}

export interface QuestionStep {
  readonly type: 'question';
  readonly question: QuestionSpec;
  readonly meta: QuestionMeta;
}

export type PlanStep = QuestionStep | { readonly type: 'playBreak' };

export interface SessionPlan {
  readonly game: GameId;
  readonly steps: readonly PlanStep[];
}

interface SkillStage {
  readonly skill: SkillId;
  readonly stage: Stage;
}

/**
 * A question step with its meta, by the planner's own rule. Exported only for the test kit
 * (src/test-support/), which imports this module directly; it is not in the barrel, so product
 * code has no way to build a step (src/boundaries.test.ts).
 */
export function step(question: QuestionSpec, kind: AnswerKind, droppedFrom: Stage | null = null): QuestionStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom } };
}

/** The game's skills the child can be asked or has still to reach: none marked known. */
function gameSkills(state: ChildState, game: GameId): readonly SkillDef[] {
  return skillsForGrade(state.grade).filter((d) => d.game === game && !isMarked(state, d.id));
}

/** The lowest open practice stage of the furthest-unlocked skill in the game. */
function focusStage(state: ChildState, skills: readonly SkillDef[]): SkillStage | null {
  for (const def of [...skills].reverse()) {
    for (const stage of def.stages) {
      if (isStageOffered(state, def.id, stage) && stageRecord(state, def.id, stage)?.status === 'practice') {
        return { skill: def.id, stage };
      }
    }
  }
  return null;
}

/** Every other open stage of the game: earlier passed stages and other stages still in practice. */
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

/**
 * Due checks that can be asked now: only on stages that are offered, so the
 * numerals-after-counters order holds for checks too. (After a placed-skill
 * slip, a speed stage's check waits until counters passes again.) Because an
 * offered stage is always in the review pool, a session with a check always
 * has practice around it.
 */
function askableChecks(state: ChildState, now: number) {
  return dueChecks(state, now).filter((d) => isStageOffered(state, d.skill, d.stage));
}

export function planSession(state: ChildState, game: GameId, now: number, rng: Rng): SessionPlan {
  const length = randomInt(rng, DEFAULTS.sessionLength.min, DEFAULTS.sessionLength.max);
  const skills = gameSkills(state, game);
  const inGame = new Set(skills.map((d) => d.id));

  // 1. Due delayed checks: rendered like practice, flagged only in meta.
  const checks: QuestionStep[] = [];
  for (const due of askableChecks(state, now)
    .filter((d) => inGame.has(d.skill))
    .slice(0, DEFAULTS.maxChecksPerSession)) {
    const flashMs =
      due.stage === 'fast'
        ? (DEFAULTS.flashDurationsMs[SHORTEST_FLASH_INDEX] as number)
        : flashDurationMs(state, due.skill, due.stage);
    for (let i = 0; i < due.remaining; i++) {
      checks.push(step(generateQuestion(due.skill, due.stage, rng, flashMs), 'check'));
    }
  }

  // 2. Grade 1 placement of kindergarten skills, and opening questions, at the first stage.
  const others: QuestionStep[] = [];
  const opening = skills.filter((d) => isOpening(state, d.id));
  const placing = skills.filter((d) => placementPending(state, d.id) && opening.indexOf(d) < DEFAULTS.maxOpeningsPerSession);
  for (const def of placing) {
    const first = def.stages[0] as Stage;
    for (let i = state.skills[def.id]?.placement?.results.length ?? 0; i < DEFAULTS.placementLength; i++) {
      others.push(step(generateQuestion(def.id, first, rng, flashDurationMs(state, def.id, first)), 'placement'));
    }
  }

  // 3. Practice: focus stage, with review every Nth question.
  const focus = focusStage(state, skills);
  const pool = reviewPool(state, skills, focus);
  const usedDrops = new Set<string>();
  const fixedCount = Math.min(checks.length, length);
  for (let i = 0; fixedCount + others.length < length; i++) {
    const wantReview = pool.length > 0 && (focus === null || i % DEFAULTS.reviewEvery === DEFAULTS.reviewEvery - 1);
    const target = wantReview ? pick(rng, pool) : focus;
    if (!target) break;
    // The first question of a stage the child has never answered, in this plan.
    const never = stageRecord(state, target.skill, target.stage)?.scoredAnswers === 0 && !others.some((o) => o.question.skill === target.skill && o.question.stage === target.stage);
    others.push(practiceStep(state, target, rng, usedDrops, others[others.length - 1]?.question, never));
  }

  // 4. Nothing open to practise yet (only placement): pad with unscored
  //    counters warm-ups on the skills being placed, so the session is full length.
  //    After opening questions they are ordinary practice: by then the stage is open for it, passed or not.
  for (let i = 0; placing.length > 0 && fixedCount + others.length < length; i++) {
    const def = placing[i % placing.length]!;
    const first = def.stages[0] as Stage;
    others.push(step(generateQuestion(def.id, first, rng, flashDurationMs(state, def.id, first)), opening.includes(def) ? 'practice' : 'warmup'));
  }

  // Alternate check and other questions from the start; the rng picks which
  // comes first. Two checks sit side by side only if the others run out.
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

  // A double is never the first bond a child meets in a stage (rules R68,
  // R137), whatever kind the question is: placement, warm-up, check or practice.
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
  return { game, steps };
}

function practiceStep(
  state: ChildState,
  { skill, stage }: SkillStage,
  rng: Rng,
  usedDrops: Set<string>,
  previous: QuestionSpec | undefined,
  firstOfStage = false,
): QuestionStep {
  // A dropped item comes back first, one stage lower.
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
  // Avoid showing the same item twice in a row.
  for (let tries = 0; tries < 5 && previous && q.itemKey === previous.itemKey; tries++) {
    q = generateQuestion(skill, stage, rng, flashMs);
  }
  // A double is never the first bond a child meets in a stage (rules R68, R137).
  if (firstOfStage) q = notADouble(q, rng, flashMs, undefined);
  return step(q, 'practice');
}

/**
 * Whether the child has answered a question on this stage before: a scored
 * answer, a delayed check, or (for the first stage) a placement question.
 */
function answeredBefore(state: ChildState, skill: SkillId, stage: Stage): boolean {
  const rec = stageRecord(state, skill, stage);
  if (rec && (rec.scoredAnswers > 0 || rec.lastCheckDay !== null || rec.checkProgress !== null)) return true;
  const placement = state.skills[skill]?.placement;
  return stage === getSkill(skill).stages[0] && (placement?.results.length ?? 0) > 0;
}

/** How many times a double is redrawn before the first fact that is not one is taken instead. */
const MAX_DOUBLE_REDRAWS = 50;

/**
 * The question, or one of the same skill and stage that is not a double (and
 * not the previous item). After MAX_DOUBLE_REDRAWS draws that are all doubles
 * (only a broken random source does that), the skill's first fact that is not
 * a double and not the previous item is taken, so planning always ends.
 */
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

/** Games with anything to play: an open skill stage or a pending placement. */
export function unlockedGames(state: ChildState): GameId[] {
  return GAMES.filter((game) =>
    gameSkills(state, game).some(
      (def) => placementPending(state, def.id) || def.stages.some((st) => isStageOffered(state, def.id, st)),
    ),
  );
}

/**
 * Today's suggestion (issues #25, #31 and #147):
 * 1. the first unlocked game, in game order, with a pending grade 1 placement (opening questions
 *    are new work instead, so they cannot hold back the checks);
 * 2. on every other session (an odd count of finished sessions), new work's turn: of the
 *    unlocked games with a stage in practice or a skill at its opening questions, the one that has gone longest without a session;
 *    ties to game order. With no stage in practice anywhere, the steps below decide;
 * 3. otherwise the game of the most overdue askable check (earliest due day;
 *    ties to game order), so a game with an older check comes first whatever
 *    its place in game order;
 * 4. otherwise, of the unlocked games with a stage not mastered (the grade's
 *    skills in that game, locked stages included), the one that has gone
 *    longest without a session (`lastPlayedDay`; a game never played has
 *    waited longest); ties to game order (issue #31). So every game with work
 *    left gets a turn, and a finished game takes none while another has work.
 *    When every unlocked game is finished, all of them take turns.
 * Only the hub's highlight follows this; the child can pick any open game.
 *
 * `playable` is the games the caller can show (the app's built games); every
 * step chooses only among unlocked games in it. Without it, every game counts.
 * A game open but not shown is never played, so it would always have waited
 * longest and pin the suggestion to a game the child cannot open.
 */
export function suggestedGame(state: ChildState, now: number, playable: readonly GameId[] = GAMES): GameId | null {
  const games = unlockedGames(state).filter((g) => playable.includes(g));
  if (games.length === 0) return null;
  const placing = games.find((g) => gameSkills(state, g).some((def) => placementPending(state, def.id) && !isOpening(state, def.id)));
  if (placing) return placing;
  if (state.sessionsFinished % 2 === 1) {
    const newWork = games.filter((g) => hasPracticeStage(state, g));
    if (newWork.length > 0) return longestWithoutSession(state, newWork);
  }
  const due = askableChecks(state, now).filter((d) => games.includes(getSkill(d.skill).game));
  if (due.length > 0) {
    const oldest = Math.min(...due.map((d) => d.dueDay));
    return games.find((g) => due.some((d) => d.dueDay === oldest && getSkill(d.skill).game === g)) as GameId;
  }
  const unfinished = games.filter((g) => hasStageNotMastered(state, g));
  return longestWithoutSession(state, unfinished.length > 0 ? unfinished : games);
}

/** Of these games (at least one, in game order), the one not played for longest; never played comes first. */
function longestWithoutSession(state: ChildState, games: readonly GameId[]): GameId {
  const played = (g: GameId) => state.lastPlayedDay[g] ?? -Infinity;
  const longest = Math.min(...games.map(played));
  return games.find((g) => played(g) === longest) as GameId;
}

/** New work: a stage of the game the child can play now that is still in practice, or a skill at its opening questions. */
function hasPracticeStage(state: ChildState, game: GameId): boolean {
  return gameSkills(state, game).some((def) =>
    isOpening(state, def.id) || def.stages.some((st) => isStageOffered(state, def.id, st) && stageRecord(state, def.id, st)?.status === 'practice'),
  );
}

/** Any stage of the grade's skills in the game, locked ones included, that is not mastered. */
function hasStageNotMastered(state: ChildState, game: GameId): boolean {
  return gameSkills(state, game).some((def) => def.stages.some((st) => stageRecord(state, def.id, st)?.status !== 'mastered'));
}
