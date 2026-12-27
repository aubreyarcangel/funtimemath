/**
 * The grown-up screens' words, worked out from the engine (pure, no DOM):
 * the parents' names for skills and stages, and the grade panel's "stays" and
 * "changes" lines from `gradeChangeSummary`. The progress screen is progress.ts.
 */
import {
  DEFAULTS,
  GRADES,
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
  'g2-forms-two-digit': { name: 'Match a two-digit number to its tens and ones', example: '46 is 40 and 6, not 4 and 6' },
  'g2-shift-a-ten-to-100': { name: 'Shift a ten, from 51 to 99', example: '64 is 60 and 4, and also 50 and 14' },
  'g2-three-addends': { name: 'Add three numbers: find the ten first', example: '6 + 5 + 4 = 10 + 5' },
  'g2-add-tens': { name: 'Add tens, to 100', example: '30 + 40: 3 tens and 4 tens make 7 tens' },
  'g2-subtract-tens': { name: 'Take away tens, within 100', example: '80 − 50 = 30' },
  'g2-add-two-digit': { name: 'Add two-digit numbers: tens, then ones', example: '52 + 36 = 80 + 8' },
  'g2-add-two-digit-regroup': { name: 'Add two-digit numbers that make a new ten', example: '47 + 25 = 60 + 12' },
  'g2-add-three-two-digit': { name: 'Add three two-digit numbers', example: '26 + 14 + 35 = 60 + 15' },
  'g2-subtract-two-digit': { name: 'Take away two-digit numbers', example: '53 − 27: 53 is 40 and 13' },
};

const GRADE_WORDS: Readonly<Record<Grade, string>> = { K: 'kindergarten', '1': 'grade 1', '2': 'grade 2' };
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
const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1);

/** The grades the profile can be moved to, in order. */
export const otherGrades = (grade: Grade): Grade[] => GRADES.filter((g) => g !== grade);

/** How far the numbers go in a grade above kindergarten. */
const NUMBERS_GO_TO: Readonly<Record<Exclude<Grade, 'K'>, string>> = {
  '1': 'Numbers go up to 20, to 50 in shifting a ten, and to 100 in the next-ten skills and in taking away within 100.',
  '2': 'Numbers go up to 100: adding and taking away two-digit numbers.',
};

/**
 * What the grade panel says: the engine's `gradeChangeSummary`, worded. The
 * engine works every fact out from the state and from `setGrade` itself, so
 * the panel says what the change will really do.
 */
