/**
 * The equal sign on a scale (Steady scale; docs/teaching/steady-scale.md): the
 * skills, their statements, their answers, and what they do to unlocking, grade
 * 1 placement, grade complete and saves from before they existed.
 */
import { describe, expect, it } from 'vitest';
import { adultSummary } from './summary';
import { dayNumber } from './calendar';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { BALANCE_CHOICE, balanceForm, balanceWritten, buildQuestion, factKey, factsForSkill, type BalanceForm, type Fact } from './items';
import { deserialize, serialize } from './persistence';
import { planSession, unlockedGames } from './plan';
import { recordAnswer } from './record';
import { seededRng } from './rng';
import { getSkill, skillsForGrade, type SkillId, type Stage } from './skills';
import { createChildState, isStageOffered, placementTrackStage, setGrade, type ChildState } from './state';
import { at, ok, passAllGates, passGate, play } from './test-helpers';
import { tryOutState } from './tryout';

const NOW = at(2026, 11, 20);
const BALANCE: readonly SkillId[] = ['k-balance-to-5', 'k-balance-to-10', 'g1-balance-to-20'];
const STAGES: readonly Stage[] = ['counters', 'numerals', 'missing'];
type BalanceFact = Extract<Fact, { kind: 'balance' }>;
const balanceFacts = (skill: SkillId) => factsForSkill(skill) as readonly BalanceFact[];

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** The statement as the child reads it, written out here independently of the engine. */
function text(f: BalanceFact, blank = false): string {
  const all = [...f.left, ...f.right].map((n, i) => (i !== f.place ? `${n}` : blank ? '☐' : `${f.instead ?? n}`));
  return `${all.slice(0, f.left.length).join(' + ')} = ${all.slice(f.left.length).join(' + ')}`;
}
/** The fact whose statement, as written, is this text (and whose marked place is `place`). */
function find(skill: SkillId, written: string, place: number): BalanceFact {
  const f = balanceFacts(skill).find((x) => text(x) === written && x.place === place);
  if (!f) throw new Error(`${skill} has no fact ${written} marked at ${place}`);
  return f;
}
const q = (skill: SkillId, stage: Stage, fact: BalanceFact) => buildQuestion({ skill, stage, fact, flashMs: 3000 });

/** The side totals each skill keeps to, for each form (the page's "Skills and stages it views"). */
const RANGES: Readonly<Record<string, Partial<Record<BalanceForm, readonly [number, number]>>>> = {
  'k-balance-to-5': { 'sum-first': [2, 5], 'total-first': [2, 5] },
  'k-balance-to-10': { 'total-first': [6, 10], 'both-sides': [3, 10] },
  'g1-balance-to-20': { 'total-first': [11, 18], 'both-sides': [11, 18] },
};

describe('the scale skills', () => {
  it('are three, in Steady scale, at the counters, numerals and missing stages: no blank stage, no speed stage, no flash', () => {
    for (const id of BALANCE) {
      const def = getSkill(id);
      expect(def.game, id).toBe('steady-scale');
      expect(def.stages, id).toEqual(STAGES);
      expect(def.speed, id).toBe(false);
      expect(def.flashCounters, id).toBe(false);
    }
    expect(BALANCE.map((id) => getSkill(id).grade)).toEqual(['K', 'K', '1']);
  });

  it('draw a five frame on each pan within 5, a ten frame within 10, and two ten frames within 20', () => {
    expect(BALANCE.map((id) => getSkill(id).frame)).toEqual(['five-frame', 'ten-frame', 'two-ten-frames']);
  });

  it('come after the join of their range through its equation stage, and within 20 after adding across 10 (his order: frame, bond, equation, then the scale)', () => {
    expect(getSkill('k-balance-to-5').prerequisites).toEqual(['k-join-to-5']);
    expect(getSkill('k-balance-to-10').prerequisites).toEqual(['k-balance-to-5', 'k-join-to-10']);
    expect(getSkill('g1-balance-to-20').prerequisites).toEqual(['k-balance-to-10', 'g1-add-across-10']);
    expect(getSkill('k-balance-to-5').prerequisiteStage).toBe('missing');
    expect(getSkill('k-balance-to-10').prerequisiteStage).toBe('missing');
    // The page asks the equation stage of the kindergarten prerequisites only; within 20 waits for counters.
    expect(getSkill('g1-balance-to-20').prerequisiteStage).toBeUndefined();
  });
});

