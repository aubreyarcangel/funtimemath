// Rule book (docs/teaching/rules.md), held in this file: R6 to R8 (the join and the missing part in his words), R5 (a teen is
// "is called"), R16 (no left or right), R22 (no "wrong"), R143 (the tap alone is never the whole answer).
import { describe, expect, it } from 'vitest';
import { FORMS_PLACE, buildQuestion, factsForSkill, type AnswerKind, type Fact, type FormsCard, type FormsPair, type QuestionSpec, type SkillId } from '../../engine';
import { BOND_BLANK, bondNum } from '../../pictures';
import { step, type RunnerEvent } from '../../session';
import { allSampleUtterances, utteranceText } from '../../voice';
import { begin, drive } from '../../test-support';
import { manyWays } from '.';
import { canPresent, padFor, present, type Presentation } from './present';

const T0 = 5_000_000;
const { first: FIRST, second: SECOND, third: THIRD } = FORMS_PLACE;
const BOND_ASK = 'Which number bond matches the counters?';
const EQUATION_ASK = 'Which equation matches the counters?';

type FormsFact = Extract<Fact, { kind: 'forms' }>;
const forms = (a: number, b: number, card: FormsCard, cards: readonly FormsPair[]): FormsFact => ({ kind: 'forms', a, b, card, cards });
const q = (skill: SkillId, fact: FormsFact): QuestionSpec => buildQuestion({ skill, stage: 'counters', fact, flashMs: 3000 });
/** 3 and 6 on a ten frame, bond cards: the right card second. */
const k36 = q('k-forms-to-10', forms(3, 6, 'bond', [[7, 2], [3, 6], [3, 5]]));
/** 5 and 3, equation cards (5 + ☐ = 8): the right card first. */
const k53 = q('k-forms-to-10', forms(5, 3, 'equation', [[5, 3], [4, 4], [5, 2]]));
/** A ten and 4, the total blank; a ten and 4, the ones blank. */
const t14 = q('k-forms-teens', forms(10, 4, 'bond', [[1, 4], [10, 4], [10, 3]]));
const t14part = q('k-forms-teens', forms(10, 4, 'bond-part', [[10, 3], [1, 13], [10, 4]]));

const runner = (question: QuestionSpec, kind: AnswerKind = 'practice') => begin(question, { kind, now: T0 });
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const next: RunnerEvent = { type: 'next', now: T0 + 2 };
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const at = (question: QuestionSpec, taps: number[], kind: AnswerKind = 'practice') => drive(runner(question, kind), taps.map(tap));
const states = (p: Presentation) => p.cards.map((c) => c.state);

describe('Many ways presents every question of its three skills', () => {
  it('can present every fact of every forms skill, and nothing else', () => {
    for (const skill of ['k-forms-to-5', 'k-forms-to-10', 'k-forms-teens'] as const) {
      for (const fact of factsForSkill(skill)) expect(canPresent(buildQuestion({ skill, stage: 'counters', fact, flashMs: 3000 })), skill).toBe(true);
    }
    expect(canPresent(buildQuestion({ skill: 'k-join-to-5', stage: 'counters', fact: { kind: 'join', a: 2, b: 1 }, flashMs: 3000 }))).toBe(false);
  });

  it('the questions used here can be presented; the teens’ are the engine’s own', () => {
    for (const x of [k36, k53, t14, t14part]) expect(canPresent(x), x.itemKey).toBe(true);
    for (const x of [t14, t14part]) expect(factsForSkill(x.skill).some((f) => JSON.stringify(f) === JSON.stringify(x.fact)), x.itemKey).toBe(true);
  });

  it('draws the parts on the skill’s frame: a five frame within 5, a ten frame within 10, two ten frames for a teen', () => {
    expect(present(runner(q('k-forms-to-5', forms(2, 1, 'bond', [[2, 1], [2, 2], [3, 1]])))).picture).toEqual({ kind: 'five-frame', parts: [2, 1], help: false });
    expect(present(runner(k36)).picture).toEqual({ kind: 'ten-frame', parts: [3, 6], help: false });
    expect(present(runner(t14)).picture).toEqual({ kind: 'two-ten-frames', parts: [10, 4], help: false });
  });

  it('never presents before the question or flashes: the runner goes straight to the match and from it to the blank, and present refuses those phases', () => {
    expect(manyWays.presentSteps).toBeUndefined();
    expect(manyWays.partSteps).toBeUndefined();
    for (const x of [k36, k53, t14, t14part]) {
      expect(x.flashMs, x.itemKey).toBeNull();
      expect(runner(x).phase, x.itemKey).toEqual({ kind: 'answer', part: 0, helped: false });
      expect(drive(runner(x), [tap(x.expected[0]!)]).phase, x.itemKey).toEqual({ kind: 'answer', part: 1, helped: false });
      for (const phase of [{ kind: 'present', step: 0 }, { kind: 'present', step: 0, part: 1 }, { kind: 'ready' }, { kind: 'flash' }] as const) {
        expect(() => present({ ...runner(x), phase }), `${x.itemKey} ${JSON.stringify(phase)}`).toThrow(/presents only a question as it is asked/);
      }
    }
  });

  it('answers the blank on a pad from 0 to 5, 0 to 10 or 0 to 20, by the skill', () => {
    expect(padFor(q('k-forms-to-5', forms(2, 1, 'bond', [[2, 1], [2, 2], [3, 1]])))).toEqual({ min: 0, max: 5 });
    expect(padFor(k36)).toEqual({ min: 0, max: 10 });
    expect(padFor(k53)).toEqual({ min: 0, max: 10 });
    expect(padFor(t14)).toEqual({ min: 0, max: 20 });
  });
});

