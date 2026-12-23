/**
 * The grown-up screens' words, worked out from the engine (pure, no DOM):
 * the progress screen's rows from `adultSummary`, and the grade panel's
 * "stays" and "changes" lines from `gradeChangeSummary`.
 *
 * The progress screen shows only what `adultSummary` returns. "Working on" and
 * "Next check" are worked out here from its stages. Internal numbers (flash
 * duration, the accuracy window, scored answers, slips) are never shown.
 */
import {
  DEFAULTS,
  SKILLS,
  gradeChangeSummary,
  type AdultSummary,
  type ChildState,
  type GameId,
  type Grade,
  type SkillId,
  type SkillRating,
  type SkillSummary,
  type Stage,
} from '../engine';

/** How long "Yes, move up / back" is held to change the grade. */
export const GRADE_CONFIRM_HOLD_MS = 2000;

/** Stage names for parents. "By heart" is the speed stage; nothing on screen mentions speed. */
export const PARENT_STAGE_NAMES: Readonly<Record<Stage, string>> = {
  counters: 'With counters',
  blank: 'Picture it',
  numerals: 'Numbers only',
  missing: 'Missing number',
  fast: 'By heart',
};

export const RATING_WORDS: Readonly<Record<SkillRating, string>> = { solid: 'Solid', shaky: 'Shaky', untouched: 'Untouched' };

/** Short skill names for parents, with an example to try at the table (the owner's choice, 2026-11-11). */
export const PARENT_SKILLS: Readonly<Record<SkillId, { readonly name: string; readonly example: string }>> = {
  'k-see-to-5': { name: 'See 1 to 5 at a glance', example: '3 dots: "3, and 2 more make 5"' },
  'k-see-6-to-10': { name: 'See 6 to 10 as 5 and more', example: '7 is 5 and 2' },
  'k-more-to-10': { name: 'How many more make 10', example: '6 and ? make 10' },
  'k-join-to-5': { name: 'Add two parts, totals to 5', example: '2 and 3 make ?' },
  'k-split-to-5': { name: 'Split numbers to 5', example: '5 is 4 and ?' },
  'k-join-to-10': { name: 'Add two parts, totals 6 to 10', example: '4 and 4 make ?' },
  'k-split-to-10': { name: 'Split numbers 6 to 10', example: '9 is 6 and ?' },
  'k-teens': { name: 'Teen numbers as 10 and more', example: '14 is 10 and 4' },
  'k-see-21-to-50': { name: 'See 21 to 50 as tens and ones', example: '37 is 30 and 7' },
  'k-see-51-to-100': { name: 'See 51 to 100 as tens and ones', example: '84 is 80 and 4' },
  'k-compare-to-5': { name: 'Comparing two amounts up to 5', example: '3 and 5: 5 is 2 more' },
  'k-compare-to-10': { name: 'Comparing two amounts up to 10', example: '4 and 7: 7 is 3 more, 4 is 3 fewer' },
  'g1-pairs-to-10': { name: 'All pairs that make each number to 10', example: '8 is 5 and ?' },
  'g1-see-to-20': { name: 'See numbers to 20 on two frames', example: '17, and 3 more make 20' },
  'g1-add-across-10': { name: 'Add past 10 by making a ten', example: '8 + 6 = 10 + 4' },
  'g1-subtract-across-10': { name: 'Take away past 10: down to 10 first', example: '14 − 4 − 2' },
  'g1-subtract-from-ten': { name: 'Take away past 10: take from the ten', example: '10 − 6 + 4' },
  'g1-subtract-missing-part': { name: 'Take away past 10: find the missing part', example: '6 + ? = 14' },
  'g1-next-ten': { name: 'How many more to the next ten', example: '65 needs 5 to make 70' },
  'g1-add-across-next-ten': { name: 'Add past the next ten, to 100', example: '87 + 7 = 90 + 4' },
  'g1-shift-a-ten': { name: 'Shift a ten, within 50', example: '43 is 40 and 3, and 30 and 13 ("Numbers only" shows a number bond)' },
  'g1-add-across-10-other-way': { name: 'Add past 10: make the second number a ten', example: '9 + 6 = 5 + 10' },
  'g1-compare-to-20': { name: 'Comparing two amounts up to 20', example: '12 and 15: 15 is 3 more' },
  'g1-subtract-within-100': { name: 'Take away past a ten, to 100: down to the ten first', example: '25 − 5 − 1' },
  'g1-add-across-10-five-and-five': { name: 'Add past 10: the two fives make a ten', example: '9 + 6 = 5 + 5 + 4 + 1' },
  'k-balance-to-5': { name: 'True or false equations up to 5', example: '3 + 2 = 4 is false; 5 = 4 + ?' },
  'k-balance-to-10': { name: 'True or false equations up to 10', example: '3 + 2 = 4 + 1 is true; 7 = 3 + ?' },
  'g1-balance-to-20': { name: 'True or false equations from 11 to 18', example: '8 + 6 = 10 + 4 is true; 7 + 6 = ? + 5' },
  'k-forms-to-5': { name: 'Match two parts to their bond up to 5', example: '2 and 3: the bond of 2 and 3, total ?' },
  'k-forms-to-10': { name: 'Match two parts to a bond or equation from 6 to 10', example: '5 and 3: 5 + ? = 8, not 5 + ? = 7' },
  'k-forms-teens': { name: 'Match a teen number to its bond of 10 and more', example: '10 and 4: total 14, not 1 and 4' },
  'k-story-to-5': { name: 'Story problems up to 5', example: '3 ducks, 2 more come. How many now?' },
  'k-story-to-10': { name: 'Story problems from 6 to 10', example: '9 birds, 4 fly away. How many are left?' },
  'g1-story-to-20': { name: 'Story problems from 11 to 18', example: '8 ducks, 5 more come. How many now?' },
  'g1-story-change': { name: 'Story problems: how many came or left', example: '9 ducks, some more come. Now 14. How many came?' },
  'g1-story-start': { name: 'Story problems: how many at first', example: 'Some ducks, 4 more come. Now 12. How many at first?' },
  'k-cut-bars': { name: 'Equal parts of a bar', example: 'Cut the fruit bar into 3 equal parts. Each part is 1 third.' },
  'k-cut-squares': { name: 'Equal parts of a square', example: 'Cut the cake into 4 equal parts. Each part is 1 fourth.' },
  'g1-cut-circles': { name: 'Equal parts of a circle', example: 'Cut the pizza into 2 equal parts. Each part is 1 half.' },
};