describe('the statements', () => {
  it('every fact is a true statement of two sides, each one number or two added, with one marked place on a term of a side that adds', () => {
    for (const id of BALANCE) {
      for (const f of balanceFacts(id)) {
        expect(sum(f.left), `${id} ${factKey(f)}`).toBe(sum(f.right));
        expect([1, 2]).toContain(f.left.length);
        expect([1, 2]).toContain(f.right.length);
        expect(f.left.length + f.right.length, factKey(f)).toBeGreaterThanOrEqual(3);
        const side = f.place < f.left.length ? f.left : f.right;
        expect(side.length, `${id} ${factKey(f)}: the marked place is a term of a two-number side`).toBe(2);
        expect(f.place).toBeLessThan(f.left.length + f.right.length);
      }
    }
  });

  it('each skill has between 40 and 160 facts, every one with its own key', () => {
    for (const id of BALANCE) {
      const facts = balanceFacts(id);
      expect(facts.length, id).toBeGreaterThanOrEqual(40);
      expect(facts.length, id).toBeLessThanOrEqual(160);
      expect(new Set(facts.map(factKey)).size, id).toBe(facts.length);
    }
  });

  it('within 5: the sum first and the total first; within 10 and within 20: the total first and both sides', () => {
    const forms = (id: SkillId) => [...new Set(balanceFacts(id).map(balanceForm))].sort();
    expect(forms('k-balance-to-5')).toEqual(['sum-first', 'total-first']);
    expect(forms('k-balance-to-10')).toEqual(['both-sides', 'total-first']);
    expect(forms('g1-balance-to-20')).toEqual(['both-sides', 'total-first']);
  });

  it('keeps every written number from 1, and every side total, true and as written, inside the skill\'s range for its form and the grade cap', () => {
    for (const id of BALANCE) {
      const cap = getSkill(id).grade === 'K' ? 10 : 20;
      for (const f of balanceFacts(id)) {
        const [lo, hi] = RANGES[id]![balanceForm(f)]!;
        const written = balanceWritten(f);
        for (const side of [f.left, f.right, written.left, written.right]) {
          expect(sum(side), `${id} ${text(f)}`).toBeGreaterThanOrEqual(lo);
          expect(sum(side), `${id} ${text(f)}`).toBeLessThanOrEqual(hi);
          for (const n of side) {
            expect(n, `${id} ${text(f)}`).toBeGreaterThanOrEqual(1);
            expect(n, `${id} ${text(f)}`).toBeLessThanOrEqual(cap);
          }
        }
      }
    }
  });

  it('a both-sides statement never has the same two numbers on each side, in either order', () => {
    for (const id of BALANCE) {
      for (const f of balanceFacts(id).filter((x) => balanceForm(x) === 'both-sides')) {
        expect([...f.left].sort().join(), `${id} ${text(f)}`).not.toBe([...f.right].sort().join());
      }
    }
  });

  it('within 20 the second side of a both-sides statement is the make-ten form or a neighbouring pair (one more, one less), and both come', () => {
    let tens = 0;
    let neighbours = 0;
    for (const f of balanceFacts('g1-balance-to-20').filter((x) => balanceForm(x) === 'both-sides')) {
      const [a, b] = f.left as [number, number];
      const [c, d] = f.right as [number, number];
      const makeTen = c === 10 && d === a + b - 10;
      const neighbour = (c === a + 1 && d === b - 1) || (c === a - 1 && d === b + 1);
      expect(makeTen || neighbour, text(f)).toBe(true);
      if (makeTen) tens++;
      else neighbours++;
    }
    expect(tens).toBeGreaterThan(0);
    expect(neighbours).toBeGreaterThan(0);
  });

  it('a false statement differs from its true one in the marked number, by 1, except the trap', () => {
    for (const id of BALANCE) {
      for (const f of balanceFacts(id)) {
        if (f.instead === null) continue;
        const truth = [...f.left, ...f.right][f.place]!;
        const trap = balanceForm(f) === 'both-sides' && f.place === f.left.length && f.instead === sum(f.left);
        if (!trap) expect(Math.abs(f.instead - truth), `${id} ${text(f)}`).toBe(1);
        expect(f.instead, `${id} ${text(f)}`).not.toBe(truth);
      }
    }
  });

  it('the trap, the first side\'s total straight after the equal sign, comes in both-sides statements within 10 and within 20, and nowhere else', () => {
    const traps = (id: SkillId) =>
      balanceFacts(id).filter((f) => f.instead !== null && f.place === f.left.length && f.instead === sum(f.left) && f.left.length === 2);
    expect(traps('k-balance-to-5')).toEqual([]);
    for (const id of ['k-balance-to-10', 'g1-balance-to-20'] as const) {
      expect(traps(id).length, id).toBeGreaterThan(0);
      for (const f of traps(id)) expect(balanceForm(f), text(f)).toBe('both-sides');
    }
    // The page's own example.
    expect(text(find('k-balance-to-10', '3 + 2 = 5 + 1', 2))).toBe('3 + 2 = 5 + 1');
  });

  it('a false both-sides statement marked straight after the equal sign is the trap wherever the trap keeps its side in the range', () => {
    for (const id of ['k-balance-to-10', 'g1-balance-to-20'] as const) {
      const [, hi] = RANGES[id]!['both-sides']!;
      for (const f of balanceFacts(id).filter((x) => balanceForm(x) === 'both-sides' && x.place === 2 && x.instead !== null)) {
        if (sum(f.left) + f.right[1]! <= hi) expect(f.instead, `${id} ${text(f)}`).toBe(sum(f.left));
      }
    }
  });

  it('every form a skill has comes both true and false, and with each of its marked places', () => {
    for (const id of BALANCE) {
      for (const form of Object.keys(RANGES[id]!) as BalanceForm[]) {
        const facts = balanceFacts(id).filter((f) => balanceForm(f) === form);
        expect(facts.some((f) => f.instead === null), `${id} ${form} true`).toBe(true);
        expect(facts.some((f) => f.instead !== null), `${id} ${form} false`).toBe(true);
        const places = form === 'sum-first' ? [0, 1] : form === 'total-first' ? [1, 2] : [0, 1, 2, 3];
        expect([...new Set(facts.map((f) => f.place))].sort(), `${id} ${form}`).toEqual(places);
      }
    }
  });

  it('about half the statements are true, in the list and through the real planner, so neither key is the safer one', () => {
    for (const id of BALANCE) {
      const facts = balanceFacts(id);
      const share = facts.filter((f) => f.instead === null).length / facts.length;
      expect(share, id).toBeGreaterThanOrEqual(0.45);
      expect(share, id).toBeLessThanOrEqual(0.55);
      let truths = 0;
      let all = 0;
      const s = tryOutState(getSkill(id).grade === 'K' ? 'rex' : 'sparkle', id, 'counters', NOW);
      for (let seed = 1; seed <= 60; seed++) {
        for (const st of planSession(s, 'steady-scale', NOW, seededRng(seed)).steps) {
          if (st.type !== 'question' || st.question.fact.kind !== 'balance') continue;
          all++;
          if (st.question.fact.instead === null) truths++;
        }
      }
      expect(all, id).toBeGreaterThan(500);
      expect(truths / all, id).toBeGreaterThan(0.4);
      expect(truths / all, id).toBeLessThan(0.6);
    }
  });

  it('item keys say every number, the marked place and the number written there instead', () => {
    expect(factKey(find('k-balance-to-10', '3 + 2 = 4 + 1', 2))).toBe('balance:3+2=4+1@2');
    expect(factKey(find('k-balance-to-10', '3 + 2 = 5 + 1', 2))).toBe('balance:3+2=4+1@2:5');
    expect(factKey(find('k-balance-to-5', '3 + 2 = 4', 1))).toBe('balance:3+1=4@1:2');
  });
});

