// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { COMPARE_CHOICE, buildQuestion, type AnswerKind, type CompareAsk, type PlanStep, type QuestionSpec, type SkillId } from '../../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { present } from './present';
import { renderMatchMaker } from './view';

const T0 = 1_000;
const { same: SAME, top: TOP, bottom: BOTTOM } = COMPARE_CHOICE;
const q = (skill: SkillId, top: number, bottom: number, ask: CompareAsk = 'more'): QuestionSpec =>
  buildQuestion({ skill, stage: 'counters', fact: { kind: 'compare', top, bottom, ask }, flashMs: 3000 });
const k10 = (top: number, bottom: number, ask: CompareAsk = 'more') => q('k-compare-to-10', top, bottom, ask);
function runner(question: QuestionSpec, kind: AnswerKind = 'practice'): RunnerState {
  const s: PlanStep = { type: 'question', question, meta: { kind, hints: kind === 'practice', scored: true, droppedFrom: null } };
  return startSession({ game: 'match-maker', steps: [s] }, T0);
}
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 });
const at = (question: QuestionSpec, taps: number[], kind: AnswerKind = 'practice') => taps.reduce((s, v) => step(s, tap(v)).state, runner(question, kind));
const render = (s: RunnerState) => renderMatchMaker(document, present(s), { cheer: (d: Document) => d.createElement('span') });
/** Every element that answers when tapped, with the value it sends. */
const answers = (el: Element) => [...el.querySelectorAll<HTMLElement>('.num-btn')].map((b) => Number(b.dataset.value));
const choiceMarkup = (el: Element) => [...el.querySelectorAll('.choice, .same-key')].map((b) => b.outerHTML).join('');

