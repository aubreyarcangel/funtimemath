// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { BALANCE_CHOICE, buildQuestion, factsForSkill, type Fact, type QuestionSpec, type SkillId, type Stage } from '../../engine';
import { BALANCE_GEOMETRY, balanceKeyBalanced, balanceKeyTipped } from '../../pictures';
import { type RunnerEvent, type RunnerState } from '../../session';
import { present } from './present';
import { panFrames, renderSteadyScale } from './view';
import { HEAVY_MS, begin, drive, nextTask } from '../../test-support';

const T0 = 1_000;
const { true: TRUE, false: FALSE } = BALANCE_CHOICE;
type BalanceFact = Extract<Fact, { kind: 'balance' }>;
const fact = (left: number[], right: number[], place: number, instead: number | null = null): BalanceFact => ({ kind: 'balance', left, right, place, instead });
const q = (skill: SkillId, stage: Stage, f: Fact): QuestionSpec => buildQuestion({ skill, stage, fact: f, flashMs: 3000 });
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 });
const at = (question: QuestionSpec, taps: number[]) => drive(begin(question, { now: T0 }), taps.map(tap));
const decor = { cheer: (d: Document) => d.createElement('span') };
const render = (s: RunnerState) => renderSteadyScale(document, present(s), decor);
/** Every element that answers when tapped, with the value it sends. */
const answers = (el: Element) => [...el.querySelectorAll<HTMLElement>('.num-btn')].map((b) => Number(b.dataset.value));
const beamOf = (el: Element) => el.querySelector('svg.balance')!.getAttribute('data-beam');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Steady scale view: what answers', () => {
  it('a total is answered on the pad alone; the verdict on the two keys alone, True sending one value and False the other', () => {
    const question = q('k-balance-to-5', 'counters', fact([3, 2], [5], 0));
    expect(answers(render(at(question, [])))).toEqual([0, 1, 2, 3, 4, 5]);
    const el = render(at(question, [5]));
    expect(answers(el)).toEqual([TRUE, FALSE]);
    const [yes, no] = [...el.querySelectorAll<HTMLElement>('.verdict-key')];
    expect(yes!.textContent).toBe('True');
    expect(yes!.getAttribute('aria-label')).toBe('True');
    expect(yes!.querySelector('svg')!.getAttribute('data-key')).toBe('balanced');
    expect(no!.textContent).toBe('False');
    expect(no!.querySelector('svg')!.getAttribute('data-key')).toBe('tipped');
    // Nothing else answers: the pad's place is kept, empty, at the pad's size.
    expect(el.querySelector('.pad.off')!.getAttribute('data-size')).toBe('6');
    expect(el.querySelectorAll('.pad:not(.off)')).toHaveLength(0);
  });

  it('the keys are the same markup on every question, true or false, at every stage that asks a verdict', () => {
    const keys = (s: RunnerState) => [...render(s).querySelectorAll('.verdict-key')].map((k) => k.outerHTML).join('');
    const seen = new Set<string>();
    for (const [skill, f, sums] of [
      ['k-balance-to-5', fact([3, 2], [5], 0), [5]],
      ['k-balance-to-5', fact([3, 2], [5], 1, 1), [4]],
      ['k-balance-to-10', fact([3, 2], [4, 1], 2, 5), [5, 6]],
      ['g1-balance-to-20', fact([14], [10, 4], 1), [14]],
    ] as const) {
      for (const stage of ['counters', 'numerals'] as const) seen.add(keys(at(q(skill, stage, f), [...sums])));
    }
    expect(seen.size).toBe(1);
    expect([...seen][0]).not.toMatch(/\d+ counters|answer|right|wrong/i);
    // The pictures are the module's own, the same on every question.
    expect(balanceKeyBalanced()).toBe(balanceKeyBalanced());
    expect(balanceKeyTipped()).not.toBe(balanceKeyBalanced());
  });
});