describe('the answers: each side that adds, then true or false; at the missing stage the whole side, then the missing number', () => {
  it('the verdict keys send two different fixed values', () => {
    expect(BALANCE_CHOICE.true).not.toBe(BALANCE_CHOICE.false);
    expect([BALANCE_CHOICE.false, BALANCE_CHOICE.true].sort()).toEqual([0, 1]);
  });

  it('the page\'s examples, at the counters and numerals stages', () => {
    for (const stage of ['counters', 'numerals'] as const) {
      expect(q('k-balance-to-5', stage, find('k-balance-to-5', '3 + 2 = 5', 0)).expected).toEqual([5, BALANCE_CHOICE.true]);
      expect(q('k-balance-to-5', stage, find('k-balance-to-5', '3 + 2 = 4', 1)).expected).toEqual([5, BALANCE_CHOICE.false]);
      expect(q('k-balance-to-5', stage, find('k-balance-to-5', '5 = 4 + 1', 2)).expected).toEqual([5, BALANCE_CHOICE.true]);
      expect(q('k-balance-to-10', stage, find('k-balance-to-10', '3 + 2 = 5 + 1', 2)).expected).toEqual([5, 6, BALANCE_CHOICE.false]);
    }
  });

  it('the page\'s examples at the missing stage: the whole side if it adds, then the missing number of the true statement', () => {
    expect(q('k-balance-to-10', 'missing', find('k-balance-to-10', '3 + 2 = 4 + 1', 2)).expected).toEqual([5, 4]);
    // A false fact asks the same at the missing stage: the number that keeps the scale balanced.
    expect(q('k-balance-to-10', 'missing', find('k-balance-to-10', '3 + 2 = 5 + 1', 2)).expected).toEqual([5, 4]);
    expect(q('k-balance-to-5', 'missing', find('k-balance-to-5', '5 = 4 + 1', 2)).expected).toEqual([1]);
    expect(q('k-balance-to-5', 'missing', find('k-balance-to-5', '3 + 2 = 5', 0)).expected).toEqual([3]);
  });

  it('every fact at every stage, worked out here from the statement', () => {
    for (const id of BALANCE) {
      for (const f of balanceFacts(id)) {
        const written = [...f.left, ...f.right].map((n, i) => (i === f.place && f.instead !== null ? f.instead : n));
        const left = written.slice(0, f.left.length);
        const right = written.slice(f.left.length);
        const totals = [left, right].filter((side) => side.length === 2).map(sum);
        const verdict = sum(left) === sum(right) ? BALANCE_CHOICE.true : BALANCE_CHOICE.false;
        expect(verdict === BALANCE_CHOICE.true, text(f)).toBe(f.instead === null);
        for (const stage of ['counters', 'numerals'] as const) expect(q(id, stage, f).expected, `${id} ${stage} ${text(f)}`).toEqual([...totals, verdict]);
        const whole = f.place < f.left.length ? f.right : f.left;
        const missing = [...f.left, ...f.right][f.place]!;
        expect(q(id, 'missing', f).expected, `${id} missing ${text(f, true)}`).toEqual([...(whole.length === 2 ? [sum(whole)] : []), missing]);
      }
    }
  });

  it('shows the counters with the frame at the counters stage, numerals at the numerals stage and an equation with a blank at the missing stage; nothing flashes and nothing needs hearing', () => {
    for (const id of BALANCE) {
      const f = balanceFacts(id)[0]!;
      const c = q(id, 'counters', f);
      expect([c.frame, c.showCounters, c.equation]).toEqual([getSkill(id).frame, true, 'none']);
      const n = q(id, 'numerals', f);
      expect([n.frame, n.showCounters, n.equation]).toEqual([null, false, 'numerals']);
      const m = q(id, 'missing', f);
      expect([m.frame, m.showCounters, m.equation]).toEqual([null, false, 'missing-part']);
      for (const x of [c, n, m]) {
        expect(x.flashMs).toBeNull();
        expect(x.needsHearing).toBe(false);
        expect(x.itemKey).toBe(factKey(f));
      }
    }
  });
});