describe('the cards: three, in place order, each one pair of parts written as the fact says', () => {
  it('a bond card is the labelled bond with its total blank', () => {
    const cards = present(runner(k36)).cards;
    expect(cards.map((c) => c.place)).toEqual([FIRST, SECOND, THIRD]);
    expect(cards[0]!.bond).toEqual({ total: BOND_BLANK, parts: [bondNum(7), bondNum(2)], labels: 'total-and-parts' });
    expect(cards[1]!.bond).toEqual({ total: BOND_BLANK, parts: [bondNum(3), bondNum(6)], labels: 'total-and-parts' });
    for (const c of cards) expect(c.equation).toBeNull();
  });

  it('an equation card is first + ☐ = total', () => {
    const cards = present(runner(k53)).cards;
    expect(cards.map((c) => c.equation)).toEqual([
      [{ kind: 'num', value: 5 }, { kind: 'op', text: '+' }, { kind: 'box' }, { kind: 'op', text: '=' }, { kind: 'num', value: 8 }],
      [{ kind: 'num', value: 4 }, { kind: 'op', text: '+' }, { kind: 'box' }, { kind: 'op', text: '=' }, { kind: 'num', value: 8 }],
      [{ kind: 'num', value: 5 }, { kind: 'op', text: '+' }, { kind: 'box' }, { kind: 'op', text: '=' }, { kind: 'num', value: 7 }],
    ]);
    for (const c of cards) expect(c.bond).toBeNull();
  });

  it('a teen’s cards: the total blank (10 and 4, the digits 1 and 4), or the ones blank (14 with 10, and the digits card 14 with 1)', () => {
    expect(present(runner(t14)).cards.map((c) => c.bond)).toEqual([
      { total: BOND_BLANK, parts: [bondNum(1), bondNum(4)], labels: 'total-and-parts' },
      { total: BOND_BLANK, parts: [bondNum(10), bondNum(4)], labels: 'total-and-parts' },
      { total: BOND_BLANK, parts: [bondNum(10), bondNum(3)], labels: 'total-and-parts' },
    ]);
    expect(present(runner(t14part)).cards.map((c) => c.bond)).toEqual([
      { total: bondNum(13), parts: [bondNum(10), BOND_BLANK], labels: 'total-and-parts' },
      { total: bondNum(14), parts: [bondNum(1), BOND_BLANK], labels: 'total-and-parts' },
      { total: bondNum(14), parts: [bondNum(10), BOND_BLANK], labels: 'total-and-parts' },
    ]);
  });
});

