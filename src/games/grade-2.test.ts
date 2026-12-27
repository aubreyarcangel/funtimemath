// @vitest-environment happy-dom
/** Grade 2 across the games: Bond builder's tens, Many ways' two-digit numbers, and what every grade 2 line says. */
import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill, type Fact, type SkillId, type Stage } from '../engine';
import { allSampleUtterances, utteranceText, type Piece, type Utterance } from '../voice';
import { begin, offBy, walk } from '../test-support';
import { gameModule } from './registry';
import { canPresent as canBond, padFor as padBond, present as presentBond } from './bond-builder/present';
import { canPresent as canMatch, padFor as padMatch, present as presentMatch } from './many-ways/present';

const GRADE_2 = SKILLS.filter((s) => s.grade === '2');
const ask = (skill: SkillId, stage: Stage, fact: Fact) => buildQuestion({ skill, stage, fact, flashMs: 1000 });
const start = (q: ReturnType<typeof ask>) => {
  const mod = gameModule(SKILLS.find((s) => s.id === q.skill)!.game)!;
  return { mod, state: begin(q, { game: mod.id, presentSteps: mod.presentSteps, partSteps: mod.partSteps }) };
};

/** Every prompt on the way through a question: right first time, helped on each part, and shown the answer. */
function prompts(skill: SkillId, stage: Stage, fact: Fact): Utterance[] {
  const q = ask(skill, stage, fact);
  const { mod, state } = start(q);
  const right = q.expected;
  return [right, right.flatMap((v) => [offBy(v), v]), [offBy(right[0]!), offBy(right[0]!)]].flatMap((answers) => walk(state, [...answers]).flatMap((s) => mod.prompt(s) ?? []).map((line) => [line]));
}

describe('grade 2: every spoken line', () => {
  const said = GRADE_2.flatMap((s) => s.stages.flatMap((stage) => factsForSkill(s.id).flatMap((f) => prompts(s.id, stage, f))));
  const texts = [...new Set(said.map(utteranceText))];

  it('is true: every sum and take away said comes to what it says', () => {
    let sums = 0;
    for (const t of texts) {
      const add = /^(?:Then )?(\d+(?: plus \d+)+) is (\d+)\.$/.exec(t);
      const take = /^(?:Then )?(\d+) take away (\d+) is (\d+)\.$/.exec(t);
      const tens = /^(\d+) tens? (and|take away) (\d+) tens? (?:make|is) (\d+) tens?\.$/.exec(t);
      if (add) expect(add[1]!.split(' plus ').reduce((n, x) => n + Number(x), 0), t).toBe(Number(add[2]));
      if (take) expect(Number(take[1]) - Number(take[2]), t).toBe(Number(take[3]));
      if (tens) expect(Number(tens[1]) + (tens[2] === 'and' ? 1 : -1) * Number(tens[3]), t).toBe(Number(tens[4]));
      if (add || take || tens) sums++;
    }
    expect(sums).toBeGreaterThan(200);
  });

  it('uses the same text for a piece as every other line does, so one clip per piece can stand in', () => {
    const seen = new Map<string, string>(allSampleUtterances().flatMap((u) => u.flatMap((l) => l.pieces.map((p) => [p.key, p.text] as const))));
    for (const p of said.flatMap((u) => u.flatMap((l): readonly Piece[] => l.pieces))) {
      expect(p.text, p.key).toBe(seen.get(p.key) ?? p.text);
      seen.set(p.key, p.text);
    }
  });

  it('is short enough to listen to: 12 words at most in a line', () => {
    for (const t of texts) expect(t.split(' ').length, t).toBeLessThanOrEqual(12);
  });
});

describe('Bond builder: tens as units', () => {
  it('presents every fact at every stage, answered on the tens to 100', () => {
    for (const id of ['g2-add-tens', 'g2-subtract-tens'] as const) {
      for (const stage of ['counters', 'numerals', 'missing'] as const) {
        for (const f of factsForSkill(id)) {
          const q = ask(id, stage, f);
          expect(canBond(q), q.itemKey).toBe(true);
          expect(padBond(q)).toEqual({ min: 10, max: 100, step: 10 });
        }
      }
    }
  });
  it('100 − 60 at the counters stage: the equation, and what is left under the cover until it is answered', () => {
    const q = ask('g2-subtract-tens', 'counters', { kind: 'take-tens', total: 100, take: 60 });
    const asked = walk(start(q).state, []).at(-1)!;
    expect(presentBond(asked).picture).toMatchObject({ state: { kind: 'covered' } });
    expect(q.expected).toEqual([40]);
  });
});

describe('Many ways: 21 to 99', () => {
  it('presents every fact on tens and ones, the total answered with a ten and a one, the ones on 0 to 10', () => {
    for (const f of factsForSkill('g2-forms-two-digit')) {
      const q = ask('g2-forms-two-digit', 'counters', f);
      expect(canMatch(q), q.itemKey).toBe(true);
      if (f.kind !== 'forms') throw new Error('a forms fact');
      expect(q.expected[1]).toBe(f.card === 'bond' ? f.a + f.b : f.b);
      expect(padMatch(q)).toEqual({ min: 0, max: 20 });
      const blank = presentMatch(walk(start(q).state, [q.expected[0]!]).at(-1)!);
      expect(blank.pad).toEqual(f.card === 'bond' ? 'tens-ones' : { min: 0, max: 10 });
    }
  });
  it('has no numbers beside the parts until help is given', () => {
    const q = ask('g2-forms-two-digit', 'counters', { kind: 'forms', a: 90, b: 8, card: 'bond', cards: [[9, 8], [80, 9], [90, 8]] });
    const s = start(q).state;
    const [first, helped] = [presentMatch(walk(s, [])[0]!), presentMatch(walk(s, [1]).at(-1)!)];
    expect(JSON.stringify(first)).not.toBe(JSON.stringify(helped));
  });
});