describe('where the scale opens', () => {
  /** A kindergarten child with the join within 5 through every support stage but `stop`. */
  function joinedTo5(stop: Stage | null = null): ChildState {
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    for (const stage of getSkill('k-join-to-5').stages) {
      if (stage === stop) break;
      s = passGate(s, 'k-join-to-5', stage, NOW);
    }
    return s;
  }

  it('within 5 waits for the join within 5 through its missing stage (its equation), then opens at counters', () => {
    expect(isStageOffered(joinedTo5('missing'), 'k-balance-to-5', 'counters')).toBe(false);
    expect(unlockedGames(joinedTo5('missing'))).not.toContain('steady-scale');
    const s = joinedTo5();
    expect(isStageOffered(s, 'k-balance-to-5', 'counters')).toBe(true);
    expect(isStageOffered(s, 'k-balance-to-5', 'numerals')).toBe(false);
    expect(unlockedGames(s)).toContain('steady-scale');
  });

  it('numerals and missing wait for the counters gate, then each opens in turn', () => {
    let s = passGate(joinedTo5(), 'k-balance-to-5', 'counters', NOW);
    expect(isStageOffered(s, 'k-balance-to-5', 'numerals')).toBe(true);
    expect(isStageOffered(s, 'k-balance-to-5', 'missing')).toBe(false);
    s = passGate(s, 'k-balance-to-5', 'numerals', NOW);
    expect(isStageOffered(s, 'k-balance-to-5', 'missing')).toBe(true);
  });

  it('within 10 waits for within 5 and the join within 10, each through its missing stage', () => {
    let s = passAllGates(joinedTo5(), 'k-balance-to-5', STAGES, NOW);
    expect(isStageOffered(s, 'k-balance-to-10', 'counters')).toBe(false);
    s = passGate(s, 'k-see-6-to-10', 'counters', NOW);
    s = passAllGates(s, 'k-join-to-10', ['counters', 'blank', 'numerals'], NOW);
    expect(isStageOffered(s, 'k-balance-to-10', 'counters')).toBe(false);
    s = passGate(s, 'k-join-to-10', 'missing', NOW);
    expect(isStageOffered(s, 'k-balance-to-10', 'counters')).toBe(true);
  });

  it('a kindergarten profile never sees the grade 1 scale skill', () => {
    expect(skillsForGrade('K').map((d) => d.id)).not.toContain('g1-balance-to-20');
  });

  it('a try-out reaches every scale skill at every stage', () => {
    for (const id of BALANCE) {
      for (const stage of STAGES) {
        const s = tryOutState('sparkle', id, stage, NOW);
        expect(isStageOffered(s, id, stage), `${id} ${stage}`).toBe(true);
        const steps = planSession(s, 'steady-scale', NOW, seededRng(3)).steps.filter((st) => st.type === 'question');
        expect(steps.length, `${id} ${stage}`).toBeGreaterThanOrEqual(12);
        expect(steps.some((st) => st.type === 'question' && st.question.skill === id && st.question.stage === stage), `${id} ${stage}`).toBe(true);
      }
    }
  });
});

