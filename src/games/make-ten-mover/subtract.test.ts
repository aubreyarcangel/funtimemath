import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, type AnswerKind, type PlanStep, type QuestionSpec, type Stage, type SubtractMethod } from '../../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import type { Token, Work } from '../shared/view';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS, canPresent, padFor, partSteps, present, presentSteps, type Presentation } from './present';

const T0 = 9_000_000;
const SKILL = 'g1-subtract-across-10';
/** Each method is its own skill (rules R76 to R79). */
const SKILL_OF = { 'take-to-ten': 'g1-subtract-across-10', 'take-from-ten': 'g1-subtract-from-ten', 'missing-part': 'g1-subtract-missing-part' } as const;
const METHODS: readonly SubtractMethod[] = ['take-to-ten', 'take-from-ten', 'missing-part'];
const STAGES = ['counters', 'blank', 'numerals', 'missing'] as const;

/** The engine's own question for total − take by a method, at a stage. */
const sub = (total: number, take: number, method: SubtractMethod, stage: Stage = 'counters'): QuestionSpec =>
  buildQuestion({ skill: SKILL_OF[method], stage, fact: { kind: 'subtract', total, take, method }, flashMs: 3000 });

function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}
const runner = (q: QuestionSpec, kind: AnswerKind = 'practice') => startSession({ game: 'make-ten-mover', steps: [stepOf(q, kind)] }, T0, presentSteps, partSteps);
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
/** A presentation step done: the child's tap on the picture, or a group that has landed. */
const done: RunnerEvent = { type: 'presented', now: T0 + 2 };
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
/** The picture's state, without the work drawn in it (the work has its own tests below). */
const shown = (p: Presentation) => {
  if (p.picture?.kind !== 'take-across-ten') return null;
  const { work: _work, ...state } = p.picture.state as { work?: unknown };
  return state;
};
const workOf = (p: Presentation) => (p.picture?.kind === 'take-across-ten' && 'work' in p.picture.state ? p.picture.state.work : undefined);
const tapped = (p: Presentation) => (p.picture?.kind === 'take-across-ten' ? p.picture.tap : null);
const tokens = (list: readonly Token[] | Work | null) => (!Array.isArray(list) ? null : (list as readonly Token[]).map((t) => (t.kind === 'num' ? String(t.value) : t.kind === 'op' ? t.text : t.kind === 'box' ? '☐' : '→')).join(' '));
/** Through the tap and every group's move, to the question. */
const asked = (q: QuestionSpec) => drive(runner(q), Array<RunnerEvent>(presentSteps(q).length).fill(done));