describe('the match: the frame on top, three cards to tap, the pad’s place kept', () => {
  it('nothing ringed, the three cards answer, no pad yet but its place kept', () => {
    const p = present(runner(k36));
    expect(p.picture.help).toBe(false);
    expect(states(p)).toEqual(['choice', 'choice', 'choice']);
    expect(said(p)).toBe(BOND_ASK);
    expect(p.pad).toBeNull();
    expect(p.room).toEqual({ min: 0, max: 10 });
    expect(p.celebration).toBeNull();
  });

  it('asks for the equation when the cards are equations; a teen’s cards are bonds either way', () => {
    expect(said(present(runner(k53)))).toBe(EQUATION_ASK);
    expect(said(present(runner(t14)))).toBe(BOND_ASK);
    expect(said(present(runner(t14part)))).toBe(BOND_ASK);
  });

  it('asks the same words wherever the right card is', () => {
    const asked = [FIRST, SECOND, THIRD].map((place) => {
      const cards: FormsPair[] = [[7, 2], [3, 5]];
      cards.splice(place - 1, 0, [3, 6]);
      return said(present(runner(q('k-forms-to-10', forms(3, 6, 'bond', cards)))));
    });
    expect(new Set(asked)).toEqual(new Set([BOND_ASK]));
  });
});

describe('the blank: the matched card stays, the other two fade where they are, and the pad answers', () => {
  it('a bond with no total: "One part is 3. The other part is 6. What\'s the total?" (Bond builder’s join)', () => {
    const p = present(at(k36, [SECOND]));
    expect(said(p)).toBe("One part is 3. The other part is 6. What's the total?");
    expect(states(p)).toEqual(['faded', 'matched', 'faded']);
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.picture.help).toBe(false);
  });

  it('an equation: "The total is 8. One part is 5. What\'s the other part?" (Bond builder’s missing part)', () => {
    const p = present(at(k53, [FIRST]));
    expect(said(p)).toBe("The total is 8. One part is 5. What's the other part?");
    expect(states(p)).toEqual(['matched', 'faded', 'faded']);
  });

  it('a teen: the total, or the ones as the other part', () => {
    expect(said(present(at(t14, [SECOND])))).toBe("One part is 10. The other part is 4. What's the total?");
    expect(said(present(at(t14part, [THIRD])))).toBe("The total is 14. One part is 10. What's the other part?");
    expect(present(at(t14, [SECOND])).pad).toEqual({ min: 0, max: 20 });
  });

  it('a right answer celebrates: the parts ringed, the card complete, "3 and 6 make 9."', () => {
    const s = at(k36, [SECOND, 9]);
    expect(s.phase.kind).toBe('celebrate');
    expect(s.progress.firstTryCorrect).toBe(true);
    const p = present(s);
    expect(said(p)).toBe('3 and 6 make 9.');
    expect(p.picture.help).toBe(true);
    expect(p.cards[1]!.bond).toEqual({ total: bondNum(9), parts: [bondNum(3), bondNum(6)], labels: 'total-and-parts' });
    expect(states(p)).toEqual(['faded', 'matched', 'faded']);
    expect(p.celebration).toEqual([{ kind: 'num', value: 3 }, { kind: 'op', text: '+' }, { kind: 'num', value: 6 }, { kind: 'op', text: '=' }, { kind: 'num', value: 9 }]);
    expect(p.pad).toBeNull();
  });

  it('an equation celebrates complete (5 + 3 = 8); a teen "A 10 and a 4 is called 14." (R5)', () => {
    const e = present(at(k53, [FIRST, 3]));
    expect(said(e)).toBe('5 and 3 make 8.');
    expect(e.cards[0]!.equation).toEqual([{ kind: 'num', value: 5 }, { kind: 'op', text: '+' }, { kind: 'num', value: 3 }, { kind: 'op', text: '=' }, { kind: 'num', value: 8 }]);
    expect(said(present(at(t14, [SECOND, 14])))).toBe('A 10 and a 4 is called 14.');
    const part = present(at(t14part, [THIRD, 4]));
    expect(said(part)).toBe('A 10 and a 4 is called 14.');
    expect(part.cards[2]!.bond).toEqual({ total: bondNum(14), parts: [bondNum(10), bondNum(4)], labels: 'total-and-parts' });
    expect(part.celebration).toEqual([{ kind: 'num', value: 10 }, { kind: 'op', text: '+' }, { kind: 'num', value: 4 }, { kind: 'op', text: '=' }, { kind: 'num', value: 14 }]);
  });
});

