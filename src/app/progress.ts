/**
 * The progress screen's words, worked out from the engine's `adultSummary` (pure, no DOM):
 * the summary a grown-up reads first, each skill's standing, and what is done and left in it
 * (CONTEXT.md, Standing; docs/app/49-the-grown-up-menu-progress-screen-and-grade.md).
 *
 * Every number comes from the engine: the ones in DEFAULTS are never written out here.
 */
import { DEFAULTS, GRADES, getSkill, isEarlierGrade, type AdultSummary, type GameId, type Grade, type SkillId, type SkillSummary, type Stage, type StageSummary } from '../engine';
import { PARENT_SKILLS, PARENT_STAGE_NAMES, formatCheckDate, gradeWord } from './grown-up';

export type Standing = 'knows' | 'marked' | 'checking' | 'learning' | 'not-started';

/** The order the summary lists them in: the furthest along first. */
export const STANDINGS: readonly Standing[] = ['knows', 'marked', 'checking', 'learning', 'not-started'];

export const STANDING_WORDS: Readonly<Record<Standing, { readonly name: string; readonly short: string; readonly long: string }>> = {
  knows: { name: 'Knows it', short: 'Got it right again days later', long: 'Every step is finished and every later check is passed.' },
  marked: { name: 'You said they know it', short: 'Not asked, on your word', long: 'You marked this skill, or started or moved your child past its grade, so the app does not ask it. No check has been passed.' },
  checking: { name: 'Checking it sticks', short: 'Practice finished, checks to come', long: 'All the practice is finished. The app is asking again on later days.' },
  learning: { name: 'Learning', short: 'Practising now', long: 'Your child has started this and is still practising at least one step.' },
  'not-started': { name: 'Not started', short: 'Opens as earlier skills go well', long: 'Practice has not begun yet. Skills open as the ones they build on go well.' },
};

/** What the child has in front of them at each step. "By heart" says nothing of speed but that the answer is not timed. */
const STEP_WHAT: Readonly<Record<Stage, string>> = {
  counters: 'Counters or a picture to look at',
  blank: 'An empty frame, so your child pictures the counters',
  numerals: 'The numbers, with no counters to look at',
  missing: 'One number is hidden, like 6 + ? = 10',
  fast: 'The picture shows only for a moment. The answer is not timed.',
};