describe('Subtracting across 10, the counters stage: predict, then check, in Bond builder’s way', () => {
  it('the whole is shown and named, and waits for an untimed tap; nothing is asked and no pad is shown', () => {
    for (const method of METHODS) {
      const s = runner(sub(14, 6, method));
      expect(currentPresentStep(s), method).toEqual({ kind: 'tap' });
      const p = present(s);
      expect(shown(p), method).toEqual({ kind: 'before' });
      expect(tapped(p), method).toBe(true);
      expect(said(p), method).toBe('Here are 14.');
      expect(p.pad, method).toBeNull();
      expect(p.numerals, method).toBeNull();
      expect(p.picture, method).toMatchObject({ layout: { total: 14, take: 6, method, difference: 8 } });
    }
  });

  it('take to ten: the tap starts the 4 ones, highlighted then moving, then the 2 from the ten, the same, each held 500 ms and moved in 600 ms with nothing said; then "14 take away 6. How many are left?"', () => {
    const q = sub(14, 6, 'take-to-ten');
    expect(presentSteps(q)).toEqual([{ kind: 'tap' }, { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true }, { kind: 'wait', ms: GROUP_MOVE_MS }, { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true }, { kind: 'wait', ms: GROUP_MOVE_MS }]);
    const at = (n: number) => present(drive(runner(q), Array<RunnerEvent>(n).fill(done)));
    expect(shown(at(1))).toEqual({ kind: 'highlighted', group: 0, ms: 600 });
    const first = at(2);
    expect(shown(first)).toEqual({ kind: 'moving', group: 0, ms: 600 });
    expect(first.picture).toMatchObject({ layout: { groups: [{ from: 'second', moves: { length: 4 } }, { from: 'first', moves: { length: 2 } }] } });
    expect(shown(at(3))).toEqual({ kind: 'highlighted', group: 1, ms: 600 });
    const second = at(4);
    expect(shown(second)).toEqual({ kind: 'moving', group: 1, ms: 600 });
    for (const p of [at(1), first, at(3), second]) {
      expect(p.prompt).toBeNull();
      expect(p.pad).toBeNull();
      expect(tapped(p)).toBe(false);
    }
    const a = present(asked(q));
    expect(shown(a)).toEqual({ kind: 'covered' });
    expect(said(a)).toBe('14 take away 6. How many are left?');
    expect(a.pad).toEqual({ min: 0, max: 10 });
  });

  it('take from ten: one move, the 6 leaving the ten, highlighted first; then the same question', () => {
    const q = sub(14, 6, 'take-from-ten');
    expect(presentSteps(q)).toEqual([{ kind: 'tap' }, { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true }, { kind: 'wait', ms: GROUP_MOVE_MS }]);
    expect(shown(present(drive(runner(q), [done])))).toEqual({ kind: 'highlighted', group: 0, ms: 600 });
    const moving = present(drive(runner(q), [done, done]));
    expect(shown(moving)).toEqual({ kind: 'moving', group: 0, ms: 600 });
    expect(moving.picture).toMatchObject({ layout: { groups: [{ from: 'first', moves: { length: 6 } }] } });
    expect(moving.prompt).toBeNull();
    const a = present(asked(q));
    expect(shown(a)).toEqual({ kind: 'covered' });
    expect(said(a)).toBe('14 take away 6. How many are left?');
    expect(a.pad).toEqual({ min: 0, max: 10 });
  });

  it(`missing part: nothing moves; the tap only puts the covers on, and "The total is 14. One part is 6. What's the other part?" is asked at once`, () => {
    const q = sub(14, 6, 'missing-part');
    expect(presentSteps(q)).toEqual([{ kind: 'tap' }]);
    const s = drive(runner(q), [done]);
    expect(s.phase).toEqual({ kind: 'answer', part: 0, helped: false });
    const a = present(s);
    expect(shown(a)).toEqual({ kind: 'covered' });
    expect(said(a)).toBe(`The total is 14. One part is 6. What's the other part?`);
    expect(a.pad).toEqual({ min: 0, max: 10 });
  });

  it('one answer, the difference; after it the cover lifts and the celebration restates the maths', () => {
    for (const method of METHODS) {
      const q = sub(14, 6, method);
      expect(q.expected, method).toEqual([8]);
      const p = present(drive(asked(q), [tap(8)]));
      expect(shown(p), method).toEqual({ kind: 'uncovered' });
      // The spoken line matches the card: the question's own equation, completed.
      expect(said(p), method).toBe(method === 'missing-part' ? '6 and 8 make 14.' : '14 take away 6 is 8.');
      expect(tokens(p.celebration), method).toBe(method === 'missing-part' ? '6 + 8 = 14' : '14 − 6 = 8');
      expect(p.pad, method).toBeNull();
    }
  });

  it('a wrong first try, helped: no "wrong"; the cover lifts and the child fixes it with the model in view', () => {
    for (const method of METHODS) {
      const s = drive(asked(sub(14, 6, method)), [tap(7)]);
      const p = present(s);
      expect(shown(p), method).toEqual({ kind: 'uncovered' });
      expect(said(p), method).toBe(method === 'missing-part' ? "Let's look together. The total is 14. One part is 6. What's the other part?" : "Let's look together. 14 take away 6. How many are left?");
      expect(p.pad, method).toEqual({ min: 0, max: 10 });
      // A right fix celebrates, as in every game, with the model still in view.
      const fixed = present(drive(s, [tap(8)]));
      expect(said(fixed), method).toBe(method === 'missing-part' ? '6 and 8 make 14.' : '14 take away 6 is 8.');
      expect(shown(fixed), method).toEqual({ kind: 'uncovered' });
      // A wrong fix: the answer with the model.
      const wrong = present(drive(s, [tap(9)]));
      expect(said(wrong), method).toBe("It's 8. 6 and 8 make 14.");
      expect(shown(wrong), method).toEqual({ kind: 'uncovered' });
      expect(wrong.pad, method).toBeNull();
    }
  });

  it('a delayed check: the same tap and moves; after a wrong first try "Next one." and nothing is revealed or moved', () => {
    for (const method of METHODS) {
      const q = sub(14, 6, method);
      const check = drive(runner(q, 'check'), Array<RunnerEvent>(presentSteps(q).length).fill(done));
      const p = present(drive(check, [tap(7)]));
      expect(said(p), method).toBe('Next one.');
      expect(shown(p), method).toEqual({ kind: 'covered' });
      expect(p.celebration, method).toBeNull();
    }
  });

  it('a check looks and sounds exactly like practice in every state up to the answer', () => {
    for (const method of METHODS) {
      for (const stage of STAGES) {
        const q = sub(14, 6, method, stage);
        for (let k = 0; k <= presentSteps(q).length; k++) {
          const events = Array<RunnerEvent>(k).fill(done);
          expect(present(drive(runner(q, 'check'), events)), `${method} ${stage} ${k}`).toEqual(present(drive(runner(q, 'practice'), events)));
        }
      }
    }
  });

  it('nothing moves while a question is asked: the moves are presentation steps, before it; none between parts', () => {
    for (const method of METHODS) {
      for (const stage of STAGES) {
        const q = sub(14, 6, method, stage);
        expect(partSteps(q, 1), `${method} ${stage}`).toEqual([]);
        if (stage !== 'counters') expect(presentSteps(q), `${method} ${stage}`).toEqual([]);
      }
      const s = asked(sub(14, 6, method));
      for (const p of [present(s), present(drive(s, [tap(7)])), present(drive(s, [tap(8)]))]) {
        expect(p.picture?.kind === 'take-across-ten' && p.picture.state.kind === 'moving', method).toBe(false);
      }
    }
  });

  it('every fact moves as its layout says: take to ten twice, take from ten once, missing part never', () => {
    for (const f of factsForSkill(SKILL)) {
      if (f.kind !== 'subtract') throw new Error('wrong fact kind');
      const q = sub(f.total, f.take, f.method);
      const waits = presentSteps(q).filter((s) => s.kind === 'wait' && !s.still).length;
      // Each move after its highlight, held still (R49, R131).
      expect(presentSteps(q).filter((s) => s.kind === 'wait' && s.still).length, q.itemKey).toBe(waits);
      expect(waits, q.itemKey).toBe(f.method === 'take-to-ten' ? 2 : f.method === 'take-from-ten' ? 1 : 0);
      expect(presentSteps(q)[0], q.itemKey).toEqual({ kind: 'tap' });
    }
  });
});