describe('grade 1 placement of the kindergarten scale skills', () => {
  it('a new grade 1 child places both in Steady scale, which is open for the placement; within 20 is locked', () => {
    const fresh = createChildState('sparkle');
    expect(fresh.skills['k-balance-to-5']!.placement?.status).toBe('pending');
    expect(fresh.skills['k-balance-to-10']!.placement?.status).toBe('pending');
    expect(unlockedGames(fresh)).toContain('steady-scale');
    expect(isStageOffered(fresh, 'g1-balance-to-20', 'counters')).toBe(false);
  });

  it('the placement is asked at counters and its check track runs on the missing stage', () => {
    expect(placementTrackStage(getSkill('k-balance-to-5'))).toBe('missing');
    const plan = planSession(createChildState('sparkle'), 'steady-scale', NOW, seededRng(1));
    const placing = plan.steps.filter((st) => st.type === 'question' && st.meta.kind === 'placement');
    expect(placing.length).toBeGreaterThan(0);
    for (const st of placing) if (st.type === 'question') expect(st.question.stage).toBe('counters');
    const s = play(createChildState('sparkle'), 'k-balance-to-5', 'counters', ok(4), NOW, 'placement').state;
    expect(s.skills['k-balance-to-5']!.placement).toMatchObject({ status: 'passed', track: 'checks' });
    expect(dueChecks(s, at(2026, 11, 21)).filter((d) => d.skill === 'k-balance-to-5').map((d) => d.stage)).toEqual(['missing']);
  });

  it('three passed track checks master every stage of the placed skill', () => {
    let s = play(createChildState('sparkle'), 'k-balance-to-5', 'counters', ok(4), NOW, 'placement').state;
    for (const day of [21, 23, 27]) s = play(s, 'k-balance-to-5', 'missing', ok(DEFAULTS.checkLength), at(2026, 11, day), 'check').state;
    for (const stage of STAGES) expect(s.skills['k-balance-to-5']!.stages[stage]!.status, stage).toBe('mastered');
    expect(s.skills['k-balance-to-5']!.placement?.track).toBe('mastered');
  });

  it('within 20 opens once within 10 is placed and adding across 10 passes counters', () => {
    let s = createChildState('sparkle');
    for (const def of skillsForGrade('K')) {
      if (def.id !== 'k-balance-to-10') s = play(s, def.id, 'counters', ok(4), NOW, 'placement').state;
    }
    s = passGate(s, 'g1-pairs-to-10', 'counters', NOW);
    s = passGate(s, 'g1-add-across-10', 'counters', NOW);
    expect(isStageOffered(s, 'g1-balance-to-20', 'counters')).toBe(false);
    s = play(s, 'k-balance-to-10', 'counters', ok(4), NOW, 'placement').state;
    expect(isStageOffered(s, 'g1-balance-to-20', 'counters')).toBe(true);
  });
});