const GATE = `${DEFAULTS.passCount} of the last ${DEFAULTS.windowSize}`;
const CHECKS = DEFAULTS.checkOffsetsDays.length;

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** "1, 3 and 7". */
const andList = (xs: readonly (string | number)[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * The standing of a skill. A stage in practice that has never been answered is not started; one back in
 * practice after a slip is learning. A skill whose stages are all locked has not begun, even when its quick
 * questions have been answered and showed it needs practice.
 */
export function standingOf(s: SkillSummary): Standing {
  if (s.marked) return 'marked';
  if (s.rating === 'solid') return 'knows';
  const begun = s.stages.some((t) => t.status === 'awaitingChecks' || t.status === 'mastered' || (t.status !== 'locked' && (t.scoredAnswers > 0 || t.slips > 0)));
  if (!begun) return 'not-started';
  return s.stages.every((t) => t.status === 'awaitingChecks' || t.status === 'mastered') ? 'checking' : 'learning';
}

/** The stage a passed set of quick questions is checked on: the one with a check track; the others follow it. */
const followsPlacement = (s: SkillSummary, t: StageSummary) => s.placementTrack === 'checks' && t.status === 'awaitingChecks' && t.gatePassedDate === null;

/** Later checks still to pass before every finished step counts. */
function checksToGo(s: SkillSummary): number {
  return s.stages.reduce((n, t) => n + (t.status === 'awaitingChecks' && !followsPlacement(s, t) ? CHECKS - t.checksPassed : 0), 0);
}

/** The step back in practice after a missed check, the latest miss first, or null. */
const slipped = (s: SkillSummary): StageSummary | null =>
  s.stages.filter((t) => t.status === 'practice' && t.lastSlipDate !== null).sort((a, b) => b.lastSlipDate!.localeCompare(a.lastSlipDate!))[0] ?? null;

export interface StepLine {
  readonly stage: Stage;
  readonly name: string;
  readonly what: string;
  readonly mark: 'done' | 'marked' | 'checking' | 'practice' | 'locked';
  readonly state: string;
}

export interface SkillLine {
  readonly skill: SkillId;
  readonly name: string;
  readonly example: string;
  readonly game: string;
  readonly standing: Standing;
  /** "2 of 4 steps done", "5 checks to go", or empty. */
  readonly steps: string;
  /** What is left, in a sentence. */
  readonly left: string;
  readonly stages: readonly StepLine[];
  /** What a grown-up can do about it: mark it known, bring a marked one back, or neither. `only`: marking it would leave nothing to play. */
  readonly action: 'mark' | 'back' | 'only' | null;
}

export interface ProgressView {
  readonly title: string;
  readonly headline: string;
  readonly banner: { readonly title: string; readonly sub: string } | null;
  readonly note: string | null;
  /** The standings with at least one skill, in order. */
  readonly tallies: readonly { readonly standing: Standing; readonly count: number }[];
  readonly look: { readonly skill: SkillId; readonly name: string; readonly text: string } | null;
  /** A marked skill that may be worth bringing back. */
  readonly bringBack: { readonly skill: SkillId; readonly name: string; readonly text: string } | null;
  readonly next: { readonly skill: SkillId; readonly name: string; readonly example: string; readonly text: string } | null;
  readonly groups: readonly { readonly heading: string; readonly rows: readonly SkillLine[] }[];
}

/** An open step the app will not ask yet: it needs the first step finished. */
const AFTER_COUNTERS = (what: string) => `${what} until “${PARENT_STAGE_NAMES.counters}” is finished again.`;

function stepLine(s: SkillSummary, t: StageSummary, nick: string, game: string): StepLine {
  const base = { stage: t.stage, name: PARENT_STAGE_NAMES[t.stage], what: STEP_WHAT[t.stage] };
  if (s.marked) return { ...base, mark: 'marked', state: 'Not asked.' };
  const placed = s.placementTrack === 'checks' || s.placementTrack === 'mastered';
  if (t.status === 'mastered') {
    const how = placed && t.stage !== 'fast' ? `Done. ${nick} showed this in the opening quick questions, then passed ${CHECKS} later checks.` : `Done. All ${CHECKS} later checks passed.`;
    return { ...base, mark: 'done', state: how };
  }
  if (t.status === 'awaitingChecks') {
    if (followsPlacement(s, t)) return { ...base, mark: 'checking', state: `${nick} showed this in the opening quick questions. It is checked with the other steps.` };
    const shown = placed && t.stage !== 'fast' ? `${nick} showed this in the opening quick questions.` : 'Practice done.';
    const next = !t.offered ? AFTER_COUNTERS('The checks wait') : t.checkDueNow ? `The next check is ready when ${nick} plays ${game}.` : t.nextCheckDate ? `Next check from ${formatCheckDate(t.nextCheckDate)}.` : '';
    return { ...base, mark: 'checking', state: `${shown} ${t.checksPassed} of ${CHECKS} later checks passed. ${next}`.trim() };
  }
  if (t.status === 'locked') return { ...base, mark: 'locked', state: 'Not open yet.' };
  if (s.placement === 'pending') return { ...base, mark: 'locked', state: 'Opens after the quick questions.' };
  if (!t.offered) return { ...base, mark: 'locked', state: AFTER_COUNTERS('Waits') };
  const right = `Needs ${GATE} right first time.`;
  if (t.lastSlipDate) return { ...base, mark: 'practice', state: `Missed a later check on ${formatCheckDate(t.lastSlipDate)}. Practising again: ${t.windowLength > 0 ? `${t.windowCorrect} of the last ${t.windowLength} right first time. ` : ''}${right}` };
  if (t.windowLength > 0) return { ...base, mark: 'practice', state: `${t.windowCorrect} of the last ${t.windowLength} right first time. ${right}` };
  return { ...base, mark: 'practice', state: `${t.scoredAnswers > 0 ? 'Practising now.' : 'Ready to start.'} ${right}` };
}

const listNames = (ids: readonly SkillId[]) => ids.map((id) => PARENT_SKILLS[id].name).join('; ');

/** `marked`: the skills marked known, which open what builds on them and are never waited for. */
function skillLine(s: SkillSummary, marked: ReadonlySet<SkillId>, nick: string, gameName: (g: GameId) => string): SkillLine {
  const def = getSkill(s.skill);
  const game = gameName(def.game);
  const standing = standingOf(s);
  const done = s.stages.filter((t) => t.status === 'mastered').length;
  const open = s.stages.filter((t) => t.status === 'practice' && t.offered);
  // The step being practised, else the one that is ready to start.
  const practising = open.find((t) => t.scoredAnswers > 0) ?? open[0];
  const toGo = checksToGo(s);
  let steps = '';
  let left: string;
  if (standing === 'knows') {
    steps = `${done} of ${plural(s.stages.length, 'step')} done`;
    left = `Nothing left to do. ${nick} finished every step and still got it right days later.`;
  } else if (standing === 'marked') {
    left = `This counts as known on your word, so ${nick} is not asked it.`;
  } else if (standing === 'checking') {
    steps = `${plural(toGo, 'check')} to go`;
    left = `Practice is finished. ${toGo === 1 ? '1 later check is' : `${toGo} later checks are`} left before this counts as known.`;
  } else if (standing === 'learning') {
    steps = `${done} of ${plural(s.stages.length, 'step')} done`;
    left = !practising
      ? 'Practice carries on when the next step opens.'
      : practising.scoredAnswers > 0
        ? `${nick} is practising “${PARENT_STAGE_NAMES[practising.stage]}”.`
        : `The next step, “${PARENT_STAGE_NAMES[practising.stage]}”, is ready to start.`;
  } else if (s.placement === 'pending') {
    const more = DEFAULTS.placementLength - s.placementAnswered;
    left = s.placementAnswered > 0 ? `${plural(more, 'quick question')} left in ${game}, to see if ${nick} knows it already.` : `Starts with ${more} quick questions in ${game}, to see if ${nick} knows it already.`;
  } else if (practising) {
    left = `Ready to start the next time ${nick} plays ${game}.`;
  } else {
    left = `Opens when this is going well: ${listNames(def.prerequisites.filter((p) => !marked.has(p)))}.`;
  }
  const action = standing === 'marked' ? 'back' : standing === 'knows' ? null : s.canMark ? 'mark' : 'only';
  return { skill: s.skill, action, ...PARENT_SKILLS[s.skill], game, standing, steps, left, stages: s.stages.map((t) => stepLine(s, t, nick, game)) };
}

/** Everything the progress screen shows, for a profile's summary. */
export function progressView(summary: AdultSummary, grade: Grade, nick: string, gameName: (g: GameId) => string): ProgressView {
  const markedSkills = new Set(summary.skills.filter((s) => s.marked).map((s) => s.skill));
  const rows = summary.skills.map((s) => skillLine(s, markedSkills, nick, gameName));
  const count = (st: Standing) => rows.filter((r) => r.standing === st).length;
  const nothing = summary.skills.every((s) => s.rating === 'untouched');

  // Worth a look: the latest miss that sent a skill back to practice.
  const missed = summary.skills
    .flatMap((s) => {
      const t = s.marked ? null : slipped(s);
      return t ? [{ s, date: t.lastSlipDate! }] : [];
    })
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const back = summary.bringBack;
  const nameOf = (id: SkillId) => PARENT_SKILLS[id].name;
  const bringBack = back && {
    skill: back.skill,
    name: nameOf(back.skill),
    text: `${back.why === 'missed-check' ? `${nick} missed a later check on` : `${nick} is getting many answers wrong in`} “${nameOf(back.struggling)}”, which builds on this. You said ${nick} knows this one. You can bring it back to practise.`,
  };
  // The same miss is not told twice.
  const look = missed && missed.s.skill !== back?.struggling
    ? {
        skill: missed.s.skill,
        name: PARENT_SKILLS[missed.s.skill].name,
        text: `${nick} missed a later check on ${formatCheckDate(missed.date)}, so this is back in practice. That is normal, and nothing ${nick} earned is lost.`,
      }
    : null;

  // Coming next: a skill ready to start, else one waiting for its quick questions, else the next to open.
  const waiting = summary.skills.filter((s) => standingOf(s) === 'not-started');
  const first = waiting.find((s) => s.stages.some((t) => t.status === 'practice')) ?? waiting.find((s) => s.placement === 'pending') ?? waiting[0];
  const nextRow = first && rows.find((r) => r.skill === first.skill)!;

  const inGrade = (g: Grade) => rows.filter((r) => getSkill(r.skill).grade === g);
  // The grade the child is in first: that is where the work is.
  const groups = GRADES.filter((g) => !isEarlierGrade(grade, g))
    .reverse()
    .map((g) => ({ heading: `${gradeWord(g, true)} skills`, rows: inGrade(g) }));

  const marked = count('marked');
  const pending = summary.skills.filter((s) => s.placement === 'pending' && !s.marked).length;
  const earlier = summary.skills.filter((s) => s.marked && isEarlierGrade(getSkill(s.skill).grade, grade)).length;
  return {
    title: `${nick}’s progress`,
    headline: nothing ? `${nick} is ready to start` : `${nick} knows ${count('knows')} of ${rows.length} skills`,
    banner: summary.gradeComplete
      ? {
          title: `${gradeWord(grade, true)} complete: ${count('marked') === 0 ? `${nick} knows every skill` : `${nick} knows ${plural(count('knows'), 'skill')}, and ${count('marked')} more ${count('marked') === 1 ? 'counts' : 'count'} as known on your word`}.`,
          sub: `You can move ${nick} up to ${gradeWord(GRADES[GRADES.indexOf(grade) + 1]!)} from the grown-up menu.`,
        }
      : null,
    note: nothing
      ? 'Nothing played yet.' + (pending > 0 ? ` ${grade === 'K' ? nick : gradeWord(grade, true)} starts with ${DEFAULTS.placementLength} quick questions on ${plural(pending, grade === '1' && summary.skills.every((s) => s.placement !== 'pending' || getSkill(s.skill).grade === 'K') ? 'kindergarten skill' : 'skill')}, to see what is known already.` : '') + (marked > 0 ? ` ${plural(marked, marked === earlier ? 'earlier skill' : 'skill')} ${marked === 1 ? 'counts' : 'count'} as known${marked === earlier && pending === 0 ? `, so ${nick} starts on ${gradeWord(grade)} work` : ''}.` : '')
      : null,
    tallies: STANDINGS.map((standing) => ({ standing, count: count(standing) })).filter((t) => t.count > 0),
    look,
    bringBack,
    next: nextRow ? { skill: nextRow.skill, name: nextRow.name, example: nextRow.example, text: nextRow.left } : null,
    groups,
  };
}

/** "How this works": the rules of the skill model in a parent's words, with the engine's own numbers. */
export const PROGRESS_GUIDE: readonly { readonly heading: string; readonly text: string }[] = [
  { heading: 'Finishing a step', text: `Each skill has up to ${Object.keys(STEP_WHAT).length} steps, from counters to numbers only. Your child finishes practice on a step by getting ${GATE} questions right on the first try.` },
  {
    heading: 'Checking it sticks',
    text: `The app then asks again about ${andList(DEFAULTS.checkOffsetsDays)} days later, with no help. Your child isn’t told it’s a check. Checks only happen when your child plays that game, so they can come later than planned.`,
  },
  { heading: 'When a check is missed', text: 'The skill goes back to practice. Your child keeps every egg, creature and star picture.' },
  { heading: 'What we don’t grade', text: 'Answers are never timed, and a slow answer counts the same as a quick one.' },
];