describe('Subtracting across 10, the other stages', () => {
  it('blank: the empty frames and place; "Picture 14." and the question; the difference on 0 to 10', () => {
    for (const method of METHODS) {
      const p = present(runner(sub(14, 6, method, 'blank')));
      expect(shown(p), method).toEqual({ kind: 'empty' });
      expect(tapped(p), method).toBe(false);
      expect(said(p), method).toBe(method === 'missing-part' ? `Picture 14. The total is 14. One part is 6. What's the other part?` : 'Picture 14. 14 take away 6. How many are left?');
      expect(p.pad, method).toEqual({ min: 0, max: 10 });
      const helped = present(drive(runner(sub(14, 6, method, 'blank')), [tap(7)]));
      expect(shown(helped), method).toEqual({ kind: 'uncovered' });
      expect(said(helped), method).toBe(method === 'missing-part' ? "Let's look together. The total is 14. One part is 6. What's the other part?" : "Let's look together. 14 take away 6. How many are left?");
    }
  });

  it('numerals: 14 − 6 = ☐ for the first two methods, 6 + ☐ = 14 for the missing part; the difference', () => {
    const cases = [
      ['take-to-ten', '14 − 6 = ☐', '14 take away 6. How many are left?'],
      ['take-from-ten', '14 − 6 = ☐', '14 take away 6. How many are left?'],
      ['missing-part', '6 + ☐ = 14', `The total is 14. One part is 6. What's the other part?`],
    ] as const;
    for (const [method, eq, line] of cases) {
      const q = sub(14, 6, method, 'numerals');
      expect(q.expected).toEqual([8]);
      const p = present(runner(q));
      expect(p.picture, method).toBeNull();
      expect(tokens(p.numerals), method).toBe(eq);
      expect(said(p), method).toBe(line);
      expect(p.pad, method).toEqual({ min: 0, max: 10 });
      expect(p.written, method).toBe(true);
      expect(p.modelPlace, method).toMatchObject({ kind: 'take-across-ten', state: { kind: 'empty' }, layout: { method } });
    }
  });

  it('missing: 14 − ☐ = 8 for the first two methods, ☐ + 8 = 14 for the missing part; the number taken', () => {
    const cases = [
      ['take-to-ten', '14 − ☐ = 8', `The total is 14. One part is 8. What's the other part?`],
      ['take-from-ten', '14 − ☐ = 8', `The total is 14. One part is 8. What's the other part?`],
      ['missing-part', '☐ + 8 = 14', `The total is 14. One part is 8. What's the other part?`],
    ] as const;
    for (const [method, eq, line] of cases) {
      const q = sub(14, 6, method, 'missing');
      expect(q.expected).toEqual([6]);
      const p = present(runner(q));
      expect(p.picture, method).toBeNull();
      expect(tokens(p.numerals), method).toBe(eq);
      expect(said(p), method).toBe(line);
      expect(p.pad, method).toEqual({ min: 0, max: 10 });
    }
  });

  it('the method shows again only in the model after a helped wrong first try, with the equation still in view', () => {
    for (const method of METHODS) {
      for (const stage of ['numerals', 'missing'] as const) {
        const q = sub(14, 6, method, stage);
        const right = q.expected[0]!;
        const s = drive(runner(q), [tap(right + 1)]);
        const p = present(s);
        expect(shown(p), `${method} ${stage}`).toEqual({ kind: 'uncovered' });
        expect(p.picture, `${method} ${stage}`).toMatchObject({ layout: { method, total: 14, take: 6 } });
        expect(tokens(p.numerals), `${method} ${stage}`).toBe(tokens(present(runner(q)).numerals));
        expect(said(p), `${method} ${stage}`).toBe(`Let's look together. ${said(present(runner(q)))}`);
        const wrong = present(drive(s, [tap(right + 2)]));
        expect(said(wrong), `${method} ${stage}`).toBe(`It's ${right}. 6 and 8 make 14.`);
        expect(shown(wrong), `${method} ${stage}`).toEqual({ kind: 'uncovered' });
        // An unhelped miss shows nothing.
        const check = present(drive(runner(q, 'check'), [tap(right + 1)]));
        expect(check.picture, `${method} ${stage}`).toBeNull();
        expect(said(check), `${method} ${stage}`).toBe('Next one.');
      }
    }
  });

  it('every stage celebrates the same way: the cover lifted, "14 take away 6 is 8." (take to ten, take from ten) or "6 and 8 make 14." (missing part)', () => {
    for (const method of METHODS) {
      for (const stage of ['blank', 'numerals', 'missing'] as const) {
        const q = sub(14, 6, method, stage);
        const p = present(drive(runner(q), [tap(q.expected[0]!)]));
        expect(shown(p), `${method} ${stage}`).toEqual({ kind: 'uncovered' });
        expect(said(p), `${method} ${stage}`).toBe(method === 'missing-part' ? '6 and 8 make 14.' : '14 take away 6 is 8.');
        expect(tokens(p.celebration), `${method} ${stage}`).toBe(method === 'missing-part' ? '6 + 8 = 14' : '14 − 6 = 8');
        expect(p.numerals, `${method} ${stage}`).toBeNull();
      }
    }
  });
});