describe('grade complete with the scale skills', () => {
  function masterAllBut(state: ChildState, skip: readonly SkillId[]): ChildState {
    let s = state;
    for (const def of skillsForGrade(s.grade)) {
      if (skip.includes(def.id)) continue;
      if (s.skills[def.id]?.placement?.status === 'pending') s = play(s, def.id, 'counters', ok(4), NOW, 'placement').state;
      s = passAllGates(s, def.id, def.stages, NOW);
    }
    for (const day of [21, 23, 27]) {
      const now = at(2026, 11, day);
      for (const c of dueChecks(s, now)) s = play(s, c.skill, c.stage, ok(c.remaining), now, 'check').state;
    }
    return s;
  }
  const LATER = at(2026, 11, 27);

  it('a kindergarten child is not complete until both kindergarten scale skills are mastered', () => {
    expect(adultSummary(masterAllBut(createChildState('rex'), ['k-balance-to-10']), LATER).gradeComplete).toBe(false);
    expect(adultSummary(masterAllBut(createChildState('rex'), []), LATER).gradeComplete).toBe(true);
  });

  it('a grade 1 child needs the grade 1 scale skill too', () => {
    expect(adultSummary(masterAllBut(createChildState('sparkle'), ['g1-balance-to-20']), LATER).gradeComplete).toBe(false);
    expect(adultSummary(masterAllBut(createChildState('sparkle'), []), LATER).gradeComplete).toBe(true);
  });

  it('a scale skill is solid once its three stages are mastered', () => {
    const sum = adultSummary(masterAllBut(createChildState('rex'), []), LATER).skills.find((x) => x.skill === 'k-balance-to-5')!;
    expect(sum.stages.map((x) => x.stage)).toEqual(STAGES);
    expect(sum.rating).toBe('solid');
  });
});