describe('help after a wrong first try: a ring round each part and its number, and the same part asked again', () => {
  it('a wrong match: the rings and numbers appear; the three cards still answer', () => {
    const p = present(at(k36, [FIRST]));
    expect(p.picture.help).toBe(true);
    expect(said(p)).toBe(`Let's look together. ${BOND_ASK}`);
    expect(states(p)).toEqual(['choice', 'choice', 'choice']);
    expect(p.pad).toBeNull();
    expect(said(present(at(k53, [THIRD])))).toBe(`Let's look together. ${EQUATION_ASK}`);
  });

  it('a right fix goes on to the blank, asked afresh with the rings gone (their numbers would give it away)', () => {
    const p = present(at(k36, [FIRST, SECOND]));
    expect(said(p)).toBe("One part is 3. The other part is 6. What's the total?");
    expect(p.picture.help).toBe(false);
    expect(states(p)).toEqual(['faded', 'matched', 'faded']);
  });

  it('a wrong fix shows the right card, "This one. 3 and 6.", then the blank is asked afresh with the rings gone', () => {
    const shown = at(k36, [FIRST, THIRD]);
    expect(shown.phase).toEqual({ kind: 'showAnswer', part: 0 });
    const p = present(shown);
    expect(said(p)).toBe('This one. 3 and 6.');
    expect(p.picture.help).toBe(true);
    expect(states(p)).toEqual(['faded', 'matched', 'faded']);
    expect(p.cards[1]!.bond!.total).toEqual(BOND_BLANK);
    const blank = present(drive(shown, [next]));
    expect(said(blank)).toBe("One part is 3. The other part is 6. What's the total?");
    expect(blank.picture.help).toBe(false);
    expect(blank.pad).toEqual({ min: 0, max: 10 });
    expect(said(present(at(t14, [FIRST, THIRD])))).toBe('This one. 10 and 4.');
  });

  it('a wrong blank: the rings and numbers again, and the blank asked again', () => {
    const p = present(at(k36, [SECOND, 8]));
    expect(p.picture.help).toBe(true);
    expect(said(p)).toBe("Let's look together. One part is 3. The other part is 6. What's the total?");
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(states(p)).toEqual(['faded', 'matched', 'faded']);
  });

  it('a wrong fix of the blank: "It\'s 9. 3 and 6 make 9." with the card complete; "It\'s 3. 5 and 3 make 8."', () => {
    const p = present(at(k36, [SECOND, 8, 7]));
    expect(said(p)).toBe("It's 9. 3 and 6 make 9.");
    expect(p.picture.help).toBe(true);
    expect(p.cards[1]!.bond!.total).toEqual(bondNum(9));
    expect(p.pad).toBeNull();
    expect(said(present(at(k53, [FIRST, 2, 2])))).toBe("It's 3. 5 and 3 make 8.");
    expect(said(present(at(t14, [SECOND, 13, 13])))).toBe("It's 14. A 10 and a 4 is called 14.");
    expect(said(present(at(t14part, [THIRD, 3, 3])))).toBe("It's 4. A 10 and a 4 is called 14.");
  });

  it('after a fixed part the question still celebrates, though its first try did not count', () => {
    const s = at(k36, [FIRST, SECOND, 9]);
    expect(s.phase.kind).toBe('celebrate');
    expect(s.progress.firstTryCorrect).toBe(false);
  });
});

describe('a delayed check, placement or warm-up question looks and sounds like practice until the answer', () => {
  it('the same in every kind, at the match and at the blank', () => {
    for (const kind of ['check', 'placement', 'warmup'] as const) {
      for (const x of [k36, k53, t14part]) {
        expect(present(runner(x, kind))).toEqual(present(runner(x)));
        expect(present(at(x, [x.expected[0]!], kind))).toEqual(present(at(x, [x.expected[0]!])));
      }
    }
  });

  it('a wrong match on a check moves on with nothing ringed, no card picked out, and the blank never asked', () => {
    const s = at(k36, [FIRST], 'check');
    expect(s.phase.kind).toBe('moveOn');
    const p = present(s);
    expect(said(p)).toBe('Next one.');
    expect(p.picture.help).toBe(false);
    expect(states(p)).toEqual(['still', 'still', 'still']);
    expect(p.pad).toBeNull();
  });

  it('a wrong blank on a check moves on with nothing ringed and the card not completed', () => {
    const p = present(at(k36, [SECOND, 8], 'check'));
    expect(said(p)).toBe('Next one.');
    expect(p.picture.help).toBe(false);
    expect(states(p)).toEqual(['faded', 'matched', 'faded']);
    expect(p.cards[1]!.bond!.total).toEqual(BOND_BLANK);
  });
});

