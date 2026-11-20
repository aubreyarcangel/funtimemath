// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { FORMS_PLACE, buildQuestion, factsForSkill, type AnswerKind, type Fact, type FormsCard, type FormsPair, type QuestionSpec, type SkillId } from '../../engine';
import { type RunnerEvent, type RunnerState } from '../../session';
import { begin, drive } from '../../test-support';
import { present } from './present';
import { renderManyWays } from './view';

const T0 = 1_000;
const { first: FIRST, second: SECOND, third: THIRD } = FORMS_PLACE;
type FormsFact = Extract<Fact, { kind: 'forms' }>;
const forms = (a: number, b: number, card: FormsCard, cards: readonly FormsPair[]): FormsFact => ({ kind: 'forms', a, b, card, cards });
const q = (skill: SkillId, fact: FormsFact): QuestionSpec => buildQuestion({ skill, stage: 'counters', fact, flashMs: 3000 });
const k36 = q('k-forms-to-10', forms(3, 6, 'bond', [[7, 2], [3, 6], [3, 5]]));
const k53 = q('k-forms-to-10', forms(5, 3, 'equation', [[5, 3], [4, 4], [5, 2]]));
const t14 = q('k-forms-teens', forms(10, 4, 'bond', [[1, 4], [10, 4], [10, 3]]));
const runner = (question: QuestionSpec, kind: AnswerKind = 'practice'): RunnerState => begin(question, { kind, now: T0 });
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 });
const next: RunnerEvent = { type: 'next', now: T0 };
const at = (question: QuestionSpec, taps: number[], kind: AnswerKind = 'practice') => drive(runner(question, kind), taps.map(tap));
const render = (s: RunnerState) => renderManyWays(document, present(s), { cheer: (d: Document) => d.createElement('span') });
/** Every element that answers when tapped, with the value it sends. */
const answers = (el: Element) => [...el.querySelectorAll<HTMLElement>('.num-btn')].filter((b) => !(b as HTMLButtonElement).disabled && b.dataset.value !== undefined).map((b) => Number(b.dataset.value));
const cardsOf = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>('.mw-cards > .mw-card')];
/** A card's own markup, its face taken out. */
const shell = (c: Element) => {
  const copy = c.cloneNode(true) as Element;
  copy.replaceChildren();
  return copy.outerHTML;
};

/** Every question of a skill, as the engine builds it, at its one stage. */
const all = (skill: SkillId) => factsForSkill(skill).map((fact) => buildQuestion({ skill, stage: 'counters', fact, flashMs: 3000 }));
const SKILLS = ['k-forms-to-5', 'k-forms-to-10', 'k-forms-teens'] as const;

describe('Many ways view: the match', () => {
  it('the three cards answer, first to third, and nothing else does; the pad’s place is kept at its size', () => {
    const el = render(runner(k36));
    expect(answers(el)).toEqual([FIRST, SECOND, THIRD]);
    expect(cardsOf(el).map((c) => c.getAttribute('aria-label'))).toEqual(['The first card', 'The second card', 'The third card']);
    expect(el.querySelector('.pad.off')!.getAttribute('data-size')).toBe('11');
    expect(el.querySelectorAll('.pad:not(.off)')).toHaveLength(0);
    expect(render(runner(t14)).querySelector('.pad.off')!.getAttribute('data-size')).toBe('21');
  });

  it('a bond card shows the app’s labelled bond; an equation card the written tokens with a box', () => {
    const bonds = cardsOf(render(runner(k36)));
    for (const c of bonds) {
      expect(c.querySelector('.mw-face svg.bond')).not.toBeNull();
      expect([...c.querySelectorAll('svg.bond text')].map((t) => t.textContent)).toEqual(expect.arrayContaining(['total', 'part']));
    }
    expect([...bonds[1]!.querySelectorAll('svg.bond text')].map((t) => t.textContent).filter((t) => /\d/.test(t!))).toEqual(['3', '6']);
    const eqs = cardsOf(render(runner(k53)));
    expect(eqs.map((c) => [...c.querySelectorAll('.tok')].map((t) => (t.classList.contains('box') ? '☐' : t.textContent)).join(' '))).toEqual(['5 + ☐ = 8', '4 + ☐ = 8', '5 + ☐ = 7']);
  });

  it('every question of every skill: each card place sends its one fixed value, and the cards’ own markup is the same whichever is right', () => {
    for (const skill of SKILLS) {
      const shells = new Set<string>();
      for (const x of all(skill)) {
        const el = render(runner(x));
        expect(answers(el), x.itemKey).toEqual([FIRST, SECOND, THIRD]);
        shells.add(cardsOf(el).map(shell).join(''));
      }
      expect(shells.size, skill).toBe(1);
    }
  });

  it('nothing on the page marks the right card before it is answered: no ring, no number, no answer, no label with a digit', () => {
    for (const x of [k36, k53, t14, ...all('k-forms-to-5').slice(0, 6)]) {
      const el = render(runner(x));
      expect(el.querySelectorAll('[data-ring], [data-number]'), x.itemKey).toHaveLength(0);
      expect(el.querySelectorAll('[data-answer], [data-expected], [data-right], .matched, .faded'), x.itemKey).toHaveLength(0);
      // A card's face says its own numbers (the bond's label reads them out); nothing outside the faces has a number.
      const labels = [...el.querySelectorAll('[aria-label]')].filter((e) => !e.closest('.mw-face')).map((e) => e.getAttribute('aria-label')).join(' ');
      expect(labels).not.toMatch(/\d/);
    }
  });

  it('the page around the cards’ faces and the counters is the same for every question of a skill, whichever card is right', () => {
    for (const skill of SKILLS) {
      const pages = new Set<string>();
      for (const x of all(skill)) {
        const el = render(runner(x));
        for (const c of el.querySelectorAll('.mw-card')) c.replaceChildren();
        for (const g of el.querySelectorAll('[data-counters]')) g.replaceChildren();
        // The frame's kind and size are the skill's; one equation card or bond card per fact kind.
        pages.add(el.outerHTML.replace(/data-cards="\w+"/, ''));
      }
      expect(pages.size, skill).toBe(1);
    }
  });
});