describe('saves from before the scale skills', () => {
  /** A save as the app wrote it before this change: no scale skill in it. */
  function oldSave(state: ChildState): string {
    const raw = JSON.parse(serialize(state));
    for (const id of BALANCE) delete raw.skills[id];
    return JSON.stringify(raw);
  }

  it('the save format is unchanged: no new version', () => {
    expect(JSON.parse(serialize(createChildState('rex'))).version).toBe(1);
  });

  it('a kindergarten save past the join within 5 loads, keeps everything, and opens within 5 at counters', () => {
    let before = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    before = passAllGates(before, 'k-join-to-5', getSkill('k-join-to-5').stages, NOW);
    const loaded = deserialize(oldSave(before));
    expect(loaded.skills['k-join-to-5']).toEqual(before.skills['k-join-to-5']);
    expect(loaded.skills['k-balance-to-5']!.stages.counters!.status).toBe('practice');
    expect(loaded.skills['k-balance-to-5']!.stages.numerals!.status).toBe('locked');
    expect(loaded.skills['k-balance-to-10']!.stages.counters!.status).toBe('locked');
    expect(loaded.skills['g1-balance-to-20']).toBeUndefined();
  });

  it('a grade 1 save places the kindergarten scale skills and keeps everything else', () => {
    let s = createChildState('sparkle');
    for (const def of skillsForGrade('K')) {
      if (BALANCE.includes(def.id)) continue;
      s = play(s, def.id, 'counters', ok(4), NOW, 'placement').state;
    }
    const loaded = deserialize(oldSave(s));
    expect(loaded.skills['k-balance-to-5']!.placement?.status).toBe('pending');
    expect(loaded.skills['k-balance-to-10']!.placement?.status).toBe('pending');
    expect(loaded.skills['k-see-to-5']).toEqual(s.skills['k-see-to-5']);
    expect(loaded.skills['g1-balance-to-20']!.stages.counters!.status).toBe('locked');
  });

  it('a kindergarten child promoted to grade 1 keeps scale progress and marks known only the untouched scale skill', () => {
    let rex = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    rex = passAllGates(rex, 'k-join-to-5', getSkill('k-join-to-5').stages, NOW);
    rex = passGate(rex, 'k-balance-to-5', 'counters', NOW);
    const g1 = setGrade(rex, '1');
    expect(g1.skills['k-balance-to-5']!.placement).toBeNull();
    expect(g1.skills['k-balance-to-5']!.stages.counters!.status).toBe('awaitingChecks');
    expect(g1.skills['k-balance-to-10']!.placement).toBeNull();
    expect(g1.marks?.['k-balance-to-10']).toBe('grade');
  });

  it('answers on the scale skills are recorded like any other', () => {
    const s = tryOutState('rex', 'k-balance-to-5', 'counters', NOW);
    const r = recordAnswer(s, { skill: 'k-balance-to-5', stage: 'counters', itemKey: factKey(balanceFacts('k-balance-to-5')[0]!), firstTryCorrect: true, kind: 'practice', muted: false, responseMs: 1 }, NOW);
    expect(r.scored).toBe(true);
    expect(r.state.skills['k-balance-to-5']!.stages.counters!.scoredAnswers).toBe(1);
    expect(dayNumber(NOW)).toBeGreaterThan(0);
  });
});