export function gradeChange(state: ChildState, nick: string, built: readonly GameId[], gameName: (g: GameId) => string, to: Grade): GradeChange {
  const f = gradeChangeSummary(state, to, built);
  const newGrade = gradeWord(to);
  const leaving = f.gamesLeaving.map((g) => `${gameName(g)} leaves the games.`);
  const joining = f.gamesJoining.map((g) => `${gameName(g)} joins the games now.`);
  const pendingAfter = f.placementsWaiting;
  const eggs = `Eggs and creatures ${nick} has earned.`;

  if (f.direction === 'up') {
    // Below grade 2 there are two grades, and too many skills to name.
    const earlier = to === '2' ? 'earlier' : 'kindergarten';
    const named = (ids: readonly SkillId[]) => (to === '2' ? '' : ` (${names(ids)})`);
    const opened = f.newOpen;
    const n = f.newSkills;
    let newLine = f.newComesBack ? `${n} ${newGrade} skills come back where ${nick} left them.` : `${n} ${newGrade} skills are added.`;
    // A skill can be played once each skill it builds on has passed its accuracy gate at the stage its
    // definition asks for (counters, unless `prerequisiteStage` says otherwise): the gate, not mastery.
    const rule = 'as the skills they build on are going well.';
    if (opened.length === 0) newLine += ` They follow one by one, ${rule}`;
    else if (opened.length < n) newLine += ` ${opened.length} can be played now (${names(opened)}); the others follow one by one, ${rule}`;

    const q = DEFAULTS.placementLength;
    const qs = `${f.placementsPartlyAnswered ? 'up to ' : ''}${q} quick questions`;
    let quick: string | null = null;
    if (f.everyPlacementWaiting) quick = `${nick} has not tried any kindergarten skill yet: each starts with ${qs}, to see what ${nick} knows already.`;
    else if (pendingAfter.length === 1) quick = `1 ${earlier} skill ${nick} has not tried yet starts with ${qs}, to see if ${nick} knows it already (${names(pendingAfter)}).`;
    else if (pendingAfter.length > 1)
      quick = `${pendingAfter.length} ${earlier} skills ${nick} has not tried yet start with ${qs}, to see if ${nick} knows them already (${names(pendingAfter)}).`;

    const m = f.markedKnown;
    const known = f.everySkillMarked
      ? `${nick} has not started any ${earlier} skill, so all ${m.length} count as known. They are not asked.`
      : m.length === 1
        ? `1 ${earlier} skill ${nick} has not started counts as known, and is not asked${named(m)}.`
        : `${m.length} ${earlier} skills ${nick} has not started count as known, and are not asked${named(m)}.`;

    // A game whose open skills are all marked known has nothing to ask until a skill of the new grade in it opens.
    const notYet = f.gamesWaiting.map((g) => (f.gamesLeaving.includes(g) ? `${gameName(g)} is put away until its first ${newGrade} skill can be played.` : `${gameName(g)} joins the games once its first skill can be played.`));
    const putAway = f.gamesLeaving.filter((g) => !f.gamesWaiting.includes(g)).map((g) => `${gameName(g)} is put away: it has no ${newGrade} skills.`);
    // Moving back one grade lifts the marks of that grade's own skills; all the way back, every mark.
    const back = f.from === 'K' && to === '1' ? 'the skills' : `the ${gradeWord(f.from)} skills`;
    return {
      to,
      title: `Move ${nick} up to ${newGrade}?`,
      lead: `You can move ${nick} back at any time.`,
      stays: [`Everything ${nick} has done so far.`, ...(f.earlierTried ? [`${cap(earlier)} skills ${nick} has started carry on as they are.`] : []), eggs],
      changes: [newLine, ...(m.length > 0 ? [known] : []), ...(quick ? [quick] : []), ...joining, ...notYet, ...putAway, NUMBERS_GO_TO[to as Exclude<Grade, 'K'>]],
      after: m.length > 0 ? `Moving back to ${gradeWord(f.from)} brings ${back} that count as known back to practise.` : null,
      confirm: 'Yes, move up',
    };
  }

  const keptSkills = to === 'K' ? 'Kindergarten skills' : 'Kindergarten and grade 1 skills';
  const away = f.from === '2' && to === 'K' ? 'Grade 1 and grade 2' : gradeWord(f.from, true);
  const lifted = f.marksLifted.length;
  const waiting =
    pendingAfter.length === 0
      ? ''
      : f.everyPlacementWaiting && to === 'K'
        ? `, including the quick questions still waiting on all ${pendingAfter.length} of them`
        : `, including the quick questions still waiting on ${pendingAfter.length} of them (${names(pendingAfter)})`;
  return {
    to,
    title: `Move ${nick} back to ${newGrade}?`,
    lead: `You can move ${nick} up again at any time.`,
    stays: [`Everything ${nick} has done, in ${f.from === '2' ? 'every grade' : 'both grades'}. Nothing is deleted.`, `${keptSkills}${lifted > 0 ? ` ${nick} has started` : ''} carry on as they are${waiting}.`, eggs],
    changes: [
      ...(lifted > 0 ? [lifted === 1 ? `1 ${newGrade} skill no longer counts as known, so ${nick} can practise it (${names(f.marksLifted)}).` : `${lifted} ${newGrade} skills no longer count as known, so ${nick} can practise them, one by one as they open.`] : []),
      `${away} skills are put away: not asked, and not shown on the progress screen.`,
      ...leaving,
      ...joining,
      ...(f.checksPutAway ? [`${away} checks wait until ${nick} moves up again.`] : []),
    ],
    after: `Moving up again brings ${away.toLowerCase()} back where ${nick} left it.`,
    confirm: 'Yes, move back',
  };
}