describe('Subtracting across 10: the same place for everything, and what it can present', () => {
  it('one pad, 0 to 10, for every fact at every stage, so the pad never hints; its place is kept all question long', () => {
    for (const f of factsForSkill(SKILL)) {
      if (f.kind !== 'subtract') throw new Error('wrong fact kind');
      for (const stage of STAGES) {
        const q = sub(f.total, f.take, f.method, stage);
        expect(padFor(q, 0), `${q.itemKey} ${stage}`).toEqual({ min: 0, max: 10 });
        expect(present(runner(q)).room, `${q.itemKey} ${stage}`).toEqual({ min: 0, max: 10 });
      }
    }
  });

  it('the picture is one picture, at one layout, in every state of a counters question', () => {
    for (const method of METHODS) {
      const q = sub(14, 6, method);
      const states = Array.from({ length: presentSteps(q).length + 1 }, (_, k) => present(drive(runner(q), Array<RunnerEvent>(k).fill(done))));
      states.push(present(drive(asked(q), [tap(8)])), present(drive(asked(q), [tap(7)])));
      const layouts = new Set(states.map((p) => (p.picture?.kind === 'take-across-ten' ? JSON.stringify(p.picture.layout) : 'none')));
      expect(layouts.size, method).toBe(1);
      expect([...layouts][0], method).not.toBe('none');
    }
  });

  it('every fact of subtracting across 10, at every stage the engine builds, each way', () => {
    const facts = factsForSkill(SKILL);
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) {
      for (const stage of STAGES) {
        const q = buildQuestion({ skill: SKILL, stage, fact: f, flashMs: 3000 });
        expect(canPresent(q), `${q.itemKey} ${stage}`).toBe(true);
        expect(() => present(asked(q)), `${q.itemKey} ${stage}`).not.toThrow();
      }
    }
  });

  it('nothing else: a wrong answer key, a fact under another skill, a flash, a frame the skill does not use', () => {
    expect(canPresent({ ...sub(14, 6, 'take-to-ten'), expected: [6] })).toBe(false);
    expect(canPresent({ ...sub(14, 6, 'take-to-ten', 'missing'), expected: [8] })).toBe(false);
    expect(canPresent({ ...sub(14, 6, 'take-to-ten'), expected: [8, 8] })).toBe(false);
    expect(canPresent({ ...sub(14, 6, 'take-to-ten'), skill: 'g1-add-across-10' })).toBe(false);
    expect(canPresent({ ...sub(14, 6, 'take-to-ten'), flashMs: 1000 })).toBe(false);
    expect(canPresent({ ...sub(14, 6, 'take-to-ten'), frame: 'ten-frame' })).toBe(false);
    // Not across 10: 14 − 4 leaves 10.
    expect(canPresent({ ...sub(14, 6, 'take-to-ten'), fact: { kind: 'subtract', total: 14, take: 4, method: 'take-to-ten' }, expected: [10] })).toBe(false);
    expect(() => present(runner({ ...sub(14, 6, 'missing-part'), expected: [6] }))).toThrow();
  });
});