describe('Steady scale view: the statement along the beam, the totals under the pans', () => {
  it('each side centred over its pan and the equal sign over the stand, in the picture’s band; each known total in its slot', () => {
    const el = render(at(q('k-balance-to-10', 'counters', fact([3, 2], [4, 1], 2, 5)), [5]));
    const g = BALANCE_GEOMETRY['ten-frame'].over;
    const places = [...el.querySelectorAll<HTMLElement>('.ss-statement > .ss-at')];
    expect(places.map((p) => p.style.left)).toEqual([g.band.firstX, g.band.equalsX, g.band.secondX].map((x) => `${Math.round((x / g.width) * 10000) / 100}%`));
    expect(places.map((p) => p.textContent)).toEqual(['3+2', '=', '5+1']);
    expect(el.querySelector<HTMLElement>('.ss-statement')!.style.height).toBe(`${Math.round((g.band.height / g.height) * 10000) / 100}%`);
    expect(el.querySelector('[data-total="first"]')!.textContent).toBe('5');
    expect(el.querySelector('[data-total="second"]')!.textContent).toBe('');
    // The asked side's pan is highlighted.
    expect(el.querySelector('[data-pan="second"] [data-highlight]')!.getAttribute('visibility')).toBe('visible');
    expect(el.querySelector('[data-pan="first"] [data-highlight]')!.getAttribute('visibility')).toBe('hidden');
  });

  it('the missing stage writes a box where the missing number goes', () => {
    const el = render(at(q('k-balance-to-10', 'missing', fact([3, 2], [4, 1], 2)), []));
    expect(el.querySelectorAll('.ss-statement .tok.box')).toHaveLength(1);
    expect([...el.querySelectorAll('.ss-statement .ss-at')].map((p) => p.textContent)).toEqual(['3+2', '=', '+1']);
  });

  it('within 20 the two ten frames sit side by side, except on a screen taller than wide (a phone or an iPad upright)', () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: query.includes('portrait'), media: query }) as MediaQueryList) as typeof window.matchMedia;
    try {
      expect(panFrames(document, 'two-ten-frames')).toBe('over');
      expect(panFrames(document, 'five-frame')).toBe('over');
    } finally {
      window.matchMedia = original;
    }
    expect(panFrames(document, 'two-ten-frames')).toBe('beside');
    expect(panFrames(document, 'ten-frame')).toBe('over');
    const el = render(at(q('g1-balance-to-20', 'counters', fact([14], [10, 4], 1)), []));
    expect(el.querySelector('svg.balance')!.getAttribute('data-frames')).toBe('beside');
  });
});

/** The rendered question with what differs between two statements taken out: the counters and every number written. */
function withoutNumbers(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  for (const c of copy.querySelectorAll('[data-counters]')) c.replaceChildren();
  for (const t of copy.querySelectorAll('.tok.num, [data-total]')) t.textContent = '';
  return copy.outerHTML;
}

describe('Steady scale view: the page holds no answer', () => {
  it('every false statement of every skill, at every stage that asks a verdict, before the verdict: the same markup as its true statement, the counters and numbers taken out', async () => {
    for (const skill of ['k-balance-to-5', 'k-balance-to-10', 'g1-balance-to-20'] as const) {
      const facts = factsForSkill(skill) as BalanceFact[];
      for (const f of facts.filter((x) => x.instead !== null)) {
        const partner = facts.find((x) => x.instead === null && x.place === f.place && `${x.left.join('+')}=${x.right.join('+')}` === `${f.left.join('+')}=${f.right.join('+')}`)!;
        for (const stage of ['counters', 'numerals'] as const) {
          // Each page is let go before the next is drawn (docs/agents/testing.md, heavy tests).
          await nextTask();
          const lie = q(skill, stage, f);
          const truth = q(skill, stage, partner);
          // Each part before the verdict, answered right, and the verdict asked.
          for (let n = 0; n < lie.expected.length; n++) {
            const a = withoutNumbers(render(at(lie, lie.expected.slice(0, n))));
            const b = withoutNumbers(render(at(truth, truth.expected.slice(0, n))));
            expect(a, `${skill} ${stage} ${lie.itemKey} before part ${n}`).toBe(b);
          }
        }
      }
    }
  }, HEAVY_MS);
});

describe('Steady scale view: the scale moves on the page, only when it is let go', () => {
  const question = q('k-balance-to-5', 'counters', fact([3, 2], [5], 1, 1));
  const frames = () => new Promise<void>((resolve) => setTimeout(resolve, 80));
  const show = (s: RunnerState) => {
    const el = render(s);
    document.body.replaceChildren(el);
    return el;
  };

  it('drawn away from the page, a state is drawn as it is', () => {
    expect(beamOf(render(at(question, [4, FALSE])))).toBe('second');
    expect(beamOf(render(at(question, [4])))).toBe('held');
  });

  it('after the verdict the new drawing starts as the page showed it, held, and is let go once on the page', async () => {
    show(at(question, [4]));
    const el = show(at(question, [4, FALSE]));
    expect(beamOf(el)).toBe('held');
    expect(el.querySelector('svg.balance')!.getAttribute('data-beam-to')).toBe('second');
    await frames();
    expect(beamOf(el)).toBe('second');
    expect(el.querySelector('svg.balance')!.hasAttribute('data-beam-to')).toBe(false);
    expect(el.querySelector('.balance-beam')!.getAttribute('data-beam')).toBe('second');
  });

  it('a redraw of the same state, and the next question, do not move it', async () => {
    show(at(question, [4, FALSE]));
    await frames();
    expect(beamOf(show(at(question, [4, FALSE])))).toBe('second');
    // Another question (a later plan step) starts held, as drawn, whatever the page showed.
    const next = render({ ...at(question, []), index: 1 });
    expect(beamOf(next)).toBe('held');
    expect(next.querySelector('svg.balance')!.hasAttribute('data-beam-to')).toBe(false);
  });

  it('every state before the verdict is drawn held, with the same markup for the beam', () => {
    const marks = [[], [3], [3, 4]].map((t) => render(at(question, t)).querySelector('.balance-beam')!.outerHTML);
    expect(new Set(marks).size).toBe(1);
  });
});
