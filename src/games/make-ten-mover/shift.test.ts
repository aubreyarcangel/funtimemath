// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R20: the celebration says "is the same as".
/**
 * Shifting a ten in Make-ten mover (issue #11 part A; docs/teaching/make-ten-mover.md):
 * "43 is 40 and ?" (3, on 0 to 10), then "Shift a ten. 43 is 30 and ?" (13, on 0 to 20),
 * asked as a missing part (rules R8, R19, R85). The ten is written over in place
 * (owner decision, 2026-11-12, option A).
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, getSkill, type AnswerKind, type PlanStep, type QuestionSpec, type Stage } from '../../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { GROUP_MOVE_MS, canPresent, mathsShown, padFor, partSteps, present, presentSteps, type Presentation } from './present';
import { renderMakeTenMover } from './view';

const T0 = 7_000_000;
const SKILL = 'g1-shift-a-ten';
const shift = (n: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: SKILL, stage, fact: { kind: 'shift-ten', n }, flashMs: 3000 });
function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  const helped = kind === 'practice' || kind === 'warmup';
  return { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
}
const runner = (q: QuestionSpec, kind: AnswerKind = 'practice') => startSession({ game: 'make-ten-mover', steps: [stepOf(q, kind)] }, T0, presentSteps, partSteps);
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const moved: RunnerEvent = { type: 'presented', now: T0 + 2 };
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const pic = (p: Presentation) => (p.picture?.kind === 'shift-ten' ? { state: p.picture.state.kind, counters: p.picture.counters, total: p.picture.layout.total } : p.picture);
const tokens = (p: Presentation) =>
  p.numerals?.map((t) => (t.kind === 'num' ? `${t.was != null ? `(${t.was})` : ''}${t.value}` : t.kind === 'op' ? t.text : t.kind === 'box' ? `${t.was != null ? `(${t.was})` : ''}☐` : '→')).join(' ') ?? null;
const render = (s: RunnerState) => renderMakeTenMover(document, present(s), { cheer: (d: Document) => d.createElement('span') });

describe('shifting a ten: what can be presented', () => {
  it('every fact at every stage', () => {
    for (const stage of getSkill(SKILL).stages) for (const f of factsForSkill(SKILL)) expect(canPresent(buildQuestion({ skill: SKILL, stage, fact: f, flashMs: 3000 })), `${stage} ${f.kind}`).toBe(true);
  });

  it('nothing outside 21 to 49, a multiple of ten, or answers that are not the two steps', () => {
    expect(canPresent(shift(53))).toBe(false);
    expect(canPresent({ ...shift(43), fact: { kind: 'shift-ten', n: 40 }, itemKey: 'shift-ten:40', expected: [0, 10] })).toBe(false);
    expect(canPresent({ ...shift(43), expected: [3] })).toBe(false);
    expect(canPresent({ ...shift(43), skill: 'g1-next-ten' })).toBe(false);
  });

  it('the pads: the ones on 0 to 10, then the ones with the ten on 0 to 20, at every stage; the 0 to 20 pad\'s place is kept', () => {
    for (const stage of getSkill(SKILL).stages) {
      const q = shift(43, stage);
      expect(padFor(q, 0), stage).toEqual({ min: 0, max: 10 });
      expect(padFor(q, 1), stage).toEqual({ min: 0, max: 20 });
      expect(present(runner(q)).room, stage).toEqual({ min: 0, max: 20 });
    }
  });
});

describe('shifting a ten: the counters stage', () => {
  it('43 as tens and ones; "Here are 43. One part is 40. What\'s the other part?" on 0 to 10', () => {
    const p = present(runner(shift(43)));
    expect(pic(p)).toEqual({ state: 'before', counters: 'shown', total: 43 });
    expect(said(p)).toBe("Here are 43. One part is 40. What's the other part?");
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.numerals).toBeNull();
    expect(p.shiftBond).toBeNull();
  });

  it('a right first step: the ten moves over as one group, with nothing asked; then "Shift a ten. One part is 30. What\'s the other part?" on 0 to 20', () => {
    const moving = drive(runner(shift(43)), [tap(3)]);
    expect(currentPresentStep(moving)).toEqual({ kind: 'wait', ms: GROUP_MOVE_MS });
    const p = present(moving);
    expect(p.picture).toMatchObject({ kind: 'shift-ten', state: { kind: 'moving', ms: GROUP_MOVE_MS } });
    expect(p.prompt).toBeNull();
    expect(p.pad).toBeNull();
    const asked = present(drive(moving, [moved]));
    expect(pic(asked)).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
    expect(said(asked)).toBe("Shift a ten. One part is 30. What's the other part?");
    expect(asked.pad).toEqual({ min: 0, max: 20 });
  });

  it('a right second step: the celebration says the two bonds are the same, and its card shows the bond and both ways of writing 43', () => {
    const p = present(drive(runner(shift(43)), [tap(3), moved, tap(13)]));
    expect(said(p)).toBe('40 and 3 is the same as 30 and 13.');
    expect(pic(p)).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
    const c = p.celebration as unknown as { bond: { total: unknown; parts: unknown[] }; steps: { kind: string; value?: number; text?: string }[][] };
    expect(c.bond).toMatchObject({ total: { kind: 'num', value: 43 }, parts: [{ kind: 'num', value: 30 }, { kind: 'num', value: 13 }] });
    expect(c.steps.map((s) => s.map((t) => t.value ?? t.text).join(' '))).toEqual(['43 = 40 + 3', '43 = 30 + 13']);
    expect(mathsShown(p)).toBe(3);
  });

  it('a wrong first step, helped: no "wrong", the question again; a wrong fix says it: "It\'s 3. 43 is 40 and 3."', () => {
    const p = present(drive(runner(shift(43)), [tap(4)]));
    expect(said(p)).toBe("Let's look together. Here are 43. One part is 40. What's the other part?");
    expect(pic(p)).toEqual({ state: 'before', counters: 'shown', total: 43 });
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(said(present(drive(runner(shift(43)), [tap(4), tap(5)])))).toBe("It's 3. 43 is 40 and 3.");
  });

  it('a wrong second step, helped: "Cross out a ten and move it over.", the question again; a wrong fix: "It\'s 13. 43 is 30 and 13."', () => {
    const p = present(drive(runner(shift(43)), [tap(3), moved, tap(3)]));
    expect(said(p)).toBe("Let's look together. Cross out a ten and move it over. One part is 30. What's the other part?");
    expect(pic(p)).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
    expect(p.pad).toEqual({ min: 0, max: 20 });
    expect(said(present(drive(runner(shift(43)), [tap(3), moved, tap(3), tap(12)])))).toBe("It's 13. 43 is 30 and 13.");
  });

  it('an unhelped miss (a check) reveals nothing and moves nothing: "Next one."', () => {
    const p = present(drive(runner(shift(43), 'check'), [tap(4)]));
    expect(said(p)).toBe('Next one.');
    expect(pic(p)).toEqual({ state: 'before', counters: 'shown', total: 43 });
  });
});

describe('shifting a ten: the blank stage', () => {
  it('the empty working frame only, both steps; the numbers are only spoken', () => {
    const q = shift(43, 'blank');
    expect(q.needsHearing).toBe(true);
    const first = present(runner(q));
    expect(pic(first)).toEqual({ state: 'before', counters: 'hidden', total: 43 });
    expect(said(first)).toBe("Picture 43. One part is 40. What's the other part?");
    // Nothing to watch move: the second step is asked at once.
    const second = drive(runner(q), [tap(3)]);
    expect(currentPresentStep(second)).toBeNull();
    expect(pic(present(second))).toEqual({ state: 'shifted', counters: 'hidden', total: 43 });
    expect(said(present(second))).toBe("Shift a ten. One part is 30. What's the other part?");
  });

  it('a helped wrong step shows the picture as the model', () => {
    expect(pic(present(drive(runner(shift(43, 'blank')), [tap(4)])))).toEqual({ state: 'before', counters: 'shown', total: 43 });
    expect(pic(present(drive(runner(shift(43, 'blank')), [tap(3), tap(4)])))).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
  });
});

describe('shifting a ten: the numerals stage shows the bond, written over in place (owner decision, 2026-11-12)', () => {
  it('first 43 with 40 and a question mark; then 30, the 40 and 3 crossed out, the arrow marked 10', () => {
    const q = shift(43, 'numerals');
    const first = present(runner(q));
    expect(first.shiftBond).toEqual({ total: 43, tens: 40, ones: { kind: 'unknown' } });
    expect(first.picture).toBeNull();
    expect(first.modelPlace).toMatchObject({ kind: 'shift-ten', counters: 'hidden' });
    expect(first.written).toBe(true);
    expect(said(first)).toBe("The total is 43. One part is 40. What's the other part?");
    const second = present(drive(runner(q), [tap(3)]));
    expect(second.shiftBond).toEqual({ total: 43, tens: 30, ones: { kind: 'unknown' }, was: { tens: 40, ones: 3 } });
    expect(said(second)).toBe("Shift a ten. One part is 30. What's the other part?");
    expect(mathsShown(second)).toBe(1);
  });

  it('help shows the tens and ones picture beside the bond', () => {
    const p = present(drive(runner(shift(43, 'numerals')), [tap(3), tap(4)]));
    expect(pic(p)).toEqual({ state: 'shifted', counters: 'shown', total: 43 });
    expect(p.shiftBond).not.toBeNull();
  });
});

describe('shifting a ten: the missing stage, numerals only', () => {
  it('43 = 40 + ☐, then 43 = 30 + ☐ with the 40 and the 3 small and crossed out above', () => {
    const q = shift(43, 'missing');
    const first = present(runner(q));
    expect(tokens(first)).toBe('43 = 40 + ☐');
    expect(first.shiftBond).toBeNull();
    expect(said(first)).toBe("The total is 43. One part is 40. What's the other part?");
    const second = present(drive(runner(q), [tap(3)]));
    expect(tokens(second)).toBe('43 = (40)30 + (3)☐');
    expect(said(second)).toBe("Shift a ten. One part is 30. What's the other part?");
  });
});

describe('shifting a ten, missing stage: the panel is the same in both steps', () => {
  it('both steps\' equations have the same tokens, the written-over room kept (empty) from the first step', () => {
    const shape = (el: Element) => [...el.querySelectorAll('.numerals > .tok')].map((t) => `${t.className}|${t.querySelector('.was') ? 'was' : ''}`);
    for (const n of [21, 43, 49]) {
      const first = render(runner(shift(n, 'missing')));
      const second = render(drive(runner(shift(n, 'missing')), [tap(n % 10)]));
      expect(shape(first), String(n)).toEqual(shape(second));
      expect(first.querySelectorAll('.numerals .tok.has-was'), String(n)).toHaveLength(2);
      expect([...first.querySelectorAll('.numerals .was')].map((w) => [w.className, w.textContent]), String(n)).toEqual([
        ['was room', ''],
        ['was room', ''],
      ]);
      expect(second.querySelectorAll('.numerals .was.room'), String(n)).toHaveLength(0);
    }
  });

  it('the stylesheet hides the kept room and gives the panel its room above whenever a token has it', () => {
    const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');
    expect(css).toMatch(/\.numerals:has\(\.tok\.has-was\) \{ padding-top: 0\.5em; font-variant-numeric: tabular-nums; \}/);
    expect(css).toMatch(/\.tok \.was\.room \{ visibility: hidden; \}/);
  });
});

describe('shifting a ten: the page holds no answer before it is given', () => {
  /** Every number written in the page as text or in an aria-label (not drawing coordinates). */
  const written = (el: Element) =>
    [...el.querySelectorAll('*')]
      .flatMap((e) => [...[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent ?? ''), e.getAttribute('aria-label') ?? ''])
      .flatMap((t) => t.match(/\d+/g) ?? []);

  /** The pads hold every number by design: they are left out of the search. */
  const noPads = (el: Element) => el.querySelectorAll('.pad, .pad-slot, .tens-ones-pad').forEach((p) => p.remove());

  for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
    it(`${stage}: neither 3 nor 13 before the first step, and no 13 before the second`, () => {
      for (const n of [43, 27]) {
        const ones = n % 10;
        const first = render(runner(shift(n, stage)));
        noPads(first);
        expect(written(first), `${n}`).not.toContain(String(ones));
        expect(written(first), `${n}`).not.toContain(String(ones + 10));
        const afterFirst = drive(runner(shift(n, stage)), [tap(ones)]);
        const second = render(stage === 'counters' ? drive(afterFirst, [moved]) : afterFirst);
        noPads(second);
        expect(written(second), `${n}`).not.toContain(String(ones + 10));
      }
    });
  }
});

