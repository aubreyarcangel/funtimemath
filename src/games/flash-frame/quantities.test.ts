// @vitest-environment happy-dom
/**
 * Flash frame's quantities to 100 (issue #13): ten ten frames flash, "How
 * many?" is answered on the tens and ones pad; blank, numerals and missing
 * follow the teens' pattern. A hidden picture holds no answer in the page.
 */
import { describe, expect, it } from 'vitest';
import { buildQuestion, type AnswerKind, type PlanStep, type QuestionSpec, type Stage } from '../../engine';
import { layoutFramesTo100 } from '../../pictures';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { TENS_ONES, canPresent, padFor, present, type Presentation } from './present';
import { renderFlashFrame } from './view';

const T0 = 5_000_000;
const q = (n: number, stage: Stage, skill: 'k-see-21-to-50' | 'k-see-51-to-100' = n < 50 ? 'k-see-21-to-50' : 'k-see-51-to-100') =>
  buildQuestion({ skill, stage, fact: { kind: 'quantity', n }, flashMs: 2000 });

function runner(question: QuestionSpec, kind: AnswerKind = 'practice'): RunnerState {
  const helped = kind === 'practice' || kind === 'warmup';
  const st: PlanStep = { type: 'question', question, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
  return startSession({ game: 'flash-frame', steps: [st] }, T0);
}
const drive = (s: RunnerState, events: RunnerEvent[]) => events.reduce((acc, e) => step(acc, e).state, s);
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 + 1 });
const SHOW: RunnerEvent = { type: 'show' };
const FLASHED: RunnerEvent = { type: 'flashEnded', now: T0 };
const said = (p: Presentation) => (p.prompt ? utteranceText(p.prompt) : null);
const render = (s: RunnerState) => renderFlashFrame(document, present(s), { cheer: (d: Document) => d.createElement('span') });

describe('Flash frame presents quantities to 100', () => {
  it('can present every fact of both skills at every stage', () => {
    for (let n = 21; n <= 99; n++) {
      if (n % 10 === 0) continue;
      for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) expect(canPresent(q(n, stage)), `${n} ${stage}`).toBe(true);
    }
  });

  it('counters: "Look!", the ten frames flash with 37 in them, then hide, and "How many?" is asked on the tens and ones pad', () => {
    let s = runner(q(37, 'counters'));
    let p = present(s);
    expect(said(p)).toBe('Look!');
    expect(p.picture).toEqual({ counters: 'hidden', layout: layoutFramesTo100(0) });
    expect(p.room).toEqual({ min: 0, max: 20 });
    s = drive(s, [SHOW]);
    expect(present(s).picture).toEqual({ counters: 'shown', layout: layoutFramesTo100(37) });
    s = drive(s, [FLASHED]);
    p = present(s);
    expect(p.picture).toEqual({ counters: 'hidden', layout: layoutFramesTo100(0) });
    expect(said(p)).toBe('How many?');
    expect(p.pad).toBe(TENS_ONES);
  });

  it('counters, a helped miss: the ten frames come back with the counters and stay; "Let\'s look together. What number is that?"', () => {
    const p = present(drive(runner(q(84, 'counters')), [SHOW, FLASHED, tap(74)]));
    expect(p.picture).toEqual({ counters: 'shown', layout: layoutFramesTo100(84) });
    expect(said(p)).toBe("Let's look together. What number is that?");
    expect(p.pad).toBe(TENS_ONES);
  });

  it('a right answer celebrates in expanded form: 30 + 7 = 37, "30 and 7 make 37."', () => {
    const p = present(drive(runner(q(37, 'counters')), [SHOW, FLASHED, tap(37)]));
    expect(said(p)).toBe('30 and 7 make 37.');
    expect(p.celebration).toEqual([
      { kind: 'num', value: 30 },
      { kind: 'op', text: '+' },
      { kind: 'num', value: 7 },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 37 },
    ]);
    expect(p.picture).toEqual({ counters: 'shown', layout: layoutFramesTo100(37) });
  });

  it('blank: the ten frames empty, the number only spoken as tens and ones, answered on the tens and ones pad', () => {
    const p = present(runner(q(37, 'blank')));
    // As every blank frame: the frames drawn empty (nothing hidden; there is nothing to show).
    expect(p.picture).toEqual({ counters: 'shown', layout: layoutFramesTo100(0) });
    expect(said(p)).toBe('Picture 30 and 7. What number is that?');
    expect(p.pad).toBe(TENS_ONES);
    expect(p.numerals).toBeNull();
  });

  it('numerals: 30 + 7, "30 and 7. What number is that?", on the tens and ones pad; the model\'s place kept, empty', () => {
    const p = present(runner(q(37, 'numerals')));
    expect(p.picture).toBeNull();
    expect(p.modelPlace).toEqual(layoutFramesTo100(0));
    expect(p.numerals).toEqual([{ kind: 'num', value: 30 }, { kind: 'op', text: '+' }, { kind: 'num', value: 7 }]);
    expect(said(p)).toBe('30 and 7. What number is that?');
    expect(p.pad).toBe(TENS_ONES);
  });

  it('missing: 30 + ☐ = 37 labelled part, part, total, asked as a bond (R8, R55), on the 0 to 10 pad', () => {
    const p = present(runner(q(37, 'missing')));
    expect(p.numerals).toEqual([
      { kind: 'num', value: 30, label: 'part' },
      { kind: 'op', text: '+' },
      { kind: 'box', label: 'part' },
      { kind: 'op', text: '=' },
      { kind: 'num', value: 37, label: 'total' },
    ]);
    expect(said(p)).toBe("The total is 37. One part is 30. What's the other part?");
    expect(p.pad).toEqual({ min: 0, max: 10 });
    expect(p.room).toEqual({ min: 0, max: 10 });
    expect(padFor(q(37, 'missing'), 0)).toEqual({ min: 0, max: 10 });
  });

  it('missing, a second miss: the model with the answer, "It\'s 7. 30 and 7 make 37."', () => {
    const p = present(drive(runner(q(37, 'missing')), [tap(6), tap(6)]));
    expect(p.picture).toEqual({ counters: 'shown', layout: layoutFramesTo100(37) });
    expect(said(p)).toBe("It's 7. 30 and 7 make 37.");
  });

  it('a check or placement looks exactly like practice until the child answers', () => {
    for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
      for (const events of [[], [SHOW], [SHOW, FLASHED]]) {
        expect(present(drive(runner(q(63, stage), 'check'), events))).toEqual(present(drive(runner(q(63, stage), 'practice'), events)));
        expect(present(drive(runner(q(63, stage), 'placement'), events))).toEqual(present(drive(runner(q(63, stage), 'practice'), events)));
      }
    }
  });
});