describe('Many ways view: the blank', () => {
  it('the pad answers; the cards no longer do, the matched card picked out and the other two faded, each in its place', () => {
    const el = render(at(k36, [SECOND]));
    expect(answers(el)).toEqual(Array.from({ length: 11 }, (_, i) => i));
    const cards = cardsOf(el);
    expect(cards).toHaveLength(3);
    for (const c of cards) {
      expect(c.classList.contains('num-btn'), c.className).toBe(false);
      expect(c.hasAttribute('data-value')).toBe(false);
      expect(c.disabled).toBe(true);
    }
    expect(cards.map((c) => (c.classList.contains('matched') ? 'matched' : c.classList.contains('faded') ? 'faded' : '?'))).toEqual(['faded', 'matched', 'faded']);
  });

  it('the teens answer on the 0 to 20 pad', () => {
    expect(answers(render(at(t14, [SECOND])))).toEqual(Array.from({ length: 21 }, (_, i) => i));
  });
});

describe('Many ways view: the help model and the celebration', () => {
  it('after a wrong match the rings and numbers are drawn, and the cards still answer', () => {
    const el = render(at(k36, [FIRST]));
    expect(el.querySelectorAll('[data-ring]')).toHaveLength(2);
    expect([...el.querySelectorAll('[data-number]')].map((t) => t.textContent)).toEqual(['3', '6']);
    expect(answers(el)).toEqual([FIRST, SECOND, THIRD]);
  });

  it('the blank after a wrong match is asked with the rings gone', () => {
    expect(render(at(k36, [FIRST, SECOND])).querySelectorAll('[data-ring], [data-number]')).toHaveLength(0);
    expect(render(drive(at(k36, [FIRST, THIRD]), [next])).querySelectorAll('[data-ring], [data-number]')).toHaveLength(0);
  });

  it('the celebration: the card complete, the rings drawn, and a card restating 3 + 6 = 9', () => {
    const el = render(at(k36, [SECOND, 9]));
    const card = el.querySelector('.celebrate')!;
    expect([...card.querySelectorAll('.tok')].map((t) => t.textContent)).toEqual(['3', '+', '6', '=', '9']);
    expect(el.querySelectorAll('[data-ring]')).toHaveLength(2);
    expect([...cardsOf(el)[1]!.querySelectorAll('svg.bond text')].map((t) => t.textContent).filter((t) => /\d/.test(t!))).toEqual(['9', '3', '6']);
    expect(answers(el)).toEqual([]);
  });

  it('the frame and the three cards are one size and in one place in every state: the same panel, viewBox and cards, in the same order', () => {
    const paths = [[], [FIRST], [FIRST, SECOND], [FIRST, THIRD], [SECOND], [SECOND, 8], [SECOND, 8, 7], [SECOND, 9]];
    const els = paths.map((t) => render(at(k36, t)));
    expect(new Set(els.map((el) => el.querySelector('.picture svg')!.getAttribute('viewBox'))).size).toBe(1);
    expect(new Set(els.map((el) => el.querySelector('.picture')!.className)).size).toBe(1);
    expect(new Set(els.map((el) => cardsOf(el).map((c) => c.getAttribute('aria-label')).join())).size).toBe(1);
    expect(new Set(els.map((el) => el.querySelector('.mw-cards')!.outerHTML.replace(/<button[\s\S]*$/, ''))).size).toBe(1);
    for (const el of els) expect(el.querySelector('.mw-stage > .picture + .mw-cards')).not.toBeNull();
  });
});
