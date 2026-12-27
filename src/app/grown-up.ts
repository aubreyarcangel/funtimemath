/**
 * The grown-up screens' words, worked out from the engine (pure, no DOM):
 * the parents' names for skills and stages, and the grade panel's "stays" and
 * "changes" lines from `gradeChangeSummary`. The progress screen is progress.ts.
 */
import {
  DEFAULTS,
  gradeChangeSummary,
  type ChildState,
  type GameId,
  type Grade,
  type SkillId,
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
  'k-bridge-to-10': { name: 'Two ways to make each number from 5 to 10', example: '5 + 3 makes 8. So does 6 + 2.' },
  'g1-bridge-to-20': { name: 'Two ways to make each number from 11 to 20', example: '10 + 4 makes 14. So does 7 + 5 + 2.' },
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

    const m = f.markedKnown;
    const known = f.everySkillMarked
      ? `${nick} has not started any kindergarten skill, so all ${m.length} count as known. They are not asked.`
      : m.length === 1
        ? `1 kindergarten skill ${nick} has not started counts as known, and is not asked (${names(m)}).`
        : `${m.length} kindergarten skills ${nick} has not started count as known, and are not asked (${names(m)}).`;

    // A game whose open skills are all marked known has nothing to ask until a grade 1 skill of it opens.
    const notYet = f.gamesWaiting.map((g) => (f.gamesLeaving.includes(g) ? `${gameName(g)} is put away until its first grade 1 skill can be played.` : `${gameName(g)} joins the games once its first skill can be played.`));
    const putAway = f.gamesLeaving.filter((g) => !f.gamesWaiting.includes(g)).map((g) => `${gameName(g)} is put away: it has no grade 1 skills.`);
    return {
      to: f.to,
      title: `Move ${nick} up to grade 1?`,
      lead: `You can move ${nick} back at any time.`,
      stays: [`Everything ${nick} has done so far.`, ...(f.kindergartenTried ? [`Kindergarten skills ${nick} has started carry on as they are.`] : []), eggs],
      changes: [g1Line, ...(m.length > 0 ? [known] : []), ...(quick ? [quick] : []), ...joining, ...notYet, ...putAway, 'Numbers go up to 20, to 50 in shifting a ten, and to 100 in the next-ten skills and in taking away within 100.'],
      after: m.length > 0 ? 'Moving back to kindergarten brings the skills that count as known back to practise.' : null,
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
    stays: [`Everything ${nick} has done, in both grades. Nothing is deleted.`, `Kindergarten skills${f.marksLifted.length > 0 ? ` ${nick} has started` : ''} carry on as they are${waiting}.`, eggs],
    changes: [
      ...(f.marksLifted.length > 0 ? [f.marksLifted.length === 1 ? `1 kindergarten skill no longer counts as known, so ${nick} can practise it (${names(f.marksLifted)}).` : `${f.marksLifted.length} kindergarten skills no longer count as known, so ${nick} can practise them, one by one as they open.`] : []),
      'Grade 1 skills are put away: not asked, and not shown on the progress screen.',
      ...leaving,
      ...joining,
      ...(f.gradeOneChecksWaiting ? [`Grade 1 checks wait until ${nick} moves up again.`] : []),
    ],
    after: `Moving up again brings grade 1 back where ${nick} left it.`,
    confirm: 'Yes, move back',
  };
}