describe('shifting a ten: with every number written masked, the page is the same for every fact', () => {
  /**
   * The whole page as markup, every digit in its text and its labels masked: what is left is everything a
   * question shows that is not a written number. It must be the same for every fact at the blank, numerals
   * and missing stages, as first asked, after a right first step, and after an unhelped miss on either step
   * (a delayed check): a picture, a model, a moved ten or a number's length would differ between facts.
   */
  const masked = (el: Element) => {
    const copy = el.cloneNode(true) as Element;
    const walk = (n: Node) => {
      if (n.nodeType === 3) n.textContent = (n.textContent ?? '').replace(/\d+/g, '#');
      else if (n.nodeType === 1) {
        const e = n as Element;
        const label = e.getAttribute('aria-label');
        if (label !== null) e.setAttribute('aria-label', label.replace(/\d+/g, '#'));
        e.childNodes.forEach(walk);
      }
    };
    walk(copy);
    return copy.outerHTML;
  };
  const facts = factsForSkill(SKILL).map((f) => (f.kind === 'shift-ten' ? f.n : NaN));
  type When = 'asked' | 'second step' | 'first step missed' | 'second step missed';
  const at = (n: number, stage: Stage, when: When): RunnerState => {
    const ones = n % 10;
    const off = ones === 9 ? 8 : ones + 1;
    const kind: AnswerKind = when.endsWith('missed') ? 'check' : 'practice';
    const events: RunnerEvent[] = when === 'asked' ? [] : when === 'second step' ? [tap(ones)] : when === 'first step missed' ? [tap(off)] : [tap(ones), tap(off + 10)];
    return drive(runner(shift(n, stage), kind), events);
  };

  for (const stage of ['blank', 'numerals', 'missing'] as const) {
    for (const when of ['asked', 'second step', 'first step missed', 'second step missed'] as const) {
      it(`${stage}, ${when}`, () => {
        const pages = facts.map((n) => masked(render(at(n, stage, when))));
        for (const [i, page] of pages.entries()) expect(page, String(facts[i])).toBe(pages[0]);
        if (when.endsWith('missed')) {
          // "Next one.", and the page as it was asked at that step: no model, nothing moved.
          const said = present(at(43, stage, when)).prompt;
          expect(said ? utteranceText(said) : null).toBe('Next one.');
          const asked = when === 'first step missed' ? at(43, stage, 'asked') : at(43, stage, 'second step');
          expect(masked(render(at(43, stage, when))).replace(/<div class="pad[\s\S]*$/, '')).toBe(masked(render(asked)).replace(/<div class="pad[\s\S]*$/, ''));
        }
      });
    }
  }
});