describe('the view', () => {
  it('draws the ten frames and the tens and ones pad, which keeps the 0 to 20 pad\'s place while nothing is asked', () => {
    const asking = render(drive(runner(q(37, 'counters')), [SHOW, FLASHED]));
    expect(asking.querySelector('.picture.frames-to-100 svg')).not.toBeNull();
    expect(asking.querySelectorAll('.tens-ones-pad:not(.off) button[data-row="tens"]')).toHaveLength(9);
    expect(asking.querySelectorAll('.tens-ones-pad:not(.off) button[data-row="ones"]')).toHaveLength(10);
    expect(asking.querySelectorAll('button[data-value]')).toHaveLength(0);
    const waiting = render(runner(q(37, 'counters')));
    expect(waiting.querySelector('.pad.off')!.getAttribute('data-size')).toBe('21');
    expect(waiting.querySelectorAll('.num-btn')).toHaveLength(0);
  });

  it('the picture is one size in every state of a question: asked, flashed, helped, the answer shown, celebrated', () => {
    const states = [
      runner(q(37, 'counters')),
      drive(runner(q(37, 'counters')), [SHOW]),
      drive(runner(q(37, 'counters')), [SHOW, FLASHED]),
      drive(runner(q(37, 'counters')), [SHOW, FLASHED, tap(36)]),
      drive(runner(q(37, 'counters')), [SHOW, FLASHED, tap(36), tap(36)]),
      drive(runner(q(37, 'counters')), [SHOW, FLASHED, tap(37)]),
      runner(q(37, 'numerals')),
      drive(runner(q(37, 'numerals')), [tap(36)]),
      drive(runner(q(37, 'missing')), [tap(7)]),
    ];
    const boxes = new Set(states.map((s) => render(s).querySelector('.picture svg')!.getAttribute('viewBox')));
    expect(boxes.size).toBe(1);
  });
});

describe('a hidden picture holds no answer in the page', () => {
  /** Everything the child could see, as markup: the picture (or its kept place), the numerals and the pad. */
  const page = (s: RunnerState) => {
    const el = render(s);
    return { picture: el.querySelector('.picture')!.outerHTML, pad: el.querySelector('.pad')!.outerHTML };
  };
  /** Every state where the counters are hidden, for one quantity. */
  const hiddenStates = (n: number): [string, RunnerState][] => [
    ['counters, before the flash', runner(q(n, 'counters'))],
    ['counters, after the flash', drive(runner(q(n, 'counters')), [SHOW, FLASHED])],
    ['counters, after an unhelped miss (check)', drive(runner(q(n, 'counters'), 'check'), [SHOW, FLASHED, tap(n === 21 ? 22 : 21)])],
    ['counters, after an unhelped miss (placement)', drive(runner(q(n, 'counters'), 'placement'), [SHOW, FLASHED, tap(n === 21 ? 22 : 21)])],
    ['blank, asked', runner(q(n, 'blank'))],
    ['blank, after an unhelped miss', drive(runner(q(n, 'blank'), 'check'), [tap(n === 21 ? 22 : 21)])],
    ['numerals, the model\'s kept place', runner(q(n, 'numerals'))],
    ['numerals, after an unhelped miss', drive(runner(q(n, 'numerals'), 'check'), [tap(n === 21 ? 22 : 21)])],
    ['missing, the model\'s kept place', runner(q(n, 'missing'))],
    ['missing, after an unhelped miss', drive(runner(q(n, 'missing'), 'check'), [tap(0)])],
  ];
  const QUANTITIES = [21, 37, 49, 51, 84, 99];

  it('at every hidden state, the picture markup is the same for every quantity, with no counter in it', () => {
    const first = hiddenStates(QUANTITIES[0]!).map(([name, s]) => {
      const el = render(s);
      expect(el.querySelectorAll('.picture [data-cell], .picture ellipse'), name).toHaveLength(0);
      return el.querySelector('.picture')!.outerHTML;
    });
    for (const n of QUANTITIES.slice(1)) {
      hiddenStates(n).forEach(([name, s], i) => {
        expect(page(s).picture, `${n}: ${name}`).toBe(first[i]);
      });
    }
  });

  it('while "How many?" is asked after the flash, the pad holds nothing of the answer either', () => {
    const asked = (n: number) => page(drive(runner(q(n, 'counters')), [SHOW, FLASHED])).pad;
    for (const n of QUANTITIES) expect(asked(n), `${n}`).toBe(asked(21));
  });
});
