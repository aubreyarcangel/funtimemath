/**
 * Session planning: what one sitting of one game asks, in order.
 *
 * Order: due delayed checks (at most DEFAULTS.maxChecksPerSession), then any
 * pending grade 1 placement sets, then practice. Practice is mostly the
 * current stage of the furthest-unlocked skill for the game, with every
 * DEFAULTS.reviewEvery-th question drawn from the game's other open stages.
 * A play break sits at the midpoint.
 */
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { SHORTEST_FLASH_INDEX, flashDurationMs } from './flash';
import { buildQuestion, generateQuestion, type QuestionSpec } from './items';
import { pick, randomInt, type Rng } from './rng';
import { GAMES, skillsForGrade, type GameId, type SkillDef, type SkillId, type Stage } from './skills';
import { isStageOffered, stageRecord, type ChildState } from './state';

export type PlanStep = { readonly type: 'question'; readonly question: QuestionSpec } | { readonly type: 'playBreak' };

export interface SessionPlan {
  readonly game: GameId;
  readonly steps: readonly PlanStep[];
}

interface SkillStage {
  readonly skill: SkillId;
  readonly stage: Stage;
}

function gameSkills(state: ChildState, game: GameId): readonly SkillDef[] {
  return skillsForGrade(state.grade).filter((d) => d.game === game);
}

function placementPending(state: ChildState, skill: SkillId): boolean {
  return state.skills[skill]?.placement?.status === 'pending';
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

export function planSession(state: ChildState, game: GameId, now: number, rng: Rng): SessionPlan {
  const length = randomInt(rng, DEFAULTS.sessionLength.min, DEFAULTS.sessionLength.max);
  const skills = gameSkills(state, game);
  const inGame = new Set(skills.map((d) => d.id));
  const fixed: QuestionSpec[] = [];

  // 1. Due delayed checks: ordinary-looking, unhelped, flagged as checks.
  const checks = dueChecks(state, now)
    .filter((d) => inGame.has(d.skill))
    .slice(0, DEFAULTS.maxChecksPerSession);
  for (const due of checks) {
    const flashMs =
      due.stage === 'fast'
        ? (DEFAULTS.flashDurationsMs[SHORTEST_FLASH_INDEX] as number)
        : flashDurationMs(state, due.skill, due.stage);
    for (let i = 0; i < due.remaining; i++) {
      fixed.push(generateQuestion(due.skill, due.stage, 'check', rng, flashMs));
    }
  }

  // 2. Grade 1 placement of kindergarten skills, at the counters stage.
  for (const def of skills) {
    const placement = state.skills[def.id]?.placement;
    if (!placement || placement.status !== 'pending') continue;
    const first = def.stages[0] as Stage;
    for (let i = placement.results.length; i < DEFAULTS.placementLength; i++) {
      fixed.push(generateQuestion(def.id, first, 'placement', rng, flashDurationMs(state, def.id, first)));
    }
  }

  // 3. Practice: focus stage, with review every Nth question.
  const qs = fixed.slice(0, length);
  const focus = focusStage(state, skills);
  const pool = reviewPool(state, skills, focus);
  const usedDrops = new Set<string>();
  for (let i = 0; qs.length < length; i++) {
    const wantReview = pool.length > 0 && (focus === null || i % DEFAULTS.reviewEvery === DEFAULTS.reviewEvery - 1);
    const target = wantReview ? pick(rng, pool) : focus;
    if (!target) break;
    qs.push(practiceQuestion(state, target, rng, usedDrops, qs[qs.length - 1]));
  }

  const half = Math.floor(qs.length / 2);
  const steps: PlanStep[] = qs.map((question) => ({ type: 'question', question }));
  if (qs.length >= 2) steps.splice(half, 0, { type: 'playBreak' });
  return { game, steps };
}

function practiceQuestion(
  state: ChildState,
  { skill, stage }: SkillStage,
  rng: Rng,
  usedDrops: Set<string>,
  previous: QuestionSpec | undefined,
): QuestionSpec {
  // A dropped item comes back first, one stage lower.
  const drop = state.itemDrops.find(
    (d) => d.skill === skill && d.homeStage === stage && !usedDrops.has(`${d.skill}|${d.itemKey}|${d.homeStage}`),
  );
  if (drop && isStageOffered(state, skill, drop.shownAt)) {
    usedDrops.add(`${drop.skill}|${drop.itemKey}|${drop.homeStage}`);
    return buildQuestion({
      skill,
      stage: drop.shownAt,
      kind: 'practice',
      fact: drop.fact,
      flashMs: flashDurationMs(state, skill, drop.shownAt),
      droppedFrom: drop.homeStage,
    });
  }
  const flashMs = flashDurationMs(state, skill, stage);
  let q = generateQuestion(skill, stage, 'practice', rng, flashMs);
  // Avoid showing the same item twice in a row.
  for (let tries = 0; tries < 5 && previous && q.itemKey === previous.itemKey; tries++) {
    q = generateQuestion(skill, stage, 'practice', rng, flashMs);
  }
  return q;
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
 * Today's suggestion: the first unlocked game with due checks or pending
 * placement; otherwise the game holding the least-advanced open skill
 * (fewest stages through the gate, as a share of its stages). Ties go to game order.
 */
export function suggestedGame(state: ChildState, now: number): GameId | null {
  const games = unlockedGames(state);
  if (games.length === 0) return null;
  const due = dueChecks(state, now);
  const withChecks = games.find((g) =>
    gameSkills(state, g).some((def) => placementPending(state, def.id) || due.some((d) => d.skill === def.id)),
  );
  if (withChecks) return withChecks;
  let best: GameId = games[0] as GameId;
  let bestScore = Infinity;
  for (const game of games) {
    for (const def of gameSkills(state, game)) {
      const open = def.stages.some((st) => isStageOffered(state, def.id, st));
      if (!open) continue;
      const passed = def.stages.filter((st) => stageRecord(state, def.id, st)?.gatePassedEver).length;
      const score = passed / def.stages.length;
      if (score < bestScore) {
        bestScore = score;
        best = game;
      }
    }
  }
  return best;
}