describe('Subtracting across 10: the method\'s work, drawn in the picture (rules R56 to R59, R76 to R79)', () => {
  const items = (w: ReturnType<typeof workOf>) => w && { bond: [w.bond.total, ...w.bond.parts].map((c) => (c.kind === 'num' ? c.value : c.kind === 'unknown' ? '?' : '')), steps: w.steps.map((s) => s.join(' ')), labels: w.bond.labels };
  it('take to ten: the bond of the 6 taken, 4 and 2, and 14 − 4 = 10, 10 − 2 = 8; the number asked is a box in help', () => {
    const q = sub(14, 6, 'take-to-ten', 'numerals');
    const helped = present(drive(runner(q), [tap(7)]));
    expect(items(workOf(helped))).toEqual({ bond: [6, 4, 2], steps: ['14 − 4 = 10', '10 − 2 = box'], labels: 'none' });
    const done = present(drive(runner(q), [tap(8)]));
    expect(items(workOf(done))).toEqual({ bond: [6, 4, 2], steps: ['14 − 4 = 10', '10 − 2 = 8'], labels: 'none' });
    // Asked, before any answer: no work, nothing given away.
    expect(workOf(present(runner(sub(14, 6, 'take-to-ten', 'counters'))))).toBeUndefined();
  });

  it('the missing stage asks for the 6 taken: its bond keeps it a question mark in help, its parts labelled "part", since its question says "total" and "part" (R55); "total" only on the equation (owner decision)', () => {
    const helped = present(drive(runner(sub(14, 6, 'take-to-ten', 'missing')), [tap(5)]));
    expect(items(workOf(helped))).toEqual({ bond: ['?', 4, 2], steps: ['14 − 4 = 10', '10 − 2 = 8'], labels: 'parts' });
    const fromTen = present(drive(runner(sub(14, 6, 'take-from-ten', 'missing')), [tap(5)]));
    expect(workOf(fromTen)!.bond.labels).toBe('parts');
    // Where the question does not say those words, the bond is not labelled.
    expect(workOf(present(drive(runner(sub(14, 6, 'take-from-ten', 'numerals')), [tap(7)])))!.bond.labels).toBe('none');
  });

  it('take from ten: the bond of 14 as 10 and 4, and 10 − 6 = 4, 4 + 4 = 8', () => {
    const done = present(drive(runner(sub(14, 6, 'take-from-ten', 'numerals')), [tap(8)]));
    expect(items(workOf(done))).toEqual({ bond: [14, 10, 4], steps: ['10 − 6 = 4', '4 + 4 = 8'], labels: 'none' });
  });

  it('missing part: the labelled bond, in the picture from the moment it is asked, since its question says "total" and "part" (R55)', () => {
    const asked = present(drive(runner(sub(14, 6, 'missing-part', 'counters')), [{ type: 'presented', now: 0 }]));
    expect(items(workOf(asked))).toEqual({ bond: [14, 6, '?'], steps: [], labels: 'total-and-parts' });
    const blank = present(runner(sub(14, 6, 'missing-part', 'blank')));
    expect(items(workOf(blank))).toEqual({ bond: ['', '', '?'], steps: [], labels: 'total-and-parts' });
    const done = present(drive(runner(sub(14, 6, 'missing-part', 'counters')), [{ type: 'presented', now: 0 }, tap(8)]));
    expect(items(workOf(done))).toEqual({ bond: [14, 6, 8], steps: [], labels: 'total-and-parts' });
  });
});

