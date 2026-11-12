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
  /** Pairs for each skill: either row larger, a same pair, a full ten on one side within 20. */
  const SKILLS = [
    ['k-compare-to-5', [[2, 5], [5, 2], [3, 3], [1, 4]]],
    ['k-compare-to-10', PAIRS],
    ['g1-compare-to-20', [[13, 9], [9, 13], [12, 12], [10, 14], [20, 15]]],
  ] as const;

  it('every skill, both parts, either word, and after a wrong first part: the whole question, counters taken out, is the same for every pair (the line at ten and the lanes too)', () => {
    for (const [skill, pairs] of SKILLS) {
      for (const ask of ['more', 'fewer'] as const) {
        const first = pairs.map(([t, b]) => withoutCounters(render(runner(q(skill, t, b, ask)))));
        expect(new Set(first).size, `${skill} ${ask} first part`).toBe(1);
        const unequal = pairs.filter(([t, b]) => t !== b);
        const right = (t: number, b: number) => ((t > b) === (ask === 'more') ? TOP : BOTTOM);
        const second = unequal.map(([t, b]) => withoutCounters(render(at(q(skill, t, b, ask), [right(t, b)]))));
        expect(new Set(second).size, `${skill} ${ask} second part`).toBe(1);
        // After a wrong first part the help is drawn: lines and rings differ by pair, the rest does not.
        const helped = pairs.map(([t, b]) => {
          const el = render(at(q(skill, t, b, ask), [t === b ? TOP : SAME]));
          for (const g of el.querySelectorAll('[data-lines], [data-rings]')) g.replaceChildren();
          return withoutCounters(el);
        });
        expect(new Set(helped).size, `${skill} ${ask} helped`).toBe(1);
      }
    }
  });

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

/** Every rule of a stylesheet, flattened out of its @media blocks: selector list, body, and the media it is in. */
function cssRules(text: string): { selectors: string[]; body: string; media: string }[] {
  const out: { selectors: string[]; body: string; media: string }[] = [];
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const walk = (chunk: string, media: string) => {
    let i = 0;
    while (i < chunk.length) {
      const open = chunk.indexOf('{', i);
      if (open < 0) break;
      const head = chunk.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (depth > 0 && j < chunk.length) {
        if (chunk[j] === '{') depth++;
        else if (chunk[j] === '}') depth--;
        j++;
      }
      const body = chunk.slice(open + 1, j - 1);
      if (head.startsWith('@')) walk(body, head);
      else out.push({ selectors: head.split(',').map((x) => x.trim()), body, media });
      i = j;
    }
  };
  walk(clean, '');
  return out;
}

const stylesheet = async () => {
  const { readFileSync } = await import('node:fs');
  const { dirname, resolve } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  return readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');
};

describe('Match maker’s stylesheet sizes each strip by its own shape', () => {
  it('uses the picture’s own width and height for each strip length, so the panel fits the stage, and its own gap for the band between the lanes', async () => {
    const css = await stylesheet();
    const { COMPARE_GEOMETRY } = await import('../../pictures');
    for (const [kind, boxes] of [['five-frame', 5], ['ten-frame', 10], ['two-ten-frames', 20]] as const) {
      const g = COMPARE_GEOMETRY[kind];
      const rule = cssRules(css).find((r) => r.selectors.includes(`.picture.compare.strip-${boxes}`));
      expect(rule, kind).toBeDefined();
      expect(rule!.body, kind).toMatch(new RegExp(`--strip-w:\\s*min\\([^;]*\\* ${g.width} / ${g.height}\\)\\)`));
      expect(rule!.body, kind).toMatch(new RegExp(`--band:[^;]*var\\(--strip-w\\) \\* 0\\.45 \\* ${g.gap} / ${g.width}\\)`));
    }
    expect(cssRules(css).some((r) => r.selectors.includes('.picture.compare svg') && /width:\s*var\(--strip-w\)/.test(r.body))).toBe(true);
  });
});

describe('Match maker’s lanes: each tap half drawn as its own tinted band behind its strip (owner, 2026-11-12)', () => {
  /** The declarations that land on a tap half, in any state, from every rule whose selector's last compound is a `.choice`. */
  const onTheHalves = (css: string) =>
    cssRules(css).flatMap((r) => r.selectors.filter((sel) => /\.choice(?![\w-])[^\s>+~]*$/.test(sel) && /\.picture\.compare/.test(sel)).map((sel) => ({ sel, body: r.body, media: r.media })));

  it('both halves are the same soft tint with rounded ends, inset from the panel edge, with a white band between them', async () => {
    const all = onTheHalves(await stylesheet());
    const base = all.find((r) => r.sel === '.picture.compare .choice' && /background/.test(r.body));
    expect(base, 'the rule that draws the lanes').toBeDefined();
    expect(base!.body).toMatch(/background:\s*#e8eef9/);
    expect(base!.body).toMatch(/border-radius:\s*\d+px/);
    expect(base!.body).toMatch(/left:\s*var\(--lane-in\)/);
    expect(base!.body).toMatch(/right:\s*var\(--lane-in\)/);
    // Each half stops short of the middle by half the band, so the band between them is white.
    expect(base!.body).toMatch(/height:\s*calc\(50% - var\(--lane-in\) - var\(--band\) \/ 2\)/);
    expect(base!.media).toBe('');
  });

  it('they look the same in both parts: no rule for one half alone, or for a half that no longer answers, changes how it is drawn', async () => {
    const all = onTheHalves(await stylesheet());
    for (const r of all.filter((x) => x.sel !== '.picture.compare .choice' && !/:active$/.test(x.sel))) {
      expect(r.body, r.sel).not.toMatch(/background|opacity|visibility|display|border-radius|height|left|right|filter|box-shadow:(?!\s*none)/);
    }
    // Pressed, a half only shades (it never moves).
    const pressed = all.filter((x) => /:active$/.test(x.sel));
    expect(pressed.length).toBeGreaterThan(0);
    for (const r of pressed) expect(r.body, r.sel).not.toMatch(/transform|translate|height|top|bottom/);
  });

  it('the strips are drawn over the lanes and let a tap through to them', async () => {
    const rule = cssRules(await stylesheet()).find((r) => r.selectors.includes('.picture.compare svg') && /z-index/.test(r.body));
    expect(rule).toBeDefined();
    expect(rule!.body).toMatch(/position:\s*relative/);
    expect(rule!.body).toMatch(/z-index:\s*1/);
    expect(rule!.body).toMatch(/pointer-events:\s*none/);
  });
});