describe('Match maker view: the first part', () => {
  it('the top picture, the bottom picture and the same key each answer, and nothing else does', () => {
    const el = render(runner(k10(4, 7)));
    expect(answers(el).sort()).toEqual([SAME, TOP, BOTTOM].sort());
    expect(el.querySelector<HTMLElement>('.choice.top')!.dataset.value).toBe(String(TOP));
    expect(el.querySelector<HTMLElement>('.choice.bottom')!.dataset.value).toBe(String(BOTTOM));
    const key = el.querySelector<HTMLElement>('.same-key')!;
    expect(key.dataset.value).toBe(String(SAME));
    expect(key.textContent).toBe('=');
    expect(key.getAttribute('aria-label')).toBe('The same');
    // The pad is not there yet, but its place is kept at its size.
    expect(el.querySelector('.pad.off')!.getAttribute('data-size')).toBe('11');
    expect(el.querySelectorAll('.pad:not(.off)')).toHaveLength(0);
  });

  it('the tap targets are the same markup whichever row has more, or when the two are the same: they hold no answer', () => {
    const markups = [k10(4, 7), k10(7, 4), k10(6, 6), k10(2, 6)].map((x) => choiceMarkup(render(runner(x))));
    expect(new Set(markups).size).toBe(1);
    expect(markups[0]).not.toMatch(/\d+ counters|more|fewer|extra|answer/i);
  });

  it('the page holds no line, no ring, no count and no answer before it is given', () => {
    for (const [top, bottom] of [[4, 7], [7, 4], [6, 6]] as const) {
      const el = render(runner(k10(top, bottom)));
      expect(el.querySelectorAll('[data-lines] line, [data-ring]')).toHaveLength(0);
      expect(el.querySelectorAll('[data-answer], [data-extra], [data-expected]')).toHaveLength(0);
      expect(el.textContent).toBe('=');
      const labels = [...el.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')).join(' ');
      expect(labels).not.toMatch(/\d/);
    }
    // In the second part too: the pad's keys are the only numbers.
    const second = render(at(k10(4, 7), [BOTTOM]));
    expect(second.querySelectorAll('[data-lines] line, [data-ring]')).toHaveLength(0);
    expect(second.querySelector('.celebrate')).toBeNull();
  });
});

/** The whole rendered question with the counters taken out: everything the page holds but the two numbers' counters. */
function withoutCounters(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  for (const row of copy.querySelectorAll('[data-row]')) row.replaceChildren();
  return copy.outerHTML;
}

describe('Match maker view: the page holds no answer, only the counters differ', () => {
  const PAIRS = [[4, 7], [7, 4], [6, 6], [2, 6]] as const;

  it('first part: the whole question, counters taken out, is the same for every pair, asked with either word', () => {
    for (const ask of ['more', 'fewer'] as const) {
      const pages = PAIRS.map(([t, b]) => withoutCounters(render(runner(k10(t, b, ask)))));
      expect(new Set(pages).size, ask).toBe(1);
    }
    // And the same for "more" as for "fewer": the word is only spoken.
    expect(withoutCounters(render(runner(k10(4, 7, 'more'))))).toBe(withoutCounters(render(runner(k10(4, 7, 'fewer')))));
  });

  it('second part: the same for every unequal pair, whichever row was right', () => {
    const pages = PAIRS.filter(([t, b]) => t !== b).map(([t, b]) => {
      const right = t > b ? TOP : BOTTOM;
      return withoutCounters(render(at(k10(t, b), [right])));
    });
    expect(new Set(pages).size).toBe(1);
    const fewer = withoutCounters(render(at(k10(4, 7, 'fewer'), [TOP])));
    expect(fewer).toBe(pages[0]);
  });
});

describe('Match maker view: the second part', () => {
  it('the pad answers; the pictures no longer do, and the same key keeps its place but cannot be tapped', () => {
    const el = render(at(k10(4, 7), [BOTTOM]));
    expect(answers(el)).toEqual(Array.from({ length: 11 }, (_, i) => i));
    expect(el.querySelectorAll('.choice')).toHaveLength(2);
    for (const c of el.querySelectorAll('.choice, .same-key')) {
      expect(c.classList.contains('num-btn'), c.className).toBe(false);
      expect(c.hasAttribute('data-value')).toBe(false);
      expect((c as HTMLButtonElement).disabled).toBe(true);
    }
    expect(el.querySelector('.same-key')!.classList.contains('off')).toBe(true);
  });

  it('grade 1 answers on the 0 to 20 pad', () => {
    expect(answers(render(at(q('g1-compare-to-20', 15, 12), [TOP])))).toEqual(Array.from({ length: 21 }, (_, i) => i));
  });
});

describe('Match maker view: the help model and the celebration', () => {
  it('after a wrong first try the lines and rings are drawn, and the targets still answer', () => {
    const el = render(at(k10(4, 7), [TOP]));
    expect(el.querySelectorAll('[data-lines] line')).toHaveLength(4);
    expect(el.querySelectorAll('[data-ring]')).toHaveLength(3);
    expect(answers(el).sort()).toEqual([SAME, TOP, BOTTOM].sort());
  });

  it('the celebration card restates the two numbers, top over bottom, with the extras ringed; the same pair as 6 = 6', () => {
    const el = render(at(k10(4, 7), [BOTTOM, 3]));
    const card = el.querySelector('.celebrate')!;
    expect([...card.querySelectorAll('.tok')].map((t) => t.textContent)).toEqual(['4', '7', '3']);
    expect(card.querySelector('.tok.extra')!.textContent).toBe('3');
    expect(card.textContent).not.toMatch(/[+−-]/);
    expect(answers(el)).toEqual([]);
    const same = render(at(k10(6, 6), [SAME])).querySelector('.celebrate')!;
    expect([...same.querySelectorAll('.tok')].map((t) => t.textContent)).toEqual(['6', '=', '6']);
  });

  it('the picture is one size and in one place in every state: the same panel, the same viewBox, the same row', () => {
    const states = [[], [TOP], [TOP, BOTTOM], [TOP, BOTTOM, 2], [BOTTOM, 3]].map((t) => render(at(k10(4, 7), t)));
    expect(new Set(states.map((el) => el.querySelector('.picture svg')!.getAttribute('viewBox'))).size).toBe(1);
    expect(new Set(states.map((el) => el.querySelector('.picture')!.className)).size).toBe(1);
    // The same key is always there, beside the picture, so the picture never shifts sideways.
    for (const el of states) expect(el.querySelector('.mm-row > .picture + .same-key')).not.toBeNull();
  });
});

describe('Match maker’s stylesheet sizes each strip by its own shape', () => {
  it('uses the picture’s own width and height for each strip length, so the panel fits the stage', async () => {
    const { readFileSync } = await import('node:fs');
    const { dirname, resolve } = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const { COMPARE_GEOMETRY } = await import('../../pictures');
    const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');
    for (const [kind, boxes] of [['five-frame', 5], ['ten-frame', 10], ['two-ten-frames', 20]] as const) {
      const g = COMPARE_GEOMETRY[kind];
      expect(css, kind).toContain(`.picture.compare.strip-${boxes} svg { width: min(`);
      expect(css, kind).toContain(`* ${g.width} / ${g.height}))`);
    }
  });
});