describe('Subtracting across 10: "total" is labelled once, on the equation (owner decision, 2026-11-11)', () => {
  /** How many "total" labels a presentation shows: on the equation's numbers, and on the bond in its picture. */
  const totals = (p: Presentation) => {
    const onEquation = (p.numerals ?? []).filter((t) => (t.kind === 'num' || t.kind === 'box') && t.label === 'total').length;
    const onBond = workOf(p)?.bond.labels === 'total-and-parts' ? 1 : 0;
    return { onEquation, onBond };
  };
  /** Every written question whose equation labels "total": the missing stage of each method, and the missing part's numerals stage. */
  const labelled = [
    ...METHODS.map((m) => [m, 'missing'] as const),
    ['missing-part', 'numerals'] as const,
  ];

  it('in help and with the answer shown, the equation carries the one "total" and the work\'s bond only "part", "part"', () => {
    for (const [method, stage] of labelled) {
      const q = sub(14, 6, method, stage);
      const wrong = q.expected[0]! + 1;
      for (const events of [[], [tap(wrong)], [tap(wrong), tap(wrong)]]) {
        const p = present(drive(runner(q), events));
        const at = `${method} ${stage} after ${events.length}`;
        expect(totals(p), at).toEqual({ onEquation: 1, onBond: 0 });
        if (events.length > 0) expect(workOf(p)!.bond.labels, at).toBe('parts');
      }
    }
  });

  it('where the bond is the only thing carrying "total", it keeps it: the missing part asked in its picture, and every celebration with a labelled bond', () => {
    for (const stage of ['counters', 'blank'] as const) {
      const q = sub(14, 6, 'missing-part', stage);
      const states = [asked(q), drive(asked(q), [tap(9)]), drive(asked(q), [tap(9), tap(9)]), drive(asked(q), [tap(8)])];
      for (const [i, s] of states.entries()) expect(totals(present(s)), `${stage} ${i}`).toEqual({ onEquation: 0, onBond: 1 });
    }
    for (const [method, stage] of labelled) {
      const q = sub(14, 6, method, stage);
      const p = present(drive(runner(q), [tap(q.expected[0]!)]));
      expect(p.numerals, `${method} ${stage}`).toBeNull();
      expect(totals(p), `${method} ${stage}`).toEqual({ onEquation: 0, onBond: 1 });
    }
  });
});