const GRADE_WORDS: Readonly<Record<Grade, string>> = { K: 'kindergarten', '1': 'grade 1' };
export const gradeWord = (grade: Grade, capital = false): string => {
  const w = GRADE_WORDS[grade];
  return capital ? w[0]!.toUpperCase() + w.slice(1) : w;
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-12" as "Thu 12 Nov" (a local calendar day, as the engine counts days). */
export function formatCheckDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${DAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]}`;
}

/** A kindergarten skill whose quick questions (grade 1 placement) are still to be asked. */
export const QUICK_QUESTIONS_WAITING = 'Quick questions waiting';

export interface WorkingOn {
  /** The parent name of the furthest open stage, or null when the line is a state of its own. */
  readonly stage: string | null;
  readonly how: string;
}

/** The furthest open stage not yet mastered, and whether it is being practised or waiting for its checks. */
export function workingOn(s: SkillSummary): WorkingOn {
  if (s.rating === 'solid') return { stage: null, how: 'All steps done' };
  if (s.placement === 'pending') return { stage: null, how: QUICK_QUESTIONS_WAITING };
  const open = s.stages.filter((t) => t.status !== 'locked');
  if (open.length === 0) return { stage: null, how: 'Comes later' };
  const last = [...open].reverse().find((t) => t.status !== 'mastered') ?? open[open.length - 1]!;
  const how = last.status === 'awaitingChecks' ? 'checking' : last.status === 'mastered' ? 'done' : 'practising';
  return { stage: PARENT_STAGE_NAMES[last.stage], how };
}

export interface NextCheck {
  /** "Due now", a date, or null when no check is waiting. */
  readonly text: string | null;
  readonly due: boolean;
}

/** "Due now" if any stage's check is due, otherwise the earliest next check date. */
export function nextCheck(s: SkillSummary): NextCheck {
  if (s.stages.some((t) => t.checkDueNow)) return { text: 'Due now', due: true };
  const dates = s.stages.flatMap((t) => (t.nextCheckDate ? [t.nextCheckDate] : [])).sort();
  return { text: dates[0] ? formatCheckDate(dates[0]) : null, due: false };
}

export interface ProgressRow {
  readonly skill: SkillId;
  readonly name: string;
  readonly example: string;
  readonly rating: SkillRating;
  readonly ratingWord: string;
  readonly workingOn: WorkingOn;
  readonly nextCheck: NextCheck;
}

export interface ProgressView {
  readonly title: string;
  readonly banner: { readonly title: string; readonly sub: string } | null;
  readonly note: string | null;
  readonly groups: readonly { readonly heading: string | null; readonly rows: readonly ProgressRow[] }[];
}

/** The progress screen: a row per skill of the summary, under grade headings when it holds both grades. */
export function progressView(summary: AdultSummary, grade: Grade, nick: string): ProgressView {
  const row = (s: SkillSummary): ProgressRow => ({
    skill: s.skill,
    ...PARENT_SKILLS[s.skill],
    rating: s.rating,
    ratingWord: RATING_WORDS[s.rating],
    workingOn: workingOn(s),
    nextCheck: nextCheck(s),
  });
  const gradeOf = (id: SkillId) => SKILLS.find((d) => d.id === id)!.grade;
  const k = summary.skills.filter((s) => gradeOf(s.skill) === 'K');
  const g1 = summary.skills.filter((s) => gradeOf(s.skill) === '1');
  const groups =
    k.length > 0 && g1.length > 0
      ? [
          { heading: 'Kindergarten skills', rows: k.map(row) },
          { heading: 'Grade 1 skills', rows: g1.map(row) },
        ]
      : [{ heading: null, rows: summary.skills.map(row) }];
  const banner = summary.gradeComplete
    ? {
        title: `${gradeWord(grade, true)} complete: every skill is solid.`,
        sub: grade === 'K' ? `You can move ${nick} up to grade 1 from the grown-up menu.` : 'Grade 1 is the top grade in the app.',
      }
    : null;
  let note: string | null = null;
  if (summary.skills.every((s) => s.rating === 'untouched')) {
    const pending = k.filter((s) => s.placement === 'pending').length;
    const which = pending === k.length ? 'each kindergarten skill' : `${pending} kindergarten skill${pending === 1 ? '' : 's'}`;
    note = 'Nothing played yet.' + (pending > 0 ? ` Grade 1 starts with ${DEFAULTS.placementLength} quick questions on ${which}, to see what is known already.` : '');
  }
  return { title: `${nick}’s progress`, banner, note, groups };
}

export interface GradeChange {
  readonly to: Grade;
  readonly title: string;
  readonly lead: string;
  readonly stays: readonly string[];
  readonly changes: readonly string[];
  /** A line under the two lists, or null. */
  readonly after: string | null;
  readonly confirm: string;
}

const names = (ids: readonly SkillId[]) => ids.map((id) => PARENT_SKILLS[id].name).join(', ');

/**
 * What the grade panel says: the engine's `gradeChangeSummary`, worded. The
 * engine works every fact out from the state and from `setGrade` itself, so
 * the panel says what the change will really do.
 */
export function gradeChange(state: ChildState, nick: string, built: readonly GameId[], gameName: (g: GameId) => string): GradeChange {
  const f = gradeChangeSummary(state, state.grade === 'K' ? '1' : 'K', built);
  const leaving = f.gamesLeaving.map((g) => `${gameName(g)} leaves the games.`);
  const joining = f.gamesJoining.map((g) => `${gameName(g)} joins the games now.`);
  const pendingAfter = f.placementsWaiting;
  const eggs = `Eggs and creatures ${nick} has earned.`;

  if (f.to === '1') {
    const opened = f.gradeOneOpen;
    const n = f.gradeOneSkills;
    let g1Line = f.gradeOneComesBack ? `${n} grade 1 skills come back where ${nick} left them.` : `${n} grade 1 skills are added.`;
    // A skill can be played once each skill it builds on has passed its accuracy gate at the stage its
    // definition asks for (counters, unless `prerequisiteStage` says otherwise): the gate, not mastery.
    const rule = 'as the skills they build on are going well.';
    if (opened.length === 0) g1Line += ` They follow one by one, ${rule}`;
    else if (opened.length < n) g1Line += ` ${opened.length} can be played now (${names(opened)}); the others follow one by one, ${rule}`;

    const q = DEFAULTS.placementLength;
    const qs = `${f.placementsPartlyAnswered ? 'up to ' : ''}${q} quick questions`;
    let quick: string | null = null;
    if (f.everyPlacementWaiting) quick = `${nick} has not tried any kindergarten skill yet: each starts with ${qs}, to see what ${nick} knows already.`;
    else if (pendingAfter.length === 1) quick = `1 kindergarten skill ${nick} has not tried yet starts with ${qs}, to see if ${nick} knows it already (${names(pendingAfter)}).`;
    else if (pendingAfter.length > 1)
      quick = `${pendingAfter.length} kindergarten skills ${nick} has not tried yet start with ${qs}, to see if ${nick} knows them already (${names(pendingAfter)}).`;

    const notYet = f.gamesWaiting.map((g) => `${gameName(g)} joins the games once its first skill can be played.`);
    return {
      to: f.to,
      title: `Move ${nick} up to grade 1?`,
      lead: `You can move ${nick} back at any time.`,
      stays: [`Everything ${nick} has done so far.`, ...(f.kindergartenTried ? [`Kindergarten skills ${nick} has tried carry on as they are.`] : []), eggs],
      changes: [g1Line, ...(quick ? [quick] : []), ...joining, ...notYet, ...leaving, 'Numbers go up to 20, to 50 in shifting a ten, and to 100 in the next-ten skills and in taking away within 100.'],
      after: null,
      confirm: 'Yes, move up',
    };
  }

  const waiting =
    pendingAfter.length === 0
      ? ''
      : f.everyPlacementWaiting
        ? `, including the quick questions still waiting on all ${pendingAfter.length} of them`
        : `, including the quick questions still waiting on ${pendingAfter.length} of them (${names(pendingAfter)})`;
  return {
    to: f.to,
    title: `Move ${nick} back to kindergarten?`,
    lead: `You can move ${nick} up again at any time.`,
    stays: [`Everything ${nick} has done, in both grades. Nothing is deleted.`, `Kindergarten skills carry on as they are${waiting}.`, eggs],
    changes: [
      'Grade 1 skills are put away: not asked, and not shown on the progress screen.',
      ...leaving,
      ...joining,
      ...(f.gradeOneChecksWaiting ? [`Grade 1 checks wait until ${nick} moves up again.`] : []),
    ],
    after: `Moving up again brings grade 1 back where ${nick} left it.`,
    confirm: 'Yes, move back',
  };
}