describe('nothing moves within a question', () => {
  const paths = [[], [FIRST], [FIRST, SECOND], [FIRST, THIRD], [SECOND], [SECOND, 8], [SECOND, 8, 9], [SECOND, 8, 7], [SECOND, 9]];

  it('one frame, the same parts and the same three cards in every state; the pad’s place kept at one size', () => {
    const all = paths.map((t) => present(at(k36, t)));
    expect(new Set(all.map((p) => `${p.picture.kind}:${p.picture.parts.join('+')}`)).size).toBe(1);
    expect(new Set(all.map((p) => JSON.stringify(p.room))).size).toBe(1);
    expect(new Set(all.map((p) => p.cards.map((c) => `${c.place}:${c.bond?.parts.map((x) => (x.kind === 'num' ? x.value : '_')).join(',')}`).join('|'))).size).toBe(1);
  });

  it('only the asked card’s blank is ever filled, and only once the answer is shown or given', () => {
    for (const t of paths) {
      const p = present(at(k36, t));
      const filled = p.cards.filter((c) => c.bond!.total.kind === 'num').map((c) => c.place);
      const ended = ['showAnswer', 'celebrate', 'moveOn'].includes(at(k36, t).phase.kind) && (t.length === 3 || (t.length === 2 && t[0] === SECOND));
      expect(filled, JSON.stringify(t)).toEqual(ended ? [SECOND] : []);
    }
  });

  it('the help is drawn only after a wrong first try and in the celebration', () => {
    const help = (t: number[]) => present(at(k36, t)).picture.help;
    expect([[], [SECOND], [FIRST, SECOND]].map(help)).toEqual([false, false, false]);
    expect([[FIRST], [FIRST, THIRD], [SECOND, 8], [SECOND, 8, 7], [SECOND, 9]].map(help)).toEqual([true, true, true, true, true]);
  });
});

/** Every line Many ways says, at every fact, on every path (right, wrong then right, wrong twice, at each part), in practice and in a check. */
function everyLine(): Set<string> {
  const lines = new Set<string>();
  for (const skill of ['k-forms-to-5', 'k-forms-to-10', 'k-forms-teens'] as const) {
    for (const fact of factsForSkill(skill)) {
      const question = buildQuestion({ skill, stage: 'counters', fact, flashMs: 3000 });
      const [place, blank] = question.expected as [number, number];
      const other = place === FIRST ? SECOND : FIRST;
      const runs = [[place, blank], [other, place, blank], [other, other, blank], [place, blank + 1, blank], [place, blank + 1, blank + 2]];
      for (const kind of ['practice', 'check'] as const) {
        for (const taps of runs) {
          let s = runner(question, kind);
          const queue = [...taps];
          for (let i = 0; i < 12 && s.step !== null; i++) {
            const p = present(s);
            if (p.prompt) lines.add(utteranceText(p.prompt));
            if (s.phase.kind === 'answer') {
              const v = queue.shift();
              if (v === undefined) break;
              s = step(s, tap(v)).state;
            } else if (s.phase.kind === 'showAnswer') s = step(s, next).state;
            else break;
          }
        }
      }
    }
  }
  return lines;
}

describe('spoken lines', () => {
  const lines = everyLine();

  it('each one, at every fact and on every path, is one of allSampleUtterances (so each has its clips checked)', () => {
    const sample = new Set(allSampleUtterances().map(utteranceText));
    expect([...lines].filter((l) => !sample.has(l))).toEqual([]);
  });

  it('never say left, right, wrong, whole, or a teen with "make" (R5, R7, R16, R22)', () => {
    expect(lines.size).toBeGreaterThan(40);
    for (const l of lines) expect(l).not.toMatch(/\b(left|right|wrong|whole|oops)\b|\b10 and (?:an? )?[1-9] make\b/i);
    expect([...lines].some((l) => l.startsWith('This one.'))).toBe(true);
  });
});
